/* ═══════════════════════════════════════════════════════
   national.js — National Archive page
   Lists every ISC document in the national register
   (root repo _data/documents.json → /data/documents.json),
   so a new ISC-YYYY-NNNN document appears here without
   editing this page. The HTML copy stays if the fetch fails.
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var list = document.getElementById('isc-records');
  if (!list || !window.fetch) return;

  // Bahasa Malaysia page (/isc/ms/national/): BM labels and month names.
  // Document titles in the register are English only, so they are marked lang="en".
  var BM = document.documentElement.lang === 'ms';
  var MONTHS = BM
    ? ['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember']
    : ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var L = BM
    ? { read: 'BACA', original: 'ASAL', originalFile: 'fail asal', newTab: '(dibuka dalam tab baharu)', formerly: 'dahulunya' }
    : { read: 'READ', original: 'ORIGINAL', originalFile: 'original file', newTab: '(opens in a new tab)', formerly: 'formerly' };
  // Register types and statuses in BM (unknown values are shown as they are).
  var TERMS = BM ? {
    'Declassified Report': 'Laporan Nyahklasifikasi', 'Declaration': 'Pengisytiharan',
    'Case File': 'Fail Kes', 'Notice': 'Notis', 'Report': 'Laporan', 'Act': 'Akta',
    'Declassified': 'Dinyahklasifikasikan', 'Historical': 'Bersejarah', 'Closed': 'Ditutup',
    'In force': 'Berkuat kuasa', 'Active': 'Aktif', 'Open': 'Dibuka', 'Repealed': 'Dimansuhkan',
    'Awaiting signature': 'Menunggu tandatangan', 'Standing Orders': 'Perintah Tetap', 'Directive': 'Arahan'
  } : {};
  function term(v) { return Object.prototype.hasOwnProperty.call(TERMS, v) ? TERMS[v] : v; }

  function formatDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
    return m ? (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : String(d || '');
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function link(href, label, srLabel) {
    var a = el('a', null, label + ' ');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.appendChild(el('span', 'visually-hidden', srLabel + ' ' + L.newTab));
    return a;
  }

  function isIsc(doc) {
    return doc && /^ISC-/.test(String(doc.ref || '')) ||
           doc && /\bISC\b|TLIO/.test(String(doc.issuer || ''));
  }

  function render(docs) {
    var rows = docs.filter(isIsc).sort(function (a, b) {
      return String(a.date || '').localeCompare(String(b.date || ''));
    });
    if (!rows.length) return;

    var frag = document.createDocumentFragment();
    rows.forEach(function (d) {
      var li = el('li', 'record-row');
      li.appendChild(el('span', 'record-ref', d.ref));
      var title = el('span', 'record-title', d.title);
      if (BM) title.setAttribute('lang', 'en');
      var meta = el('small', null,
        [term(d.type), formatDate(d.date), term(d.status)].filter(Boolean).join(' · ') +
        (d.former_ref ? ' · ' + L.formerly + ' ' + d.former_ref : ''));
      if (BM) meta.setAttribute('lang', 'ms');
      title.appendChild(meta);
      li.appendChild(title);
      var links = el('span', 'record-links');
      if (d.doc) links.appendChild(link('https://docs.google.com/document/d/' + encodeURIComponent(d.doc) + '/view', L.read, d.ref));
      if (d.original) links.appendChild(link('https://drive.google.com/file/d/' + encodeURIComponent(d.original) + '/view', L.original, d.ref + ' ' + L.originalFile));
      li.appendChild(links);
      frag.appendChild(li);
    });
    list.textContent = '';
    list.appendChild(frag);
  }

  fetch('/data/documents.json')
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (docs) { if (Array.isArray(docs)) render(docs); })
    .catch(function () { /* keep the built-in copy */ });
})();
