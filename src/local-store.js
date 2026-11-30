(() => {
  const storageKey = 'field-service.pilot.v1';
  const kind = 'field-service-pilot';
  const confirmingRoles = ['sidel', 'arol', 'customer'];
  const roles = [...confirmingRoles, 'technician'];
  const visitId = /^SV-[A-F0-9]{16}$/;
  const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  let storage = null;
  let schema = null;
  let visits = new Map();
  let activeProfile = 'administrator';

  try {
    const browserStorage = window.localStorage;
    const probe = storageKey + '.probe';
    browserStorage.setItem(probe, '1');
    if (browserStorage.getItem(probe) === '1') storage = browserStorage;
    browserStorage.removeItem(probe);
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
        if (value !== undefined) result[field.key] = value;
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

  function readCancellationDetails(details) {
    if (!knownKeys(details, ['signedBy', 'reason'])) fail(400, 'The cancellation details are invalid.');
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

  function validateVisit(visit) {
    const metadata = ['id', 'createdAt', 'updatedAt', 'status', 'sections', 'cancellation', 'technician'];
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
    return {
      ...general, id: visit.id, createdAt: visit.createdAt, updatedAt: visit.updatedAt,
      status: statusOf(sections, cancellation), sections, ...(cancellation ? { cancellation } : {})
    };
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
      const restored = decodeBackup(raw).map(validateVisit);
      visits = new Map(restored.map(visit => [visit.id, visit]));
    } catch {
      storage = null;
    }
  }

  function encodeBackup(records, spacing = 0) {
    return JSON.stringify({
      format: kind, version: 1, exportedAt: new Date().toISOString(), visits: [...records.values()]
    }, null, spacing);
  }

  function persist(records) {
    visits = records;
    if (!storage) return;
    try {
      storage.setItem(storageKey, encodeBackup(records));
    } catch {
      storage = null;
    }
  }

  function ensureConfig() {
    if (!schema) fail(500, 'The pilot form is unavailable.');
  }

  function configure(formSchema) {
    schema = formSchema;
    refresh();
  }

  function newId() {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    return 'SV-' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function newVisit(data) {
    const general = normalize(data, schema.GENERAL_FIELDS, true);
    let id;
    do { id = newId(); } while (visits.has(id));
    const now = new Date().toISOString();
    return {
      ...general, id, createdAt: now, updatedAt: now, status: 'pending',
      sections: Object.fromEntries(roles.map(role => [role, emptySection()]))
    };
  }

  function nextUpdate(visit) {
    return new Date(Math.max(Date.now(), +new Date(visit.updatedAt) + 1)).toISOString();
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
    const at = nextUpdate(visit);
    return { ...visit, updatedAt: at, status: 'cancelled', cancellation: { role: activeProfile, signedBy, reason, at } };
  }

  function updateVisit(visit, { section, data, submit = false, expectedUpdatedAt } = {}) {
    const general = section === 'general';
    if ((!general && !roles.includes(section)) || typeof submit !== 'boolean') {
      fail(400, 'Select a valid section of the visit.');
    }
    if (!canEdit(section)) fail(403, 'Your profile cannot edit this section.');
    if (visit.status === 'closed') fail(409, 'This visit is already closed.');
    if (visit.status === 'cancelled') fail(409, 'This visit has been cancelled.');
    const currentAt = general ? visit.updatedAt : visit.sections[section].updatedAt;
    if (expectedUpdatedAt !== undefined && expectedUpdatedAt !== currentAt) {
      fail(409, 'The section changed. Reopen the form before saving.');
    }
    const normalized = normalize(data, general ? schema.GENERAL_FIELDS : schema.SECTION_FIELDS[section], general || submit);
    if (general && JSON.stringify(normalized) === JSON.stringify(getGeneral(visit))) return visit;
    if (section === 'technician' && submit && visit.status !== 'ready') {
      fail(409, 'Sidel, Arol, and the customer must confirm their forms before you can close the visit.');
    }
    const updatedAt = nextUpdate(visit);
    const sections = general
      ? Object.fromEntries(roles.map(role => [role, { ...visit.sections[role], submitted: false, updatedAt }]))
      : { ...visit.sections, [section]: { data: normalized, submitted: submit, updatedAt } };
    return {
      ...(general ? normalized : getGeneral(visit)), id: visit.id, createdAt: visit.createdAt, updatedAt,
      status: statusOf(sections), sections
    };
  }

  function saveVisit(visit) {
    const next = new Map(visits);
    next.set(visit.id, visit);
    persist(next);
    return { role: activeProfile, visit: structuredClone(visit) };
  }

  async function request(endpoint, { method = 'GET', body } = {}) {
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

  function importRecords(text, commit) {
    requireAdministrator('Only the administrator can import backups.');
    ensureConfig();
    refresh();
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
        merged.set(visit.id, visit);
        report.added++;
      } else if (JSON.stringify(current) === JSON.stringify(visit)) {
        report.unchanged++;
      } else if (current.status !== 'cancelled' && current.createdAt === visit.createdAt && visit.updatedAt > current.updatedAt) {
        merged.set(visit.id, visit);
        report.updated++;
      } else {
        report.skipped++;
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
    get persistent() { return storage !== null; },
    exportBackup,
    previewImport: text => importRecords(text, false),
    importBackup: text => importRecords(text, true)
  });
})();
