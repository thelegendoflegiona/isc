/* ═══════════════════════════════════════════════════════
   intel-dossiers.js — Player files (conduct records) on the
   ISC Internal Portal.

   One file per player, keyed by in-game name:
     isc_dossiers/{key}  full file (ISC only)
       { ign, aliases[], citizenId, standing, summary,
         entries[{ id, date, type, status, title, detail, ref, source }],
         reviewBy ('YYYY-MM-DD' or ''), updatedAt (server time), updatedBy (email) }
     isc_standing/{key}  short summary the government console shows
       { ign, citizenId, standing, offences, merits, open,
         updatedAt, updatedBy }
     isc_public/{key}    what the public case tracker (/isc/cases/)
       shows. Only entries an officer marked "pub", and the Most
       Wanted listing if the file has wanted = true. Readable by
       anyone, so it never carries the source, the internal detail,
       aliases, the citizen ID or the officer's email.
       { ign, standing, wanted, wantedReason, reviewBy,
         entries[{ id, date, type, status, title, text, ref }], updatedAt }
       The doc exists only while the file has something public.
   key = in-game name in lower case, anything outside a-z 0-9 _
   turned into "_".

   Each save writes all three documents in one batch, so the
   government console and the public tracker never show something the
   file does not have.

   Files are linked to the government citizen registry
   (citizens_private, loaded by intel.js) by citizenId, or else by
   matching the in-game name or an alias to the citizen's username.

   Rules: see FIRESTORE_RULES.md (isc_dossiers / isc_standing).
   Never put phone numbers or real names in a file: the editor
   refuses text that looks like a phone number. Records describe
   in-game roleplay events only (PDPA 2010 treats real offence
   records as sensitive data). Every file carries a review date;
   files past it are flagged so old minor entries get trimmed.
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var FILES = 'isc_dossiers';
  var STANDING = 'isc_standing';
  var PUBLIC = 'isc_public';
  var PUBLIC_URL = '/isc/cases/';
  // Notes are internal working notes, so they can never be published.
  var PUBLIC_TYPES = ['case', 'offence', 'allegation', 'sanction', 'merit', 'appointment'];
  var WANTED_STANDINGS = ['watch', 'barred'];
  var FORMAT = 'isc-dossiers/v1';

  var STANDINGS = [
    ['commended', 'COMMENDED', 'on'],
    ['clear', 'CLEAR', 'on'],
    ['caution', 'CAUTION', 'warn'],
    ['watch', 'WATCH', 'warn'],
    ['barred', 'BARRED', 'off']
  ];
  var TYPES = [
    ['case', 'Case'],
    ['offence', 'In-game rule breach'],
    ['allegation', 'Allegation (in-game)'],
    ['sanction', 'Sanction (in-game)'],
    ['merit', 'Merit / good deed'],
    ['appointment', 'Appointment'],
    ['note', 'Note']
  ];
  var STATUSES = [
    ['', '(none)'],
    ['proven', 'Proven'],
    ['admitted', 'Admitted'],
    ['alleged', 'Alleged'],
    ['disputed', 'Disputed'],
    ['unresolved', 'Unresolved'],
    ['cleared', 'Cleared'],
    ['withdrawn', 'Withdrawn']
  ];
  var OPEN_STATUSES = ['alleged', 'disputed', 'unresolved'];
  var BAD_TYPES = ['offence', 'allegation', 'case'];
  var DATE_RE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;
  // Malaysian mobile numbers (012-345 6789, +60 12-345 6789, 60123456789)
  // and international numbers written with a leading +. Dates do not match.
  var PHONE_RES = [
    /(?:\+?60[\s-]?|\b0)1\d[\s-]?\d{3,4}[\s-]?\d{4}\b/,
    /\+\d{1,3}[\s-]?\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4}\b/
  ];
  function hasPhone(v) { return PHONE_RES.some(function (r) { return r.test(v); }); }
  var MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  var files = [];        // loaded docs, each with .key
  var live = false;
  var openKey = null;    // file shown in the viewer
  var form = null;       // { kind: 'file'|'entry', key, entryId, fields }

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null && text !== '') n.textContent = text;
    return n;
  }
  function str(v) { return v == null ? '' : String(v); }
  function who() { return (window._auth && window._auth.currentUser && window._auth.currentUser.email) || ''; }
  function keyOf(ign) { return str(ign).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40); }
  function label(list, v) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return list[i][1]; return v; }
  function standingCls(v) { for (var i = 0; i < STANDINGS.length; i++) if (STANDINGS[i][0] === v) return STANDINGS[i][2]; return 'warn'; }
  function errMsg(e) { return (e && (e.code || e.message)) || 'error'; }

  function fmtDate(d) {
    var m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(str(d));
    if (!m) return d ? str(d) : 'DATE UNKNOWN';
    return (m[3] ? (+m[3]) + ' ' : '') + (m[2] ? MONTHS[+m[2] - 1] + ' ' : '') + m[1];
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function inAYear() { var d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toISOString().slice(0, 10); }
  function reviewDue(f) { return !!(f.reviewBy && f.reviewBy <= today()); }
  function newId() { return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); }

  /* ── Counts shown in the list and sent to the government console ── */
  function tally(f) {
    var t = { offences: 0, merits: 0, open: 0 };
    (f.entries || []).forEach(function (x) {
      if (x.type === 'merit') t.merits++;
      if ((x.type === 'offence' || x.type === 'sanction') && ['proven', 'admitted', ''].indexOf(x.status) !== -1) t.offences++;
      if (BAD_TYPES.indexOf(x.type) !== -1 && OPEN_STATUSES.indexOf(x.status) !== -1) t.open++;
    });
    return t;
  }

  /* ── Public case tracker ──
     publicDoc(f) is what isc_public/{key} should hold, or null when the
     file has nothing approved for publication. */
  function isPublic(x) { return !!(x && x.pub === true && PUBLIC_TYPES.indexOf(x.type) !== -1); }
  function isWanted(f) { return !!(f && f.wanted === true && WANTED_STANDINGS.indexOf(f.standing) !== -1); }
  function publicDoc(f) {
    if (!f) return null;
    var es = (f.entries || []).filter(isPublic).map(function (x) {
      return { id: str(x.id), date: str(x.date), type: x.type, status: str(x.status), title: str(x.title), text: str(x.pubText), ref: str(x.ref) };
    });
    var w = isWanted(f);
    if (!es.length && !w) return null;
    return { ign: f.ign, standing: f.standing, wanted: w, wantedReason: w ? str(f.wantedReason) : '', reviewBy: f.reviewBy || '', entries: es };
  }
  function publicCount(f) { return (f.entries || []).filter(isPublic).length; }

  /* ── Link to the government citizen registry ── */
  function citizens() { return window._iscCitizens || []; }
  function citizenFor(f) {
    var list = citizens();
    if (!list.length || !f) return null;
    if (f.citizenId) {
      for (var i = 0; i < list.length; i++) if (list[i].id === f.citizenId) return list[i];
    }
    var names = [keyOf(f.ign)].concat((f.aliases || []).map(keyOf));
    for (var j = 0; j < list.length; j++) {
      if (names.indexOf(keyOf(list[j].username)) !== -1) return list[j];
    }
    return null;
  }
  // Used by intel.js to mark registry rows that have a file.
  window.iscFileFor = function (c) {
    if (!live || !c) return null;
    for (var i = 0; i < files.length; i++) {
      var cz = citizenFor(files[i]);
      if (cz && cz.id === c.id) return { key: files[i].key, standing: files[i].standing };
    }
    return null;
  };

  function status(text, action) {
    var box = $('files-status');
    if (!box) return;
    box.textContent = '';
    box.appendChild(el('span', null, text));
    if (action) box.appendChild(action);
  }

  function showTools(on) {
    ['files-new', 'files-import-btn', 'files-export'].forEach(function (id) { if ($(id)) $(id).hidden = !on; });
  }

  /* ── Load ── */
  function load() {
    var f = window._fire;
    if (!window._db || !f || !f.writeBatch) return;
    status('// LOADING PLAYER FILES…');
    f.getDocs(f.collection(window._db, FILES)).then(function (snap) {
      files = [];
      snap.forEach(function (d) { var x = d.data() || {}; x.key = d.id; x.entries = Array.isArray(x.entries) ? x.entries : []; files.push(x); });
      files.sort(function (a, b) { return str(a.ign).localeCompare(str(b.ign), undefined, { sensitivity: 'base' }); });
      live = true;
      showTools(true);
      if (!files.length) {
        status('// NO PLAYER FILES YET. Use IMPORT JSON to load the seed file, or + NEW FILE.');
      } else {
        var due = files.filter(reviewDue).length;
        status('// LIVE · ' + files.length + ' FILE' + (files.length !== 1 ? 'S' : '') +
          (due ? ' · ' + due + ' DUE FOR REVIEW' : ''));
      }
      render();
      if (typeof window.iscRenderRegistry === 'function') window.iscRenderRegistry();
      if (openKey) { if (find(openKey)) showFile(openKey); else closeDialog('file-dialog'); }
    }).catch(function (e) {
      live = false;
      showTools(false);
      files = [];
      render();
      status(e && e.code === 'permission-denied'
        ? '// PLAYER FILES LOCKED: the Firestore rules for isc_dossiers are not published yet, or your role is not super-admin / isc-officer.'
        : '// PLAYER FILES UNAVAILABLE (' + errMsg(e) + ').');
    });
  }

  function find(key) { for (var i = 0; i < files.length; i++) if (files[i].key === key) return files[i]; return null; }

  /* ── List ── */
  function render() {
    var body = $('files-body');
    if (!body) return;
    var q = str($('files-search') ? $('files-search').value : '').trim().toLowerCase();
    var fs = $('files-standing') ? $('files-standing').value : '';
    var rows = files.filter(function (f) {
      var hay = [f.ign].concat(f.aliases || []).join(' ').toLowerCase();
      var cz = citizenFor(f);
      if (cz) hay += ' ' + cz.id.toLowerCase();
      return (!q || hay.indexOf(q) !== -1) && (!fs || f.standing === fs);
    });
    if ($('files-count')) $('files-count').textContent = rows.length + ' FILE' + (rows.length !== 1 ? 'S' : '');
    body.textContent = '';
    if (!live) { body.appendChild(el('div', 'reg-state', '// AWAITING ACCESS')); return; }
    if (!rows.length) { body.appendChild(el('div', 'reg-state', files.length ? '// NO FILES MATCH QUERY' : '// NO FILES')); return; }
    rows.forEach(function (f) { body.appendChild(row(f)); });
  }

  function avatar(name, platform) {
    var src = window.mcAvatarUrl ? window.mcAvatarUrl(name, platform, 'helm') : '';
    if (!src) return null;
    var img = el('img');
    img.src = src; img.alt = ''; img.width = 20; img.height = 20; img.loading = 'lazy';
    img.addEventListener('error', function () { img.style.display = 'none'; });
    return img;
  }

  function citizenTag(cz) {
    if (!cz) return el('span', 'file-cz none', citizens().length ? 'NOT IN REGISTRY' : '—');
    var s = str(cz.status || 'active').toLowerCase();
    var w = el('span', 'file-cz');
    w.appendChild(el('span', 'file-cz-id', cz.id));
    w.appendChild(el('span', 'st-tag ' + (s === 'active' ? 'on' : s === 'suspended' ? 'warn' : 'off'), s.toUpperCase()));
    return w;
  }

  function row(f) {
    var t = tally(f);
    var cz = citizenFor(f);
    var b = el('button', 'file-row');
    b.type = 'button';
    b.setAttribute('aria-label', 'Open file for ' + f.ign);
    var name = el('span', 'file-name');
    var av = avatar(f.ign, cz && cz.platform);
    if (av) name.appendChild(av);
    var nm = el('span', null);
    nm.appendChild(el('span', 'file-ign', f.ign));
    if (f.aliases && f.aliases.length) nm.appendChild(el('span', 'file-alias', 'AKA ' + f.aliases.join(', ')));
    name.appendChild(nm);
    b.appendChild(name);
    b.appendChild(citizenTag(cz));
    b.appendChild(el('span', 'st-tag ' + standingCls(f.standing), label(STANDINGS, f.standing)));
    var c = el('span', 'file-counts');
    c.appendChild(el('span', t.offences ? 'c-bad' : null, t.offences + ' BREACH' + (t.offences !== 1 ? 'ES' : '')));
    c.appendChild(el('span', t.open ? 'c-open' : null, t.open + ' OPEN'));
    c.appendChild(el('span', t.merits ? 'c-good' : null, t.merits + ' MERIT' + (t.merits !== 1 ? 'S' : '')));
    b.appendChild(c);
    var last = f.entries.reduce(function (a, x) { return str(x.date) > a ? str(x.date) : a; }, '');
    var lastEl = el('span', 'file-last', last ? 'LAST ' + fmtDate(last) : 'NO ENTRIES');
    if (reviewDue(f)) lastEl.appendChild(el('span', 'file-due', 'REVIEW DUE'));
    var pc = publicCount(f);
    if (isWanted(f)) lastEl.appendChild(el('span', 'file-pub wanted', 'MOST WANTED'));
    if (pc) lastEl.appendChild(el('span', 'file-pub', pc + ' PUBLIC'));
    b.appendChild(lastEl);
    b.addEventListener('click', function () { showFile(f.key); });
    return b;
  }

  /* ── File viewer ── */
  function openDialog(id) {
    var d = $(id);
    if (!d) return;
    if (d.open) return;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  }
  function closeDialog(id) {
    var d = $(id);
    if (!d) return;
    if (typeof d.close === 'function') { if (d.open) d.close(); } else d.removeAttribute('open');
    if (id === 'file-dialog') openKey = null;
  }

  function showFile(key) {
    var f = find(key);
    if (!f) return;
    openKey = key;
    var t = tally(f);
    var cz = citizenFor(f);
    $('file-h').textContent = f.ign;
    var meta = $('file-meta');
    meta.textContent = '';
    meta.appendChild(el('span', 'st-tag ' + standingCls(f.standing), label(STANDINGS, f.standing)));
    if (f.aliases && f.aliases.length) meta.appendChild(el('span', 'file-alias', 'AKA ' + f.aliases.join(', ')));
    meta.appendChild(el('span', 'file-counts-inline', t.offences + ' rule breaches · ' + t.open + ' open · ' + t.merits + ' merits'));
    if (f.reviewBy) meta.appendChild(el('span', reviewDue(f) ? 'file-due' : 'file-hint', (reviewDue(f) ? 'REVIEW DUE · ' : 'Review by ') + fmtDate(f.reviewBy)));
    if (isWanted(f)) meta.appendChild(el('span', 'file-pub wanted', 'ON MOST WANTED'));
    var pub = $('file-public');
    if (pub) {
      pub.textContent = '';
      var pc = publicCount(f);
      if (pc || isWanted(f)) {
        pub.appendChild(el('span', null, 'PUBLIC CASE TRACKER: ' + pc + ' entr' + (pc === 1 ? 'y' : 'ies') + ' published' + (isWanted(f) ? ', listed on Most Wanted' : '') + (reviewDue(f) ? '. Hidden from the public until the file is reviewed.' : '. ')));
        var a = el('a', null, 'View public page ↗');
        a.href = PUBLIC_URL + '#p-' + f.key;
        a.target = '_blank';
        a.rel = 'noopener';
        pub.appendChild(a);
      } else {
        pub.appendChild(el('span', null, 'Nothing from this file is public. Use PUBLISH on an entry to show it on the public case tracker.'));
      }
    }
    if ($('file-err')) $('file-err').hidden = true;

    var gov = $('file-gov');
    gov.textContent = '';
    gov.appendChild(el('div', 'file-sec-h', 'GOVERNMENT RECORD'));
    if (cz) {
      var g = el('div', 'file-gov-row');
      g.appendChild(citizenTag(cz));
      g.appendChild(el('span', null, (cz.username || '—') + ' · ' + str(cz.tier || 'citizen').toUpperCase() + ' · ' + (cz.territory || 'Mainland Legiona') + (cz.issuedDate ? ' · ISSUED ' + cz.issuedDate : '')));
      if (!f.citizenId) g.appendChild(el('span', 'file-hint', '(matched by name)'));
      gov.appendChild(g);
    } else {
      gov.appendChild(el('p', 'file-hint', citizens().length
        ? 'No citizen in the registry matches this name' + (f.citizenId ? ' or ID ' + f.citizenId : '') + '. Set the citizen ID with EDIT FILE to link one.'
        : 'Citizen registry not loaded yet.'));
    }

    $('file-summary').textContent = f.summary || '';
    $('file-summary').hidden = !f.summary;

    var list = $('file-entries');
    list.textContent = '';
    var es = f.entries.slice().sort(function (a, b) { return str(b.date).localeCompare(str(a.date)); });
    if (!es.length) list.appendChild(el('li', 'reg-state', '// NO ENTRIES ON FILE'));
    es.forEach(function (x) { list.appendChild(entryRow(f, x)); });
    openDialog('file-dialog');
  }

  function entryRow(f, x) {
    var li = el('li', 'file-entry t-' + (x.type || 'note'));
    var top = el('div', 'file-entry-top');
    top.appendChild(el('span', 'file-date', fmtDate(x.date)));
    top.appendChild(el('span', 'file-type', label(TYPES, x.type).toUpperCase()));
    if (x.status) top.appendChild(el('span', 'file-status s-' + x.status, label(STATUSES, x.status).toUpperCase()));
    if (x.ref) top.appendChild(el('span', 'file-ref', x.ref));
    if (isPublic(x)) top.appendChild(el('span', 'file-pub', 'PUBLIC'));
    var ctl = el('span', 'board-ctl');
    if (x.type !== 'note') {
      var p = el('button', 'board-btn', isPublic(x) ? 'UNPUBLISH' : 'PUBLISH');
      p.type = 'button';
      p.setAttribute('aria-label', (isPublic(x) ? 'Remove from the public case tracker: ' : 'Publish on the public case tracker: ') + str(x.title));
      p.addEventListener('click', function () { togglePublic(f, x); });
      ctl.appendChild(p);
    }
    var e = el('button', 'board-btn', 'EDIT');
    e.type = 'button';
    e.setAttribute('aria-label', 'Edit entry ' + str(x.title));
    e.addEventListener('click', function () { openForm('entry', f, x); });
    var d = el('button', 'board-btn danger', '✕');
    d.type = 'button';
    d.setAttribute('aria-label', 'Delete entry ' + str(x.title));
    d.addEventListener('click', function () { removeEntry(f, x); });
    ctl.append(e, d);
    top.appendChild(ctl);
    li.appendChild(top);
    li.appendChild(el('div', 'file-entry-title', x.title));
    if (x.detail) li.appendChild(el('p', 'file-entry-detail', x.detail));
    if (x.source) li.appendChild(el('div', 'file-entry-src', 'SOURCE: ' + x.source));
    if (isPublic(x)) li.appendChild(el('div', 'file-entry-pub', 'PUBLIC TEXT: ' + (x.pubText || '(title only)')));
    return li;
  }

  /* ── Editor (file details or one entry) ── */
  function fileFields(f) {
    return [
      { k: 'ign', label: 'In-game name', max: 40, req: true, v: f ? f.ign : '' },
      { k: 'aliases', label: 'Other names (comma separated)', max: 300, v: f ? (f.aliases || []).join(', ') : '', ph: 'old accounts, nicknames' },
      { k: 'citizenId', label: 'Citizen ID (leave empty to match by name)', max: 40, v: f ? f.citizenId : '', ph: 'THELOL-2026-00001' },
      { k: 'standing', label: 'Standing', type: 'select', req: true, opts: STANDINGS, v: f ? f.standing : 'clear' },
      { k: 'summary', label: 'Summary', type: 'textarea', max: 1000, v: f ? f.summary : '' },
      { k: 'reviewBy', label: 'Review by (YYYY-MM-DD): trim old minor entries then. The public tracker hides this file after this date.', max: 10, v: f ? (f.reviewBy || '') : inAYear(), ph: inAYear() },
      { k: 'wanted', label: 'List on the public Most Wanted board (standing must be WATCH or BARRED)', type: 'select', opts: [['no', 'No'], ['yes', 'Yes: list publicly on Most Wanted']], v: f && f.wanted === true ? 'yes' : 'no' },
      { k: 'wantedReason', label: 'Most Wanted reason (public: in-game events only)', max: 200, v: f ? str(f.wantedReason) : '', ph: 'Wanted for questioning over in-game thefts at Skyxion Center' }
    ];
  }
  function entryFields(x) {
    return [
      { k: 'date', label: 'Date (YYYY-MM-DD, YYYY-MM or YYYY)', max: 10, v: x ? x.date : new Date().toISOString().slice(0, 10), ph: '2023-05-13' },
      { k: 'type', label: 'Type', type: 'select', req: true, opts: TYPES, v: x ? x.type : 'case' },
      { k: 'status', label: 'Status', type: 'select', opts: STATUSES, v: x ? x.status : '' },
      { k: 'title', label: 'Title', max: 120, req: true, v: x ? x.title : '' },
      { k: 'detail', label: 'What happened', type: 'textarea', max: 1000, v: x ? x.detail : '' },
      { k: 'ref', label: 'ISC record (optional)', max: 40, v: x ? x.ref : '', ph: 'ISC-2023-0002' },
      { k: 'source', label: 'Source', max: 60, v: x ? x.source : '', ph: 'The LoL group chat' },
      { k: 'pub', label: 'Show on the public case tracker', type: 'select', opts: [['no', 'No: ISC only'], ['yes', 'Yes: publish (anyone can see it)']], v: x && x.pub === true ? 'yes' : 'no' },
      { k: 'pubText', label: 'Public text (what the public sees instead of "What happened"; leave empty to show the title only)', type: 'textarea', max: 400, v: x ? str(x.pubText) : '' }
    ];
  }

  function openForm(kind, f, x) {
    var fields = kind === 'file' ? fileFields(f) : entryFields(x);
    form = { kind: kind, key: f ? f.key : null, entryId: x ? x.id : null, fields: fields };
    $('fx-h').textContent = kind === 'file'
      ? (f ? 'EDIT FILE · ' + f.ign : 'NEW PLAYER FILE')
      : (x ? 'EDIT ENTRY' : 'NEW ENTRY · ' + f.ign);
    $('fx-err').hidden = true;
    var box = $('fx-fields');
    box.textContent = '';
    fields.forEach(function (fd, i) {
      var id = 'fx-' + fd.k;
      var lab = el('label', 'board-field');
      lab.htmlFor = id;
      lab.appendChild(el('span', null, fd.label + (fd.req ? ' *' : '')));
      var inp;
      if (fd.type === 'select') {
        inp = el('select', 'reg-select');
        fd.opts.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; inp.appendChild(op); });
      } else if (fd.type === 'textarea') {
        inp = el('textarea', 'reg-input');
        inp.rows = 4;
      } else {
        inp = el('input', 'reg-input');
        inp.type = 'text';
      }
      inp.id = id;
      inp.name = fd.k;
      if (fd.max) inp.maxLength = fd.max;
      if (fd.ph) inp.placeholder = fd.ph;
      if (fd.req) inp.required = true;
      inp.value = fd.v == null ? '' : fd.v;
      lab.appendChild(inp);
      box.appendChild(lab);
      if (i === 0) setTimeout(function () { inp.focus(); }, 30);
    });
    openDialog('fx-dialog');
  }

  function readForm() {
    var data = {};
    var err = '';
    form.fields.forEach(function (fd) {
      var v = str($('fx-' + fd.k).value).trim();
      if (fd.req && !v) err = err || fd.label + ' is required.';
      if (fd.max && v.length > fd.max) err = err || fd.label + ' is too long (max ' + fd.max + ').';
      if (fd.type === 'select' && fd.opts.map(function (o) { return o[0]; }).indexOf(v) === -1) err = err || 'Pick a ' + fd.label.toLowerCase() + '.';
      if (hasPhone(v)) err = err || fd.label + ' looks like it has a phone number. Player files must not hold phone numbers or real names.';
      data[fd.k] = v;
    });
    if (form.kind === 'entry' && data.date && !DATE_RE.test(data.date)) err = err || 'Date must look like 2023-05-13, 2023-05 or 2023.';
    if (form.kind === 'file' && data.reviewBy && !(/^\d{4}-\d{2}-\d{2}$/.test(data.reviewBy) && DATE_RE.test(data.reviewBy))) err = err || 'Review date must look like 2027-12-20.';
    if (form.kind === 'entry' && data.pub === 'yes' && data.type === 'note') err = err || 'Notes are internal and cannot be published. Change the type or set "Show on the public case tracker" to No.';
    if (form.kind === 'file' && data.wanted === 'yes') {
      if (WANTED_STANDINGS.indexOf(data.standing) === -1) err = err || 'Only a file with standing WATCH or BARRED can be on the Most Wanted board.';
      if (!data.wantedReason) err = err || 'Give a public reason for the Most Wanted listing.';
    }
    if (form.kind === 'file') {
      data.aliases = data.aliases ? data.aliases.split(',').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 10) : [];
      if (!keyOf(data.ign).replace(/_/g, '')) err = err || 'The in-game name needs at least one letter or number.';
      var k = keyOf(data.ign);
      if (k !== form.key && find(k)) err = err || 'A file for ' + data.ign + ' already exists.';
    }
    return { data: data, err: err };
  }

  // Writes the file, its government summary and its public listing
  // together. prev = the file as it was before this change (or null), so
  // the public doc is only deleted when there was one to delete: that keeps
  // ordinary saves working even before the isc_public rules are published.
  function writeFile(batch, key, f, prev) {
    var fire = window._fire;
    var t = tally(f);
    var cz = citizenFor(f);
    var data = {
      ign: f.ign, aliases: f.aliases || [], citizenId: f.citizenId || '', standing: f.standing,
      summary: f.summary || '', entries: f.entries || [], reviewBy: f.reviewBy || '',
      updatedAt: fire.serverTimestamp(), updatedBy: who()
    };
    if (f.wanted === true) { data.wanted = true; data.wantedReason = str(f.wantedReason); }
    batch.set(fire.doc(window._db, FILES, key), data);
    var pub = publicDoc(f);
    if (pub) {
      pub.updatedAt = fire.serverTimestamp();
      batch.set(fire.doc(window._db, PUBLIC, key), pub);
    } else if (prev && prev.key === key && publicDoc(prev)) {
      batch.delete(fire.doc(window._db, PUBLIC, key));
    }
    batch.set(fire.doc(window._db, STANDING, key), {
      ign: f.ign, citizenId: f.citizenId || (cz ? cz.id : ''), standing: f.standing,
      offences: t.offences, merits: t.merits, open: t.open,
      updatedAt: fire.serverTimestamp(), updatedBy: who()
    });
  }

  function commit(batch, errEl, onDone) {
    var btn = $('fx-save');
    if (btn) btn.disabled = true;
    return batch.commit().then(function () { if (onDone) onDone(); load(); })
      .catch(function (e) {
        var msg = e && e.code === 'permission-denied'
          ? 'Firestore refused the change. Check that your role is super-admin or isc-officer and that the isc_dossiers / isc_standing / isc_public rules are published.'
          : 'Could not save: ' + ((e && e.message) || 'error');
        if (errEl) { errEl.textContent = msg; errEl.hidden = false; } else status('// ' + msg);
      })
      .then(function () { if (btn) btn.disabled = false; });
  }

  function save(ev) {
    if (ev) ev.preventDefault();
    if (!form) return;
    var r = readForm();
    var errEl = $('fx-err');
    if (r.err) { errEl.textContent = r.err; errEl.hidden = false; return; }
    var fire = window._fire;
    var batch = fire.writeBatch(window._db);
    var target;
    if (form.kind === 'file') {
      var old = form.key ? find(form.key) : null;
      target = {
        ign: r.data.ign, aliases: r.data.aliases, citizenId: r.data.citizenId,
        standing: r.data.standing, summary: r.data.summary, reviewBy: r.data.reviewBy,
        wanted: r.data.wanted === 'yes', wantedReason: r.data.wanted === 'yes' ? r.data.wantedReason : '',
        entries: old ? old.entries : []
      };
      var newKey = keyOf(r.data.ign);
      writeFile(batch, newKey, target, old);
      if (old && old.key !== newKey) {
        batch.delete(fire.doc(window._db, FILES, old.key));
        batch.delete(fire.doc(window._db, STANDING, old.key));
        if (publicDoc(old)) batch.delete(fire.doc(window._db, PUBLIC, old.key));
      }
      commit(batch, errEl, function () { closeDialog('fx-dialog'); openKey = newKey; form = null; });
    } else {
      var f = find(form.key);
      if (!f) return;
      var entry = {
        id: form.entryId || newId(), date: r.data.date, type: r.data.type, status: r.data.status,
        title: r.data.title, detail: r.data.detail, ref: r.data.ref.toUpperCase(), source: r.data.source,
        pub: r.data.pub === 'yes', pubText: r.data.pubText
      };
      var entries = f.entries.filter(function (x) { return x.id !== entry.id; });
      if (entries.length >= 150 && !form.entryId) { errEl.textContent = 'A file can hold 150 entries at most.'; errEl.hidden = false; return; }
      entries.push(entry);
      entries.sort(function (a, b) { return str(a.date).localeCompare(str(b.date)); });
      target = {}; Object.keys(f).forEach(function (k) { target[k] = f[k]; });
      target.entries = entries;
      writeFile(batch, f.key, target, f);
      commit(batch, errEl, function () { closeDialog('fx-dialog'); form = null; });
    }
  }

  function removeEntry(f, x) {
    if (!window.confirm('Delete the entry "' + str(x.title) + '" from ' + f.ign + '\'s file?')) return;
    var target = {}; Object.keys(f).forEach(function (k) { target[k] = f[k]; });
    target.entries = f.entries.filter(function (e) { return e.id !== x.id; });
    var batch = window._fire.writeBatch(window._db);
    writeFile(batch, f.key, target, f);
    commit(batch, $('file-err'));
  }

  // PUBLISH / UNPUBLISH on an entry. Publishing asks the officer to
  // confirm the exact text the public will see.
  function togglePublic(f, x) {
    var on = !isPublic(x);
    if (on) {
      if (PUBLIC_TYPES.indexOf(x.type) === -1) return;
      var text = [
        'Publish this entry on the public case tracker?',
        '',
        'Anyone on the internet will see:',
        f.ign + ' · ' + fmtDate(x.date) + ' · ' + label(TYPES, x.type) + (x.status ? ' · ' + label(STATUSES, x.status) : '') + (x.ref ? ' · ' + x.ref : ''),
        str(x.title),
        x.pubText ? str(x.pubText) : '(title only: use EDIT to add public text)',
        '',
        'The internal "What happened" text and the source stay private.',
        'Only publish in-game roleplay events. Never real names, phone numbers, schools or real places.'
      ].join('\n');
      if (hasPhone(str(x.title) + ' ' + str(x.pubText))) { window.alert('This entry looks like it has a phone number, so it cannot be published.'); return; }
      if (!window.confirm(text)) return;
    }
    var target = {}; Object.keys(f).forEach(function (k) { target[k] = f[k]; });
    target.entries = f.entries.map(function (e) {
      if (e.id !== x.id) return e;
      var c = {}; Object.keys(e).forEach(function (k) { c[k] = e[k]; });
      c.pub = on;
      if (c.pubText == null) c.pubText = '';
      return c;
    });
    var batch = window._fire.writeBatch(window._db);
    writeFile(batch, f.key, target, f);
    commit(batch, $('file-err'));
  }

  function removeFile() {
    var f = find(openKey);
    if (!f) return;
    if (!window.confirm('Delete the whole file for ' + f.ign + ' (' + f.entries.length + ' entries)? This cannot be undone.')) return;
    var fire = window._fire;
    var batch = fire.writeBatch(window._db);
    batch.delete(fire.doc(window._db, FILES, f.key));
    batch.delete(fire.doc(window._db, STANDING, f.key));
    if (publicDoc(f)) batch.delete(fire.doc(window._db, PUBLIC, f.key));
    commit(batch, $('file-err'), function () { closeDialog('file-dialog'); });
  }

  /* ── Import / export (JSON) ── */
  function cleanEntry(x) {
    var e = {
      id: str(x.id).slice(0, 20) || newId(), date: str(x.date).slice(0, 10), type: str(x.type), status: str(x.status),
      title: str(x.title).slice(0, 120), detail: str(x.detail).slice(0, 1000), ref: str(x.ref).slice(0, 40), source: str(x.source).slice(0, 60),
      pub: x.pub === true, pubText: str(x.pubText).slice(0, 400)
    };
    if (TYPES.map(function (t) { return t[0]; }).indexOf(e.type) === -1) e.type = 'note';
    if (STATUSES.map(function (t) { return t[0]; }).indexOf(e.status) === -1) e.status = '';
    if (e.date && !DATE_RE.test(e.date)) e.date = '';
    return e;
  }

  function importJson(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var doc;
      try { doc = JSON.parse(reader.result); } catch (e) { status('// IMPORT FAILED: not a JSON file.'); return; }
      if (!doc || doc.format !== FORMAT || !Array.isArray(doc.dossiers)) { status('// IMPORT FAILED: expected a ' + FORMAT + ' file.'); return; }
      var add = [], skip = 0, bad = 0;
      doc.dossiers.forEach(function (d) {
        var key = keyOf(d && d.ign);
        if (!key || !key.replace(/_/g, '') || !d.entries || !Array.isArray(d.entries)) { bad++; return; }
        var text = JSON.stringify(d);
        if (hasPhone(text)) { bad++; return; }
        if (find(key) || add.some(function (a) { return a.key === key; })) { skip++; return; }
        add.push({
          key: key, ign: str(d.ign).slice(0, 40),
          aliases: (Array.isArray(d.aliases) ? d.aliases : []).map(function (a) { return str(a).slice(0, 40); }).filter(Boolean).slice(0, 10),
          citizenId: str(d.citizenId).slice(0, 40),
          standing: STANDINGS.some(function (s) { return s[0] === d.standing; }) ? d.standing : 'clear',
          summary: str(d.summary).slice(0, 1000),
          reviewBy: /^\d{4}-\d{2}-\d{2}$/.test(str(d.reviewBy)) ? d.reviewBy : inAYear(),
          wanted: d.wanted === true && WANTED_STANDINGS.indexOf(d.standing) !== -1,
          wantedReason: d.wanted === true ? str(d.wantedReason).slice(0, 200) : '',
          entries: d.entries.slice(0, 150).map(cleanEntry)
        });
      });
      if (!add.length) { status('// NOTHING TO IMPORT: ' + skip + ' already on file' + (bad ? ', ' + bad + ' refused' : '') + '.'); return; }
      if (!window.confirm('Import ' + add.length + ' player file' + (add.length !== 1 ? 's' : '') + '?' +
        (skip ? '\n' + skip + ' already exist and will be left as they are.' : '') +
        (bad ? '\n' + bad + ' were refused (bad format or a phone number).' : ''))) return;
      var fire = window._fire;
      var jobs = [];
      for (var i = 0; i < add.length; i += 150) {
        var batch = fire.writeBatch(window._db);
        // 3 writes per file, and a batch holds at most 500.
        add.slice(i, i + 150).forEach(function (f) { writeFile(batch, f.key, f, null); });
        jobs.push(batch.commit());
      }
      status('// IMPORTING ' + add.length + ' FILES…');
      Promise.all(jobs).then(function () { load(); })
        .catch(function (e) { status('// IMPORT FAILED: ' + errMsg(e)); load(); });
    };
    reader.readAsText(file);
  }

  function exportJson() {
    var out = {
      format: FORMAT, created: new Date().toISOString().slice(0, 10),
      note: 'ISC player files. Admin-only: do not publish.',
      dossiers: files.map(function (f) {
        return { key: f.key, ign: f.ign, aliases: f.aliases || [], citizenId: f.citizenId || '', standing: f.standing, summary: f.summary || '', reviewBy: f.reviewBy || '', wanted: f.wanted === true, wantedReason: str(f.wantedReason), entries: f.entries };
      })
    };
    var blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
    var a = el('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'isc-player-files-' + out.created + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ── Wiring ── */
  function on(id, ev, fn) { var n = $(id); if (n) n.addEventListener(ev, fn); }
  on('files-search', 'input', render);
  on('files-standing', 'change', render);
  on('files-refresh', 'click', load);
  on('files-new', 'click', function () { if (live) openForm('file', null); });
  on('files-export', 'click', exportJson);
  on('files-import-btn', 'click', function () { if (live && $('files-import')) $('files-import').click(); });
  on('files-import', 'change', function (e) { var f = e.target.files && e.target.files[0]; if (f) importJson(f); e.target.value = ''; });
  on('fx-form', 'submit', save);
  on('fx-cancel', 'click', function () { closeDialog('fx-dialog'); form = null; });
  on('file-close', 'click', function () { closeDialog('file-dialog'); });
  on('file-add', 'click', function () { var f = find(openKey); if (f) openForm('entry', f); });
  on('file-edit', 'click', function () { var f = find(openKey); if (f) openForm('file', f); });
  on('file-delete', 'click', removeFile);
  on('file-dialog', 'close', function () { openKey = null; });

  // Registry rows with a file get a button (added by intel.js).
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-file-key]');
    if (b) { e.preventDefault(); showFile(b.getAttribute('data-file-key')); }
  });
  // Re-match files when the citizen registry (re)loads.
  document.addEventListener('isc:citizens', function () { render(); if (openKey) showFile(openKey); });

  var prev = window.onAdminReady;
  window.onAdminReady = function () {
    if (typeof prev === 'function') prev();
    load();
  };
})();
