import { FIELD_OPTION_LABELS, GENERAL_FIELDS, SECTION_FIELDS } from './form-schema.mjs';

const ROLE_NAMES = { administrator: 'Administrator', sidel: 'Sidel', arol: 'Arol', customer: 'Customer', technician: 'Technician' };
const CONFIRMATIONS = ['sidel', 'arol', 'customer'];
const SECTIONS = [...CONFIRMATIONS, 'technician'];
const CLOSE_BLOCKED = 'Sidel, Arol, and the customer must confirm before you can close the service.';
const HISTORICAL_CONFIRMATION = 'This service closed before customer confirmation was part of the workflow.';
const SCHEDULE_FIELDS = ['date', 'endDate', 'time', 'timeZone'];
const PERSONNEL_FIELDS = { sidel: ['siteLeadName'], arol: ['assignedTechnician', 'leadFse'] };
const RECORD_TABS = { parts: 'Parts Tracker', history: 'Service History' };
const roleList = new Intl.ListFormat('en-US', { type: 'conjunction' });
const STATUS = { pending: 'Pending Confirmation', ready: 'Ready for Visit', closed: 'Closed', cancelled: 'Cancelled' };
const DASHBOARD_LABELS = { home: 'Overview', services: 'Services', samples: 'Sample Services' };
const pilot = window.FIELD_SERVICE_PILOT;
pilot.configure({ GENERAL_FIELDS, SECTION_FIELDS });
const $ = (selector) => document.querySelector(selector);
const state = {
  samples: new Map((window.FIELD_SERVICE_DEMO || []).map((visit) => [visit.id, { ...visit, sample: true }])),
  visits: new Map(),
  current: null,
  backupText: null,
  auditSigners: new Map(),
  routeVersion: 0,
  filter: 'all',
  search: '',
};

const ICONS = {
  eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  stack: '<path d="m12 2 10 6-10 6L2 8l10-6Zm10 10-10 6-10-6m20 4-10 6-10-6"/>',
  clipboard: '<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6m-6 4h6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M5 17v3h14v-3"/>',
  printer: '<path d="M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6zm12-3h.01"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  warning: '<path d="M12 8v5m0 3h.01M10.3 4.5 2.9 17.3A1.8 1.8 0 0 0 4.5 20h15a1.8 1.8 0 0 0 1.6-2.7L13.7 4.5a2 2 0 0 0-3.4 0Z"/>',
};

function icon(name, size = 19) {
  return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function optionLabel(value) {
  return Object.hasOwn(FIELD_OPTION_LABELS, value) ? FIELD_OPTION_LABELS[value] : value;
}

function sectionOf(visit, section) {
  return visit.sections?.[section] || { data: {}, submitted: false, updatedAt: null };
}

function assignedTechnician(visit) {
  return sectionOf(visit, 'arol').data?.assignedTechnician || '';
}

function isHistoricalClose(visit) {
  return sectionOf(visit, 'technician').submitted && !Object.hasOwn(visit.sections || {}, 'customer');
}

function statusOf(visit) {
  if (visit.cancellation) return 'cancelled';
  if (isHistoricalClose(visit)) return 'closed';
  if (!CONFIRMATIONS.every((section) => sectionOf(visit, section).submitted)) return 'pending';
  return sectionOf(visit, 'technician').submitted ? 'closed' : 'ready';
}

function isAdministrator() {
  return pilot.profile === 'administrator';
}

function canCreateVisit() {
  return pilot.profile === 'sidel';
}

function canEditVisit(visit, section) {
  const status = statusOf(visit);
  return (status === 'pending' || status === 'ready') && pilot.canEdit(section);
}

function updateProfileControls() {
  const select = $('#profile-select');
  if (select) select.value = pilot.profile;
  document.querySelectorAll('[data-action="new"]').forEach((control) => {
    control.hidden = !canCreateVisit();
  });
  document.querySelectorAll('[data-action="backup"]').forEach((control) => {
    control.hidden = !isAdministrator();
  });
}

function dateLabel(value, short = false) {
  if (!value) return 'Not scheduled';
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  if (Number.isNaN(date.valueOf())) return 'Not scheduled';
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: short ? 'short' : 'long', year: 'numeric' }).format(date);
}

function completeDate(visit) {
  const day = dateLabel(visit.date);
  const range = visit.endDate && visit.endDate !== visit.date ? ' to ' + dateLabel(visit.endDate) : '';
  const time = visit.time ? ', ' + visit.time + ' h' : '';
  const zone = visit.timeZone ? ' (' + visit.timeZone + ')' : '';
  return day + range + time + zone;
}

function statusBadge(visit) {
  const status = statusOf(visit);
  return '<span class="status-badge status-' + status + '"><span aria-hidden="true"></span>' + STATUS[status] + '</span>';
}

function showToast(message) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 4500);
}

function updateStorageStatus() {
  const status = $('#pilot-storage-status');
  if (status) status.textContent = pilot.persistent ? 'On this device' : 'Temporary storage';
  const notice = $('#pilot-storage-notice');
  if (notice) {
    notice.hidden = pilot.persistent;
    if (pilot.storageIssue) notice.textContent = pilot.storageIssue + ' New changes will last only in this tab. Export them with Backups before closing it.';
  }
}

function dashboardItems() {
  const showSamples = parseRoute().page === 'samples' || !state.visits.size;
  return [...(showSamples ? state.samples : state.visits).values()];
}

function syncNotifications() {
  window.FIELD_SERVICE_NOTIFICATIONS?.sync({
    profile: pilot.profile,
    visits: [...state.visits.values()],
    samples: [...state.samples.values()],
  });
}

