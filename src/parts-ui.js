(() => {
  'use strict';

  let callbacks;
  const partDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => entities[char]);

  function displayDate(value) {
    if (!value) return '';
    const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
    return Number.isNaN(+date) ? '' : escape(partDate.format(date));
  }

  function editable(visit, role) {
    return (role === 'sidel' || role === 'customer') && visit.status !== 'closed' && visit.status !== 'cancelled';
  }

  function button(action, label, id, primary = false) {
    const classes = primary ? 'wf-btn wf-btn-primary' : 'wf-btn wf-btn-outline';
    return '<button type="button" class="' + classes + '" data-parts-action="' + action + '"' +
      (id ? ' data-part-id="' + escape(id) + '"' : '') + '>' + label + '</button>';
  }

  function recordCard(part, role, canEdit) {
    const siteQty = part.onsite ? part.onsiteQuantity : 0;
    const shippedQty = part.shipped ? (part.shippedQuantity ?? part.quantity) : 0;
    const outstanding = part.quantity - siteQty;
    const hasSiteCount = Boolean(part.onsite || part.receiptUpdatedAt);
    let status = 'Awaiting site confirmation';
    if (hasSiteCount) {
      status = siteQty === 0 ? 'No units on site' : outstanding === 0 ? 'On site' : 'Partially on site';
    }
    const edit = canEdit ? button('edit', role === 'sidel' ? 'Edit shipment' : 'Record site count', part.id) : '';
    return '<article class="wf-card pt-card" data-parts-row="' + escape(part.id) + '"><header class="pt-item-header">' +
      '<h3>' + escape(part.name) + '</h3><span class="pt-status ' + (outstanding === 0 ? 'pt-complete' : hasSiteCount ? 'pt-partial' : '') + '">' +
      status + '</span></header>' +
      '<div class="pt-item-meta"><span>Expected quantity <b>' + escape(part.quantity) + '</b></span>' +
      (part.expectedOn ? '<span>Expected arrival <b>' + displayDate(part.expectedOn) + '</b></span>' : '') + '</div>' +
      '<dl class="pt-steps"><div><dt>Sidel · Parts shipped</dt><dd>' +
      (part.shipped ? escape(shippedQty) + ' of ' + escape(part.quantity) + ' shipped' : 'Shipment unconfirmed') +
      '</dd>' + (part.shipped ? '<dd class="pt-date">' + displayDate(part.shippedDate) + '</dd>' : '') +
      '</div><div><dt>Customer · Parts on site</dt><dd>' +
      (hasSiteCount ? escape(siteQty) + ' of ' + escape(part.quantity) + ' on site' : 'Receipt unconfirmed') +
      '</dd>' + (hasSiteCount ? '<dd class="pt-date">' +
        (part.onsite ? displayDate(part.onsiteDate) : 'Count recorded ' + displayDate(part.receiptUpdatedAt)) + '</dd>' : '') +
      (outstanding > 0 ? '<dd class="pt-remaining">' + escape(outstanding) + (hasSiteCount ? ' outstanding' : ' awaiting confirmation') + '</dd>' : '') +
      '</div></dl>' + (edit ? '<div class="pt-item-actions">' + edit + '</div><div data-parts-slot></div>' : '') + '</article>';
  }

  function render(visit, role) {
    const parts = visit.parts || [];
    const canEdit = editable(visit, role);
    const add = canEdit && role === 'sidel' ? button('add', 'Add part', null, true) : '';
    return '<section class="wf-block pt-panel" data-parts-panel="' + escape(visit.id) + '" data-parts-role="' + escape(role) + '" aria-labelledby="parts-heading">' +
      '<header class="wf-block-title pt-heading"><div><h2 id="parts-heading">Parts tracking</h2>' +
      '<p>Sidel records shipments. The customer confirms the quantity physically at the plant.</p></div>' + add + '</header>' +
      '<div data-parts-add-slot></div>' +
      (parts.length ? parts.map(part => recordCard(part, role, canEdit)).join('') :
        '<div class="wf-card wf-empty"><strong>No parts listed</strong>' +
        '<span>Shipment and receipt details will appear here when a part is added.</span></div>') + '</section>';
  }

  function field(name, label, type, value, attrs = '') {
    return '<label class="wf-field"><span>' + label + '</span><input type="' + type + '" name="' + name +
      '" value="' + escape(value) + '" ' + attrs + '></label>';
  }

  function confirmationInputs(part, role) {
    const shipping = role === 'sidel';
    const prefix = shipping ? 'shipped' : 'onsite';
    const checked = !!part?.[prefix];
    const quantity = prefix + 'Quantity';
    const date = prefix + 'Date';
    const title = shipping ? 'Parts shipped' : 'Parts on site';
    return '<label class="wf-checkbox"><input type="checkbox" name="' + prefix + '" data-confirm-parts ' +
      (checked ? 'checked' : '') + '><span>' + title + '</span></label>' +
      (shipping ? '' : '<p class="pt-hint">Leave this unchecked and save to record that zero units are on site.</p>') +
      '<fieldset class="pt-confirm-fields wf-field-grid"' +
      (checked ? '' : ' disabled hidden') + '>' +
      field(quantity, shipping ? 'Total quantity shipped' : 'Total quantity on site', 'number',
        checked ? (part[quantity] ?? part.quantity) : '', 'min="1" max="' + escape(part?.quantity ?? 1) + '" step="1" inputmode="numeric" required') +
      field(date, shipping ? 'Shipment date' : 'Date confirmed on site', 'date',
        checked ? part[date] : '', 'required') + '</fieldset>';
  }

  function editor(visit, role, part, remove = false) {
    const shipping = role === 'sidel';
    const newPart = !part;
    const title = remove ? 'Remove part' : shipping ? (newPart ? 'Add part' : 'Edit shipment') : 'Record site count';
    let controls = '';
    if (remove) {
      controls = '<p>Remove <strong>' + escape(part.name) + '</strong> from this service? The change will appear in its history.</p>';
    } else {
      if (shipping) {
        controls = '<div class="wf-field-grid">' +
          field('name', 'Part name or number', 'text', part?.name, 'maxlength="200" required') +
          field('quantity', 'Expected quantity', 'number', part?.quantity ?? 1,
            'min="' + escape(Math.max(1, part?.onsiteQuantity || 0)) + '" max="' + Number.MAX_SAFE_INTEGER + '" step="1" inputmode="numeric" required') +
          field('expectedOn', 'Expected arrival (optional)', 'date', part?.expectedOn) + '</div>';
      } else {
        controls = '<p><strong>' + escape(part.name) + '</strong> · ' + escape(part.quantity) + ' expected</p>';
      }
      controls += confirmationInputs(part, role);
    }
    return '<form class="wf-form pt-editor" data-parts-form data-visit-id="' + escape(visit.id) +
      '" data-part-id="' + escape(part?.id) + '" data-version="' + escape(part?.updatedAt) +
      '" data-remove="' + remove + '"><h3>' + title + '</h3>' + controls +
      '<div class="pt-signature wf-field-grid">' + field('signedBy', 'Recorded by', 'text', callbacks?.getSigner?.() || '', 'maxlength="120" required autocomplete="name"') +
      '<label class="wf-field"><span>Reason for change</span><textarea name="reason" rows="2" maxlength="1000" required></textarea></label></div>' +
      '<p class="wf-form-error" role="alert" hidden></p><div class="wf-actions">' +
      (shipping && part && !remove && !part.receiptUpdatedAt && !part.onsite ? button('remove', 'Remove part', part.id) : '') +
      button('dismiss', remove ? 'Keep part' : 'Cancel', part?.id) +
      '<button type="submit" class="wf-btn ' + (remove ? 'wf-btn-danger' : 'wf-btn-primary') + '">' +
      (remove ? 'Confirm removal' : 'Save ' + (newPart ? 'part' : shipping ? 'shipment' : 'site count')) + '</button></div></form>';
  }

  function localDay() {
    const date = new Date();
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }

  function toggleConfirmation(event) {
    const box = event.target;
    if (!box.matches?.('[data-confirm-parts]')) return;
    const form = box.form;
    const fields = form.querySelector('.pt-confirm-fields');
    fields.disabled = fields.hidden = !box.checked;
    if (!box.checked) return;
    const day = form.elements.namedItem(box.name + 'Date');
    if (!day.value) day.value = localDay();
    const qty = form.elements.namedItem(box.name + 'Quantity');
    const expected = form.elements.namedItem('quantity');
    if (expected) qty.max = expected.value || Number.MAX_SAFE_INTEGER;
    if (!qty.value) {
      const part = callbacks.current()?.parts?.find(item => item.id === form.dataset.partId);
      qty.value = form.elements.namedItem('quantity')?.value || part?.quantity || '';
    }
  }

  function updateQuantityLimit(event) {
    const planned = event.target;
    if (planned.matches?.('form[data-parts-form] input[name="quantity"]')) {
      planned.form.elements.namedItem('shippedQuantity').max = planned.value || Number.MAX_SAFE_INTEGER;
    }
  }

  function handleClick(event) {
    const control = event.target.closest?.('button[data-parts-action]');
    if (!control) return;
    const panel = control.closest('[data-parts-panel]');
    const visit = callbacks.current();
    const role = panel?.dataset.partsRole;
    if (!visit || panel?.dataset.partsPanel !== visit.id || role !== window.FIELD_SERVICE_PILOT.profile || !editable(visit, role)) return;
    const action = control.dataset.partsAction;
    const row = control.closest('[data-parts-row]');
    const slot = row ? row.querySelector('[data-parts-slot]') : panel.querySelector('[data-parts-add-slot]');
    const part = visit.parts?.find(item => item.id === control.dataset.partId);
    if (action === 'dismiss') {
      slot.replaceChildren();
      panel.classList.remove('pt-editing');
      (row || panel).querySelector(row ? '[data-parts-action="edit"]' : '[data-parts-action="add"]')?.focus();
      return;
    }
    if (!['edit', 'add', 'remove'].includes(action) || (action !== 'edit' && role !== 'sidel') || (action !== 'add' && !part)) return;
    panel.classList.add('pt-editing');
    slot.innerHTML = editor(visit, role, part, action === 'remove');
    slot.querySelector('input:not(:disabled), textarea')?.focus();
  }

  function showError(form, message, fieldName) {
    const error = form.querySelector('[role="alert"]');
    error.textContent = message;
    error.hidden = !message;
    if (fieldName) {
      const input = form.elements.namedItem(fieldName);
      input?.setAttribute('aria-invalid', 'true');
      input?.focus();
    }
  }

  async function handleSubmit(event) {
    const form = event.target;
    if (!form.matches?.('form[data-parts-form]')) return;
    event.preventDefault();
    if (form.getAttribute('aria-busy') === 'true') return;
    const visit = callbacks.current();
    const role = form.closest('[data-parts-panel]').dataset.partsRole;
    if (!visit || visit.id !== form.dataset.visitId || role !== window.FIELD_SERVICE_PILOT.profile || !editable(visit, role)) {
      showError(form, 'Reopen this service to edit its parts.');
      return;
    }
    form.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
    showError(form, '');
    const fields = new FormData(form);
    const text = name => String(fields.get(name) ?? '').trim();
    const id = form.dataset.partId;
    const data = id ? { id } : {};
    const signedBy = text('signedBy');
    const reason = text('reason');
    if (!signedBy || !reason) {
      showError(form, signedBy ? 'Enter a reason for this change.' : 'Enter your name.', signedBy ? 'reason' : 'signedBy');
      return;
    }
    if (form.dataset.remove === 'true') data.remove = true;
    else {
      const shipping = role === 'sidel';
      if (shipping) {
        Object.assign(data, { name: text('name'), quantity: Number(text('quantity')), expectedOn: text('expectedOn') });
        if (!data.name) {
          showError(form, 'Enter the part name or number.', 'name');
          return;
        }
      }
      const prefix = shipping ? 'shipped' : 'onsite';
      data[prefix] = fields.has(prefix);
      data[prefix + 'Quantity'] = data[prefix] ? Number(text(prefix + 'Quantity')) : 0;
      data[prefix + 'Date'] = data[prefix] ? text(prefix + 'Date') : '';
    }
    const body = { section: 'parts', data, signedBy, reason };
    if (id) body.expectedUpdatedAt = form.dataset.version;
    const submit = form.querySelector('button[type="submit"]');
    form.setAttribute('aria-busy', 'true');
    submit.disabled = true;
    try {
      await callbacks.save(visit, body);
    } catch (error) {
      showError(form, error.message || 'The part could not be saved.');
    } finally {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
    }
  }

  function bind(handlers) {
    if (!callbacks) {
      document.addEventListener('click', handleClick);
      document.addEventListener('change', toggleConfirmation);
      document.addEventListener('input', updateQuantityLimit);
      document.addEventListener('submit', handleSubmit);
    }
    callbacks = handlers;
  }

  window.FIELD_SERVICE_PARTS = Object.freeze({ render, bind });
})();
