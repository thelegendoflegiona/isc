/* ═══════════════════════════════════════════════════════
   intel.js — ISC Internal Portal
   Sign-in and the role check happen in the module script in
   intel/index.html (shared auth-guard.js, single login at
   /gov/login/). This file runs the portal once access is
   granted: the citizen registry, sign-out and the screen
   guards. The clock comes from isc.js.

   Reminder: the guards below are deterrents only. What keeps
   citizen data private is the Firestore security rules
   (citizens_private readable by admins only), not this page.
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── Screen guards (deterrents) ── */
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if (e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
        (e.ctrlKey && k === 'u')) {
      e.preventDefault();
    }
  });

  function portalOpen() {
    var mc = document.getElementById('main-content');
    return mc && mc.style.display === 'flex';
  }
  window.addEventListener('blur',  function () { if (portalOpen()) document.body.classList.add('screen-hidden'); });
  window.addEventListener('focus', function () { document.body.classList.remove('screen-hidden'); });

  /* ── Helpers ── */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }

  /* ── Sign out ── */
  var signOutBtn = $('sign-out');
  if (signOutBtn) signOutBtn.addEventListener('click', function () {
    signOutBtn.disabled = true;
    signOutBtn.textContent = 'SIGNING OUT…';
    if (window._signOut) window._signOut();
  });

  /* ═══════════════════════════════════════════════════════
     OVERLAY STATES — checking / denied / unreachable
     The overlay used to sit on "VERIFYING CLEARANCE" forever if
     Firebase never loaded, and a denied account got a blank page
     with no way out. Now both end on a message with actions.
  ═══════════════════════════════════════════════════════ */
  var settled = false;

  function overlayState(msg, note, opts) {
    opts = opts || {};
    var o = $('login-overlay');
    if (!o) return;
    o.style.display = 'flex';
    o.style.opacity = '1';
    o.classList.add('overlay-alert');
    o.setAttribute('role', 'alert');
    $('overlay-msg').textContent = msg;
    $('overlay-note').textContent = note || '';
    $('overlay-actions').hidden = false;
    $('overlay-retry').hidden = !opts.retry;
    $('overlay-signout').hidden = !opts.signOut;
  }

  window.iscShowDenied = function (info) {
    settled = true;
    overlayState(
      '// ACCESS DENIED',
      (info && info.reason ? info.reason : 'This account cannot open the ISC portal.') +
        (info && info.email ? '  SIGNED IN AS ' + info.email + '.' : ''),
      { signOut: true, retry: info && info.code === 'lookup-failed' }
    );
  };

  var AUTH_TIMEOUT_MS = 12000;
  setTimeout(function () {
    if (settled || portalOpen()) return;
    overlayState(
      '// SECURE LINK UNAVAILABLE',
      window.__iscGuardLoaded
        ? 'Firebase did not answer in time. Check your connection and retry.'
        : 'The sign-in service could not be loaded. A blocker extension or a bad connection may be stopping it.',
      { retry: true, signOut: !!window.__iscGuardLoaded }
    );
  }, AUTH_TIMEOUT_MS);

  if ($('overlay-retry')) $('overlay-retry').addEventListener('click', function () { window.location.reload(); });
  if ($('overlay-signout')) $('overlay-signout').addEventListener('click', function () {
    this.disabled = true;
    this.textContent = 'SIGNING OUT…';
    if (window._signOut) window._signOut();
    else window.location.href = '/gov/login/?redirect=' + encodeURIComponent(window.location.pathname);
  });

  /* ── Called by the auth module once access is granted ── */
  window.onAdminReady = function () {
    settled = true;
    var o = $('login-overlay');
    if (o) o.classList.remove('overlay-alert');
    if (window.iscTick) window.iscTick();
    loadRegistry();
    loadRecords();
    setTimeout(function () {
      document.querySelectorAll('#main-content .reveal').forEach(function (el, i) {
        setTimeout(function () { el.classList.add('visible'); }, i * 90);
      });
    }, 80);
  };

  /* ═══════════════════════════════════════════════════════
     CITIZEN REGISTRY
  ═══════════════════════════════════════════════════════ */
  var citizens = [];
  var TIER_LABEL = { citizen: 'Citizen', senior: 'Senior', elder: 'Elder', founding: 'Founding' };
  var CLR_LABEL  = { citizen: 'CL-1',    senior: 'CL-2',   elder: 'CL-3',  founding: 'CL-F' };

  function statusOf(c) { return String(c.status || 'active').toLowerCase(); }
  function tierOf(c)   { return String(c.tier || 'citizen').toLowerCase(); }

  function setState(msg, isError) {
    var body = $('reg-body');
    if (body) body.innerHTML = '<div class="reg-state' + (isError ? ' reg-error' : '') + '">' + esc(msg) + '</div>';
  }

  function loadRegistry() {
    var refresh = $('reg-refresh');
    if (!$('reg-body')) return;

    setState('// QUERYING CITIZEN REGISTRY...');
    if (!window._db || !window._fire) {
      setState('// FIRESTORE UNAVAILABLE', true);
      return;
    }
    if (refresh) refresh.disabled = true;

    // `citizens_private` is the live collection the gov admin dashboard
    // writes to. The legacy `citizens` collection is a stale backup that
    // is no longer kept in sync on edits/renames.
    var fire = window._fire;
    fire.getDocs(fire.collection(window._db, 'citizens_private'))
      .then(function (snap) {
        citizens = [];
        snap.forEach(function (d) {
          var data = d.data() || {};
          data.id = d.id;
          citizens.push(data);
        });
        citizens.sort(function (a, b) { return a.id.localeCompare(b.id); });
        // Shared with intel-dossiers.js, which links player files to citizens.
        window._iscCitizens = citizens;
        document.dispatchEvent(new Event('isc:citizens'));
        var exp = $('reg-export');
        if (exp) exp.disabled = !citizens.length;
        renderSummary();
        filterRegistry();
      })
      .catch(function (e) {
        var msg = e && e.code === 'permission-denied'
          ? '// ACCESS DENIED BY FIRESTORE RULES — ASK A SUPER-ADMIN TO CHECK YOUR ROLE'
          : '// QUERY ERROR: ' + ((e && e.message) || 'UNKNOWN');
        setState(msg, true);
      })
      .then(function () { if (refresh) refresh.disabled = false; });
  }

  function renderSummary() {
    var el = $('reg-summary');
    if (!el) return;
    var counts = { active: 0, suspended: 0, revoked: 0 };
    citizens.forEach(function (c) {
      var s = statusOf(c);
      counts[s] = (counts[s] || 0) + 1;
    });
    el.innerHTML =
      '<span><strong>' + citizens.length + '</strong> TOTAL</span>' +
      '<span class="sum-on"><strong>' + counts.active + '</strong> ACTIVE</span>' +
      '<span class="sum-warn"><strong>' + counts.suspended + '</strong> SUSPENDED</span>' +
      '<span class="sum-off"><strong>' + counts.revoked + '</strong> REVOKED</span>';
  }

  function currentFilter() {
    var q  = ($('reg-search') && $('reg-search').value || '').toUpperCase().trim();
    var fs = $('reg-status') && $('reg-status').value || '';
    var ft = $('reg-tier') && $('reg-tier').value || '';
    return citizens.filter(function (c) {
      var matchQ = !q || c.id.toUpperCase().indexOf(q) !== -1 || String(c.username || '').toUpperCase().indexOf(q) !== -1;
      return matchQ && (!fs || statusOf(c) === fs) && (!ft || tierOf(c) === ft);
    });
  }

  // A small button on citizens who have an ISC player file (intel-dossiers.js).
  var FILE_CLS = { commended: 'on', clear: 'on', caution: 'warn', watch: 'warn', barred: 'off' };
  function fileButton(c) {
    var f = typeof window.iscFileFor === 'function' ? window.iscFileFor(c) : null;
    if (!f) return '';
    return '<button type="button" class="reg-file st-tag ' + (FILE_CLS[f.standing] || 'warn') + '" data-file-key="' + esc(f.key) + '"' +
      ' title="Open ISC player file">FILE · ' + esc(String(f.standing || '').toUpperCase()) + '</button>';
  }

  function filterRegistry() {
    var filtered = currentFilter();
    var countEl = $('reg-count');
    if (countEl) countEl.textContent = filtered.length + ' RECORD' + (filtered.length !== 1 ? 'S' : '');

    var body = $('reg-body');
    if (!body) return;
    if (!filtered.length) {
      setState(citizens.length ? '// NO RECORDS MATCH QUERY' : '// REGISTRY IS EMPTY');
      return;
    }

    body.innerHTML = filtered.map(function (c) {
      var status = statusOf(c);
      var tier   = tierOf(c);
      var tagCls = status === 'active' ? 'on' : (status === 'suspended' ? 'warn' : 'off');
      // Shared avatar.js helper (same source as the admin dashboard).
      var avatarSrc = window.mcAvatarUrl ? window.mcAvatarUrl(c.username, c.platform, 'helm') : '';

      return '<div class="reg-row">' +
        '<span class="reg-id">' + esc(c.id) + '</span>' +
        '<span class="reg-name">' +
          (avatarSrc ? '<img src="' + esc(avatarSrc) + '" alt="" width="20" height="20" loading="lazy" onerror="this.style.display=\'none\'">' : '') +
          '<span>' + esc(c.username || '—') + '</span>' +
          fileButton(c) +
        '</span>' +
        '<span class="reg-clr" title="Clearance">' + esc(CLR_LABEL[tier] || 'CL-?') + '</span>' +
        '<span class="st-tag ' + tagCls + '">' + esc(status.toUpperCase()) + '</span>' +
        '<span class="reg-territory">' + esc(c.territory || 'Mainland Legiona') + '</span>' +
        '<span class="reg-tier">' + esc(TIER_LABEL[tier] || c.tier || '—') + '</span>' +
        '<span class="reg-date">' + esc(c.issuedDate || '—') + '</span>' +
      '</div>';
    }).join('');
  }

  window.iscRenderRegistry = function () { if (citizens.length) filterRegistry(); };

  /* ═══════════════════════════════════════════════════════
     ISC RECORDS — every ISC-YYYY-NNNN document in the national
     register (/data/documents.json), newest first.
  ═══════════════════════════════════════════════════════ */
  var MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  function fmtDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
    return m ? (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : String(d || '');
  }

  function loadRecords() {
    var list = $('intel-records');
    if (!list || !window.fetch) return;
    fetch('/data/documents.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (docs) {
        var rows = (Array.isArray(docs) ? docs : []).filter(function (d) {
          return d && /^ISC-/.test(String(d.ref || ''));
        }).sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
        var cnt = $('rec-count');
        if (cnt) cnt.textContent = rows.length + ' DOCUMENT' + (rows.length !== 1 ? 'S' : '');
        if (!rows.length) { list.innerHTML = '<li class="reg-state">// NO ISC RECORDS IN THE REGISTER</li>'; return; }
        list.innerHTML = rows.map(function (d) {
          var links = '';
          if (d.doc) links += '<a href="https://docs.google.com/document/d/' + encodeURIComponent(d.doc) + '/view" target="_blank" rel="noopener noreferrer">READ <span class="visually-hidden">' + esc(d.ref) + ' (opens in a new tab)</span></a>';
          if (d.original) links += '<a href="https://drive.google.com/file/d/' + encodeURIComponent(d.original) + '/view" target="_blank" rel="noopener noreferrer">ORIGINAL <span class="visually-hidden">' + esc(d.ref) + ' original (opens in a new tab)</span></a>';
          return '<li class="record-row">' +
            '<span class="record-ref">' + esc(d.ref) + '</span>' +
            '<span class="record-title">' + esc(d.title) +
              '<small>' + esc([d.type, d.issuer, fmtDate(d.date), d.status].filter(Boolean).join(' · ')) + '</small></span>' +
            '<span class="record-links">' + links + '</span>' +
          '</li>';
        }).join('');
      })
      .catch(function () {
        list.innerHTML = '<li class="reg-state reg-error">// REGISTER UNAVAILABLE — SEE <a href="/isc/national/#records-h">/isc/national/</a></li>';
      });
  }

  /* ── CSV export of the rows currently shown ── */
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    // Stop spreadsheet formula injection from a crafted username.
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    var rows = currentFilter();
    if (!rows.length) return;
    var lines = [['THE LOL ID', 'CALLSIGN', 'PLATFORM', 'CLEARANCE', 'STATUS', 'TERRITORY', 'TIER', 'ISSUED']];
    rows.forEach(function (c) {
      var tier = tierOf(c);
      lines.push([c.id, c.username || '', c.platform || '', CLR_LABEL[tier] || '', statusOf(c), c.territory || 'Mainland Legiona', TIER_LABEL[tier] || c.tier || '', c.issuedDate || '']);
    });
    var csv = '\uFEFF' + lines.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'isc-citizen-registry-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ── Wiring ── */
  var searchTimer;
  if ($('reg-search')) $('reg-search').addEventListener('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(filterRegistry, 80);
  });
  ['reg-status', 'reg-tier'].forEach(function (id) {
    if ($(id)) $(id).addEventListener('change', filterRegistry);
  });
  if ($('reg-refresh')) $('reg-refresh').addEventListener('click', loadRegistry);
  if ($('reg-export'))  $('reg-export').addEventListener('click', exportCsv);
})();
