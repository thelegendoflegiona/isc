/* ═══════════════════════════════════════════════════════
   search.js — ISC Public Archive Search
   Declassified ISC files (below) + the national register
   of official documents, searched together.
═══════════════════════════════════════════════════════ */

// link2 / link2Text: optional second button (e.g. the original PDF).
const ASSETS = [
  {
    category: "Case File",
    title: "Public Case Tracker and Most Wanted board",
    desc: "In-game cases, rule breaches and commendations that ISC officers have approved for public view, and the players on the Most Wanted board. In-game events and in-game names only; open cases are not findings.",
    link: "/isc/cases/",
    linkText: "OPEN TRACKER",
    tags: ["case tracker cases ledger", "most wanted", "wanted", "rule breach", "commendation", "merit", "open cases", "player"]
  },
  {
    category: "Legal Documentation",
    title: "Declaration of Establishment: TLIO (ISC-2023-0001)",
    desc: "The founding charter of The LoL Intelligence Organization (TLIO), signed 8 November 2023 in English and Bahasa Melayu by Faiz4224, Imii Kun and Dyno. Motto: \"Your Safety, Our Duty.\"",
    link: "https://docs.google.com/document/d/1yKycmSFj2Wfx_JJxAMoyXzgKDs9o3twvqL3O6ZGVT6w/view",
    linkText: "READ DOCUMENT",
    link2: "https://drive.google.com/file/d/13Vh0GT8TQECPdc80TUfAY7e5NtC7BYVP/view?usp=drive_link",
    link2Text: "ORIGINAL PDF",
    tags: ["declaration establishment tlio", "pernyataan penubuhan", "legal", "sovereignty", "legiona", "isc-2023-0001", "2023", "charter"]
  },
  {
    category: "Declassified Report",
    title: "PPTL Operations, 10–15 May 2023 (ISC-2023-0003)",
    desc: "The full account of the PPTL, the secret unit formed on 10 May 2023 after the general election. It shows that Missions #001 to #003, the attacks on the palace site and the City sign on 11 and 12 May, were the PPTL's own operations. The group stood down on 15 May 2023.",
    link: "https://docs.google.com/document/d/1pjzazNpbiNwAmRNjwkkZCPiRg3mdpgvz3spn99V3f88/view",
    linkText: "READ REPORT",
    tags: ["pptl operations declassified report", "isc-2023-0003", "mission 001 002 003", "palace", "sign", "bombing", "attack", "may", "2023"]
  },
  {
    category: "Case File",
    title: "First Case: Thefts inside The LoL, December 2023 (ISC-2023-0002)",
    desc: "TLIO's first case file, opened on 24 December 2023 after reports of missing items. After a members' vote the case was handed to the server admins on 27 December; it closed in January 2024.",
    link: "https://docs.google.com/document/d/1O8CCnIvqe7PG1Dqxga4o4OtF-GWf58j7engm8gCXNtI/view",
    linkText: "READ CASE FILE",
    tags: ["first case file theft", "isc-2023-0002", "tlio", "stolen items", "investigation", "december", "2023"]
  },
  {
    category: "Agency Update",
    title: "Notice of Reconstitution: TLIO becomes ISC (ISC-2026-0001)",
    desc: "The formal notice that the T.L.I.O was reconstituted as the Internal Security Control on 2 March 2026, with jurisdiction over Kawaiisho.",
    link: "https://docs.google.com/document/d/1jnfMHUQhTyX-gATUtbZ4IpmYOy-KdOtPF8-fD8zwrls/view",
    linkText: "READ NOTICE",
    tags: ["notice reconstitution isc", "isc-2026-0001", "tlio", "internal security control", "kawaiisho", "2026"]
  },
  {
    category: "Historical File",
    title: "Origin: The Sus",
    desc: "The Neverland-era squad that came before the nation. By July 2021 it ran two bases, The SuS 1.0 and the members-only The SuS 2.0; by August 2021 it called itself The LoL, and on 24 December 2021 it became The Legend of Legiona.",
    link: "/about/",
    linkText: "READ HISTORY",
    tags: ["the sus squad history origin", "neverland", "founding", "2021", "history"]
  },
  {
    category: "Mission Brief",
    title: "Operation: Skyxion Shield",
    desc: "A specialized drone protocol deployed in Skyxion Center for territory protection. Field image dated 9 March 2024.",
    link: "https://drive.google.com/file/d/1539_KS8-I6m2fBXlQlEkPBFhrN3Kv1Ky/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    tags: ["operation skyxion shield mission", "operation", "drones", "protection", "mission", "2024"]
  },
  {
    category: "Historical File",
    title: "Origin: The PPTL (2023)",
    desc: "The Persatuan Pengkhianat TheLoL, formed on 10 May 2023 — the unit that became TLIO on 8 Nov 2023 and ISC on 2 Mar 2026.",
    link: "/isc/national/#timeline",
    linkText: "READ HISTORY",
    tags: ["pptl persatuan pengkhianat origin", "tlio", "history", "ultrax2020", "2023"]
  },
  {
    category: "Agency Update",
    title: "TLIO Reclassification",
    desc: "TLIO was reconstituted as the Internal Security Control (ISC) on 2 March 2026. All TLIO files now sit under ISC jurisdiction.",
    link: "/isc/national/#evolution",
    linkText: "VIEW UPDATE",
    tags: ["tlio integration rebranding", "tlio", "isc", "reclassification", "rebrand"]
  },
  {
    category: "Incident Report",
    title: "The First Unknown Attacks in The LoL City",
    desc: "A small explosion reported by the people of The LoL City on 11 May 2023, the day the Presidential Palace site was destroyed. Declassified: this was PPTL Mission #001 (see ISC-2023-0003).",
    link: "https://drive.google.com/file/d/1HDTUudIP_rZ8IZDJWHLNCkTVulhci86r/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    link2: "https://docs.google.com/document/d/1pjzazNpbiNwAmRNjwkkZCPiRg3mdpgvz3spn99V3f88/view",
    link2Text: "READ REPORT",
    tags: ["the lol city attacks", "explosion", "attack", "incident", "city", "the lol", "presidential palace", "2023"]
  },
  {
    category: "Incident Report",
    title: "The LoL Sign Was Bombed",
    desc: "The LoL City sign was bombed on 12 May 2023, during the conflict of UltraX2020's presidency, as reported by a former The LoL President. Declassified: this was a PPTL operation (see ISC-2023-0003).",
    link: "https://drive.google.com/file/d/1sUK1VVkDXsiBoxacP5eztT_n5SDPRWWr/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    link2: "https://docs.google.com/document/d/1pjzazNpbiNwAmRNjwkkZCPiRg3mdpgvz3spn99V3f88/view",
    link2Text: "READ REPORT",
    tags: ["the lol city attacks", "bombing", "attack", "president", "conflict", "the lol", "sign", "2023"]
  },
  {
    category: "Operation",
    title: "Safety Operation Record: 2023-03-03",
    desc: "A field image captured during a safety operation, documenting an ████████ and ████████████ joining the mission together.",
    link: "https://drive.google.com/file/d/1nFkrLNUfOzBVP8u_9XCnG9OqgE7M6IWq/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    tags: ["operation", "safety-ops", "classified", "image"]
  },
  {
    category: "Operation",
    title: "Field Reconnaissance: Unit-█████",
    desc: "Classified visual record of a clandestine operation within the Skyxion sector. Details remain restricted to Level 5 clearance.",
    link: null,
    linkText: "FILE RESTRICTED",
    tags: ["operation", "redacted", "skyxion", "classified"]
  },
  {
    category: "Operation",
    title: "Infrastructure Infiltration: 2023-05-11",
    desc: "Surveillance log documenting the night-phase deployment of specialized assets. All mission specifics have been expunged from the public record.",
    link: "https://drive.google.com/file/d/1JvNFVLUKePu1t03PfLsSibSvD3KS4Whn/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    tags: ["operation", "night-ops", "internal-security", "redacted"]
  },
  {
    category: "Attack",
    title: "TLCC Twin Towers: Hub Compromise",
    desc: "Post-incident documentation of The LoL Convention Center (TLCC). Evidence of the UltraX-█████ infiltration is present, though the operative's identity remains classified.",
    link: "https://drive.google.com/file/d/1JfZzr_BEBbihJnZlL7GMQaAkwbXxqm1E/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    tags: ["attack", "tlcc", "commercial-hub", "sabotage"]
  },
  {
    category: "Attack",
    title: "TLCC Twin Towers: Residential Audit",
    desc: "Visual log from the residential and hotel levels of the TLCC following the 2023-05-30 event. Structural tampering and unauthorized access documented.",
    link: "https://drive.google.com/file/d/1-20jb9ubog5Yr-FKGGgwNRZZudky066O/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    tags: ["attack", "tlcc", "residential", "redacted"]
  },
  {
    category: "History",
    title: "Neverland Protocol: Unit-█████ Origins",
    desc: "Classified archival footage from the Neverland era, before Skyxion. Documents early experimental redstone testing and biological containment procedures.",
    link: "https://drive.google.com/file/d/1WHVK__NXBg7MODeLZcMdJh-eLEG4JFdX/view?usp=drive_link",
    linkText: "VIEW RECORD",
    tags: ["neverland", "pre-skyxion", "legacy", "origins"]
  },
  {
    category: "History",
    title: "Legacy Tactical Loadout: Operation Flowey",
    desc: "An archived visual from the pre-Skyxion era documenting Unit-█████ in full tactical gear. One of the few surviving records of the operative's early combat efficiency.",
    link: "https://drive.google.com/file/d/1WSZzfKu8hkiGMRnTVgaRFwcB6rYbqJT2/view?usp=drive_link",
    linkText: "VIEW RECORD",
    tags: ["legacy", "tactical", "unauthorised", "pre-skyxion"]
  }
];

