import { GENERAL_FIELDS, SECTION_FIELDS } from './form-schema.mjs';

const ROLE_NAMES = { coordinator: 'Coordinación', sidel: 'Sidel', arol: 'Arol', technician: 'Técnico' };
const SECTIONS = ['sidel', 'arol', 'technician'];
const STATUS = { pending: 'Pendiente', ready: 'Listo para visita', closed: 'Cerrado' };
const pilot = window.FIELD_SERVICE_PILOT;
pilot.configure({ GENERAL_FIELDS, SECTION_FIELDS });
const $ = (selector) => document.querySelector(selector);
const state = {
  samples: new Map((window.FIELD_SERVICE_DEMO || []).map((visit) => [visit.id, { ...visit, sample: true }])),
  visits: new Map(),
  current: null,
  backupText: null,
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

function sectionOf(visit, section) {
  return visit.sections?.[section] || { data: {}, submitted: false, updatedAt: null };
}

function statusOf(visit) {
  const confirmed = sectionOf(visit, 'sidel').submitted && sectionOf(visit, 'arol').submitted;
  return confirmed ? (sectionOf(visit, 'technician').submitted ? 'closed' : 'ready') : 'pending';
}

function dateLabel(value, short = false) {
  if (!value) return 'Por programar';
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  if (Number.isNaN(date.valueOf())) return 'Por programar';
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: short ? 'short' : 'long', year: 'numeric' }).format(date);
}

function completeDate(visit) {
  const day = dateLabel(visit.date);
  const range = visit.endDate && visit.endDate !== visit.date ? ' al ' + dateLabel(visit.endDate) : '';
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
  if (status) status.textContent = pilot.persistent ? 'En este dispositivo' : 'Memoria temporal';
  const notice = $('#pilot-storage-notice');
  if (notice) notice.hidden = pilot.persistent;
}

function dashboardItems() {
  return [...(state.visits.size ? state.visits : state.samples).values()];
}

