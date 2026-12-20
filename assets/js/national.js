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

  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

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
    a.appendChild(el('span', 'visually-hidden', srLabel + ' (opens in a new tab)'));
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
      title.appendChild(el('small', null,
        [d.type, formatDate(d.date), d.status].filter(Boolean).join(' · ') +
        (d.former_ref ? ' · formerly ' + d.former_ref : '')));
      li.appendChild(title);
      var links = el('span', 'record-links');
      if (d.doc) links.appendChild(link('https://docs.google.com/document/d/' + encodeURIComponent(d.doc) + '/view', 'READ', d.ref));
      if (d.original) links.appendChild(link('https://drive.google.com/file/d/' + encodeURIComponent(d.original) + '/view', 'ORIGINAL', d.ref + ' original file'));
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