/* ═══════════════════════════════════════════════════════
   National register
   Every official government document, read from the shared
   register (root repo _data/documents.yml → /data/documents.json),
   so the ISC search and the gov Legal Archive never drift apart.
═══════════════════════════════════════════════════════ */
const REGISTER_URL = '/data/documents.json';
const LAW_CATEGORY = 'Legal Documentation';
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function formatDate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
  return m ? (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : String(d || '');
}

function registerToAsset(doc) {
  const docLink  = doc.doc ? 'https://docs.google.com/document/d/' + encodeURIComponent(doc.doc) + '/view' : null;
  const origLink = doc.original ? 'https://drive.google.com/file/d/' + encodeURIComponent(doc.original) + '/view' : null;
  const parts = [doc.type, doc.issuer ? 'issued by ' + doc.issuer : '', formatDate(doc.date), doc.status].filter(Boolean);
  return {
    category: LAW_CATEGORY,
    register: true,
    title: doc.title + ' (' + doc.ref + ')',
    desc: parts.join(' · ') + '.' + (doc.former_ref ? ' Formerly ' + doc.former_ref + '.' : ''),
    link: docLink || origLink,
    linkText: docLink ? 'READ DOCUMENT' : 'VIEW FILE',
    link2: docLink && origLink ? origLink : null,
    link2Text: 'ORIGINAL',
    tags: [doc.ref, doc.former_ref || '', doc.type || '', doc.issuer || '', String(doc.date || ''), 'legal', 'law', 'government', 'register']
  };
}

