/* ═══════════════════════════════════════════════════════
   intel-board.js — live System / Personnel / Logs / Threats
   panels on the ISC Internal Portal.

   Data: Firestore collection `isc_board`, one document per entry:
     { panel: "system"|"personnel"|"logs"|"threats",
       title, sub, body, tag, level, order,
       updatedAt (server time), updatedBy (email) }

   Who can read/write is decided by the Firestore rules (see
   FIRESTORE_RULES.md in this repo): super-admin and isc-officer.
   Until those rules are published the panels keep the built-in
   text from intel/index.html and say so.
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var COLL = 'isc_board';

  // Field set per panel. max = character limit (same limits as the rules).
  var PANELS = {
    system: {
      label: 'System status',
      count: function (n) { return n + ' SYSTEM' + (n !== 1 ? 'S' : ''); },
      fields: [
        { k: 'title', label: 'System', max: 60, req: true, ph: 'KAWAIISHO_REALM' },
        { k: 'level', label: 'State', type: 'select', req: true, opts: [['on', 'ON (green)'], ['warn', 'WARNING (gold)'], ['off', 'OFF (red)']] },
        { k: 'tag', label: 'Status text', max: 20, req: true, ph: 'ACTIVE' }
      ]
    },
    personnel: {
      label: 'Operative',
      count: function (n) { return n + ' ACTIVE'; },
      fields: [
        { k: 'title', label: 'Name or post', max: 60, req: true, ph: 'Director of Intel' },
        { k: 'sub', label: 'Role', max: 60, ph: 'OVERSIGHT // COMMAND' },
        { k: 'tag', label: 'Clearance', max: 12, ph: 'L-0' }
      ]
    },
    logs: {
      label: 'Log entry',
      count: function (n) { return n + ' ENTR' + (n !== 1 ? 'IES' : 'Y'); },
      fields: [
        { k: 'sub', label: 'Log code', max: 30, ph: 'LOG-031-ABC' },
        { k: 'title', label: 'Title', max: 80, req: true },
        { k: 'body', label: 'Details', type: 'textarea', max: 600 },
        { k: 'tag', label: 'Tag', max: 40, ph: 'DIRECTIVE // ONGOING' }
      ]
    },
    threats: {
      label: 'Threat',
      count: function (n) { return n + ' THREAT' + (n !== 1 ? 'S' : ''); },
      fields: [
        { k: 'level', label: 'Level', type: 'select', req: true, opts: [['low', 'LOW'], ['med', 'MEDIUM'], ['high', 'HIGH']] },
        { k: 'title', label: 'Threat', max: 80, req: true },
        { k: 'sub', label: 'Sector', max: 30, ph: 'CENTRAL' }
      ]
    }
  };

  // The entries that were hard-coded in the page, used by "Import".
  var DEFAULTS = [
    { panel: 'system', order: 1, title: 'KAWAIISHO_REALM', level: 'on', tag: 'ACTIVE' },
    { panel: 'system', order: 2, title: 'SKYXION_ALTAËR (FORMER)', level: 'off', tag: 'OFFLINE' },
    { panel: 'system', order: 3, title: 'ISC_ENCRYPTION', level: 'on', tag: 'ACTIVE' },
    { panel: 'system', order: 4, title: 'ARCHIVE_SYNC', level: 'on', tag: 'SYNCED' },
    { panel: 'system', order: 5, title: 'BORDER_MONITORING', level: 'on', tag: 'RUNNING' },
    { panel: 'personnel', order: 1, title: 'Director of Intel', sub: 'OVERSIGHT // COMMAND', tag: 'L-0' },
    { panel: 'personnel', order: 2, title: 'Lead Archivist', sub: 'LORE PRESERVATION', tag: 'L-1' },
    { panel: 'logs', order: 1, sub: 'LOG-001-GEN', title: 'The Genesis Protocol', body: 'Initial unit formation data. Core bonds established between founding members of the pre-ISC unit.', tag: 'ORIGIN // HISTORICAL' },
    { panel: 'logs', order: 2, sub: 'LOG-030-EQA', title: 'Directive: Eternal Equality', body: 'Monitoring centralized power spikes for the Egalitarian Model. Post-UltraX2020 governance oversight.', tag: 'DIRECTIVE // ONGOING' },
    { panel: 'threats', order: 1, level: 'low', title: 'Border Instability', sub: 'OUTER' },
    { panel: 'threats', order: 2, level: 'med', title: 'Unverified Faction Activity', sub: 'CENTRAL' },
    { panel: 'threats', order: 3, level: 'low', title: 'Former realm Skyxion Altaër offline', sub: 'ARCHIVE' }
  ];

  var entries = [];
  var editing = null;   // { id|null, panel }
  var live = false;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null && text !== '') n.textContent = text;
    return n;
  }
  function str(v) { return v == null ? '' : String(v); }
  function who() { return (window._auth && window._auth.currentUser && window._auth.currentUser.email) || ''; }

  function status(text, action) {
    var box = $('board-status');
    if (!box) return;
    box.textContent = '';
    box.appendChild(el('span', null, text));
    if (action) box.appendChild(action);
  }

  /* ── Load ── */
  function loadBoard() {
    var f = window._fire;
    if (!window._db || !f || !f.addDoc) return;
    status('// LOADING LIVE PANELS…');
    f.getDocs(f.collection(window._db, COLL)).then(function (snap) {
      entries = [];
      snap.forEach(function (d) { var x = d.data() || {}; x.id = d.id; if (PANELS[x.panel]) entries.push(x); });
      live = true;
      showAddButtons(true);
      if (!entries.length) {
        var btn = el('button', 'board-btn', 'IMPORT CURRENT ENTRIES');
        btn.type = 'button';
        btn.addEventListener('click', importDefaults);
        status('// LIVE PANELS ARE EMPTY. The text below is the built-in copy. ', btn);
        return;
      }
      Object.keys(PANELS).forEach(renderPanel);
      var last = entries.reduce(function (a, b) { return tsOf(b) > tsOf(a) ? b : a; });
      status('// LIVE · ' + entries.length + ' ENTRIES' +
        (tsOf(last) ? ' · LAST CHANGE ' + new Date(tsOf(last)).toLocaleString('en-GB', { timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'medium', timeStyle: 'short' }) + ' MYT' : '') +
        (last.updatedBy ? ' BY ' + last.updatedBy : ''));
    }).catch(function (e) {
      live = false;
      showAddButtons(false);
      status(e && e.code === 'permission-denied'
        ? '// LIVE PANELS OFFLINE: the Firestore rules for isc_board are not published yet. Showing the built-in text.'
        : '// LIVE PANELS UNAVAILABLE (' + ((e && (e.code || e.message)) || 'error') + '). Showing the built-in text.');
    });
  }

  function tsOf(x) {
    var t = x && x.updatedAt;
    if (!t) return 0;
    if (typeof t.toMillis === 'function') return t.toMillis();
    if (typeof t === 'number') return t;
    return 0;
  }

  function showAddButtons(on) {
    document.querySelectorAll('[data-board-add]').forEach(function (b) { b.hidden = !on; });
  }

  /* ── Render ── */
  function sorted(panel) {
    return entries.filter(function (x) { return x.panel === panel; }).sort(function (a, b) {
      return (Number(a.order) || 0) - (Number(b.order) || 0) || str(a.title).localeCompare(str(b.title));
    });
  }

  function controls(x) {
    var c = el('span', 'board-ctl');
    var e = el('button', 'board-btn', 'EDIT');
    e.type = 'button';
    e.setAttribute('aria-label', 'Edit ' + str(x.title));
    e.addEventListener('click', function () { openEditor(x.panel, x); });
    var d = el('button', 'board-btn danger', '✕');
    d.type = 'button';
    d.setAttribute('aria-label', 'Delete ' + str(x.title));
    d.addEventListener('click', function () { remove(x); });
    c.append(e, d);
    return c;
  }

  function renderItem(x) {
    var row;
    if (x.panel === 'system') {
      row = el('div', 'st-row');
      row.appendChild(el('span', 'board-grow', x.title));
      var lvl = ['on', 'warn', 'off'].indexOf(x.level) !== -1 ? x.level : 'warn';
      row.appendChild(el('span', 'st-tag ' + lvl, str(x.tag || lvl).toUpperCase()));
    } else if (x.panel === 'personnel') {
      row = el('div', 'person-row');
      var w = el('div', 'board-grow');
      w.appendChild(el('div', 'person-name', x.title));
      if (x.sub) w.appendChild(el('div', 'person-role', x.sub));
      row.appendChild(w);
      if (x.tag) row.appendChild(el('div', 'clearance', x.tag));
    } else if (x.panel === 'logs') {
      row = el('div', 'log-entry board-log');
      if (x.sub) row.appendChild(el('div', 'log-id', x.sub));
      row.appendChild(el('div', 'log-title', x.title));
      if (x.body) row.appendChild(el('p', 'log-body', x.body));
      if (x.tag) row.appendChild(el('span', 'log-tag', x.tag));
    } else {
      row = el('div', 'threat-row');
      var tl = ['low', 'med', 'high'].indexOf(x.level) !== -1 ? x.level : 'med';
      row.appendChild(el('span', 't-level ' + tl, tl.toUpperCase()));
      row.appendChild(el('span', 't-name', x.title));
      if (x.sub) row.appendChild(el('span', 't-sector', x.sub));
    }
    row.appendChild(controls(x));
    return row;
  }

  function renderPanel(panel) {
    var list = document.querySelector('[data-board="' + panel + '"]');
    if (!list) return;
    var rows = sorted(panel);
    list.textContent = '';
    if (!rows.length) list.appendChild(el('div', 'reg-state', '// NO ENTRIES'));
    rows.forEach(function (x) { list.appendChild(renderItem(x)); });
    var cnt = document.querySelector('[data-board-count="' + panel + '"]');
    if (cnt) cnt.textContent = PANELS[panel].count(rows.length);
  }

  /* ── Editor ── */
  function openEditor(panel, x) {
    var dlg = $('board-dialog');
    if (!dlg || !PANELS[panel]) return;
    editing = { id: x ? x.id : null, panel: panel };
    $('board-dialog-h').textContent = (x ? 'EDIT ' : 'NEW ') + PANELS[panel].label.toUpperCase();
    $('board-err').hidden = true;
    var box = $('board-fields');
    box.textContent = '';
    var fields = PANELS[panel].fields.concat([{ k: 'order', label: 'Position (lower shows first)', type: 'number' }]);
    fields.forEach(function (f, i) {
      var id = 'bf-' + f.k;
      var lab = el('label', 'board-field');
      lab.htmlFor = id;
      lab.appendChild(el('span', null, f.label + (f.req ? ' *' : '')));
      var inp;
      if (f.type === 'select') {
        inp = el('select', 'reg-select');
        f.opts.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; inp.appendChild(op); });
      } else if (f.type === 'textarea') {
        inp = el('textarea', 'reg-input');
        inp.rows = 4;
      } else {
        inp = el('input', 'reg-input');
        inp.type = f.type === 'number' ? 'number' : 'text';
        if (f.type === 'number') inp.step = '1';
      }
      inp.id = id;
      inp.name = f.k;
      if (f.max) inp.maxLength = f.max;
      if (f.ph) inp.placeholder = f.ph;
      if (f.req) inp.required = true;
      var cur = x ? x[f.k] : (f.k === 'order' ? sorted(panel).length + 1 : '');
      if (f.type === 'select' && !cur) cur = f.opts[0][0];
      inp.value = cur == null ? '' : cur;
      lab.appendChild(inp);
      box.appendChild(lab);
      if (i === 0) setTimeout(function () { inp.focus(); }, 30);
    });
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function closeEditor() {
    var dlg = $('board-dialog');
    if (!dlg) return;
    if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
    editing = null;
  }

  function readForm() {
    var p = PANELS[editing.panel];
    var data = { panel: editing.panel };
    var err = '';
    p.fields.forEach(function (f) {
      var v = str($('bf-' + f.k).value).trim();
      if (f.req && !v) err = err || f.label + ' is required.';
      if (f.max && v.length > f.max) err = err || f.label + ' is too long (max ' + f.max + ').';
      if (f.type === 'select' && f.opts.map(function (o) { return o[0]; }).indexOf(v) === -1) err = err || 'Pick a ' + f.label + '.';
      data[f.k] = v;
    });
    var ord = parseInt($('bf-order').value, 10);
    data.order = isNaN(ord) ? 0 : Math.max(-999, Math.min(999, ord));
    // Unused text fields are stored empty so every doc has the same shape.
    ['title', 'sub', 'body', 'tag', 'level'].forEach(function (k) { if (!(k in data)) data[k] = ''; });
    return { data: data, err: err };
  }

  function save(ev) {
    if (ev) ev.preventDefault();
    if (!editing) return;
    var r = readForm();
    var errEl = $('board-err');
    if (r.err) { errEl.textContent = r.err; errEl.hidden = false; return; }
    var f = window._fire;
    r.data.updatedAt = f.serverTimestamp();
    r.data.updatedBy = who();
    var btn = $('board-save');
    btn.disabled = true;
    var job = editing.id
      ? f.updateDoc(f.doc(window._db, COLL, editing.id), r.data)
      : f.addDoc(f.collection(window._db, COLL), r.data);
    job.then(function () { closeEditor(); loadBoard(); })
      .catch(function (e) {
        errEl.textContent = e && e.code === 'permission-denied'
          ? 'Firestore refused the change. Check that your role is super-admin or isc-officer and that the isc_board rules are published.'
          : 'Could not save: ' + ((e && e.message) || 'error');
        errEl.hidden = false;
      })
      .then(function () { btn.disabled = false; });
  }

  function remove(x) {
    if (!window.confirm('Delete "' + str(x.title) + '" from ' + PANELS[x.panel].label.toLowerCase() + '?')) return;
    var f = window._fire;
    f.deleteDoc(f.doc(window._db, COLL, x.id))
      .then(loadBoard)
      .catch(function (e) { status('// DELETE FAILED: ' + ((e && (e.code || e.message)) || 'error')); });
  }

  function importDefaults() {
    var f = window._fire;
    var batch = f.writeBatch(window._db);
    DEFAULTS.forEach(function (d) {
      var data = { title: '', sub: '', body: '', tag: '', level: '' };
      Object.keys(d).forEach(function (k) { data[k] = d[k]; });
      data.updatedAt = f.serverTimestamp();
      data.updatedBy = who();
      batch.set(f.doc(f.collection(window._db, COLL)), data);
    });
    status('// IMPORTING…');
    batch.commit().then(loadBoard).catch(function (e) {
      status('// IMPORT FAILED: ' + ((e && (e.code || e.message)) || 'error'));
    });
  }

  /* ── Wiring ── */
  document.querySelectorAll('[data-board-add]').forEach(function (b) {
    b.addEventListener('click', function () { if (live) openEditor(b.getAttribute('data-board-add')); });
  });
  if ($('board-form')) $('board-form').addEventListener('submit', save);
  if ($('board-cancel')) $('board-cancel').addEventListener('click', closeEditor);

  var prev = window.onAdminReady;
  window.onAdminReady = function () {
    if (typeof prev === 'function') prev();
    loadBoard();
  };
})();