function normalize(value) {
  return String(value ?? '').toLocaleLowerCase('en-US').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function renderDashboard() {
  const list = $('#service-list');
  if (!list) return;
  const samplePage = parseRoute().page === 'samples';
  $('#sample-highlights').hidden = !samplePage;
  const browse = $('#sample-browser-link');
  browse.href = samplePage ? '#home' : '#samples';
  browse.textContent = samplePage ? 'Back to overview' : 'View all ' + state.samples.size + ' samples';
  $('#dashboard-title').textContent = samplePage ? 'Sample Services' : 'Service Dashboard';
  $('.hero-description').textContent = samplePage
    ? 'Explore 20 fictional services. Switch profiles to try each step. Practice changes reset when you reload.'
    : 'Prepare each visit with Sidel, Arol, and the customer. Review the service brief before heading to the plant.';
  $('#services-title').textContent = samplePage ? 'Sample service list' : 'Services';
  const visits = dashboardItems();
  const query = normalize(state.search.trim());
  const filtered = visits.filter((visit) =>
    (state.filter === 'all' || statusOf(visit) === state.filter) &&
    (!query || normalize([visit.id, visit.title, visit.plant, visit.city, visit.client, assignedTechnician(visit)].join(' ')).includes(query))
  );
  const counts = { all: visits.length, pending: 0, ready: 0, closed: 0, cancelled: 0 };
  for (const visit of visits) counts[statusOf(visit)] += 1;
  document.querySelectorAll('[data-count]').forEach((element) => { element.textContent = counts[element.dataset.count] ?? 0; });
  document.querySelectorAll('[data-filter]').forEach((element) => {
    if (element.tagName !== 'BUTTON') return;
    element.setAttribute('aria-pressed', String(element.dataset.filter === state.filter));
  });
  const filter = $('#status-filter');
  if (filter?.tagName === 'SELECT') filter.value = state.filter;
  const demoLabel = $('#demo-label');
  if (demoLabel) demoLabel.hidden = !filtered.some((visit) => visit.sample);
  const count = $('#service-count');
  if (count) count.textContent = filtered.length === 1 ? '1 service' : filtered.length + ' services';
  list.innerHTML = filtered.map(renderRow).join('') || '<tr><td colspan="6"><div class="wf-empty">' +
    icon('clipboard', 26) + '<strong>No matching services</strong><span>Try another search or change the filter.</span><button type="button" class="wf-btn wf-btn-outline" data-action="clear-filters">Clear filters</button></div></td></tr>';
}

function renderRow(visit) {
  const id = escapeHtml(visit.id);
  const title = escapeHtml(visit.title);
  const dots = CONFIRMATIONS.map((role) => {
    const submitted = sectionOf(visit, role).submitted;
    const untracked = role === 'customer' && isHistoricalClose(visit);
    const label = ROLE_NAMES[role] + (untracked ? ' confirmation not tracked for this historical service' : submitted ? ' confirmed' : ' pending');
    const color = untracked ? 'is-untracked' : submitted ? 'is-complete' : 'is-pending';
    return '<span class="role-dot ' + color + '" title="' + label + '" role="img" aria-label="' + label + '">' + ROLE_NAMES[role][0] + '</span>';
  }).join('');
  return '<tr><td><span class="row-id">' + id + (visit.sample ? ' · Sample' : '') + '</span><button type="button" class="service-title" data-action="open" data-id="' + id + '">' + title + '</button></td>' +
    '<td><span class="row-primary">' + escapeHtml(visit.plant || visit.client) + '</span><span class="row-secondary">' + escapeHtml(visit.city || visit.client) + '</span></td>' +
    '<td class="row-date">' + escapeHtml(dateLabel(visit.date, true)) + '</td><td><div class="role-dots" role="group" aria-label="Confirmations">' + dots + '</div></td>' +
    '<td>' + statusBadge(visit) + '</td><td><button type="button" class="row-open" data-action="open" data-id="' + id + '" aria-label="Open ' + title + '">' + icon('eye', 17) + '</button></td></tr>';
}

async function loadDashboard() {
  try {
    const { visits } = await pilot.request('/visits');
    state.visits = new Map(visits.map((visit) => [visit.id, visit]));
    renderDashboard();
    syncNotifications();
  } catch (error) {
    showToast(error.message);
  } finally {
    updateStorageStatus();
  }
}

function parseRoute() {
  const [base, query] = location.hash.slice(1).split('?');
  const [page, id] = base.split('/');
  const rawSection = new URLSearchParams(query).get('section');
  const section = ['summary', 'general', ...SECTIONS, ...Object.keys(RECORD_TABS)].includes(rawSection) ? rawSection : null;
  try {
    return { page: page || 'home', id: id && decodeURIComponent(id), section };
  } catch {
    return { page: 'invalid' };
  }
}

function visitHref(id, section) {
  return '#visit/' + encodeURIComponent(id) + (section ? '?section=' + encodeURIComponent(section) : '');
}

function navigate(hash) {
  if (location.hash === hash || (!location.hash && hash === '#home')) return showRoute();
  location.hash = hash;
}

function inDashboard(page) {
  return Object.hasOwn(DASHBOARD_LABELS, page);
}

function switchPage(page, label) {
  $('#dashboard').hidden = !inDashboard(page);
  $('#detail').hidden = inDashboard(page);
  const labelElement = $('#current-view');
  if (labelElement) labelElement.textContent = label;
  document.querySelectorAll('.nav-item[data-action]').forEach((element) => {
    const active = element.dataset.action === page;
    if (active) element.setAttribute('aria-current', 'page');
    else element.removeAttribute('aria-current');
  });
}

function detailMessage(message) {
  $('#detail').innerHTML = '<section class="wf-error">' + icon('warning', 32) + '<h1>' + escapeHtml(message) +
    '</h1><div class="wf-actions"><button type="button" class="wf-btn wf-btn-outline" data-action="services">View services</button></div></section>';
}

async function showRoute() {
  const route = parseRoute();
  const version = ++state.routeVersion;
  state.current = null;
  if (inDashboard(route.page)) {
    if (route.page === 'samples') {
      state.search = '';
      state.filter = 'all';
      $('#service-search').value = '';
    }
    switchPage(route.page, DASHBOARD_LABELS[route.page]);
    renderDashboard();
    if (route.page === 'services') requestAnimationFrame(() => $('#services')?.scrollIntoView({ block: 'start' }));
    else window.scrollTo({ top: 0 });
    return;
  }
  window.scrollTo({ top: 0 });
  if (route.page === 'new') {
    switchPage('new', 'New Service');
    if (canCreateVisit()) renderCreate();
    else detailMessage('Switch to Sidel to create a service.');
    return;
  }
  if (route.page === 'guide') {
    switchPage('guide', 'Preparation Guide');
    renderGuide();
    return;
  }
  switchPage('visit', RECORD_TABS[route.section] || 'Service Brief');
  if (route.page !== 'visit' || !route.id) {
    detailMessage('Open a service from the dashboard.');
    return;
  }
  try {
    const visit = state.samples.get(route.id) || (await pilot.request('/visits/' + encodeURIComponent(route.id))).visit;
    if (version !== state.routeVersion) return;
    state.current = { route, visit };
    if (!visit.sample) state.visits.set(visit.id, visit);
    renderCurrent();
  } catch (error) {
    if (version === state.routeVersion) detailMessage(error.message);
  }
}

function renderCreate() {
  $('#detail').innerHTML = '<div class="wf-page"><button type="button" class="wf-back" data-action="services">Back to services</button>' +
    '<header class="wf-page-title"><div class="wf-eyebrow">Sidel</div><h1>New Service</h1><p>Enter the reason for the visit, the plant, and the schedule. Then open the Sidel Form to confirm your part.</p></header>' +
    '<form class="wf-form" data-form="create" novalidate>' + groupFields(GENERAL_FIELDS, {}) + auditFields() + '<p class="wf-form-error" role="alert" hidden></p>' +
    '<div class="wf-actions"><button type="button" class="wf-btn wf-btn-outline" data-action="services">Cancel</button><button type="submit" class="wf-btn wf-btn-primary" value="create">Create service</button></div></form></div>';
}

function renderGuide() {
  $('#detail').innerHTML = '<div class="wf-page"><button type="button" class="wf-back" data-action="home">Back to overview</button>' +
    '<header class="wf-page-title"><h1>Preparation Guide</h1><p>Use the Profile menu to try each role in this browser. All profiles can read the service brief.</p></header><div class="wf-guide">' +
    guideCard('calendar', 'Sidel · Open the service', 'Enter the plant, schedule, and reason for the visit. Complete the Sidel Form. Add parts and record their shipments in Parts Tracker.') +
    guideCard('clipboard', 'Arol · Confirm the technical plan', 'Assign the field technician, identify the line and capper, and confirm the work and field support. Review shipment and receipt details in Parts Tracker.') +
    guideCard('pin', 'Customer · Confirm plant access', 'Confirm the on-site contact, entry instructions, production or access window, and plant restrictions. Record parts confirmed on site in Parts Tracker.') +
    guideCard('check', 'Technician · Prepare and close the visit', 'The Arol field technician reviews the brief and saves the pre-visit checklist. Once Sidel, Arol, and the customer confirm, the technician can submit the visit report and close the service.') +
    guideCard('download', 'Administrator · Review and back up services', 'Review the brief, participant forms, parts, and Service History. Export a JSON backup when you need to transfer the records to another browser.') +
    guideCard('clipboard', 'Service History · Record who made each change', 'Enter your name when you save. Include a reason when rescheduling, changing assigned personnel, changing parts, or cancelling. Service History shows who made each recorded change and when.') +
    '</div><div class="wf-actions"><a class="wf-btn wf-btn-outline wf-link-btn" href="#samples">Browse sample services</a></div>' +
    guideCard('stack', 'For your IT team', 'This pilot stores service history and parts in this browser and its backups. Coordinating across devices requires shared storage and company sign-in.') + '</div>';
}

function guideCard(symbol, title, copy) {
  return '<article class="wf-card wf-guide-card"><span class="wf-icon-block">' + icon(symbol) + '</span><div><h2>' + title + '</h2><p>' + copy + '</p></div></article>';
}

function cancellationNotice(visit) {
  const cancellation = visit.cancellation;
  if (!cancellation) return '';
  const signer = escapeHtml(cancellation.signedBy);
  const role = escapeHtml(ROLE_NAMES[cancellation.role] || cancellation.role);
  const when = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short', hourCycle: 'h23' }).format(new Date(cancellation.at));
  return '<div class="wf-notice wf-cancellation">' + icon('warning') + '<div><strong>Service cancelled</strong><p>Signed by ' +
    signer + ' (' + role + ') on ' + escapeHtml(when) + '.</p><p>' + escapeHtml(cancellation.reason) + '</p></div></div>';
}

function renderCurrent() {
  const current = state.current;
  const { visit, route } = current;
  const section = route.section || 'summary';
  const label = visit.sample ? 'Sample visit' : 'Local visit';
  const back = visit.sample ? 'samples' : 'services';
  const download = '<button type="button" class="wf-btn wf-btn-outline" data-action="download-pdf">' + icon('download', 16) + ' Download PDF</button>';
  const print = section === 'summary' ? '<button type="button" class="wf-btn wf-btn-outline wf-print" data-action="print">' + icon('printer', 16) + ' Print service brief</button>' : '';
  const cancellation = pilot.canCancel(visit) ? '<button type="button" class="wf-btn wf-btn-outline wf-btn-danger" data-action="cancel-visit">Cancel service</button>' : '';
  const tabs = [['summary', 'Service Brief'], ['general', 'General Details'], ['sidel', 'Sidel Form'], ['arol', 'Arol Form'], ['customer', 'Customer Form'], ['technician', 'Technician Report'], ...Object.entries(RECORD_TABS)];
  const context = { GENERAL_FIELDS, SECTION_FIELDS, FIELD_OPTION_LABELS, roleNames: ROLE_NAMES, statusNames: STATUS };
  const content = section === 'summary' ? renderSummary(current) :
    section === 'parts' ? window.FIELD_SERVICE_PARTS.render(visit, pilot.profile) :
    section === 'history' ? window.FIELD_SERVICE_AUDIT.render(visit, context) : renderSection(current, section);
  $('#detail').innerHTML = '<div class="wf-page"><button type="button" class="wf-back" data-action="' + back + '">Back to ' + back + '</button>' +
    '<header class="wf-page-title wf-visit-title"><div><div class="wf-eyebrow">' + escapeHtml(visit.id) + ' <span>·</span> ' + label + '</div><h1>' + escapeHtml(visit.title) +
    '</h1><p>' + escapeHtml([visit.client, visit.plant, visit.city].filter(Boolean).join(' · ')) + '</p></div><div class="wf-actions">' + statusBadge(visit) + download + print + cancellation + '</div></header>' +
    (visit.sample ? '<div class="wf-notice wf-sample-note">' + icon('clipboard') + '<span>Use this sample to practice. Sample edits reset when you close or reload the app.</span></div>' : '') +
    cancellationNotice(visit) +
    '<nav class="wf-tabs" aria-label="Service brief sections">' + tabs.map(([key, title]) => '<a href="' + visitHref(visit.id, key) + '"' +
      (section === key ? ' aria-current="page"' : '') + '>' + title + '</a>').join('') + '</nav>' +
    content + '</div>';
  const tabList = $('#detail .wf-tabs');
  const activeTab = tabList.querySelector('[aria-current="page"]');
  const overflow = activeTab.getBoundingClientRect().right - tabList.getBoundingClientRect().right;
  if (overflow > 0) tabList.scrollLeft += Math.ceil(overflow);
}

function workflowCard(current, section) {
  const { visit } = current;
  const info = sectionOf(visit, section);
  const names = { ...ROLE_NAMES, technician: 'Technician Report' };
  const descriptions = { sidel: 'Schedule, safety induction, and coordination', arol: 'Equipment, planned work, and spare parts', customer: 'Plant contact, access, and production window', technician: 'Pre-visit checklist and service closeout' };
  const filled = SECTION_FIELDS[section].filter((field) => field.required && info.data?.[field.key]).length;
  const required = SECTION_FIELDS[section].filter((field) => field.required).length;
  const roleSymbol = section === 'technician' ? icon('clipboard', 18) : names[section][0];
  const action = canEditVisit(visit, section) ? (info.submitted ? 'Review' : 'Complete') : 'View';
  const untracked = section === 'customer' && isHistoricalClose(visit);
  return '<article class="wf-card wf-stage"><div class="wf-stage-top"><span class="wf-stage-avatar wf-stage-' + section + '">' + roleSymbol + '</span><div><h3>' + names[section] + '</h3><p>' + descriptions[section] + '</p></div></div>' +
    '<div class="wf-stage-bottom"><span class="wf-stage-status' + (info.submitted ? ' is-confirmed' : '') + '">' +
    (untracked ? 'Historical service' : info.submitted ? icon('check', 15) + ' ' + (section === 'technician' ? 'Closed' : 'Confirmed') : filled ? 'Draft · ' + filled + ' of ' + required : 'Not started') + '</span>' +
    '<a href="' + visitHref(visit.id, section) + '" class="wf-stage-link">' + action + '<span class="wf-visually-hidden"> ' + names[section] + '</span></a></div></article>';
}

function fact(label, value, html = false) {
  if (!value) return '';
  return '<div><dt>' + label + '</dt><dd>' + (html ? value : escapeHtml(value)) + '</dd></div>';
}

function groupFact(label, value, symbol) {
  return '<div class="wf-key-fact"><span class="wf-icon-block">' + icon(symbol) + '</span><div><dt>' + label + '</dt><dd>' + (value || 'To be confirmed') + '</dd></div></div>';
}

function phoneContact(name, company, phone) {
  if (!name && !phone) return '';
  const tel = phone && String(phone).replace(/[^+\d]/g, '');
  return [escapeHtml(name), escapeHtml(company), tel ? '<a href="tel:' + tel + '">' + escapeHtml(phone) + '</a>' : escapeHtml(phone)].filter(Boolean).join(' · ');
}

function confirmedStamp(section, technician = false) {
  if (!section.submitted) return '';
  return (technician ? 'Visit closed' : 'Confirmed by ' + (section.data?.confirmedBy || 'the designated contact')) + (section.updatedAt ? ' on ' + dateLabel(section.updatedAt) : '');
}

function dataCard(symbol, title, facts, fallback) {
  return '<article class="wf-card wf-data"><header><span class="wf-icon-block">' + icon(symbol) + '</span><h3>' + title + '</h3></header>' +
    (facts ? '<dl class="wf-facts">' + facts + '</dl>' : '<p class="wf-muted">' + fallback + '</p>') + '</article>';
}

function renderSummary(current) {
  const { visit } = current;
  const sidel = sectionOf(visit, 'sidel');
  const arol = sectionOf(visit, 'arol');
  const customer = sectionOf(visit, 'customer');
  const tech = sectionOf(visit, 'technician');
  const s = sidel.data || {};
  const a = arol.data || {};
  const c = customer.data || {};
  const t = tech.data || {};
  const pending = CONFIRMATIONS.filter((role) => !sectionOf(visit, role).submitted)
    .map((role) => role === 'customer' ? 'the customer' : ROLE_NAMES[role]);
  const status = statusOf(visit);
  const readiness = status === 'cancelled' ? 'This visit was cancelled. The service brief shows the information recorded before cancellation.' :
    status === 'closed' ? 'The technician closed this service.' :
    pending.length ? 'Awaiting confirmation from ' + roleList.format(pending) + '.' :
    'Sidel, Arol, and the customer have confirmed. Review the brief before heading to the plant.';
  const address = s.address || visit.address;
  const mapLink = address ? '<a class="wf-map" href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent([address, visit.city].filter(Boolean).join(', ')) + '" target="_blank" rel="noopener noreferrer">Open map</a>' : '';
  const ppe = SECTION_FIELDS.sidel.filter((field) => field.type === 'checkbox' && s[field.key]).map((field) => field.label).join(', ');
  const checklist = SECTION_FIELDS.technician.filter((field) => field.type === 'checkbox');
  return '<section class="wf-block"><div class="wf-block-title"><div><h2>Visit Readiness</h2><p>' + readiness + '</p></div></div><div class="wf-stage-grid">' +
    SECTIONS.map((name) => workflowCard(current, name)).join('') + '</div></section>' +
    '<div class="wf-actions">' + Object.entries(RECORD_TABS).map(([key, label]) => '<a class="wf-btn wf-btn-outline wf-link-btn" href="' + visitHref(visit.id, key) + '">' + label + '</a>').join('') + '</div>' +
    '<section class="wf-block"><div class="wf-block-title"><div><h2>Visit Details</h2><p>Review the reason for the visit, the schedule, the contacts, and the equipment before heading to the plant.</p></div></div>' +
    '<article class="wf-card wf-overview"><dl class="wf-key-facts">' +
    groupFact('Schedule', escapeHtml(completeDate(visit)), 'calendar') +
    groupFact('Location', (address ? escapeHtml(address) + ' ' + mapLink : escapeHtml([visit.plant, visit.city].filter(Boolean).join(' · '))), 'pin') +
    groupFact('Assigned technician', escapeHtml(assignedTechnician(visit)), 'clipboard') + '</dl><div class="wf-scope"><h3>Reason for visit and initial scope</h3><p>' + escapeHtml(visit.scope || 'To be determined.') + '</p></div></article>' +
    '<div class="wf-data-grid">' +
    dataCard('pin', 'Sidel Details',
      fact('Intervention type', optionLabel(s.intervention)) + fact('IPM', phoneContact(s.ipmName, s.ipmCompany, s.ipmPhone), true) +
      fact('On-site lead', phoneContact(s.siteLeadName, s.siteLeadCompany, s.siteLeadPhone), true) +
      fact('Customer contact provided by Sidel', phoneContact(s.clientContact, '', s.clientPhone), true) + fact('Sidel personnel', s.sidelTeam) +
      fact('Personal protective equipment', ppe || (sidel.submitted ? 'Check the requirements with the plant contact' : '')) +
      fact('Safety orientation', s.trainingDate ? dateLabel(s.trainingDate) + (s.trainingTime ? ', ' + s.trainingTime + ' h' : '') : s.trainingTime) +
      fact('Site access and notes', s.siteNotes) + fact('Confirmation', confirmedStamp(sidel)), 'The Sidel form is still incomplete.') +
    dataCard('stack', 'Arol Details',
      fact('Line number', a.lineNumber) + fact('Capper serial number', a.machineSerial) + fact('Lead FSE', a.leadFse) +
      fact('Arol personnel', a.assignedTeam) + fact('Planned work', a.workScope) + fact('Symptoms and history', a.symptoms) +
      fact('Spare parts and tools', a.partsAndTools) + fact('Technical notes', a.arolNotes) + fact('Confirmation', confirmedStamp(arol)), 'The Arol form is still incomplete.') +
    dataCard('pin', 'Customer Details',
      fact('On-site contact', phoneContact(c.siteContact, '', c.siteContactPhone), true) +
      fact('Site access instructions', c.accessInstructions) + fact('Production or access window', c.productionWindow) +
      fact('Plant requirements and restrictions', c.siteRequirements) + fact('Confirmation', confirmedStamp(customer)),
      isHistoricalClose(visit) ? HISTORICAL_CONFIRMATION : 'The customer form is still incomplete.') +
    '</div></section><section class="wf-block"><div class="wf-block-title"><div><h2>Field Technician</h2></div></div><div class="wf-data-grid"><article class="wf-card wf-data"><header><span class="wf-icon-block">' +
    icon('check') + '</span><h3>Pre-Visit Checklist</h3></header><ul class="wf-checklist">' + checklist.map((field) => '<li><span class="wf-check-item' +
      (t[field.key] ? ' is-complete' : '') + '" aria-label="' + (t[field.key] ? 'Complete' : 'Pending') + '">' + (t[field.key] ? icon('check', 13) : '') + '</span>' + field.label + '</li>').join('') +
    '</ul></article>' + dataCard('clipboard', 'Visit Report', fact('Outcome', optionLabel(t.outcome)) + fact('Work performed and findings', t.summary) + fact('Follow-up', t.followUp) +
      fact('Status', confirmedStamp(tech, true)), 'The technician has not submitted a visit report yet.') + '</div></section>';
}

function renderSection(current, section) {
  const { visit } = current;
  if (section === 'customer' && isHistoricalClose(visit)) {
    return '<section class="wf-block wf-section-form"><div class="wf-block-title"><div><h2>Customer Form</h2><p>' +
      HISTORICAL_CONFIRMATION + '</p></div></div></section>';
  }
  const general = section === 'general';
  const fields = general ? GENERAL_FIELDS : SECTION_FIELDS[section];
  const info = general ? { data: visit, updatedAt: visit.updatedAt } : sectionOf(visit, section);
  const values = { ...info.data };
  if (section === 'sidel' && !values.address) values.address = visit.address || '';
  const title = general ? 'General Details' : section === 'technician' ? 'Technician Report' : ROLE_NAMES[section] + ' Form';
  const status = statusOf(visit);
  const editable = canEditVisit(visit, section);
  const owner = general ? ROLE_NAMES.sidel : ROLE_NAMES[section];
  const parts = ['sidel', 'arol', 'customer'].includes(section)
    ? '<div class="wf-actions"><a class="wf-btn wf-btn-outline wf-link-btn" href="' + visitHref(visit.id, 'parts') + '">Open Parts Tracker</a></div>' : '';
  const message = status === 'cancelled' ? 'This service was cancelled. The recorded details are read-only.' :
    status === 'closed' ? 'This service is closed. The recorded details are read-only.' :
    !editable ? 'Read-only in this profile. Switch to ' + owner + ' to edit this section.' :
    general ? 'Update the reason for the visit, the plant, or the schedule.' :
    section === 'technician' ? 'Save your checklist before heading to the plant and record the outcome after the visit.' :
    'Complete the required fields before confirming the service.';
  const cannotClose = section === 'technician' && statusOf(visit) === 'pending';
  const reconsider = general && CONFIRMATIONS.some((role) => sectionOf(visit, role).submitted);
  const heading = '<section class="wf-block wf-section-form"><div class="wf-block-title"><div><h2>' + title + '</h2><p>' + message + '</p></div></div>' +
    (info.submitted ? '<div class="wf-notice is-positive">' + icon('check') + '<span>' + escapeHtml(confirmedStamp(info, section === 'technician')) + '.</span></div>' : '') + parts;
  if (!editable) return heading + '<div class="wf-form">' + groupFields(fields, info.data, true) + '</div></section>';
  return heading +
    (reconsider ? '<div class="wf-notice">' + icon('warning') + '<span>Schedule changes preserve existing confirmations. Updating other general details asks Sidel, Arol, and the customer to confirm again.</span></div>' : '') +
    '<form class="wf-form" data-form="section" data-section="' + section + '" novalidate>' + groupFields(fields, values) +
    auditFields() +
    (cannotClose ? '<div class="wf-notice">' + icon('warning') + '<span>' + CLOSE_BLOCKED + ' You can save the report as a draft.</span></div>' : '') +
    '<p class="wf-form-error" role="alert" hidden></p><div class="wf-actions">' +
    (general ? '' : '<button type="submit" class="wf-btn wf-btn-outline" value="draft" ' + (info.submitted ? 'hidden' : '') + '>Save draft</button>') +
    '<button type="submit" class="wf-btn wf-btn-primary" value="confirm"' + (cannotClose ? ' disabled' : '') + '>' +
    (general ? 'Save changes' : section === 'technician' ? (info.submitted ? 'Update report' : 'Close service') : (info.submitted ? 'Update confirmation' : 'Confirm ' + ROLE_NAMES[section] + ' Form')) +
    '</button></div></form></section>';
}

function groupFields(fields, data, disabled = false) {
  const groups = Object.groupBy ? Object.groupBy(fields, (field) => field.group) : fields.reduce((result, field) => {
    (result[field.group] ||= []).push(field);
    return result;
  }, {});
  return Object.entries(groups).map(([group, definitions]) => '<fieldset class="wf-fieldset"' + (disabled ? ' disabled' : '') + '><legend>' + group + '</legend>' +
    '<div class="wf-field-grid">' + definitions.map((field) => renderField(field, data[field.key])).join('') + '</div></fieldset>').join('');
}

function renderField(field, value) {
  if (field.type === 'time') return renderTimeField(field, value);
  const escaped = escapeHtml(value);
  const fieldId = 'field-' + field.key;
  const hint = field.placeholder ? ' placeholder="' + escapeHtml(field.placeholder) + '"' : '';
  const required = field.required ? ' data-required="true" aria-required="true"' : '';
  const attr = ' id="' + fieldId + '" name="' + field.key + '"' + required;
  if (field.type === 'checkbox') {
    return '<label class="wf-checkbox"><input type="checkbox"' + attr + (value ? ' checked' : '') + '><span>' + field.label + '</span></label>';
  }
  let input;
  if (field.type === 'textarea') {
    input = '<textarea rows="3" maxlength="4000"' + attr + hint + '>' + escaped + '</textarea>';
  } else if (field.type === 'select') {
    input = '<select' + attr + '><option value="">Select an option</option>' + field.options.map((option) =>
      '<option value="' + escapeHtml(option) + '"' + (option === value ? ' selected' : '') + '>' + escapeHtml(optionLabel(option)) + '</option>').join('') + '</select>';
  } else {
    input = '<input type="' + (field.type || 'text') + '"' + attr + ' value="' + escaped + '"' + hint + ' maxlength="300">';
  }
  return '<label class="wf-field' + (field.type === 'textarea' ? ' wf-field-wide' : '') + '" for="' + fieldId + '"><span>' + field.label +
    (field.required ? ' <span class="wf-required" aria-hidden="true">*</span>' : '') + '</span>' + input + '</label>';
}

function renderTimeField(field, value) {
  const fieldId = 'field-' + field.key;
  const [hour, minute] = String(value ?? '').split(':');
  const required = field.required ? ' aria-required="true"' : '';
  const parts = [['hour', 'Hour', hour, 'HH'], ['minute', 'Minute', minute, 'MM']];
  return '<div class="wf-field" role="group" aria-labelledby="' + fieldId + '-label" aria-describedby="' + fieldId + '-hint">' +
    '<span id="' + fieldId + '-label">' + field.label +
    (field.required ? ' <span class="wf-required" aria-hidden="true">*</span>' : '') + '</span>' +
    '<div class="wf-time-parts">' + parts.map(([part, label, digits, placeholder]) =>
      '<label class="wf-time-part"><span>' + label + '</span><input type="text" inputmode="numeric" pattern="[0-9]{1,2}"' +
      ' maxlength="2" autocomplete="off" name="' + field.key + '-' + part + '" value="' + escapeHtml(digits) +
      '" placeholder="' + placeholder + '"' + required + '></label>').join('') + '</div>' +
    '<p class="wf-time-hint" id="' + fieldId + '-hint">Use 24-hour time, such as 07:30 or 14:05.</p></div>';
}

function validationError(form, message) {
  const error = form.querySelector('.wf-form-error');
  if (!error) return;
  error.hidden = !message;
  error.textContent = message || '';
}

function signerName() {
  return state.auditSigners.get(pilot.profile) || '';
}

function auditFields(id = 'audit-fields', hidden = false) {
  return '<fieldset class="wf-fieldset audit-edit" id="' + id + '"' + (hidden ? ' hidden' : '') + '><legend>Change Record</legend><div class="wf-field-grid">' +
    '<label class="wf-field"><span>Your name</span><input type="text" name="audit-signed-by" maxlength="120" value="' + escapeHtml(signerName()) + '" required autocomplete="name"></label>' +
    '<label class="wf-field wf-field-wide"><span data-audit-reason-label>Change note (optional)</span><textarea name="audit-reason" rows="2" maxlength="1000" aria-describedby="' + id + '-hint"></textarea></label>' +
    '<p class="wf-time-hint wf-field-wide" id="' + id + '-hint" data-audit-reason-hint role="status" hidden></p></div></fieldset>';
}

function requiredChangeReason(visit, section, values) {
  if (!visit) return '';
  const existing = section === 'general' ? visit : sectionOf(visit, section).data;
  const differs = (key) => String(values[key] ?? '').trim() !== String(existing[key] ?? '').trim();
  if (section === 'general' && SCHEDULE_FIELDS.some(differs)) return 'Explain why the visit schedule changed.';
  const personnel = PERSONNEL_FIELDS[section] || [];
  if (personnel.some((key) => String(existing[key] ?? '').trim() && differs(key))) {
    return 'Explain why the assigned personnel changed.';
  }
  return '';
}

function setReasonRequirement(form, message) {
  const reason = form.querySelector('[name="audit-reason"]');
  const label = form.querySelector('[data-audit-reason-label]');
  const hint = form.querySelector('[data-audit-reason-hint]');
  if (hint.textContent === message) return;
  reason.required = Boolean(message);
  label.textContent = message ? 'Reason for change (required)' : 'Change note (optional)';
  hint.textContent = message;
  hint.hidden = !message;
}

function handleAuditInput(event) {
  const form = event.target.closest('form[data-form="section"]');
  if (!form || !state.current) return;
  const section = form.dataset.section;
  const keys = section === 'general' ? SCHEDULE_FIELDS : PERSONNEL_FIELDS[section];
  const changed = event.target.name;
  if (!keys || !(keys.includes(changed) || (section === 'general' && ['time-hour', 'time-minute'].includes(changed)))) return;
  const fieldValue = (name) => form.elements.namedItem(name)?.value.trim() || '';
  const scheduleTime = [fieldValue('time-hour'), fieldValue('time-minute')];
  const values = Object.fromEntries(keys.map((key) => [key, key === 'time'
    ? (scheduleTime.every((part) => !part) ? '' : scheduleTime.map((part) => part.padStart(2, '0')).join(':'))
    : fieldValue(key)]));
  setReasonRequirement(form, requiredChangeReason(state.current.visit, section, values));
}

function readChangeRecord(container, reasonMessage = '') {
  const signerField = container.querySelector('[name="audit-signed-by"]');
  const reasonField = container.querySelector('[name="audit-reason"]');
  signerField.removeAttribute('aria-invalid');
  reasonField.removeAttribute('aria-invalid');
  const signedBy = signerField.value.trim();
  const reason = reasonField.value.trim();
  if (!signedBy) invalidField(signerField, 'Enter your name to sign this change.');
  if (reasonMessage && !reason) invalidField(reasonField, reasonMessage);
  return { signedBy, reason };
}

function invalidField(element, message) {
  element.setAttribute('aria-invalid', 'true');
  element.focus();
  throw new Error(message);
}

function readTimeField(form, field, required) {
  const hour = form.elements.namedItem(field.key + '-hour');
  const minute = form.elements.namedItem(field.key + '-minute');
  const hours = hour.value.trim();
  const minutes = minute.value.trim();
  if (!hours && !minutes && !required) return '';
  if (!/^[0-9]{1,2}$/.test(hours) || Number(hours) > 23) {
    invalidField(hour, 'Enter an hour from 00–23 for “' + field.label + '”.');
  }
  if (!/^[0-9]{1,2}$/.test(minutes) || Number(minutes) > 59) {
    invalidField(minute, 'Enter a minute from 00–59 for “' + field.label + '”.');
  }
  return hours.padStart(2, '0') + ':' + minutes.padStart(2, '0');
}

function formValues(form, fields, requiresComplete) {
  const data = {};
  for (const element of form.querySelectorAll('[aria-invalid="true"]')) element.removeAttribute('aria-invalid');
  for (const field of fields) {
    const required = requiresComplete && field.required;
    if (field.type === 'time') {
      data[field.key] = readTimeField(form, field, required);
      continue;
    }
    const element = form.elements.namedItem(field.key);
    data[field.key] = field.type === 'checkbox' ? element.checked : element.value.trim();
    const invalid = (required && !data[field.key]) || element.validity.typeMismatch;
    if (invalid) {
      const message = data[field.key] ? 'Check the format for “' + field.label + '”.' : 'Complete the “' + field.label + '” field.';
      invalidField(element, message);
    }
  }
  if (data.date && data.endDate && data.endDate < data.date) {
    invalidField(form.elements.namedItem('endDate'), 'The end date must be on or after the start date.');
  }
  return data;
}

function setFormBusy(form, busy) {
  form.setAttribute('aria-busy', String(busy));
  for (const button of form.querySelectorAll('button[type="submit"]')) {
    if (busy) {
      button.dataset.disabledBeforeSave = String(button.disabled);
      button.disabled = true;
    } else {
      button.disabled = button.dataset.disabledBeforeSave === 'true';
      delete button.dataset.disabledBeforeSave;
    }
  }
}

async function saveCreate(data, details) {
  if (!canCreateVisit()) throw new Error('Switch to Sidel to create a service.');
  const profile = pilot.profile;
  const { visit } = await pilot.request('/visits', { method: 'POST', body: { ...data, ...details } });
  if (!visit?.id) throw new Error('The service could not be created.');
  state.auditSigners.set(profile, details.signedBy);
  state.visits.set(visit.id, visit);
  showToast('Service created. Open the Sidel Form to continue.');
  if (parseRoute().page === 'new') navigate(visitHref(visit.id));
  renderDashboard();
  syncNotifications();
  updateStorageStatus();
}

async function commitUpdate(visit, body) {
  const profile = pilot.profile;
  const updated = visit.sample ? { ...pilot.updateVisit(visit, body), sample: true } :
    (await pilot.request('/visits/' + encodeURIComponent(visit.id), { method: 'PATCH', body })).visit;
  if (!updated?.id) throw new Error('Your changes could not be saved.');
  state.auditSigners.set(profile, body.signedBy);
  (visit.sample ? state.samples : state.visits).set(updated.id, updated);
  return updated;
}

async function saveParts(visit, body) {
  const current = state.current;
  if (!current || current.visit.id !== visit.id) throw new Error('Open this service before changing parts.');
  const updated = await commitUpdate(visit, body);
  if (state.current === current) {
    state.current = { ...current, visit: updated };
    renderCurrent();
    $('#detail .wf-tabs [aria-current="page"]')?.focus({ preventScroll: true });
  }
  renderDashboard();
  updateStorageStatus();
  showToast(visit.sample ? 'Parts tracker updated. Sample visit.' : 'Parts tracker updated.');
  return updated;
}

async function saveSection(current, section, data, confirm, details) {
  const { visit } = current;
  if (!canEditVisit(visit, section)) throw new Error('This section is read-only in the current profile.');
  if (section === 'technician' && confirm && statusOf(visit) === 'pending') {
    throw new Error(CLOSE_BLOCKED);
  }
  const expectedUpdatedAt = section === 'general' ? visit.updatedAt : sectionOf(visit, section).updatedAt;
  const updated = await commitUpdate(visit, { section, data, submit: confirm, expectedUpdatedAt: expectedUpdatedAt || null, ...details });
  const message = section === 'general' ? 'General details updated.' : section === 'technician' && confirm ? 'Service closed.' :
    confirm ? 'Confirmation saved.' : 'Draft saved.';
  showToast(visit.sample ? message + ' Sample visit.' : message);
  if (state.current === current) {
    if (confirm && section !== 'general') navigate(visitHref(updated.id, 'summary'));
    else {
      state.current = { ...current, visit: updated };
      renderCurrent();
    }
  }
  renderDashboard();
  syncNotifications();
  updateStorageStatus();
}

let activeDialog;
function openDialog(title, inner) {
  if (!activeDialog) {
    activeDialog = document.createElement('dialog');
    activeDialog.className = 'wf-dialog';
    activeDialog.setAttribute('aria-labelledby', 'dialog-heading');
    activeDialog.addEventListener('click', (event) => {
      if (event.target === activeDialog) activeDialog.close();
    });
    activeDialog.addEventListener('close', () => { state.backupText = null; });
    document.body.append(activeDialog);
  }
  activeDialog.innerHTML = '<div class="wf-dialog-content"><div class="wf-dialog-heading"><h2 id="dialog-heading">' + title + '</h2><button type="button" class="wf-dialog-close" data-action="close-dialog" aria-label="Close">×</button></div>' + inner + '</div>';
  if (!activeDialog.open) activeDialog.showModal();
}

function showCancellation() {
  const visit = state.current?.visit;
  if (!visit || !pilot.canCancel(visit)) return;
  openDialog('Cancel service',
    '<p>Enter your name and the reason for cancelling. The service will become read-only.</p>' +
    '<form class="wf-form" data-form="cancel" data-id="' + escapeHtml(visit.id) + '" data-version="' + escapeHtml(visit.updatedAt) + '" novalidate>' +
    '<label class="wf-field"><span>Signed by</span><input type="text" name="signedBy" value="' + escapeHtml(signerName()) + '" maxlength="120" required autocomplete="name"></label>' +
    '<label class="wf-field"><span>Cancellation reason</span><textarea name="reason" rows="3" maxlength="1000" required></textarea></label>' +
    '<p class="wf-form-error" role="alert" hidden></p><div class="wf-actions">' +
    '<button type="button" class="wf-btn wf-btn-outline" data-action="close-dialog">Keep service</button>' +
    '<button type="submit" class="wf-btn wf-btn-danger">Cancel service</button></div></form>');
}

async function submitCancellation(form) {
  const current = state.current;
  if (!current || current.visit.id !== form.dataset.id || !pilot.canCancel(current.visit)) {
    validationError(form, 'This service cannot be cancelled in the current profile.');
    return;
  }
  validationError(form);
  try {
    const signer = form.elements.namedItem('signedBy');
    const reason = form.elements.namedItem('reason');
    signer.removeAttribute('aria-invalid');
    reason.removeAttribute('aria-invalid');
    const details = { signedBy: signer.value.trim(), reason: reason.value.trim(), expectedUpdatedAt: form.dataset.version };
    if (!details.signedBy) invalidField(signer, 'Enter your name to sign the cancellation.');
    if (!details.reason) invalidField(reason, 'Enter a cancellation reason.');
    setFormBusy(form, true);
    const { visit } = current;
    const profile = pilot.profile;
    const updated = visit.sample ? pilot.cancelVisit(visit, details) :
      (await pilot.request('/visits/' + encodeURIComponent(visit.id) + '/cancel', { method: 'POST', body: details })).visit;
    if (!updated?.cancellation) throw new Error('The service could not be cancelled.');
    state.auditSigners.set(profile, details.signedBy);
    (visit.sample ? state.samples : state.visits).set(updated.id, updated);
    if (activeDialog?.open && activeDialog.contains(form)) activeDialog.close();
    if (state.current === current) navigate(visitHref(updated.id, 'summary'));
    renderDashboard();
    syncNotifications();
    updateStorageStatus();
    showToast('Service cancelled.');
  } catch (error) {
    validationError(form, error.message);
  } finally {
    if (form.getAttribute('aria-busy') === 'true') setFormBusy(form, false);
  }
}

async function downloadServicePdf(button) {
  const visit = state.current?.visit;
  if (!visit) return;
  button.disabled = true;
  try {
    await window.FIELD_SERVICE_PDF.download(visit, { GENERAL_FIELDS, SECTION_FIELDS, FIELD_OPTION_LABELS });
  } catch {
    showToast('The service PDF could not be downloaded.');
  } finally {
    button.disabled = false;
  }
}

function showBackup() {
  if (!isAdministrator()) return;
  state.backupText = null;
  openDialog('Service Backups',
    '<p>Export a backup before changing browsers or moving this HTML file.</p>' +
    '<section class="wf-backup-box"><h3>Export data</h3><p>The backup includes local service forms, parts, and history.</p>' +
    '<button type="button" class="wf-btn wf-btn-outline" data-action="export-backup">' + icon('download', 17) + ' Download JSON</button></section>' +
    '<section class="wf-backup-box"><h3>Import data</h3><p>Importing a backup adds new services and updates existing services with any newer versions.</p>' +
    '<label class="wf-field wf-file"><span>Select a JSON backup</span><input type="file" accept=".json,application/json" id="backup-file"></label>' + auditFields('backup-audit-fields', true) +
    '<button class="wf-btn wf-btn-primary" type="button" data-action="import-backup" hidden>Confirm import</button></section>' +
    '<p class="wf-backup-feedback" role="status" hidden></p>');
}

function backupFeedback(message, error = false) {
  const feedback = activeDialog?.querySelector('.wf-backup-feedback');
  if (!feedback) return;
  feedback.hidden = !message;
  feedback.textContent = message;
  feedback.classList.toggle('is-error', error);
}

function backupCounts(report) {
  const groups = [
    [report.added, 'added'], [report.updated, 'updated'], [report.unchanged, 'unchanged'],
    [report.skipped, 'skipped'], [report.invalid, 'invalid'],
  ];
  return groups.filter(([count]) => Number.isFinite(count) && count > 0)
    .map(([count, label]) => count + ' ' + label).join(' · ') || 'No records to import';
}

function exportBackup() {
  if (!isAdministrator()) return;
  try {
    const backup = pilot.exportBackup();
    const url = URL.createObjectURL(new Blob([backup], { type: 'application/json' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'field-service-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    backupFeedback('Backup download started.');
  } catch (error) {
    backupFeedback(error.message, true);
  }
}

async function previewBackup(input) {
  if (!isAdministrator() || !activeDialog?.contains(input)) return;
  const confirm = activeDialog.querySelector('[data-action="import-backup"]');
  const audit = activeDialog.querySelector('#backup-audit-fields');
  confirm.hidden = true;
  audit.hidden = true;
  state.backupText = null;
  backupFeedback('');
  const file = input.files?.[0];
  if (!file) return;
  try {
    const contents = await file.text();
    if (!isAdministrator() || !activeDialog.open || !activeDialog.contains(input) || input.files?.[0] !== file) return;
    const report = pilot.previewImport(contents);
    state.backupText = contents;
    confirm.hidden = !report.added && !report.updated;
    audit.hidden = confirm.hidden;
    backupFeedback('Preview · ' + backupCounts(report) + '.');
  } catch (error) {
    if (activeDialog.open && activeDialog.contains(input) && input.files?.[0] === file) backupFeedback(error.message, true);
  }
}

async function importBackup() {
  if (!isAdministrator() || !state.backupText) return;
  const confirm = activeDialog.querySelector('[data-action="import-backup"]');
  if (confirm.disabled) return;
  const input = activeDialog.querySelector('#backup-file');
  confirm.disabled = true;
  input.disabled = true;
  try {
    const details = readChangeRecord(activeDialog);
    const result = await pilot.importBackup(state.backupText, details);
    state.auditSigners.set(pilot.profile, details.signedBy);
    state.backupText = null;
    if (activeDialog.contains(confirm)) {
      confirm.hidden = true;
      activeDialog.querySelector('#backup-audit-fields').hidden = true;
      input.value = '';
      backupFeedback('Import complete · ' + backupCounts(result) + '.');
    }
    await loadDashboard();
    const route = parseRoute();
    if (route.page === 'visit') await showRoute();
  } catch (error) {
    if (activeDialog.contains(confirm)) backupFeedback(error.message, true);
  } finally {
    confirm.disabled = false;
    input.disabled = false;
  }
}

function setFilter(filter, scroll = false) {
  if (filter !== 'all' && !(filter in STATUS)) return;
  state.filter = filter;
  renderDashboard();
  if (scroll) $('#services')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function changeProfile(profile) {
  if (profile === pilot.profile) return;
  try {
    pilot.setProfile(profile);
  } catch (error) {
    updateProfileControls();
    showToast(error.message);
    return;
  }
  updateProfileControls();
  syncNotifications();
  if (activeDialog?.open) activeDialog.close();
  const route = parseRoute();
  if (route.page === 'visit' && route.id) {
    const section = Object.hasOwn(RECORD_TABS, route.section) ? route.section : isAdministrator() ? 'summary' : pilot.profile;
    navigate(visitHref(route.id, section));
  } else if (route.page === 'new') {
    if (canCreateVisit()) showRoute();
    else navigate('#home');
  } else if (route.page === 'guide') {
    renderGuide();
  }
  showToast('Active profile: ' + ROLE_NAMES[pilot.profile] + '.');
}

document.addEventListener('click', (event) => {
  const skip = event.target.closest('.skip-link');
  if (skip) {
    event.preventDefault();
    $('#main-content')?.focus();
    return;
  }
  const filter = event.target.closest('button[data-filter]');
  if (filter) {
    setFilter(filter.dataset.filter, true);
    return;
  }
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const action = control.dataset.action;
  if (action === 'open') navigate(visitHref(control.dataset.id));
  else if (inDashboard(action) || action === 'guide' || action === 'new') navigate('#' + action);
  else if (action === 'clear-filters') {
    state.search = '';
    $('#service-search').value = '';
    setFilter('all');
  } else if (action === 'backup') showBackup();
  else if (action === 'export-backup') exportBackup();
  else if (action === 'import-backup') importBackup();
  else if (action === 'notifications') window.FIELD_SERVICE_NOTIFICATIONS?.open();
  else if (action === 'cancel-visit') showCancellation();
  else if (action === 'download-pdf') downloadServicePdf(control);
  else if (action === 'close-dialog') activeDialog?.close();
  else if (action === 'print') window.print();
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'profile-select') changeProfile(event.target.value);
  else if (event.target.id === 'backup-file') previewBackup(event.target);
  else handleAuditInput(event);
});

document.addEventListener('input', handleAuditInput);

document.addEventListener('submit', async (event) => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  if (form.getAttribute('aria-busy') === 'true') return;
  if (form.dataset.form === 'cancel') {
    await submitCancellation(form);
    return;
  }
  const creating = form.dataset.form === 'create';
  const section = form.dataset.section;
  const current = state.current;
  if (creating && !canCreateVisit()) {
    validationError(form, 'Switch to Sidel to create a service.');
    return;
  }
  if (!creating && (!current || !canEditVisit(current.visit, section))) {
    validationError(form, 'This section is read-only in the current profile.');
    return;
  }
  const general = creating || section === 'general';
  const confirm = general || event.submitter?.value !== 'draft';
  const fields = general ? GENERAL_FIELDS : SECTION_FIELDS[section];
  validationError(form);
  if (section === 'technician' && confirm && statusOf(current.visit) === 'pending') {
    validationError(form, CLOSE_BLOCKED);
    return;
  }
  try {
    const data = formValues(form, fields, confirm);
    const requiredReason = creating ? '' : requiredChangeReason(current.visit, section, data);
    setReasonRequirement(form, requiredReason);
    const details = readChangeRecord(form, requiredReason);
    setFormBusy(form, true);
    if (creating) await saveCreate(data, details);
    else await saveSection(current, section, data, confirm, details);
  } catch (error) {
    validationError(form, error.message);
  } finally {
    if (form.getAttribute('aria-busy') === 'true') setFormBusy(form, false);
  }
});

$('#service-search')?.addEventListener('input', (event) => {
  state.search = event.target.value;
  renderDashboard();
});
$('#status-filter')?.addEventListener('change', (event) => setFilter(event.target.value));
window.addEventListener('hashchange', showRoute);
window.FIELD_SERVICE_PARTS.bind({ current: () => state.current?.visit, save: saveParts, getSigner: signerName });
updateStorageStatus();
updateProfileControls();
syncNotifications();
showRoute();
loadDashboard();
