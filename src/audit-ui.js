(() => {
  const actionLabels = {
    created: 'Service created',
    edited: 'Details updated',
    'draft-saved': 'Draft saved',
    confirmed: 'Confirmation recorded',
    closed: 'Service closed',
    cancelled: 'Service cancelled',
    rescheduled: 'Visit rescheduled',
    'technician-replaced': 'Assigned technician changed',
    'personnel-changed': 'Visit personnel changed',
    'part-added': 'Part added',
    'part-updated': 'Part updated',
    'part-received': 'Site count recorded',
    'part-removed': 'Part removed',
    migrated: 'Existing service added to history',
    'backup-imported': 'Backup imported',
  };
  const detailActions = new Set(['rescheduled', 'technician-replaced', 'personnel-changed', 'cancelled', 'part-added', 'part-updated', 'part-received', 'part-removed']);
  const metaFields = {
    status: 'Service status',
    submitted: 'Confirmation',
    signedBy: 'Signed by',
    reason: 'Reason',
    role: 'Profile',
    at: 'Time recorded',
    name: 'Part name or number',
    quantity: 'Expected quantity',
    shipped: 'Parts shipped',
    shippedQuantity: 'Total quantity shipped',
    shippedDate: 'Shipment date',
    expectedOn: 'Expected arrival',
    onsite: 'Parts on site',
    onsiteQuantity: 'Total quantity on site',
    onsiteDate: 'Date confirmed on site',
    receiptReported: 'Site count recorded',
  };
  const dateTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' });

  function escape(value) {
    return String(value ?? '').replace(/[&<>"']/g, (symbol) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[symbol]);
  }

  function displayTime(value) {
    const date = new Date(value);
    return value && Number.isFinite(date.valueOf()) ? dateTime.format(date) : 'Time unavailable';
  }

  function readableKey(key) {
    return String(key || '').replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('-', ' ').replace(/^./, (letter) => letter.toUpperCase());
  }

  function changeLabel(path, context, partNames) {
    const [section, key, partKey] = String(path).split('.');
    if (!key) return Object.hasOwn(metaFields, section) ? metaFields[section] : readableKey(section);
    if (section === 'parts') {
      const label = Object.hasOwn(metaFields, partKey) ? metaFields[partKey] : readableKey(partKey);
      return (partNames.get(key) || key) + ' · ' + label;
    }
    const fields = section === 'general' ? context.GENERAL_FIELDS : context.SECTION_FIELDS[section];
    const label = fields?.find((field) => field.key === key)?.label || metaFields[key] || readableKey(key);
    const scope = context.roleNames[section] || (section === 'general' ? '' : readableKey(section));
    return scope ? scope + ' · ' + label : label;
  }

  function changeValue(path, value, context) {
    if (value === null || value === '' || value === undefined) return 'No value';
    if (path.endsWith('.submitted')) return value ? 'Submitted' : 'Pending';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (path === 'status') return context.statusNames[value] || value;
    if (path === 'cancellation.role') return context.roleNames[value] || value;
    if (path.endsWith('.at')) return displayTime(value);
    return Object.hasOwn(context.FIELD_OPTION_LABELS, value) ? context.FIELD_OPTION_LABELS[value] : value;
  }

  function renderChange(change, context, partNames) {
    return '<li><h4>' + escape(changeLabel(change.path, context, partNames)) + '</h4><dl>' +
      '<div><dt>Before</dt><dd>' + escape(changeValue(change.path, change.before, context)) + '</dd></div>' +
      '<div><dt>After</dt><dd>' + escape(changeValue(change.path, change.after, context)) + '</dd></div>' +
      '</dl></li>';
  }

  function renderEntry(entry, context, partNames) {
    const role = context.roleNames[entry.role] || readableKey(entry.role);
    const person = entry.signedBy || 'Name unavailable';
    const date = displayTime(entry.at);
    const changes = Array.isArray(entry.changes) ? entry.changes : [];
    const renames = changes.filter((change) => /^parts\.[^.]+\.name$/.test(change.path));
    for (const change of renames) {
      const id = change.path.split('.')[1];
      const name = change.after || change.before;
      if (name) partNames.set(id, name);
    }
    const partId = changes.find((change) => change.path.startsWith('parts.'))?.path.split('.')[1];
    const part = entry.type.startsWith('part-') && partId ? partNames.get(partId) || partId : '';
    const visible = detailActions.has(entry.type) && changes.length <= 8;
    const label = actionLabels[entry.type] || readableKey(entry.type);
    const rendered = '<li class="audit-entry wf-card"><header class="audit-entry-heading"><div><h3>' +
      escape(label + (part ? ' · ' + part : '')) + '</h3><p>' + escape(person + (role ? ' · ' + role : '')) +
      '</p></div><time datetime="' + escape(entry.at) + '">' + escape(date) + '</time></header>' +
      (entry.reason ? '<p class="audit-reason"><strong>Reason</strong><br>' + escape(entry.reason) + '</p>' : '') +
      (changes.length ? '<details' + (visible ? ' open' : '') + '><summary>' + changes.length + (changes.length === 1 ? ' change' : ' changes') +
        '</summary><ul class="audit-changes">' + changes.map((change) => renderChange(change, context, partNames)).join('') + '</ul></details>' : '') + '</li>';
    for (const change of renames) {
      const id = change.path.split('.')[1];
      if (change.before) partNames.set(id, change.before);
      else partNames.delete(id);
    }
    return rendered;
  }

  function render(visit, context) {
    const entries = Array.isArray(visit.audit) ? visit.audit : [];
    const partNames = new Map((visit.parts || []).map((part) => [part.id, part.name]));
    const hint = visit.sample ? 'History for this sample resets when you reload the app.' : 'Changes are recorded in this browser and included in service backups.';
    const expandable = entries.filter((entry) => entry.changes?.length);
    const allOpen = expandable.every((entry) => detailActions.has(entry.type) && entry.changes.length <= 8);
    const toggle = expandable.length > 1 ? '<button type="button" class="wf-btn wf-btn-outline audit-toggle" data-audit-toggle aria-controls="audit-entries">' +
      (allOpen ? 'Collapse all changes' : 'Expand all changes') + '</button>' : '';
    return '<section class="wf-block audit-history"><div class="wf-block-title audit-history-heading"><div><h2>Service History</h2><p>' + hint + '</p></div>' + toggle + '</div>' +
      (entries.length ? '<ol id="audit-entries" class="audit-timeline">' + entries.slice().reverse().map((entry) => renderEntry(entry, context, partNames)).join('') + '</ol>' :
        '<div class="wf-card audit-empty"><strong>No history yet</strong><p>New changes will appear here.</p></div>') + '</section>';
  }

  function syncToggle(history) {
    const button = history.querySelector('[data-audit-toggle]');
    if (!button) return;
    const label = history.querySelector('details:not([open])') ? 'Expand all changes' : 'Collapse all changes';
    if (button.textContent !== label) button.textContent = label;
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-audit-toggle]');
    if (!button) return;
    const history = button.closest('.audit-history');
    const expand = Boolean(history.querySelector('details:not([open])'));
    for (const item of history.querySelectorAll('details')) item.open = expand;
    syncToggle(history);
  });
  document.addEventListener('toggle', (event) => {
    const history = event.target.closest('.audit-history');
    if (history) syncToggle(history);
  }, true);

  window.FIELD_SERVICE_AUDIT = Object.freeze({ render });
})();
