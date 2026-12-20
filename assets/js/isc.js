/* ═══════════════════════════════════════════════════════
   isc.js — shared behaviour for every public ISC page
   (home, national archive, search, 404). The internal
   portal loads it too, before intel.js.

   - live Malaysia clock (#clock) and date (#myt-date)
   - current year in [data-year]
   - scroll reveal for .reveal elements
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── Malaysia time (UTC+8, no daylight saving) ── */
  var fmtTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  var fmtDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur', day: '2-digit', month: '2-digit', year: 'numeric'
  });

  function tick() {
    var now = new Date();
    var clock = document.getElementById('clock');
    if (clock) clock.textContent = fmtTime.format(now);
    var date = document.getElementById('myt-date');
    if (date) date.textContent = fmtDate.format(now);
  }
  tick();
  setInterval(tick, 1000);
  window.iscTick = tick;

  /* ── Year in footers ── */
  var year = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric' }).format(new Date());
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = year; });

  /* ── Scroll reveal ──
     .reveal is only hidden when <html> has the "js" class (set in
     <head>), so the page never stays blank if this file fails. */
  function revealAll(root) {
    (root || document).querySelectorAll('.reveal').forEach(function (el) { el.classList.add('visible'); });
  }
  window.iscRevealAll = revealAll;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    revealAll();
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    var shown = 0;
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      setTimeout(function () { el.classList.add('visible'); }, shown++ * 80);
      observer.unobserve(el);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  window.iscObserveReveal = function (root) {
    (root || document).querySelectorAll('.reveal:not(.visible)').forEach(function (el) { observer.observe(el); });
  };
  window.iscObserveReveal();
})();
