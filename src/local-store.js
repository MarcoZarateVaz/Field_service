(() => {
  const storageKey = 'field-service.pilot.v1';
  const kind = 'field-service-pilot';
  const roles = ['sidel', 'arol', 'technician'];
  const visitId = /^SV-[A-F0-9]{16}$/;
  const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  let storage = null;
  let schema = null;
  let visits = new Map();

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
      fail(400, 'El formulario contiene campos desconocidos.');
    }
    const result = {};
    for (const field of fields) {
      const value = input[field.key];
      if (field.type === 'checkbox') {
        if (value !== undefined && typeof value !== 'boolean') fail(400, 'Verifica «' + field.label + '».');
        if (required && field.required && !value) fail(400, 'Confirma «' + field.label + '».');
        if (value !== undefined) result[field.key] = value;
        continue;
      }
      if (value !== undefined && typeof value !== 'string') fail(400, 'Verifica «' + field.label + '».');
      const text = value?.trim() || '';
      if (!text) {
        if (required && field.required) fail(400, 'Completa «' + field.label + '».');
        continue;
      }
      const max = field.type === 'textarea' ? 4000 : 400;
      if (text.length > max) fail(400, '«' + field.label + '» supera ' + max + ' caracteres.');
      if ((field.type === 'date' && !validDate(text)) ||
          (field.type === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(text)) ||
          (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) ||
          (field.type === 'select' && !field.options.includes(text))) {
        fail(400, 'Verifica «' + field.label + '».');
      }
      result[field.key] = text;
    }
    if (result.date && result.endDate && result.endDate < result.date) {
      fail(400, 'La fecha de fin debe ser igual o posterior al inicio.');
    }
    return result;
  }

  function getGeneral(visit) {
    return Object.fromEntries(schema.GENERAL_FIELDS
      .filter(field => Object.hasOwn(visit, field.key))
      .map(field => [field.key, visit[field.key]]));
  }

  function statusOf(sections) {
    if (sections.technician.submitted) return 'closed';
    return sections.sidel.submitted && sections.arol.submitted ? 'ready' : 'pending';
  }

  function validateVisit(visit) {
    const metadata = ['id', 'createdAt', 'updatedAt', 'status', 'sections'];
    const fields = schema.GENERAL_FIELDS.map(field => field.key);
    if (!knownKeys(visit, [...metadata, ...fields]) ||
        typeof visit.id !== 'string' || !visitId.test(visit.id) ||
        !validTimestamp(visit.createdAt) || !validTimestamp(visit.updatedAt) ||
        visit.updatedAt < visit.createdAt || !knownKeys(visit.sections, roles)) {
      fail(400, 'La ficha tiene un identificador, fecha o estructura inválidos.');
    }
    const general = normalize(getGeneral(visit), schema.GENERAL_FIELDS, true);
    const sections = {};
    for (const role of roles) {
      const item = visit.sections[role];
      if (!knownKeys(item, ['data', 'submitted', 'updatedAt']) ||
          typeof item.submitted !== 'boolean' ||
          (item.updatedAt === null ? item.submitted :
            (!validTimestamp(item.updatedAt) || item.updatedAt < visit.createdAt || item.updatedAt > visit.updatedAt))) {
        fail(400, 'La sección ' + role + ' contiene datos inválidos.');
      }
      sections[role] = {
        data: normalize(item.data, schema.SECTION_FIELDS[role], item.submitted),
        submitted: item.submitted,
        updatedAt: item.updatedAt
      };
    }
    if (sections.technician.submitted && !(sections.sidel.submitted && sections.arol.submitted)) {
      fail(400, 'La visita se cerró antes de confirmar Sidel y Arol.');
    }
    return {
      ...general, id: visit.id, createdAt: visit.createdAt, updatedAt: visit.updatedAt,
      status: statusOf(sections), sections
    };
  }

  function decodeBackup(text) {
    if (typeof text !== 'string' || text.length > 16_000_000) fail(400, 'La copia supera el tamaño admitido.');
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      fail(400, 'El archivo no contiene JSON válido.');
    }
    if (!knownKeys(data, ['format', 'version', 'exportedAt', 'visits']) ||
        data.format !== kind || data.version !== 1 || !Array.isArray(data.visits)) {
      fail(400, 'Selecciona una copia de Field Service guardada en JSON.');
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
    if (!schema) fail(500, 'El formulario del piloto no está disponible.');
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
      sections: Object.fromEntries(roles.map(role => [role, { data: {}, submitted: false, updatedAt: null }]))
    };
  }

  function updateVisit(visit, { section, data, submit = false, expectedUpdatedAt } = {}) {
    const general = section === 'general';
    if ((!general && !roles.includes(section)) || typeof submit !== 'boolean') {
      fail(400, 'Selecciona una sección válida del servicio.');
    }
    if (visit.status === 'closed') fail(409, 'El servicio ya está cerrado.');
    const currentAt = general ? visit.updatedAt : visit.sections[section].updatedAt;
    if (expectedUpdatedAt !== undefined && expectedUpdatedAt !== currentAt) {
      fail(409, 'La sección cambió. Reabre el formulario antes de guardar.');
    }
    const normalized = normalize(data, general ? schema.GENERAL_FIELDS : schema.SECTION_FIELDS[section], general || submit);
    if (general && JSON.stringify(normalized) === JSON.stringify(getGeneral(visit))) return visit;
    if (section === 'technician' && submit && visit.status !== 'ready') {
      fail(409, 'Sidel y Arol deben confirmar sus formularios antes del cierre.');
    }
    const updatedAt = new Date(Math.max(Date.now(), +new Date(visit.updatedAt) + 1)).toISOString();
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
    return { role: 'coordinator', visit: structuredClone(visit) };
  }

  async function request(endpoint, { method = 'GET', body } = {}) {
    ensureConfig();
    refresh();
    if (endpoint === '/visits') {
      if (method === 'GET') {
        const sorted = [...visits.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return { visits: structuredClone(sorted) };
      }
      if (method === 'POST') return saveVisit(newVisit(body));
    }
    const match = /^\/visits\/(SV-[A-F0-9]{16})$/.exec(endpoint);
    const visit = match && visits.get(match[1]);
    if (!visit) fail(404, 'No encontramos esta visita en el piloto.');
    if (method === 'GET') return { role: 'coordinator', visit: structuredClone(visit) };
    if (method === 'PATCH' && isObject(body)) return saveVisit(updateVisit(visit, body));
    fail(405, 'Esta operación no se puede realizar en el piloto.');
  }

  function exportBackup() {
    ensureConfig();
    refresh();
    return encodeBackup(visits, 2);
  }

  function importRecords(text, commit) {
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
        if (counts.get(visit.id) > 1) fail(400, 'El identificador aparece más de una vez.');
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
      } else if (current.createdAt === visit.createdAt && visit.updatedAt > current.updatedAt) {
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
    get persistent() { return storage !== null; },
    exportBackup,
    previewImport: text => importRecords(text, false),
    importBackup: text => importRecords(text, true)
  });
})();
