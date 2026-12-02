(() => {
  const storageKey = 'field-service.pilot.v1';
  const kind = 'field-service-pilot';
  const confirmingRoles = ['sidel', 'arol', 'customer'];
  const roles = [...confirmingRoles, 'technician'];
  const visitId = /^SV-[A-F0-9]{16}$/;
  const entryId = /^[A-Za-z0-9-]{1,80}$/;
  const scheduleKeys = ['date', 'endDate', 'time', 'timeZone'];
  const partFields = ['name', 'quantity', 'shipped', 'shippedQuantity', 'shippedDate', 'expectedOn', 'onsite', 'onsiteQuantity', 'onsiteDate'];
  const dispatchFields = partFields.slice(0, 6);
  const receiptFields = partFields.slice(6);
  const eventTypes = [
    'created', 'edited', 'draft-saved', 'confirmed', 'closed', 'cancelled', 'rescheduled',
    'personnel-changed', 'technician-replaced', 'part-added', 'part-updated', 'part-received',
    'part-removed', 'migrated', 'backup-imported'
  ];
  const reasonRequiredTypes = [
    'cancelled', 'rescheduled', 'personnel-changed', 'technician-replaced',
    'part-added', 'part-updated', 'part-received', 'part-removed'
  ];
  const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  let storage = null;
  let storageIssue = '';
  let schema = null;
  let visits = new Map();
  let activeProfile = 'administrator';

  try {
    const browserStorage = window.localStorage;
    browserStorage.getItem(storageKey);
    storage = browserStorage;
  } catch {
    storage = null;
  }

  function fail(status, message) {
    throw Object.assign(new Error(message), { status });
  }

  function setProfile(role) {
    if (role !== 'administrator' && !roles.includes(role)) fail(400, 'Select a valid profile.');
    activeProfile = role;
  }

  function canEdit(section) {
    return activeProfile === 'sidel' && section === 'general' ||
      roles.includes(section) && section === activeProfile;
  }

  function requireAdministrator(message) {
    if (activeProfile !== 'administrator') fail(403, message);
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function knownKeys(value, allowed) {
    return isObject(value) && Object.keys(value).every(key => allowed.includes(key));
  }

  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value);
    return !Number.isNaN(+date) && date.toISOString().slice(0, 10) === value;
  }

  function validTimestamp(value) {
    if (typeof value !== 'string' || !timestamp.test(value)) return false;
    const date = new Date(value);
    return !Number.isNaN(+date) && date.toISOString() === value;
  }

  function normalize(input, fields, required) {
    if (!knownKeys(input, fields.map(field => field.key))) {
      fail(400, 'The form contains unrecognized fields.');
    }
    const result = {};
    for (const field of fields) {
      const value = input[field.key];
      if (field.type === 'checkbox') {
        if (value !== undefined && typeof value !== 'boolean') fail(400, 'Check “' + field.label + '”.');
        if (required && field.required && !value) fail(400, 'Confirm “' + field.label + '”.');
        if (value === true) result[field.key] = value;
        continue;
      }
      if (value !== undefined && typeof value !== 'string') fail(400, 'Check “' + field.label + '”.');
      const text = value?.trim() || '';
      if (!text) {
        if (required && field.required) fail(400, 'Complete “' + field.label + '”.');
        continue;
      }
      const max = field.type === 'textarea' ? 4000 : 400;
      if (text.length > max) fail(400, '“' + field.label + '” exceeds ' + max + ' characters.');
      if ((field.type === 'date' && !validDate(text)) ||
          (field.type === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) ||
          (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) ||
          (field.type === 'select' && !field.options.includes(text))) {
        fail(400, 'Check “' + field.label + '”.');
      }
      result[field.key] = text;
    }
    if (result.date && result.endDate && result.endDate < result.date) {
      fail(400, 'The end date must be on or after the start date.');
    }
    return result;
  }

  function getGeneral(visit) {
    return Object.fromEntries(schema.GENERAL_FIELDS
      .filter(field => Object.hasOwn(visit, field.key))
      .map(field => [field.key, visit[field.key]]));
  }

  function statusOf(sections, cancellation) {
    if (cancellation) return 'cancelled';
    if (sections.technician.submitted) return 'closed';
    return confirmingRoles.every(role => sections[role]?.submitted) ? 'ready' : 'pending';
  }

  function emptySection() {
    return { data: {}, submitted: false, updatedAt: null };
  }

  function readActor(details = {}, needsReason = false) {
    if (!isObject(details)) fail(400, 'The signer details are invalid.');
    const { signedBy, reason } = details;
    const name = typeof signedBy === 'string' ? signedBy.trim() : '';
    const note = typeof reason === 'string' ? reason.trim() : '';
    if (!name || name.length > 120) fail(400, 'Enter the signer’s name using up to 120 characters.');
    if ((reason !== undefined && typeof reason !== 'string') || note.length > 1000 || (needsReason && !note)) {
      fail(400, 'Enter a change reason using up to 1,000 characters.');
    }
    return { role: activeProfile, signedBy: name, reason: note };
  }

  function randomId(prefix) {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    return prefix + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function snapshot(visit) {
    const values = new Map();
    if (!visit) return values;
    const addFields = (group, data) => {
      for (const [key, value] of Object.entries(data || {})) {
        if (value !== '' && value !== undefined) values.set(group + '.' + key, value);
      }
    };
    addFields('general', getGeneral(visit));
    for (const role of roles) {
      const section = visit.sections[role];
      if (section) addFields(role, { ...section.data, submitted: section.submitted });
    }
    for (const part of visit.parts || []) {
      addFields('parts.' + part.id, {
        ...Object.fromEntries(partFields.map(field => [field, part[field]])),
        receiptReported: Boolean(part.receiptUpdatedAt)
      });
    }
    addFields('cancellation', visit.cancellation);
    values.set('status', statusOf(visit.sections, visit.cancellation));
    return values;
  }

  function differences(before, after) {
    const previous = snapshot(before);
    const current = snapshot(after);
    const paths = new Set([...previous.keys(), ...current.keys()]);
    const changes = [];
    for (const path of [...paths].sort()) {
      let from = previous.get(path) ?? null;
      let to = current.get(path) ?? null;
      const [group, key] = path.split('.');
      const formCheckbox = schema.SECTION_FIELDS[group]?.some(field => field.key === key && field.type === 'checkbox');
      if (formCheckbox && before && after) {
        from ??= false;
        to ??= false;
      }
      if (from !== to && !(from === null && to === false)) changes.push({ path, before: from, after: to });
    }
    return changes;
  }

  function appendEvent(visit, type, actor, at, changes) {
    return {
      ...visit, audit: [...(visit.audit || []), { id: randomId('EV-'), type, at, ...actor, changes }]
    };
  }

  function legacyEvent(visit) {
    return {
      id: 'legacy-' + visit.id + '-' + visit.updatedAt.replace(/[^0-9]/g, ''),
      type: 'migrated', at: visit.updatedAt, role: 'system', signedBy: null,
      reason: 'Original state carried over from an earlier version.', changes: differences(null, visit)
    };
  }

  function withHistory(visit) {
    return visit.audit?.length ? visit : { ...visit, audit: [legacyEvent(visit)] };
  }

  function isAuditValue(value) {
    return value === null || typeof value === 'boolean' || Number.isSafeInteger(value) ||
      typeof value === 'string' && value.length <= 4000;
  }

  function readAudit(entries, visit) {
    if (!Array.isArray(entries)) fail(400, 'The visit has invalid history.');
    const ids = new Set();
    const audit = [];
    let previous = visit.createdAt;
    for (const event of entries) {
      if (!knownKeys(event, ['id', 'type', 'at', 'role', 'signedBy', 'reason', 'changes']) ||
          typeof event.id !== 'string' || !entryId.test(event.id) || ids.has(event.id) ||
          !eventTypes.includes(event.type) || !validTimestamp(event.at) || event.at < previous ||
          (event.type !== 'backup-imported' && event.at > visit.updatedAt) ||
          !Array.isArray(event.changes) || typeof event.reason !== 'string' || event.reason.length > 1000 ||
          (reasonRequiredTypes.includes(event.type) && !event.reason.trim())) {
        fail(400, 'The visit has an invalid history entry.');
      }
      const actorIsValid = event.type === 'migrated'
        ? event.role === 'system' && event.signedBy === null
        : (event.type === 'backup-imported' ? event.role === 'administrator' : roles.includes(event.role)) &&
          typeof event.signedBy === 'string' && !!event.signedBy.trim() && event.signedBy.length <= 120;
      if (!actorIsValid) fail(400, 'The visit history has an invalid signer.');
      const paths = new Set();
      const changes = event.changes.map(change => {
        if (!knownKeys(change, ['path', 'before', 'after']) ||
            typeof change.path !== 'string' ||
            !/^(?:status|(?:general|sidel|arol|customer|technician|cancellation)\.[A-Za-z][A-Za-z0-9]*|parts\.[A-Za-z0-9-]{1,80}\.[A-Za-z][A-Za-z0-9]*)$/.test(change.path) ||
            paths.has(change.path) || !isAuditValue(change.before) || !isAuditValue(change.after) || change.before === change.after) {
          fail(400, 'The visit history has an invalid field change.');
        }
        paths.add(change.path);
        return { path: change.path, before: change.before, after: change.after };
      });
      ids.add(event.id);
      previous = event.at;
      audit.push({ id: event.id, type: event.type, at: event.at, role: event.role,
        signedBy: event.signedBy, reason: event.reason, changes });
    }
    return audit;
  }

  function readCancellationDetails(details) {
    if (!knownKeys(details, ['signedBy', 'reason', 'expectedUpdatedAt'])) fail(400, 'The cancellation details are invalid.');
    const signedBy = typeof details.signedBy === 'string' ? details.signedBy.trim() : '';
    const reason = typeof details.reason === 'string' ? details.reason.trim() : '';
    if (!signedBy || signedBy.length > 120) fail(400, 'Enter a name of up to 120 characters.');
    if (!reason || reason.length > 1000) fail(400, 'Enter a cancellation reason of up to 1,000 characters.');
    return { signedBy, reason };
  }

  function readCancellation(visit) {
    const { cancellation } = visit;
    if (!knownKeys(cancellation, ['role', 'signedBy', 'reason', 'at']) ||
        visit.status !== 'cancelled' || !roles.includes(cancellation.role) ||
        !validTimestamp(cancellation.at) || cancellation.at !== visit.updatedAt) {
      fail(400, 'The visit has invalid cancellation details.');
    }
    const { signedBy, reason } = readCancellationDetails({ signedBy: cancellation.signedBy, reason: cancellation.reason });
    return { role: cancellation.role, signedBy, reason, at: cancellation.at };
  }

  function partDate(value, label, required = false) {
    if (!required && (value === undefined || value === '')) return '';
    if (typeof value !== 'string' || !validDate(value)) fail(400, 'Check the part’s ' + label + '.');
    return value;
  }

  function partQuantity(value, label, max = Number.MAX_SAFE_INTEGER) {
    if (!Number.isSafeInteger(value) || value < 1) fail(400, 'Enter a whole positive ' + label + '.');
    if (value > max) fail(400, 'The ' + label + ' cannot exceed the planned quantity.');
    return value;
  }

  function dispatchData(data) {
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    if (!name || name.length > 200) fail(400, 'Enter a part name of up to 200 characters.');
    if (typeof data.shipped !== 'boolean') fail(400, 'Select the shipment status.');
    const quantity = partQuantity(data.quantity, 'planned quantity');
    return {
      name, quantity, shipped: data.shipped,
      shippedQuantity: data.shipped ? partQuantity(data.shippedQuantity ?? quantity, 'shipped quantity', quantity) : 0,
      shippedDate: data.shipped ? partDate(data.shippedDate, 'shipment date', true) : '',
      expectedOn: partDate(data.expectedOn, 'expected arrival date')
    };
  }

  function receiptData(data, quantity) {
    if (typeof data.onsite !== 'boolean') fail(400, 'Select the on-site status.');
    return {
      onsite: data.onsite,
      onsiteQuantity: data.onsite ? partQuantity(data.onsiteQuantity, 'on-site quantity', quantity) : 0,
      onsiteDate: data.onsite ? partDate(data.onsiteDate, 'on-site receipt date', true) : ''
    };
  }

  function readParts(parts, visit) {
    if (!Array.isArray(parts)) fail(400, 'The visit has an invalid parts list.');
    const ids = new Set();
    return parts.map(part => {
      if (!knownKeys(part, ['id', ...partFields, 'updatedAt', 'receiptUpdatedAt']) ||
          typeof part.id !== 'string' || !entryId.test(part.id) || ids.has(part.id) ||
          !validTimestamp(part.updatedAt) || part.updatedAt < visit.createdAt || part.updatedAt > visit.updatedAt ||
          (part.receiptUpdatedAt === null ? part.onsite :
            (!validTimestamp(part.receiptUpdatedAt) || part.receiptUpdatedAt < visit.createdAt || part.receiptUpdatedAt > part.updatedAt))) {
        fail(400, 'The visit contains an invalid part record.');
      }
      const dispatch = dispatchData(part);
      const data = { ...dispatch, ...receiptData(part, dispatch.quantity) };
      if (partFields.some(field => part[field] !== data[field])) fail(400, 'The visit has inconsistent part data.');
      ids.add(part.id);
      return { id: part.id, ...data, updatedAt: part.updatedAt, receiptUpdatedAt: part.receiptUpdatedAt };
    });
  }

  function validateVisit(visit) {
    const metadata = ['id', 'createdAt', 'updatedAt', 'status', 'sections', 'cancellation', 'technician', 'parts', 'audit'];
    const fields = schema.GENERAL_FIELDS.map(field => field.key);
    if (!knownKeys(visit, [...metadata, ...fields]) ||
        typeof visit.id !== 'string' || !visitId.test(visit.id) ||
        !validTimestamp(visit.createdAt) || !validTimestamp(visit.updatedAt) ||
        visit.updatedAt < visit.createdAt || !knownKeys(visit.sections, roles)) {
      fail(400, 'The visit record has an invalid ID, date, or structure.');
    }
    const general = normalize(getGeneral(visit), schema.GENERAL_FIELDS, true);
    const sections = {};
    const lacksCustomer = !Object.hasOwn(visit.sections, 'customer');
    const legacyClosed = lacksCustomer && visit.sections.technician?.submitted === true;
    const legacyAssignment = Object.hasOwn(visit, 'technician') &&
      normalize({ assignedTechnician: visit.technician }, schema.SECTION_FIELDS.arol, false).assignedTechnician;
    for (const role of roles) {
      if (role === 'customer' && lacksCustomer) {
        if (!legacyClosed) sections.customer = emptySection();
        continue;
      }
      const item = visit.sections[role];
      if (!knownKeys(item, ['data', 'submitted', 'updatedAt']) ||
          typeof item.submitted !== 'boolean' ||
          (item.updatedAt === null ? item.submitted :
            (!validTimestamp(item.updatedAt) || item.updatedAt < visit.createdAt || item.updatedAt > visit.updatedAt))) {
        fail(400, 'The ' + role + ' section contains invalid data.');
      }
      const data = role === 'arol' && legacyAssignment && isObject(item.data) && !Object.hasOwn(item.data, 'assignedTechnician')
        ? { ...item.data, assignedTechnician: legacyAssignment }
        : item.data;
      sections[role] = {
        data: normalize(data, schema.SECTION_FIELDS[role], item.submitted),
        submitted: item.submitted,
        updatedAt: item.updatedAt
      };
    }
    const requiredConfirmations = legacyClosed ? confirmingRoles.filter(role => role !== 'customer') : confirmingRoles;
    if (sections.technician.submitted && !requiredConfirmations.every(role => sections[role].submitted)) {
      fail(400, 'The visit was closed before all required parties confirmed.');
    }
    const cancellation = Object.hasOwn(visit, 'cancellation') ? readCancellation(visit) : null;
    if (cancellation ? sections.technician.submitted : visit.status === 'cancelled') {
      fail(400, 'The visit has inconsistent cancellation and closeout states.');
    }
    const normalized = {
      ...general, id: visit.id, createdAt: visit.createdAt, updatedAt: visit.updatedAt,
      status: statusOf(sections, cancellation), sections,
      parts: Object.hasOwn(visit, 'parts') ? readParts(visit.parts, visit) : [],
      ...(cancellation ? { cancellation } : {})
    };
    normalized.audit = Object.hasOwn(visit, 'audit') ? readAudit(visit.audit, visit) : [];
    return withHistory(normalized);
  }

  function decodeBackup(text) {
    if (typeof text !== 'string' || text.length > 16_000_000) fail(400, 'The backup exceeds the maximum file size.');
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      fail(400, 'The file does not contain valid JSON.');
    }
    if (!knownKeys(data, ['format', 'version', 'exportedAt', 'visits']) ||
        data.format !== kind || data.version !== 1 || !Array.isArray(data.visits)) {
      fail(400, 'Select a Field Service backup saved as a JSON file.');
    }
    return data.visits;
  }

  function refresh() {
    if (!storage) return;
    try {
      const raw = storage.getItem(storageKey);
      if (raw === null) {
        visits = new Map();
        return;
      }
      const restored = new Map();
      let invalid = false;
      for (const item of decodeBackup(raw)) {
        try {
          const visit = validateVisit(item);
          if (restored.has(visit.id)) fail(400, 'The saved visit ID appears more than once.');
          restored.set(visit.id, visit);
        } catch {
          invalid = true;
        }
      }
      visits = restored;
      if (invalid) {
        storageIssue = 'Some saved visits could not be opened. The original browser data was kept unchanged.';
        storage = null;
      }
    } catch {
      storageIssue = 'The saved visits could not be opened. The original browser data was kept unchanged.';
      storage = null;
    }
  }

  function encodeBackup(records, spacing = 0) {
    return JSON.stringify({
      format: kind, version: 1, exportedAt: new Date().toISOString(), visits: [...records.values()]
    }, null, spacing);
  }

  function persist(records) {
    if (storage) {
      try {
        storage.setItem(storageKey, encodeBackup(records));
      } catch {
        fail(507, 'This change could not be saved in the browser. Export a backup before freeing storage.');
      }
    }
    visits = records;
  }

  function ensureConfig() {
    if (!schema) fail(500, 'The pilot form is unavailable.');
  }

  function configure(formSchema) {
    schema = formSchema;
    refresh();
  }

  function newVisit(body) {
    if (!isObject(body)) fail(400, 'The new visit details are invalid.');
    const { signedBy, reason, ...data } = body;
    const actor = readActor({ signedBy, reason });
    const general = normalize(data, schema.GENERAL_FIELDS, true);
    let id;
    do { id = randomId('SV-'); } while (visits.has(id));
    const now = new Date().toISOString();
    const visit = {
      ...general, id, createdAt: now, updatedAt: now, status: 'pending',
      sections: Object.fromEntries(roles.map(role => [role, emptySection()])), parts: []
    };
    return appendEvent(visit, 'created', actor, now, differences(null, visit));
  }

  function nextUpdate(visit) {
    const lastEvent = visit.audit?.[visit.audit.length - 1];
    const last = Math.max(Date.parse(visit.updatedAt), lastEvent ? Date.parse(lastEvent.at) : 0);
    return new Date(Math.max(Date.now(), last + 1)).toISOString();
  }

  function canCancel(visit) {
    if (!roles.includes(activeProfile) || !visit?.sections?.technician) return false;
    const status = statusOf(visit.sections, visit.cancellation);
    return status === 'pending' || status === 'ready';
  }

  function cancelVisit(visit, details) {
    if (!roles.includes(activeProfile)) fail(403, 'Your profile cannot cancel visits.');
    if (!canCancel(visit)) fail(409, 'Only pending or confirmed visits can be cancelled.');
    const { signedBy, reason } = readCancellationDetails(details);
    if (details.expectedUpdatedAt !== undefined && details.expectedUpdatedAt !== visit.updatedAt) {
      fail(409, 'This visit changed. Reopen it before cancelling.');
    }
    const at = nextUpdate(visit);
    const actor = { role: activeProfile, signedBy, reason };
    const updated = { ...withHistory(visit), updatedAt: at, status: 'cancelled', cancellation: { ...actor, at } };
    return appendEvent(updated, 'cancelled', actor, at, differences(visit, updated));
  }

  function guardActive(visit) {
    const status = statusOf(visit.sections, visit.cancellation);
    if (status === 'closed') fail(409, 'This visit is already closed.');
    if (status === 'cancelled') fail(409, 'This visit has been cancelled.');
    return status;
  }

  function canEditParts(visit) {
    return ['sidel', 'customer'].includes(activeProfile) && canCancel(visit);
  }

  function updateParts(visit, { data, expectedUpdatedAt, signedBy, reason }) {
    if (!['sidel', 'customer'].includes(activeProfile)) fail(403, 'Your profile cannot edit the parts list.');
    guardActive(visit);
    const actor = readActor({ signedBy, reason }, true);
    const fromSidel = activeProfile === 'sidel';
    const removal = data?.remove === true;
    const editableKeys = removal && fromSidel ? ['id', 'remove'] : ['id', ...(fromSidel ? dispatchFields : receiptFields)];
    if (!knownKeys(data, editableKeys) || (data.id !== undefined && (typeof data.id !== 'string' || !entryId.test(data.id)))) {
      fail(400, 'The update contains invalid part fields for your profile.');
    }

    const parts = visit.parts || [];
    const previous = data.id === undefined ? null : parts.find(part => part.id === data.id);
    if (!previous && (data.id !== undefined || !fromSidel || removal)) fail(404, 'This part is no longer in the list.');
    if (previous && expectedUpdatedAt !== undefined && previous.updatedAt !== expectedUpdatedAt) {
      fail(409, 'This part changed. Reopen it before saving.');
    }
    if (removal && previous.receiptUpdatedAt) fail(409, 'A part with a customer receipt report cannot be removed.');

    const at = nextUpdate(visit);
    let type = 'part-removed';
    let updatedParts;
    if (removal) {
      updatedParts = parts.filter(part => part.id !== previous.id);
    } else if (previous) {
      const values = fromSidel ? dispatchData(data) : receiptData(data, previous.quantity);
      if (fromSidel && values.quantity < previous.onsiteQuantity) {
        fail(400, 'The planned quantity cannot be lower than the customer’s reported quantity.');
      }
      if (Object.keys(values).every(key => values[key] === previous[key]) && (fromSidel || previous.receiptUpdatedAt)) {
        return visit;
      }
      const next = { ...previous, ...values, updatedAt: at, receiptUpdatedAt: fromSidel ? previous.receiptUpdatedAt : at };
      updatedParts = parts.map(part => part.id === previous.id ? next : part);
      type = fromSidel ? 'part-updated' : 'part-received';
    } else {
      let id;
      do { id = randomId('PT-'); } while (parts.some(part => part.id === id));
      updatedParts = [...parts, { id, ...dispatchData(data), onsite: false, onsiteQuantity: 0, onsiteDate: '',
        updatedAt: at, receiptUpdatedAt: null }];
      type = 'part-added';
    }
    const updated = { ...withHistory(visit), parts: updatedParts, updatedAt: at };
    return appendEvent(updated, type, actor, at, differences(visit, updated));
  }

  function updateVisit(visit, { section, data, submit = false, expectedUpdatedAt, signedBy, reason } = {}) {
    if (section === 'parts') return updateParts(visit, { data, expectedUpdatedAt, signedBy, reason });
    const general = section === 'general';
    if ((!general && !roles.includes(section)) || typeof submit !== 'boolean') {
      fail(400, 'Select a valid section of the visit.');
    }
    if (!canEdit(section)) fail(403, 'Your profile cannot edit this section.');
    const status = guardActive(visit);
    const currentAt = general ? visit.updatedAt : visit.sections[section].updatedAt;
    if (expectedUpdatedAt !== undefined && expectedUpdatedAt !== currentAt) {
      fail(409, 'The section changed. Reopen the form before saving.');
    }
    const normalized = normalize(data, general ? schema.GENERAL_FIELDS : schema.SECTION_FIELDS[section], general || submit);
    const previousData = general ? getGeneral(visit) : visit.sections[section].data;
    const changedKeys = [...new Set([...Object.keys(previousData), ...Object.keys(normalized)])]
      .filter(key => (previousData[key] ?? null) !== (normalized[key] ?? null) &&
        !(previousData[key] === false && normalized[key] === undefined));
    const rescheduled = general && changedKeys.some(key => scheduleKeys.includes(key));
    const replaceTechnician = section === 'arol' && !!previousData.assignedTechnician && changedKeys.includes('assignedTechnician');
    const leadField = section === 'sidel' ? 'siteLeadName' : 'leadFse';
    const replaceLead = (section === 'sidel' || section === 'arol') && !!previousData[leadField] && changedKeys.includes(leadField);
    const actor = readActor({ signedBy, reason }, rescheduled || replaceTechnician || replaceLead);
    if (!changedKeys.length && (general || submit === visit.sections[section].submitted)) return visit;
    if (section === 'technician' && submit && status !== 'ready') {
      fail(409, 'Sidel, Arol, and the customer must confirm their forms before you can close the visit.');
    }
    const updatedAt = nextUpdate(visit);
    const resetConfirmations = general && changedKeys.some(key => !scheduleKeys.includes(key));
    const sections = general
      ? resetConfirmations
        ? Object.fromEntries(roles.map(role => [role, { ...visit.sections[role], submitted: false, updatedAt }]))
        : visit.sections
      : { ...visit.sections, [section]: { data: normalized, submitted: submit, updatedAt } };
    const updated = {
      ...(general ? normalized : getGeneral(visit)), id: visit.id, createdAt: visit.createdAt, updatedAt,
      status: statusOf(sections), sections, parts: visit.parts || [], audit: withHistory(visit).audit,
      ...(visit.sample ? { sample: true } : {})
    };
    const type = rescheduled ? 'rescheduled' : replaceTechnician ? 'technician-replaced' : replaceLead ? 'personnel-changed'
      : general ? 'edited' : submit ? (section === 'technician' ? 'closed' : 'confirmed') : 'draft-saved';
    return appendEvent(updated, type, actor, updatedAt, differences(visit, updated));
  }

  function saveVisit(visit) {
    const next = new Map(visits);
    next.set(visit.id, visit);
    persist(next);
    return { role: activeProfile, visit: structuredClone(visit) };
  }

  async function withWriteLock(write) {
    const locks = storage && window.navigator?.locks;
    if (!locks) return write();
    const role = activeProfile;
    let entered = false;
    const lockedWrite = () => {
      entered = true;
      if (activeProfile !== role) fail(409, 'The active profile changed. Reopen the form before saving.');
      return write();
    };
    try {
      return await locks.request(storageKey, lockedWrite);
    } catch (error) {
      if (!entered && ['SecurityError', 'NotSupportedError'].includes(error?.name)) return lockedWrite();
      throw error;
    }
  }

  async function request(endpoint, { method = 'GET', body } = {}) {
    const handle = () => handleRequest(endpoint, method, body);
    return method === 'GET' ? handle() : withWriteLock(handle);
  }

  function handleRequest(endpoint, method, body) {
    ensureConfig();
    refresh();
    if (endpoint === '/visits') {
      if (method === 'GET') {
        const sorted = [...visits.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return { visits: structuredClone(sorted) };
      }
      if (method === 'POST') {
        if (activeProfile !== 'sidel') fail(403, 'Only Sidel can create a visit.');
        return saveVisit(newVisit(body));
      }
    }
    const match = /^\/visits\/(SV-[A-F0-9]{16})(\/cancel)?$/.exec(endpoint);
    const visit = match && visits.get(match[1]);
    if (!visit) fail(404, 'This visit could not be found in the pilot.');
    if (match[2]) {
      if (method === 'POST') return saveVisit(cancelVisit(visit, body));
      fail(405, 'This action is unavailable in the pilot.');
    }
    if (method === 'GET') return { role: activeProfile, visit: structuredClone(visit) };
    if (method === 'PATCH' && isObject(body)) return saveVisit(updateVisit(visit, body));
    fail(405, 'This action is unavailable in the pilot.');
  }

  function exportBackup() {
    requireAdministrator('Only the administrator can export backups.');
    ensureConfig();
    refresh();
    return encodeBackup(visits, 2);
  }

  function isMaintenance(event) {
    return event.type === 'migrated' || event.type === 'backup-imported';
  }

  function mergeHistory(current, incoming) {
    const events = new Map(incoming.audit.map(event => [event.id, event]));
    for (const event of current.audit) {
      const counterpart = events.get(event.id);
      if (counterpart) {
        if (JSON.stringify(counterpart) !== JSON.stringify(event)) return null;
      } else {
        if (!isMaintenance(event)) return null;
        events.set(event.id, event);
      }
    }
    return [...events.values()].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  }

  function sameVersion(current, incoming) {
    if (current.createdAt !== incoming.createdAt || current.updatedAt !== incoming.updatedAt ||
        differences(current, incoming).length) return false;
    const actualHistory = (visit) => visit.audit.filter(event => !isMaintenance(event));
    return JSON.stringify(actualHistory(current)) === JSON.stringify(actualHistory(incoming));
  }

  function importRecords(text, commit, details) {
    requireAdministrator('Only the administrator can import backups.');
    ensureConfig();
    refresh();
    const actor = commit ? readActor(details) : null;
    const incoming = decodeBackup(text);
    const counts = new Map();
    for (const item of incoming) {
      if (typeof item?.id === 'string') counts.set(item.id, (counts.get(item.id) || 0) + 1);
    }
    const report = { added: 0, updated: 0, unchanged: 0, skipped: 0, invalid: 0 };
    const merged = new Map(visits);
    for (const raw of incoming) {
      let visit;
      try {
        visit = validateVisit(raw);
        if (counts.get(visit.id) > 1) fail(400, 'The visit ID appears more than once.');
      } catch {
        report.invalid++;
        continue;
      }
      const current = visits.get(visit.id);
      if (!current) {
        const next = commit ? appendEvent(visit, 'backup-imported', actor, nextUpdate(visit), differences(null, visit)) : visit;
        merged.set(visit.id, next);
        report.added++;
      } else if (sameVersion(current, visit)) {
        report.unchanged++;
      } else {
        const mayReplace = !['cancelled', 'closed'].includes(current.status) &&
          current.createdAt === visit.createdAt && visit.updatedAt > current.updatedAt;
        const audit = mayReplace ? mergeHistory(current, visit) : null;
        if (audit) {
          const replacement = { ...visit, audit };
          const next = commit
            ? appendEvent(replacement, 'backup-imported', actor, nextUpdate(replacement), differences(current, replacement))
            : replacement;
          merged.set(visit.id, next);
          report.updated++;
        } else {
          report.skipped++;
        }
      }
    }
    if (commit && (report.added || report.updated)) persist(merged);
    return report;
  }

  window.FIELD_SERVICE_PILOT = Object.freeze({
    configure,
    request,
    get profile() { return activeProfile; },
    setProfile,
    canEdit,
    canCancel,
    cancelVisit,
    canEditParts,
    updateVisit,
    get persistent() { return storage !== null; },
    get storageIssue() { return storageIssue; },
    exportBackup,
    previewImport: text => importRecords(text, false),
    importBackup: (text, details) => withWriteLock(() => importRecords(text, true, details))
  });
})();