// ISC records (ISC-YYYY-NNNN) are already in ASSETS with their
// intelligence context, so their register copies are skipped.
// A new ISC record not yet in ASSETS still shows up from the register.
function mergeRegister(docs) {
  const have = new Set(ASSETS.map(a => a.title));
  const known = new Set(ASSETS.map(a => (/\((ISC-\d{4}-\d{4})\)/.exec(a.title) || [])[1]).filter(Boolean));
  docs.filter(d => d && d.ref && !known.has(d.ref))
      .map(registerToAsset)
      .forEach(a => { if (!have.has(a.title)) ASSETS.push(a); });
}

/* ═══════════════════════════════════════════════════════
   Search
═══════════════════════════════════════════════════════ */
const searchInput = document.getElementById('archive-search');
const clearBtn    = document.getElementById('search-clear');
const listEl      = document.getElementById('results-list');
const noneEl      = document.getElementById('no-results');
const countEl     = document.getElementById('results-count');
const filterEl    = document.getElementById('cat-filter');

const params = new URLSearchParams(location.search);
let activeCat = params.get('cat') || '';
let registerLoaded = false;

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Case- and accent-insensitive text for matching.
function norm(v) {
  return String(v == null ? '' : v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function haystack(a) {
  if (!a._hay) a._hay = norm([a.title, a.desc, a.category].concat(a.tags || []).join(' '));
  return a._hay;
}

// Every word of the query must appear somewhere in the asset.
function matches(a, terms) {
  const h = haystack(a);
  return terms.every(t => h.includes(t));
}

// Wrap matched words in <mark>, on already-escaped text.
function highlight(text, terms) {
  let out = esc(text);
  if (!terms.length) return out;
  const pattern = terms
    .map(t => esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((x, y) => y.length - x.length)
    .join('|');
  if (!pattern) return out;
  // Only replace outside of entities (&amp; etc.).
  return out.replace(new RegExp('(&[a-z#0-9]+;)|(' + pattern + ')', 'gi'),
    (m, ent, hit) => ent ? ent : '<mark>' + hit + '</mark>');
}

function categories(list) {
  const counts = new Map();
  (list || ASSETS).forEach(a => counts.set(a.category, (counts.get(a.category) || 0) + 1));
  return counts;
}

function updateCounts() {
  document.getElementById('total-count').textContent = ASSETS.length;
  document.getElementById('cat-count').textContent   = categories().size;
  document.getElementById('law-count').textContent   = registerLoaded
    ? ASSETS.filter(a => a.category === LAW_CATEGORY).length
    : '—';
}

// Chips list every category; the numbers count what the current query matches.
function renderFilters(terms) {
  const hits = ASSETS.filter(a => matches(a, terms));
  const hitCounts = categories(hits);
  const cats = [...categories().keys()];
  if (activeCat && !cats.includes(activeCat) && registerLoaded) activeCat = '';
  filterEl.innerHTML = '';
  [['', hits.length]].concat(cats.map(c => [c, hitCounts.get(c) || 0])).forEach(([cat, n]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cat-chip';
    b.setAttribute('aria-pressed', String(cat === activeCat));
    b.innerHTML = esc(cat || 'All') + ' <span>' + n + '</span>';
    if (!n && cat !== activeCat) b.classList.add('cat-chip-empty');
    b.addEventListener('click', () => { activeCat = cat; render(); });
    filterEl.appendChild(b);
  });
}

function syncUrl(q) {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (activeCat) p.set('cat', activeCat);
  const qs = p.toString();
  history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
}

function actionLink(href, text, primary) {
  if (!href) return '<span class="result-link result-link-off" aria-disabled="true">' + esc(text) + '</span>';
  const external = /^https?:/.test(href);
  return '<a href="' + esc(href) + '" class="result-link' + (primary ? '' : ' result-link-alt') + '"' +
    (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(text) + ' →' +
    (external ? '<span class="visually-hidden"> (opens in a new tab)</span>' : '') + '</a>';
}

function render() {
  const raw   = searchInput.value.trim();
  const terms = norm(raw).split(/\s+/).filter(Boolean);
  clearBtn.hidden = !raw;
  renderFilters(terms);
  syncUrl(raw);

  const filtered = ASSETS.filter(a => (!activeCat || a.category === activeCat) && matches(a, terms));
  const scope = activeCat ? ' IN ' + esc(activeCat.toUpperCase()) : '';

  if (!filtered.length) {
    listEl.innerHTML = '';
    noneEl.hidden = false;
    countEl.innerHTML = 'SHOWING <strong>0</strong> RESULTS' + (raw ? ' FOR "' + esc(raw.toUpperCase()) + '"' : '') + scope;
    return;
  }
  noneEl.hidden = true;

  const plural = filtered.length !== 1 ? 'S' : '';
  countEl.innerHTML = raw
    ? 'SHOWING <strong>' + filtered.length + '</strong> RESULT' + plural + ' FOR "' + esc(raw.toUpperCase()) + '"' + scope
    : 'BROWSING <strong>' + filtered.length + '</strong> DECLASSIFIED ASSET' + plural + scope + (registerLoaded ? '' : ' · LOADING LAWS…');

  const groups = new Map();
  filtered.forEach(a => {
    if (!groups.has(a.category)) groups.set(a.category, []);
    groups.get(a.category).push(a);
  });

  // ISC's own files first; the national laws (a long list) go last.
  const ordered = [...groups.entries()].sort((x, y) => (x[0] === LAW_CATEGORY) - (y[0] === LAW_CATEGORY));

  let html = '';
  let delay = 0;
  ordered.forEach(([cat, items]) => {
    html += '<section class="cat-group"><h2 class="cat-label">' + esc(cat) + ' <span>' + items.length + '</span></h2>';
    items.forEach(item => {
      html += '<article class="result-card card-animate" style="animation-delay:' + Math.min(delay++, 12) * 0.04 + 's">' +
        '<div class="card-body">' +
          '<h3>' + highlight(item.title, terms) + '</h3>' +
          '<p>' + highlight(item.desc, terms) + '</p>' +
        '</div>' +
        '<div class="card-actions">' +
          actionLink(item.link, item.linkText, true) +
          (item.link2 ? actionLink(item.link2, item.link2Text, false) : '') +
        '</div>' +
      '</article>';
    });
    html += '</section>';
  });
  listEl.innerHTML = html;
}

/* ── Wiring ── */
let typingTimer;
searchInput.addEventListener('input', () => { clearTimeout(typingTimer); typingTimer = setTimeout(render, 80); });
searchInput.addEventListener('keydown', e => {
  if (e.key === 'Escape') { searchInput.value = ''; render(); }
});
searchInput.form.addEventListener('submit', e => { e.preventDefault(); render(); searchInput.blur(); });

function setQuery(q) {
  searchInput.value = q;
  render();
  searchInput.focus();
}
clearBtn.addEventListener('click', () => setQuery(''));
document.getElementById('reset-search').addEventListener('click', () => { activeCat = ''; setQuery(''); });
document.querySelectorAll('.hint-tag[data-query]').forEach(tag => {
  tag.addEventListener('click', () => setQuery(tag.dataset.query));
});

// "/" focuses the search box, like most search pages.
document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== searchInput && !/input|textarea|select/i.test(document.activeElement.tagName)) {
    e.preventDefault();
    searchInput.focus();
  }
});

// ?q= and ?cat= open the page with a search already run (shareable links).
searchInput.value = params.get('q') || '';
updateCounts();
render();

fetch(REGISTER_URL)
  .then(r => (r.ok ? r.json() : []))
  .then(docs => { if (Array.isArray(docs)) mergeRegister(docs); })
  .catch(() => { /* register offline: the built-in list still works */ })
  .finally(() => { registerLoaded = true; updateCounts(); render(); });
