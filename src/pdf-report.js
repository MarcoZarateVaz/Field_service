(() => {
  const PAGE_WIDTH = 612;
  const PAGE_HEIGHT = 792;
  const MARGIN = 44;
  const BODY_WIDTH = PAGE_WIDTH - MARGIN * 2;
  const BODY_BOTTOM = 734;
  const TEXT_LINE = 14;
  const ROW_LABEL_WIDTH = 167;
  const ROW_VALUE_WIDTH = BODY_WIDTH - ROW_LABEL_WIDTH - 18;
  const COLORS = {
    navy: '0.05 0.10 0.18',
    navyLight: '0.10 0.17 0.27',
    ink: '0.10 0.16 0.24',
    muted: '0.33 0.40 0.48',
    light: '0.74 0.80 0.85',
    paper: '1 1 1',
    pale: '0.94 0.96 0.98',
    divider: '0.88 0.91 0.94',
    lime: '0.78 0.93 0.25',
    cancelled: '0.40 0.22 0.49',
    cancelledBg: '0.95 0.91 0.98',
    warning: '0.54 0.23 0.10',
    positive: '0.20 0.36 0.12',
  };
  const ROLES = {
    administrator: 'Administrator', sidel: 'Sidel', arol: 'Arol', customer: 'Customer',
    technician: 'Technician', system: 'System',
  };
  const STATUS = {
    pending: 'Pending Confirmation',
    ready: 'Ready for Visit',
    closed: 'Closed',
    cancelled: 'Cancelled',
  };
  const CONFIRMATIONS = ['sidel', 'arol', 'customer'];
  const AUDIT_TYPES = {
    created: 'Service created',
    edited: 'Service updated',
    'draft-saved': 'Form draft saved',
    confirmed: 'Form confirmed',
    closed: 'Service closed',
    cancelled: 'Service cancelled',
    rescheduled: 'Service rescheduled',
    'technician-replaced': 'Arol field technician replaced',
    'personnel-changed': 'Assigned personnel changed',
    'part-added': 'Part added',
    'part-updated': 'Part updated',
    'part-received': 'Part receipt recorded',
    'part-removed': 'Part removed',
    migrated: 'Legacy record migrated',
    'backup-imported': 'Backup imported',
  };
  const PART_FIELDS = {
    name: { label: 'Part name' },
    quantity: { label: 'Expected quantity' },
    shipped: { label: 'Shipped', type: 'checkbox' },
    shippedQuantity: { label: 'Shipped quantity' },
    shippedDate: { label: 'Shipment date', type: 'date' },
    expectedOn: { label: 'Expected arrival', type: 'date' },
    onsite: { label: 'On site', type: 'checkbox' },
    onsiteQuantity: { label: 'On-site quantity' },
    onsiteDate: { label: 'Receipt date', type: 'date' },
    receiptReported: { label: 'Receipt reported', type: 'checkbox' },
    receiptUpdatedAt: { label: 'Receipt recorded', type: 'timestamp' },
  };
  const DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
  const STAMP_FORMAT = new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  });

  // Helvetica glyph widths in PDF font units, ordered by printable ASCII.
  const REGULAR_WIDTHS = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
  ];
  const BOLD_WIDTHS = [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
    611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
  ];
  const WIN_ANSI = {
    '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136,
    '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147,
    '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155,
    'œ': 156, 'ž': 158, 'Ÿ': 159,
  };
  const EXTRA_WIDTHS = {
    '…': 1000, '—': 1000, '–': 556, '·': 278, '•': 350, '’': 222, '‘': 222,
    '“': 333, '”': 333, '°': 400, 'æ': 889, 'Æ': 1000, 'Œ': 1000, 'œ': 944, 'ß': 611,
  };

  function supported(character) {
    const code = character.codePointAt(0);
    return (code >= 32 && code <= 126) || (code >= 160 && code <= 255) ||
      Object.hasOwn(WIN_ANSI, character);
  }

  function cleanText(value) {
    const normalized = String(value ?? '').normalize('NFC')
      .replace(/\r\n?/g, '\n')
      .replace(/[\t\u202f\u2009\u00a0]/g, ' ')
      .replace(/[\u200b\u200c\u200d\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\u00ad]/g, '')
      .replace(/\u2212/g, '-');
    let result = '';
    for (const character of normalized) {
      if (character === '\n' || supported(character)) {
        result += character;
      } else if (character >= ' ') {
        const plain = character.normalize('NFKD').replace(/\p{M}/gu, '');
        result += plain && [...plain].every(supported) ? plain : '?';
      }
    }
    return result;
  }

  function winAnsiHex(value) {
    let result = '';
    for (const character of value) {
      const byte = WIN_ANSI[character] ?? character.charCodeAt(0);
      result += byte.toString(16).padStart(2, '0');
    }
    return result;
  }

  function textWidth(value, size, bold) {
    const widths = bold ? BOLD_WIDTHS : REGULAR_WIDTHS;
    let units = 0;
    for (const character of value) {
      const ascii = character.normalize('NFD').charCodeAt(0) - 32;
      units += EXTRA_WIDTHS[character] ?? widths[ascii] ?? 750;
    }
    return units * size / 1000;
  }

  function wrapText(value, width, size, bold = false) {
    const lines = [];
    for (const paragraph of cleanText(value).split('\n')) {
      let line = '';
      for (const word of paragraph.trim().split(/\s+/u)) {
        if (!word) continue;
        const candidate = line ? line + ' ' + word : word;
        if (textWidth(candidate, size, bold) <= width) {
          line = candidate;
          continue;
        }
        if (line) lines.push(line);
        line = '';
        // Bound uninterrupted text such as file references and serial numbers.
        for (const character of word) {
          if (line && textWidth(line + character, size, bold) > width) {
            lines.push(line);
            line = '';
          }
          line += character;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function ellipsis(value, width, size, bold) {
    let line = value;
    while (line && textWidth(line + '…', size, bold) > width) {
      line = line.slice(0, -1);
    }
    return line + '…';
  }

  function dateLabel(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(+date) ? value : DATE_FORMAT.format(date);
  }

  function timestampLabel(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(+date) ? value : STAMP_FORMAT.format(date);
  }

  function hasValue(value, field) {
    if (field.type === 'checkbox') return field.required ? value === true : typeof value === 'boolean';
    return typeof value === 'string' ? value.trim() !== '' : value !== undefined && value !== null;
  }

  function displayValue(value, field, options) {
    if (field.type === 'checkbox') return value ? 'Yes' : 'No';
    if (field.type === 'date') return dateLabel(value);
    return field.type === 'select' && Object.hasOwn(options, value) ? options[value] : value;
  }

  function sectionOf(visit, role) {
    return visit.sections?.[role] || {};
  }

  function reportContent(visit, schema) {
    const technician = sectionOf(visit, 'technician');
    const historical = technician.submitted && !Object.hasOwn(visit.sections || {}, 'customer');
    const confirmingRoles = historical ? CONFIRMATIONS.filter(role => role !== 'customer') : CONFIRMATIONS;
    const confirmedCount = confirmingRoles.filter(role => sectionOf(visit, role).submitted).length;
    const status = visit.cancellation ? 'cancelled' : technician.submitted ? 'closed' :
      confirmedCount === confirmingRoles.length ? 'ready' : 'pending';
    const roles = historical ? [...confirmingRoles, 'technician'] : [...CONFIRMATIONS, 'technician'];
    const sections = [{ title: 'General details', fields: schema.GENERAL_FIELDS, data: visit }];
    for (const role of roles) {
      const section = sectionOf(visit, role);
      const data = section.data || {};
      const title = role === 'technician' ? 'Technician report' : ROLES[role] + ' form';
      const historicalArol = historical && role === 'arol' && !data.assignedTechnician && visit.technician;
      sections.push({
        title,
        fields: schema.SECTION_FIELDS[role],
        data: historicalArol ? { ...data, assignedTechnician: visit.technician } : data,
      });
    }
    for (const section of sections) {
      section.required = section.fields.filter(field => field.required);
      section.missing = section.required.filter(field => !hasValue(section.data[field.key], field));
    }
    const requiredCount = sections.reduce((total, section) => total + section.required.length, 0);
    const missingCount = sections.reduce((total, section) => total + section.missing.length, 0);
    return { historical, confirmedCount, confirmingRoles, status, sections, requiredCount, missingCount };
  }

  function drawText(page, value, x, baseline, { size = 10, bold = false, color = COLORS.ink } = {}) {
    const content = cleanText(value).replace(/\n/g, ' ');
    if (content) {
      page.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + color + ' rg 1 0 0 1 ' +
        x + ' ' + (PAGE_HEIGHT - baseline) + ' Tm <' + winAnsiHex(content) + '> Tj ET');
    }
  }

  function drawBox(page, x, top, width, height, color) {
    page.push(color + ' rg ' + x + ' ' + (PAGE_HEIGHT - top - height) + ' ' + width + ' ' + height + ' re f');
  }

  function drawRule(page, x, top, width, color = COLORS.divider) {
    drawBox(page, x, top, width, 0.5, color);
  }

  function firstLine(value, width, size, bold = false) {
    const lines = wrapText(value, width, size, bold);
    return lines.length > 1 ? ellipsis(lines[0], width, size, bold) : lines[0];
  }

  function makeLayout(visit, status, generatedAt) {
    const pages = [];
    let page;
    let top;
    const title = visit.title || 'Service visit';
    const identifier = visit.id || 'Service visit';

    function newPage() {
      page = [];
      pages.push(page);
      const first = pages.length === 1;
      const headerHeight = first ? 147 : 68;
      drawBox(page, 0, 0, PAGE_WIDTH, headerHeight, COLORS.navy);
      drawBox(page, MARGIN, 23, 16, 3, COLORS.lime);
      drawText(page, 'FIELD SERVICE', MARGIN + 23, 28, { size: 10, bold: true, color: COLORS.paper });
      drawText(page, 'SIDEL  /  AROL', MARGIN + 113, 28, { size: 9, color: COLORS.light });

      const statusText = STATUS[status].toUpperCase();
      const statusWidth = Math.ceil(textWidth(statusText, 8, true)) + 18;
      const chipX = PAGE_WIDTH - MARGIN - statusWidth;
      const chipColor = status === 'cancelled' ? COLORS.cancelledBg : COLORS.lime;
      drawBox(page, chipX, 16, statusWidth, 20, chipColor);
      drawText(page, statusText, chipX + 9, 29, {
        size: 8, bold: true, color: status === 'cancelled' ? COLORS.cancelled : COLORS.navy,
      });

      if (first) {
        drawText(page, 'SERVICE VISIT REPORT', MARGIN, 54, { size: 9, bold: true, color: COLORS.light });
        const lines = wrapText(title, BODY_WIDTH - 4, 24, true);
        drawText(page, lines[0], MARGIN, 83, { size: 24, bold: true, color: COLORS.paper });
        if (lines.length > 1) {
          const titleLine = lines.length > 2 ? ellipsis(lines[1], BODY_WIDTH - 4, 24, true) : lines[1];
          drawText(page, titleLine, MARGIN, 109, { size: 24, bold: true, color: COLORS.paper });
        }
        const meta = [identifier, visit.client, visit.plant].filter(Boolean).join('  ·  ');
        drawText(page, firstLine(meta, BODY_WIDTH - 4, 10), MARGIN, 131, { size: 10, color: COLORS.light });
      } else {
        const meta = identifier + '  ·  ' + title;
        drawText(page, firstLine(meta, BODY_WIDTH, 10), MARGIN, 53, { size: 10, color: COLORS.light });
      }
      top = headerHeight + 19;
    }

    function ensure(height) {
      if (top + height > BODY_BOTTOM) newPage();
    }

    function heading(value, detail = '', minimumContent = 32) {
      ensure(36 + minimumContent);
      drawBox(page, MARGIN, top, BODY_WIDTH, 27, COLORS.navyLight);
      drawText(page, value, MARGIN + 10, top + 18, { size: 12, bold: true, color: COLORS.paper });
      if (detail) {
        const x = Math.floor(PAGE_WIDTH - MARGIN - 10 - textWidth(detail, 9, true));
        drawText(page, detail, x, top + 17, { size: 9, bold: true, color: COLORS.light });
      }
      top += 36;
    }

    function subsection(value) {
      ensure(49);
      drawText(page, value.toUpperCase(), MARGIN + 4, top + 10, {
        size: 8, bold: true, color: COLORS.muted,
      });
      top += 18;
    }

    function row(label, value, color = COLORS.ink) {
      const valueX = MARGIN + ROW_LABEL_WIDTH + 11;
      const labelLines = wrapText(label, ROW_LABEL_WIDTH - 12, 9.5, true);
      const valueLines = wrapText(value, ROW_VALUE_WIDTH, 10);
      let offset = 0;
      do {
        const caption = offset ? wrapText(label + ' (continued)', ROW_LABEL_WIDTH - 12, 9.5, true) : labelLines;
        ensure(Math.max(caption.length, Math.min(2, valueLines.length - offset)) * TEXT_LINE + 8);
        const available = Math.floor((BODY_BOTTOM - top - 8) / TEXT_LINE);
        const take = Math.min(valueLines.length - offset, available);
        for (const [index, line] of caption.entries()) {
          drawText(page, line, MARGIN + 4, top + 11 + TEXT_LINE * index, {
            size: 9.5, bold: true, color: COLORS.muted,
          });
        }
        for (let index = 0; index < take; index++) {
          drawText(page, valueLines[offset + index], valueX, top + 11 + TEXT_LINE * index, { color });
        }
        offset += take;
        top += Math.max(caption.length, take) * TEXT_LINE + 7;
        drawRule(page, MARGIN, top - 2, BODY_WIDTH);
      } while (offset < valueLines.length);
    }

    function note(value, color = COLORS.muted) {
      for (const line of wrapText(value, BODY_WIDTH - 16, 10)) {
        ensure(17);
        drawText(page, line, MARGIN + 4, top + 11, { color });
        top += TEXT_LINE;
      }
      top += 8;
    }

    function space() {
      top += 12;
    }

    function metrics(confirmedCount, confirmationCount, filledCount, requiredCount) {
      const columns = [
        ['CONFIRMATIONS', confirmedCount + ' of ' + confirmationCount, 'Parties confirmed'],
        ['REQUIRED FIELDS', filledCount + ' of ' + requiredCount, 'Required fields filled'],
      ];
      drawBox(page, MARGIN, top, BODY_WIDTH, 67, COLORS.pale);
      for (const [index, [label, value, detail]] of columns.entries()) {
        const x = MARGIN + 12 + index * BODY_WIDTH / 2;
        drawText(page, label, x, top + 16, { size: 9, bold: true, color: COLORS.muted });
        drawText(page, value, x, top + 40, { size: 22, bold: true });
        drawText(page, detail, x, top + 55, { size: 9, color: COLORS.muted });
      }
      top += 79;
    }

    function finish() {
      const stamp = timestampLabel(generatedAt);
      for (const [index, entry] of pages.entries()) {
        drawRule(entry, MARGIN, 750, BODY_WIDTH);
        drawText(entry, 'Generated ' + stamp, MARGIN, 765, { size: 8, color: COLORS.muted });
        const count = 'Page ' + (index + 1) + ' of ' + pages.length;
        const counterX = Math.floor(PAGE_WIDTH - MARGIN - textWidth(count, 8, true));
        drawText(entry, count, counterX, 765, { size: 8, bold: true, color: COLORS.muted });
      }
      return pages;
    }

    newPage();
    return { heading, subsection, row, note, space, metrics, ensure, finish };
  }

  function confirmationDetail(section) {
    if (section.submitted) return section.data?.confirmedBy ? 'Confirmed by ' + section.data.confirmedBy : 'Confirmed';
    return section.updatedAt ? 'Awaiting confirmation · Draft saved' : 'Awaiting confirmation';
  }

  function withTimestamp(detail, value) {
    return value ? detail + ' · ' + timestampLabel(value) : detail;
  }

  function describeConfirmations(report, visit, historical) {
    report.heading('Confirmation status');
    for (const role of CONFIRMATIONS) {
      if (role === 'customer' && historical) {
        report.row(ROLES[role], 'Historical service · Customer confirmation tracking began later');
        continue;
      }
      const section = sectionOf(visit, role);
      report.row(ROLES[role], withTimestamp(confirmationDetail(section), section.updatedAt),
        section.submitted ? COLORS.positive : COLORS.muted);
    }
    const technician = sectionOf(visit, 'technician');
    const technicianStatus = technician.submitted ? 'Service closed' : technician.updatedAt ? 'Report draft saved' : 'Report awaiting completion';
    report.row(ROLES.technician, withTimestamp(technicianStatus, technician.updatedAt));
    report.space();
  }

  function describeCancellation(report, cancellation) {
    report.heading('Cancellation');
    report.row('Signed by', cancellation.signedBy);
    report.row('Role', ROLES[cancellation.role] || cancellation.role);
    report.row('Cancelled on', timestampLabel(cancellation.at));
    report.row('Reason', cancellation.reason, COLORS.warning);
    report.space();
  }

  function units(count) {
    return count + (count === 1 ? ' unit' : ' units');
  }

  function partDispatch(part) {
    if (!part.shipped) return 'Awaiting dispatch confirmation\n' + units(part.quantity) + ' awaiting dispatch';
    const shipped = part.shippedQuantity ?? part.quantity;
    const lines = [shipped < part.quantity ? 'Partially shipped' : 'Shipped'];
    lines.push(shipped + ' of ' + units(part.quantity) + ' shipped' +
      (part.shippedDate ? ' · ' + dateLabel(part.shippedDate) : ''));
    if (shipped < part.quantity) lines.push(units(part.quantity - shipped) + ' awaiting dispatch');
    return lines.join('\n');
  }

  function partReceipt(part) {
    if (!part.onsite && !part.receiptUpdatedAt) {
      return 'Awaiting site confirmation\n' + units(part.quantity) + ' awaiting confirmation';
    }
    const received = part.onsite ? (part.onsiteQuantity ?? part.quantity) : 0;
    const state = !received ? 'No units on site' : received < part.quantity ? 'Partially on site' : 'On site';
    const lines = [state, received + ' of ' + units(part.quantity) + ' on site' +
      (part.onsiteDate ? ' · ' + dateLabel(part.onsiteDate) : '')];
    if (received < part.quantity) lines.push(units(part.quantity - received) + ' outstanding');
    if (part.receiptUpdatedAt) lines.push('Receipt recorded ' + timestampLabel(part.receiptUpdatedAt));
    return lines.join('\n');
  }

  function describeParts(report, parts) {
    const count = parts.length;
    report.heading('Parts tracking', count + (count === 1 ? ' part' : ' parts'),
      count ? partBlockHeight(parts[0]) : 32);
    if (!count) report.note('No part records are available for this service.');
    for (const part of parts) {
      report.ensure(partBlockHeight(part));
      report.row('Part', part.name);
      report.row('Expected quantity', part.quantity);
      if (part.expectedOn) report.row('Expected arrival', dateLabel(part.expectedOn));
      report.row('Sidel dispatch', partDispatch(part), part.shipped ? COLORS.ink : COLORS.muted);
      report.row('Customer receipt', partReceipt(part),
        part.onsite && (part.onsiteQuantity ?? part.quantity) === part.quantity ? COLORS.positive : COLORS.ink);
      report.space();
    }
    if (!count) report.space();
  }

  function partBlockHeight(part) {
    const values = [part.name, part.quantity, partDispatch(part), partReceipt(part)];
    if (part.expectedOn) values.push(dateLabel(part.expectedOn));
    return values.reduce((height, value) => height + wrapText(value, ROW_VALUE_WIDTH, 10).length * TEXT_LINE + 7, 2);
  }

  function readableName(key) {
    const words = String(key ?? '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[._-]+/g, ' ').trim();
    return words.slice(0, 1).toUpperCase() + words.slice(1);
  }

  function auditField(path, schema, partNames) {
    const [group, key, property] = path.split('.');
    if (path === 'status') return { label: 'Service status', type: 'status' };
    if (group === 'parts') {
      const field = PART_FIELDS[property] || { label: readableName(property || 'part') };
      const part = partNames.get(key);
      return { ...field, label: 'Parts · ' + (part ? part + ' · ' : '') + field.label };
    }
    if (group === 'cancellation') {
      const label = 'Cancellation · ' + ({ at: 'Cancelled on', signedBy: 'Signed by' }[key] || readableName(key));
      return { label, type: key === 'at' ? 'timestamp' : key === 'role' ? 'role' : undefined };
    }
    const fields = group === 'general' ? schema.GENERAL_FIELDS : schema.SECTION_FIELDS[group];
    if (fields) {
      const owner = group === 'general' ? 'General details' : ROLES[group] || readableName(group);
      if (key === 'submitted') {
        return group === 'technician'
          ? { label: 'Technician closeout', type: 'closeout' }
          : { label: owner + ' confirmation', type: 'confirmation' };
      }
      const field = fields.find(candidate => candidate.key === key);
      return { ...field, label: owner + ' · ' + (field?.label || readableName(key || group)) };
    }
    return { label: readableName(path) };
  }

  function auditValue(value, field, options) {
    if (value === null || value === undefined || value === '') return 'Blank';
    if (field.type === 'status') return Object.hasOwn(STATUS, value) ? STATUS[value] : readableName(value);
    if (field.type === 'role') return Object.hasOwn(ROLES, value) ? ROLES[value] : readableName(value);
    if (field.type === 'timestamp') return timestampLabel(value);
    if (field.type === 'confirmation') return value ? 'Confirmed' : 'Pending confirmation';
    if (field.type === 'closeout') return value ? 'Closed' : 'Open';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return displayValue(value, field, options);
  }

  function describeHistory(report, visit, schema) {
    const entries = visit.audit || [];
    report.heading('Change history', entries.length + (entries.length === 1 ? ' entry' : ' entries'), entries.length ? 82 : 32);
    if (!entries.length) {
      report.note('No detailed change history is available for this service.');
      if (visit.createdAt) report.row('Record created', timestampLabel(visit.createdAt));
      if (visit.updatedAt) report.row('Last saved', timestampLabel(visit.updatedAt));
      return;
    }
    const partNames = new Map((visit.parts || []).map(part => [part.id, part.name]));
    // Read backward from the current part names so changes use the name at the time.
    const history = [...entries].reverse();
    for (const entry of history) {
      const changes = entry.changes || [];
      for (const change of changes) {
        const name = /^parts\.([^.]+)\.name$/.exec(change.path);
        if (name && (change.after || change.before)) partNames.set(name[1], change.after || change.before);
      }
      const role = ROLES[entry.role] || readableName(entry.role || 'unrecorded role');
      const actor = entry.signedBy ? entry.signedBy + ' (' + role + ')' : role;
      const event = AUDIT_TYPES[entry.type] || readableName(entry.type);
      report.ensure(82);
      report.row(event, withTimestamp(actor, entry.at));
      if (entry.reason) report.row('Reason', entry.reason);
      for (const change of changes) {
        const field = auditField(change.path, schema, partNames);
        const before = auditValue(change.before, field, schema.FIELD_OPTION_LABELS);
        const after = auditValue(change.after, field, schema.FIELD_OPTION_LABELS);
        report.row(field.label, 'Before  ' + before + '\nAfter  ' + after);
      }
      for (const change of changes) {
        const name = /^parts\.([^.]+)\.name$/.exec(change.path);
        if (!name) continue;
        if (change.before) partNames.set(name[1], change.before);
        else partNames.delete(name[1]);
      }
      report.space();
    }
  }

  function describeMissing(report, sections, missingCount) {
    report.heading('Missing required fields', missingCount + ' missing');
    if (!missingCount) report.note('All required fields are filled.');
    for (const section of sections) {
      if (section.missing.length) {
        report.row(section.title, section.missing.map(field => field.label).join('\n'), COLORS.warning);
      }
    }
    report.space();
  }

  function describeSection(report, section, options) {
    const count = section.required.length;
    report.heading(section.title, (count - section.missing.length) + ' of ' + count + ' required fields filled');
    const filled = section.fields.filter(field => hasValue(section.data[field.key], field));
    if (!filled.length) report.note('No field values recorded.');
    let group;
    for (const field of filled) {
      if (field.group && field.group !== group) {
        group = field.group;
        report.subsection(group);
      }
      report.row(field.label, displayValue(section.data[field.key], field, options));
    }
    const blankOptional = section.fields.filter(field => !field.required && !filled.includes(field));
    if (blankOptional.length) {
      report.row('Blank optional fields', blankOptional.map(field => field.label).join(' · '), COLORS.muted);
    }
    report.space();
  }

  function makePdf(pageCommands, title, generatedAt) {
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R /Lang (en-US) /ViewerPreferences << /DisplayDocTitle true >> >>',
      '',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    ];
    const pageIds = [];
    for (const commands of pageCommands) {
      const pageId = objects.length + 1;
      const stream = commands.join('\n') + '\n';
      pageIds.push(pageId + ' 0 R');
      objects.push(
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PAGE_WIDTH + ' ' + PAGE_HEIGHT +
          '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (pageId + 1) + ' 0 R >>',
        '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream',
      );
    }
    objects[1] = '<< /Type /Pages /Count ' + pageIds.length + ' /Kids [' + pageIds.join(' ') + '] >>';
    const safeTitle = cleanText(title).replace(/\n/g, ' ');
    const pdfDate = generatedAt.toISOString().slice(0, 19).replace(/\D/g, '') + 'Z';
    const infoId = objects.push('<< /Title <' + winAnsiHex(safeTitle) +
      '> /Creator (Field Service) /CreationDate (D:' + pdfDate + ') >>');

    // All serialized characters are ASCII, so string lengths equal byte offsets.
    let file = '%PDF-1.4\n';
    const xref = ['0000000000 65535 f \n'];
    for (const [index, object] of objects.entries()) {
      xref.push(String(file.length).padStart(10, '0') + ' 00000 n \n');
      file += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
    }
    const start = file.length;
    file += 'xref\n0 ' + xref.length + '\n' + xref.join('') + 'trailer\n<< /Size ' + xref.length +
      ' /Root 1 0 R /Info ' + infoId + ' 0 R >>\nstartxref\n' + start + '\n%%EOF\n';
    return new TextEncoder().encode(file);
  }

  function create(visit, { GENERAL_FIELDS, SECTION_FIELDS, FIELD_OPTION_LABELS = {} }, generatedAt = new Date()) {
    const content = reportContent(visit, { GENERAL_FIELDS, SECTION_FIELDS });
    const report = makeLayout(visit, content.status, generatedAt);
    report.metrics(content.confirmedCount, content.confirmingRoles.length,
      content.requiredCount - content.missingCount, content.requiredCount);
    if (visit.cancellation) describeCancellation(report, visit.cancellation);
    describeConfirmations(report, visit, content.historical);
    describeMissing(report, content.sections, content.missingCount);
    describeParts(report, visit.parts || []);
    for (const section of content.sections) describeSection(report, section, FIELD_OPTION_LABELS);
    describeHistory(report, visit, { GENERAL_FIELDS, SECTION_FIELDS, FIELD_OPTION_LABELS });
    return makePdf(report.finish(), 'Field Service · ' + (visit.id || visit.title || 'Visit report'), generatedAt);
  }

  function download(visit, schema) {
    const pdf = create(visit, schema);
    const url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
    const anchor = document.createElement('a');
    const id = String(visit.id || 'visit').replace(/[^a-zA-Z0-9_-]/g, '-');
    anchor.href = url;
    anchor.download = id + '-service-report.pdf';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return anchor.download;
  }

  window.FIELD_SERVICE_PDF = Object.freeze({ create, download });
})();