function normalize(value) {
  return String(value ?? '').toLocaleLowerCase('es-MX').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function renderDashboard() {
  const list = $('#service-list');
  if (!list) return;
  const visits = dashboardItems();
  const query = normalize(state.search.trim());
  const filtered = visits.filter((visit) =>
    (state.filter === 'all' || statusOf(visit) === state.filter) &&
    (!query || normalize([visit.id, visit.title, visit.plant, visit.city, visit.client, visit.technician].join(' ')).includes(query))
  );
  const counts = { all: visits.length, pending: 0, ready: 0, closed: 0 };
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
  if (count) count.textContent = filtered.length === 1 ? '1 servicio' : filtered.length + ' servicios';
  list.innerHTML = filtered.map(renderRow).join('') || '<tr><td colspan="6"><div class="wf-empty">' +
    icon('clipboard', 26) + '<strong>No hay servicios que coincidan</strong><span>Prueba otra búsqueda o cambia el filtro.</span><button type="button" class="wf-btn wf-btn-outline" data-action="clear-filters">Limpiar filtros</button></div></td></tr>';
}

function renderRow(visit) {
  const id = escapeHtml(visit.id);
  const title = escapeHtml(visit.title);
  const dots = ['sidel', 'arol'].map((role) => {
    const label = ROLE_NAMES[role] + (sectionOf(visit, role).submitted ? ' confirmado' : ' pendiente');
    return '<span class="role-dot ' + (sectionOf(visit, role).submitted ? 'is-complete' : 'is-pending') + '" title="' + label + '" role="img" aria-label="' + label + '">' + ROLE_NAMES[role][0] + '</span>';
  }).join('');
  return '<tr><td><span class="row-id">' + id + (visit.sample ? ' · Ejemplo' : '') + '</span><button type="button" class="service-title" data-action="open" data-id="' + id + '">' + title + '</button></td>' +
    '<td><span class="row-primary">' + escapeHtml(visit.plant || visit.client) + '</span><span class="row-secondary">' + escapeHtml(visit.city || visit.client) + '</span></td>' +
    '<td class="row-date">' + escapeHtml(dateLabel(visit.date, true)) + '</td><td><div class="role-dots" role="group" aria-label="Validaciones">' + dots + '</div></td>' +
    '<td>' + statusBadge(visit) + '</td><td><button type="button" class="row-open" data-action="open" data-id="' + id + '" aria-label="Abrir ' + title + '">' + icon('eye', 17) + '</button></td></tr>';
}

async function loadDashboard() {
  try {
    const { visits } = await pilot.request('/visits');
    state.visits = new Map(visits.map((visit) => [visit.id, visit]));
    renderDashboard();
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
  const section = ['summary', 'general', ...SECTIONS].includes(rawSection) ? rawSection : null;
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
  return page === 'home' || page === 'services';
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
    '</h1><div class="wf-actions"><button type="button" class="wf-btn wf-btn-outline" data-action="services">Ver servicios</button></div></section>';
}

async function showRoute() {
  const route = parseRoute();
  const version = ++state.routeVersion;
  state.current = null;
  if (inDashboard(route.page)) {
    switchPage(route.page, route.page === 'services' ? 'Servicios' : 'Resumen');
    renderDashboard();
    if (route.page === 'services') requestAnimationFrame(() => $('#services')?.scrollIntoView({ block: 'start' }));
    else window.scrollTo({ top: 0 });
    return;
  }
  window.scrollTo({ top: 0 });
  if (route.page === 'new') {
    switchPage('new', 'Nuevo servicio');
    renderCreate();
    return;
  }
  if (route.page === 'guide') {
    switchPage('guide', 'Guía de uso');
    renderGuide();
    return;
  }
  switchPage('visit', 'Ficha del servicio');
  if (route.page !== 'visit' || !route.id) {
    detailMessage('Abre una ficha desde el panel de servicios.');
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
  $('#detail').innerHTML = '<div class="wf-page"><button type="button" class="wf-back" data-action="services">' + icon('back', 17) + ' Servicios</button>' +
    '<header class="wf-page-title"><div class="wf-eyebrow">Coordinación</div><h1>Nuevo servicio</h1><p>Registra el motivo, la planta, la agenda y el técnico asignado. Luego completa los formularios de Sidel y Arol desde la ficha.</p></header>' +
    '<form class="wf-form" data-form="create" novalidate>' + groupFields(GENERAL_FIELDS, {}) + '<p class="wf-form-error" role="alert" hidden></p>' +
    '<div class="wf-actions"><button type="button" class="wf-btn wf-btn-outline" data-action="services">Cancelar</button><button type="submit" class="wf-btn wf-btn-primary" value="create">Crear servicio</button></div></form></div>';
}

function renderGuide() {
  const sample = state.samples.keys().next().value;
  $('#detail').innerHTML = '<div class="wf-page"><button type="button" class="wf-back" data-action="home">Volver al resumen</button>' +
    '<header class="wf-page-title"><h1>Guía de preparación</h1><p>Prueba la coordinación de una visita en este navegador.</p></header><div class="wf-guide">' +
    guideCard('calendar', 'Crea el servicio', 'Registra el motivo, la planta, el horario y el técnico. También puedes empezar con un servicio de ejemplo.') +
    guideCard('clipboard', 'Completa Sidel y Arol', 'Abre sus pestañas en la misma ficha. Sidel confirma los contactos, el acceso y la seguridad. Arol confirma el equipo, el alcance y las herramientas.') +
    guideCard('check', 'Prepara y cierra la visita', 'Con ambas confirmaciones, revisa la ficha y tu lista antes de salir. Después, completa el reporte técnico y cierra la visita.') +
    guideCard('download', 'Respalda el trabajo', 'Los servicios se guardan en este navegador cuando admite almacenamiento para archivos locales. Si cambias de navegador o mueves el HTML, tus servicios podrían dejar de aparecer. Exporta un respaldo JSON para recuperarlos.') +
    '</div><div class="wf-actions">' + (sample ? '<a class="wf-btn wf-btn-outline wf-link-btn" href="' + visitHref(sample) + '">Abrir servicio de ejemplo</a>' : '') +
    '<button type="button" class="wf-btn wf-btn-primary" data-action="backup">Abrir respaldo</button></div>' +
    guideCard('stack', 'Para implementación de TI', 'Para trabajar desde varios dispositivos con cuentas de Sidel y Arol, se requiere identidad corporativa, permisos por rol, almacenamiento compartido e historial de cambios.') + '</div>';
}

function guideCard(symbol, title, copy) {
  return '<article class="wf-card wf-guide-card"><span class="wf-icon-block">' + icon(symbol) + '</span><div><h2>' + title + '</h2><p>' + copy + '</p></div></article>';
}

function renderCurrent() {
  const current = state.current;
  const { visit, route } = current;
  const section = route.section || 'summary';
  const label = visit.sample ? 'Visita de ejemplo' : 'Visita local';
  const actions = section === 'summary' ? '<button type="button" class="wf-btn wf-btn-outline wf-print" data-action="print">' + icon('printer', 16) + ' Imprimir ficha</button>' : '';
  const tabs = [['summary', 'Ficha del servicio'], ['general', 'Datos generales'], ['sidel', 'Formulario Sidel'], ['arol', 'Formulario Arol'], ['technician', 'Reporte técnico']];
  $('#detail').innerHTML = '<div class="wf-page"><button type="button" class="wf-back" data-action="services">Volver a servicios</button>' +
    '<header class="wf-page-title wf-visit-title"><div><div class="wf-eyebrow">' + escapeHtml(visit.id) + ' <span>·</span> ' + label + '</div><h1>' + escapeHtml(visit.title) +
    '</h1><p>' + escapeHtml([visit.client, visit.plant, visit.city].filter(Boolean).join(' · ')) + '</p></div><div class="wf-actions">' + statusBadge(visit) + actions + '</div></header>' +
    (visit.sample ? '<div class="wf-notice wf-sample-note">' + icon('clipboard') + '<span>Puedes practicar con este ejemplo. Los cambios del ejemplo duran hasta que cierres o recargues la aplicación.</span></div>' : '') +
    '<nav class="wf-tabs" aria-label="Secciones de la ficha">' + tabs.map(([key, title]) => '<a href="' + visitHref(visit.id, key) + '"' +
      (section === key ? ' aria-current="page"' : '') + '>' + title + '</a>').join('') + '</nav>' +
    (section === 'summary' ? renderSummary(current) : renderSection(current, section)) + '</div>';
}

function workflowCard(current, section) {
  const { visit } = current;
  const info = sectionOf(visit, section);
  const names = { sidel: 'Sidel', arol: 'Arol', technician: 'Reporte técnico' };
  const descriptions = { sidel: 'Agenda, acceso y contactos en planta', arol: 'Equipo, trabajos y refacciones', technician: 'Preparación y cierre en campo' };
  const filled = SECTION_FIELDS[section].filter((field) => field.required && info.data?.[field.key]).length;
  const required = SECTION_FIELDS[section].filter((field) => field.required).length;
  const roleSymbol = section === 'technician' ? icon('clipboard', 18) : names[section][0];
  return '<article class="wf-card wf-stage"><div class="wf-stage-top"><span class="wf-stage-avatar wf-stage-' + section + '">' + roleSymbol + '</span><div><h3>' + names[section] + '</h3><p>' + descriptions[section] + '</p></div></div>' +
    '<div class="wf-stage-bottom"><span class="wf-stage-status' + (info.submitted ? ' is-confirmed' : '') + '">' +
    (info.submitted ? icon('check', 15) + ' ' + (section === 'technician' ? 'Cerrado' : 'Confirmado') : filled ? 'Borrador · ' + filled + ' de ' + required : 'Por completar') + '</span>' +
    '<a href="' + visitHref(visit.id, section) + '" class="wf-stage-link">' + (info.submitted ? 'Revisar' : 'Completar') + '<span class="wf-visually-hidden"> ' + names[section] + '</span></a></div></article>';
}

function fact(label, value, html = false) {
  if (!value) return '';
  return '<div><dt>' + label + '</dt><dd>' + (html ? value : escapeHtml(value)) + '</dd></div>';
}

function groupFact(label, value, symbol) {
  return '<div class="wf-key-fact"><span class="wf-icon-block">' + icon(symbol) + '</span><div><dt>' + label + '</dt><dd>' + (value || 'Por confirmar') + '</dd></div></div>';
}

function phoneContact(name, company, phone) {
  if (!name && !phone) return '';
  const tel = phone && String(phone).replace(/[^+\d]/g, '');
  return [escapeHtml(name), escapeHtml(company), tel ? '<a href="tel:' + tel + '">' + escapeHtml(phone) + '</a>' : escapeHtml(phone)].filter(Boolean).join(' · ');
}

function confirmedStamp(section, technician = false) {
  if (!section.submitted) return '';
  return (technician ? 'Cierre registrado' : 'Confirmado por ' + (section.data?.confirmedBy || 'el responsable')) + (section.updatedAt ? ' el ' + dateLabel(section.updatedAt) : '');
}

function dataCard(symbol, title, facts, fallback) {
  return '<article class="wf-card wf-data"><header><span class="wf-icon-block">' + icon(symbol) + '</span><h3>' + title + '</h3></header>' +
    (facts ? '<dl class="wf-facts">' + facts + '</dl>' : '<p class="wf-muted">' + fallback + '</p>') + '</article>';
}

function renderSummary(current) {
  const { visit } = current;
  const sidel = sectionOf(visit, 'sidel');
  const arol = sectionOf(visit, 'arol');
  const tech = sectionOf(visit, 'technician');
  const s = sidel.data || {};
  const a = arol.data || {};
  const t = tech.data || {};
  const pending = ['sidel', 'arol'].filter((name) => !sectionOf(visit, name).submitted).map((name) => ROLE_NAMES[name]);
  const readiness = pending.length ? 'Falta la confirmación de ' + pending.join(' y ') + '.' : tech.submitted ? 'El técnico registró el cierre del servicio.' : 'Sidel y Arol confirmaron sus formularios. Revisa la ficha antes de salir.';
  const address = s.address || visit.address;
  const mapLink = address ? '<a class="wf-map" href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent([address, visit.city].filter(Boolean).join(', ')) + '" target="_blank" rel="noopener noreferrer">Abrir mapa</a>' : '';
  const ppe = SECTION_FIELDS.sidel.filter((field) => field.type === 'checkbox' && s[field.key]).map((field) => field.label).join(', ');
  const checklist = SECTION_FIELDS.technician.filter((field) => field.type === 'checkbox');
  return '<section class="wf-block"><div class="wf-block-title"><div><h2>Preparación del servicio</h2><p>' + readiness + '</p></div></div><div class="wf-stage-grid">' +
    SECTIONS.map((name) => workflowCard(current, name)).join('') + '</div></section>' +
    '<section class="wf-block"><div class="wf-block-title"><div><h2>Información para la visita</h2><p>Consulta el motivo, la agenda, los contactos y el equipo antes de salir.</p></div></div>' +
    '<article class="wf-card wf-overview"><dl class="wf-key-facts">' +
    groupFact('Agenda', escapeHtml(completeDate(visit)), 'calendar') +
    groupFact('Ubicación', (address ? escapeHtml(address) + ' ' + mapLink : escapeHtml([visit.plant, visit.city].filter(Boolean).join(' · '))), 'pin') +
    groupFact('Técnico asignado', escapeHtml(visit.technician), 'clipboard') + '</dl><div class="wf-scope"><h3>Motivo y alcance inicial</h3><p>' + escapeHtml(visit.scope || 'Pendiente de definir.') + '</p></div></article>' +
    '<div class="wf-data-grid">' +
    dataCard('pin', 'Datos de Sidel',
      fact('Tipo de intervención', s.intervention) + fact('IPM', phoneContact(s.ipmName, s.ipmCompany, s.ipmPhone), true) +
      fact('Líder en sitio', phoneContact(s.siteLeadName, s.siteLeadCompany, s.siteLeadPhone), true) +
      fact('Contacto local', phoneContact(s.clientContact, '', s.clientPhone), true) + fact('Personal de Sidel', s.sidelTeam) +
      fact('Equipo de protección', ppe || (sidel.submitted ? 'Consulta los requisitos con el contacto de planta' : '')) +
      fact('Inducción de seguridad', s.trainingDate ? dateLabel(s.trainingDate) + (s.trainingTime ? ', ' + s.trainingTime + ' h' : '') : s.trainingTime) +
      fact('Acceso y notas', s.siteNotes) + fact('Validación', confirmedStamp(sidel)), 'El formulario de Sidel todavía está por completar.') +
    dataCard('stack', 'Datos de Arol',
      fact('Número de línea', a.lineNumber) + fact('Serie de taponadora', a.machineSerial) + fact('FSE líder', a.leadFse) +
      fact('Personal de Arol', a.assignedTeam) + fact('Trabajos previstos', a.workScope) + fact('Síntomas y antecedentes', a.symptoms) +
      fact('Refacciones y herramientas', a.partsAndTools) + fact('Notas técnicas', a.arolNotes) + fact('Validación', confirmedStamp(arol)), 'El formulario de Arol todavía está por completar.') +
    '</div></section><section class="wf-block"><div class="wf-block-title"><div><h2>Técnico en campo</h2></div></div><div class="wf-data-grid"><article class="wf-card wf-data"><header><span class="wf-icon-block">' +
    icon('check') + '</span><h3>Lista antes de salir</h3></header><ul class="wf-checklist">' + checklist.map((field) => '<li><span class="wf-check-item' +
      (t[field.key] ? ' is-complete' : '') + '" aria-label="' + (t[field.key] ? 'Completado' : 'Pendiente') + '">' + (t[field.key] ? icon('check', 13) : '') + '</span>' + field.label + '</li>').join('') +
    '</ul></article>' + dataCard('clipboard', 'Reporte de visita', fact('Resultado', t.outcome) + fact('Trabajo y hallazgos', t.summary) + fact('Seguimiento', t.followUp) +
      fact('Estado', confirmedStamp(tech, true)), 'El técnico aún no ha registrado el reporte de visita.') + '</div></section>';
}

function renderSection(current, section) {
  const { visit } = current;
  const general = section === 'general';
  const fields = general ? GENERAL_FIELDS : SECTION_FIELDS[section];
  const info = general ? { data: visit, updatedAt: visit.updatedAt } : sectionOf(visit, section);
  const values = { ...info.data };
  if (section === 'sidel' && !values.address) values.address = visit.address || '';
  const title = general ? 'Datos generales' : section === 'technician' ? 'Reporte técnico' : 'Formulario de ' + ROLE_NAMES[section];
  const closed = statusOf(visit) === 'closed';
  const message = closed ? 'Este servicio está cerrado. Puedes consultar los datos registrados.' : general ? 'Actualiza el motivo, la planta y la agenda para todos los participantes.' : section === 'technician' ? 'Guarda tu lista antes de salir y registra el resultado al terminar.' : 'Completa los campos requeridos antes de confirmar el servicio.';
  const cannotClose = section === 'technician' && statusOf(visit) === 'pending';
  const reconsider = general && !closed && ['sidel', 'arol'].some((role) => sectionOf(visit, role).submitted);
  return '<section class="wf-block wf-section-form"><div class="wf-block-title"><div><h2>' + title + '</h2><p>' + message + '</p></div></div>' +
    (info.submitted ? '<div class="wf-notice is-positive">' + icon('check') + '<span>' + escapeHtml(confirmedStamp(info, section === 'technician')) + '.</span></div>' : '') +
    (reconsider ? '<div class="wf-notice">' + icon('warning') + '<span>Si cambias los datos generales, Sidel y Arol deberán confirmar nuevamente. Sus respuestas se conservarán.</span></div>' : '') +
    '<form class="wf-form" data-form="section" data-section="' + section + '" novalidate>' + groupFields(fields, closed ? info.data : values, closed) +
    (cannotClose ? '<div class="wf-notice">' + icon('warning') + '<span>Sidel y Arol deben confirmar sus formularios antes del cierre. Puedes guardar el reporte como borrador.</span></div>' : '') +
    (closed ? '' : '<p class="wf-form-error" role="alert" hidden></p><div class="wf-actions">' +
    (general ? '' : '<button type="submit" class="wf-btn wf-btn-outline" value="draft" ' + (info.submitted ? 'hidden' : '') + '>Guardar borrador</button>') +
    '<button type="submit" class="wf-btn wf-btn-primary" value="confirm"' + (cannotClose ? ' disabled' : '') + '>' +
    (general ? 'Guardar cambios' : section === 'technician' ? (info.submitted ? 'Actualizar reporte' : 'Cerrar servicio') : (info.submitted ? 'Actualizar confirmación' : 'Confirmar ' + ROLE_NAMES[section])) +
    '</button></div>') + '</form></section>';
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
    input = '<select' + attr + '><option value="">Selecciona una opción</option>' + field.options.map((option) =>
      '<option' + (option === value ? ' selected' : '') + '>' + escapeHtml(option) + '</option>').join('') + '</select>';
  } else {
    input = '<input type="' + (field.type || 'text') + '"' + attr + ' value="' + escaped + '"' + hint + ' maxlength="300">';
  }
  return '<label class="wf-field' + (field.type === 'textarea' ? ' wf-field-wide' : '') + '" for="' + fieldId + '"><span>' + field.label +
    (field.required ? ' <span class="wf-required" aria-hidden="true">*</span>' : '') + '</span>' + input + '</label>';
}

function validationError(form, message) {
  const error = form.querySelector('.wf-form-error');
  if (!error) return;
  error.hidden = !message;
  error.textContent = message || '';
}

function formValues(form, fields, requiresComplete) {
  const data = {};
  for (const field of fields) {
    const element = form.elements.namedItem(field.key);
    element.removeAttribute('aria-invalid');
    data[field.key] = field.type === 'checkbox' ? element.checked : element.value.trim();
  }
  for (const field of fields) {
    const element = form.elements.namedItem(field.key);
    const invalid = (requiresComplete && field.required && !data[field.key]) || element.validity.typeMismatch;
    if (invalid) {
      element.setAttribute('aria-invalid', 'true');
      element.focus();
      const message = data[field.key] ? 'Revisa el formato del campo «' + field.label + '».' : 'Completa el campo «' + field.label + '».';
      throw new Error(message);
    }
  }
  if (data.date && data.endDate && data.endDate < data.date) {
    form.elements.namedItem('endDate').setAttribute('aria-invalid', 'true');
    form.elements.namedItem('endDate').focus();
    throw new Error('La fecha de fin debe ser igual o posterior a la fecha de inicio.');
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

async function saveCreate(data) {
  const { visit } = await pilot.request('/visits', { method: 'POST', body: data });
  if (!visit?.id) throw new Error('El servicio no se creó.');
  state.visits.set(visit.id, visit);
  showToast('Servicio creado. Abre los formularios de Sidel y Arol para continuar.');
  if (parseRoute().page === 'new') navigate(visitHref(visit.id));
  renderDashboard();
  updateStorageStatus();
}

function updateSample(visit, section, data, submit) {
  const updatedAt = new Date().toISOString();
  const updated = { ...visit, updatedAt, sections: { ...visit.sections } };
  if (section === 'general') {
    const changed = Object.entries(data).some(([key, value]) => String(visit[key] || '') !== value);
    Object.assign(updated, data);
    if (changed) for (const role of ['sidel', 'arol']) {
      updated.sections[role] = { ...sectionOf(visit, role), submitted: false };
    }
  } else {
    updated.sections[section] = { data, submitted: submit, updatedAt };
  }
  state.samples.set(visit.id, updated);
  return updated;
}

async function saveSection(current, section, data, confirm) {
  const { visit } = current;
  const expectedUpdatedAt = section === 'general' ? visit.updatedAt : sectionOf(visit, section).updatedAt;
  const updated = visit.sample ? updateSample(visit, section, data, confirm) : (await pilot.request('/visits/' + encodeURIComponent(visit.id), {
    method: 'PATCH',
    body: { section, data, submit: confirm, expectedUpdatedAt: expectedUpdatedAt || null },
  })).visit;
  if (!updated) throw new Error('No se guardaron los cambios.');
  if (!visit.sample) state.visits.set(updated.id, updated);
  const message = section === 'general' ? 'Datos generales actualizados.' : section === 'technician' && confirm ? 'Servicio cerrado.' :
    confirm ? 'Confirmación registrada.' : 'Borrador guardado.';
  showToast(visit.sample ? message + ' Visita de ejemplo.' : message);
  if (state.current === current) {
    if (confirm && section !== 'general') navigate(visitHref(updated.id, 'summary'));
    else {
      state.current = { ...current, visit: updated };
      renderCurrent();
    }
  }
  renderDashboard();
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
  activeDialog.innerHTML = '<div class="wf-dialog-content"><div class="wf-dialog-heading"><h2 id="dialog-heading">' + title + '</h2><button type="button" class="wf-dialog-close" data-action="close-dialog" aria-label="Cerrar">×</button></div>' + inner + '</div>';
  if (!activeDialog.open) activeDialog.showModal();
}

function showBackup() {
  state.backupText = null;
  openDialog('Respaldo de servicios',
    '<p>Exporta tus servicios antes de cambiar de navegador o mover este archivo HTML.</p>' +
    '<section class="wf-backup-box"><h3>Exportar datos</h3><p>El respaldo incluye los servicios creados en este navegador y sus formularios.</p>' +
    '<button type="button" class="wf-btn wf-btn-outline" data-action="export-backup">' + icon('download', 17) + ' Descargar JSON</button></section>' +
    '<section class="wf-backup-box"><h3>Importar datos</h3><p>El respaldo agrega servicios nuevos y actualiza los que tengan una versión más reciente.</p>' +
    '<label class="wf-field wf-file"><span>Selecciona un respaldo JSON</span><input type="file" accept=".json,application/json" id="backup-file"></label>' +
    '<button class="wf-btn wf-btn-primary" type="button" data-action="import-backup" hidden>Confirmar importación</button></section>' +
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
    [report.added, 'nuevos'], [report.updated, 'actualizados'], [report.unchanged, 'sin cambios'],
    [report.skipped, 'omitidos'], [report.invalid, 'inválidos'],
  ];
  return groups.filter(([count]) => Number.isFinite(count) && count > 0)
    .map(([count, label]) => count + ' ' + label).join(' · ') || 'Sin registros para importar';
}

function exportBackup() {
  try {
    const backup = pilot.exportBackup();
    const url = URL.createObjectURL(new Blob([backup], { type: 'application/json' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'field-service-respaldo-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    backupFeedback('Se inició la descarga del respaldo.');
  } catch (error) {
    backupFeedback(error.message, true);
  }
}

async function previewBackup(input) {
  const confirm = activeDialog.querySelector('[data-action="import-backup"]');
  confirm.hidden = true;
  state.backupText = null;
  backupFeedback('');
  const file = input.files?.[0];
  if (!file) return;
  try {
    const contents = await file.text();
    if (!activeDialog.open || !activeDialog.contains(input) || input.files?.[0] !== file) return;
    const report = pilot.previewImport(contents);
    state.backupText = contents;
    confirm.hidden = !report.added && !report.updated;
    backupFeedback('Vista previa · ' + backupCounts(report) + '.');
  } catch (error) {
    if (activeDialog.open && activeDialog.contains(input) && input.files?.[0] === file) backupFeedback(error.message, true);
  }
}

async function importBackup() {
  if (!state.backupText) return;
  try {
    const result = pilot.importBackup(state.backupText);
    state.backupText = null;
    activeDialog.querySelector('[data-action="import-backup"]').hidden = true;
    activeDialog.querySelector('#backup-file').value = '';
    backupFeedback('Importación completada · ' + backupCounts(result) + '.');
    await loadDashboard();
    const route = parseRoute();
    if (route.page === 'visit' && (!route.section || route.section === 'summary')) await showRoute();
  } catch (error) {
    backupFeedback(error.message, true);
  }
}

function setFilter(filter, scroll = false) {
  if (filter !== 'all' && !(filter in STATUS)) return;
  state.filter = filter;
  renderDashboard();
  if (scroll) $('#services')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
  else if (['home', 'services', 'guide', 'new'].includes(action)) navigate('#' + action);
  else if (action === 'sample') {
    const sample = state.samples.keys().next().value;
    if (sample) navigate(visitHref(sample));
  } else if (action === 'clear-filters') {
    state.search = '';
    $('#service-search').value = '';
    setFilter('all');
  } else if (action === 'backup') showBackup();
  else if (action === 'export-backup') exportBackup();
  else if (action === 'import-backup') importBackup();
  else if (action === 'close-dialog') activeDialog?.close();
  else if (action === 'print') window.print();
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'backup-file') previewBackup(event.target);
});

document.addEventListener('submit', async (event) => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  if (form.getAttribute('aria-busy') === 'true') return;
  const creating = form.dataset.form === 'create';
  const section = form.dataset.section;
  const current = state.current;
  if (!creating && (!current || statusOf(current.visit) === 'closed')) return;
  const general = creating || section === 'general';
  const confirm = general || event.submitter?.value !== 'draft';
  const fields = general ? GENERAL_FIELDS : SECTION_FIELDS[section];
  validationError(form);
  if (section === 'technician' && confirm && statusOf(current.visit) === 'pending') {
    validationError(form, 'Sidel y Arol deben confirmar sus formularios antes del cierre.');
    return;
  }
  try {
    const data = formValues(form, fields, confirm);
    setFormBusy(form, true);
    if (creating) await saveCreate(data);
    else await saveSection(current, section, data, confirm);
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
updateStorageStatus();
showRoute();
loadDashboard();
