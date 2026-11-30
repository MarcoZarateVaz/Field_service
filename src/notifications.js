(() => {
  const storageKey = 'field-service.pilot.notifications.v1';
  const roleNames = { sidel: 'Sidel', arol: 'Arol', customer: 'Customer', technician: 'Technician' };
  const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const bell = document.getElementById('notifications-button');
  const badge = document.getElementById('notifications-count');
  const dialog = document.getElementById('notifications-dialog');
  const close = document.getElementById('notifications-close');
  const list = document.getElementById('notifications-list');
  const empty = document.getElementById('notifications-empty');
  const readAll = document.getElementById('notifications-read-all');
  const realReads = new Set();
  const sampleReads = new Set();
  let activeProfile = 'administrator';
  let items = [];

  function loadReads() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey));
      if (!Array.isArray(saved)) return;
      for (const key of saved) {
        if (typeof key === 'string') realReads.add(key);
      }
    } catch {
      // Read receipts remain available in memory when browser storage is unavailable.
    }
  }

  function saveReads() {
    loadReads();
    try {
      window.localStorage.setItem(storageKey, JSON.stringify([...realReads]));
    } catch {
      // Keep this session's read receipts even when the browser cannot save them.
    }
  }

  function forProfile(records, sample) {
    const results = [];
    for (const visit of records) {
      const cancellation = visit?.cancellation;
      if (!cancellation || typeof visit.id !== 'string' || !Object.hasOwn(roleNames, cancellation.role) || cancellation.role === activeProfile) continue;
      const date = new Date(cancellation.at);
      if (!cancellation.at || !Number.isFinite(date.getTime())) continue;
      results.push({ visit, cancellation, date, sample, key: JSON.stringify([activeProfile, visit.id, cancellation.at]) });
    }
    return results;
  }

  function isUnread(item) {
    return !(item.sample ? sampleReads : realReads).has(item.key);
  }

  function markRead(entries) {
    let changedReal = false;
    for (const item of entries) {
      if (!isUnread(item)) continue;
      if (item.sample) sampleReads.add(item.key);
      else {
        realReads.add(item.key);
        changedReal = true;
      }
    }
    if (changedReal) saveReads();
    render();
  }

  function element(tag, className, value) {
    const result = document.createElement(tag);
    if (className) result.className = className;
    if (value) result.textContent = value;
    return result;
  }

  function renderItem(item) {
    const { visit, cancellation, date, sample } = item;
    const unread = isUnread(item);
    const row = element('li', unread ? 'notification-item is-unread' : 'notification-item');
    const title = element('a', 'notification-title', visit.title || visit.id);
    title.href = '#visit/' + encodeURIComponent(visit.id);
    title.addEventListener('click', () => {
      if (dialog.open) dialog.close();
      markRead([item]);
    });

    const meta = element('div', 'notification-meta');
    meta.append(element('span', 'status-badge status-cancelled', 'Cancelled'), element('span', '', visit.id));
    if (sample) meta.append(element('span', 'notification-sample', 'Sample'));
    if (unread) meta.append(element('span', 'notification-unread', 'Unread'));

    const actor = element('p', 'notification-meta');
    actor.append(element('span', '', `Cancelled by ${cancellation.signedBy} (${roleNames[cancellation.role]})`));
    const when = element('time', '', dateFormatter.format(date));
    when.dateTime = date.toISOString();
    actor.append(when);
    row.append(title, meta, actor, element('p', 'notification-reason', cancellation.reason));
    return row;
  }

  function render() {
    const unread = items.filter(isUnread).length;
    const allowed = Object.hasOwn(roleNames, activeProfile);
    bell.hidden = !allowed;
    badge.hidden = !unread;
    badge.textContent = unread > 99 ? '99+' : String(unread);
    bell.setAttribute('aria-label', unread ? `Notifications (${unread} unread)` : 'Notifications');
    if (!dialog.open) return;
    list.replaceChildren(...items.map(renderItem));
    list.hidden = !items.length;
    empty.hidden = Boolean(items.length);
    readAll.hidden = !unread;
  }

  function sync({ profile, visits = [], samples = [] }) {
    if (profile !== activeProfile && dialog.open) dialog.close();
    activeProfile = profile;
    loadReads();
    items = Object.hasOwn(roleNames, profile)
      ? [...forProfile(visits, false), ...forProfile(samples, true)].sort((first, second) => second.date - first.date)
      : [];
    render();
  }

  function open() {
    if (bell.hidden || dialog.open) return;
    dialog.showModal();
    render();
    close.focus();
  }

  close.addEventListener('click', () => dialog.close());
  readAll.addEventListener('click', () => {
    markRead(items);
    close.focus();
  });
  window.FIELD_SERVICE_NOTIFICATIONS = Object.freeze({ sync, open });
})();
