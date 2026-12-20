const ASSETS = [
  {
    category: "Legal Documentation",
    title: "Declaration of Establishment: TLIO (ISC-2023-0001)",
    desc: "The founding declaration of The LoL Intelligence Organization (TLIO), issued 8 November 2023. The original mandate of the agency that became the ISC.",
    link: "https://drive.google.com/file/d/13Vh0GT8TQECPdc80TUfAY7e5NtC7BYVP/view?usp=drive_link",
    linkText: "VIEW PDF",
    tags: ["declaration establishment tlio", "legal", "sovereignty", "legiona", "isc-2023-0001", "2023"]
  },
  {
    category: "Historical File",
    title: "Origin: The Sus Squad",
    desc: "Details regarding the pre-ISC volunteer unit and their role during the 2025 terror attacks.",
    link: "/isc/national/#timeline",
    linkText: "READ HISTORY",
    tags: ["sus squad history origin", "grassroots", "defense", "unit", "history"]
  },
  {
    category: "Mission Brief",
    title: "Operation: Skyxion Shield",
    desc: "A specialized drone protocol deployed in Skyxion Center for territory protection.",
    link: "https://drive.google.com/file/d/1539_KS8-I6m2fBXlQlEkPBFhrN3Kv1Ky/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    tags: ["operation skyxion shield mission", "operation", "drones", "protection", "mission"]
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
    desc: "Documentation regarding the rebranding of The LoL Intelligence Organization (TLIO) to the Internal Security Control (ISC) on 2 March 2026.",
    link: "/isc/national/#evolution",
    linkText: "VIEW UPDATE",
    tags: ["tlio integration rebranding", "tlio", "isc", "reclassification", "rebrand"]
  },
  {
    category: "Incident Report",
    title: "The First Unknown Attacks in The LoL City",
    desc: "The small explosion was reported by The LoL people in The LoL City. Initial ISC response documentation.",
    link: "https://drive.google.com/file/d/1HDTUudIP_rZ8IZDJWHLNCkTVulhci86r/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    tags: ["the lol city attacks", "explosion", "attack", "incident", "city", "the lol"]
  },
  {
    category: "Incident Report",
    title: "The LoL Sign Was Bombed",
    desc: "The shocking explosion was reported by Former The LoL President during the conflict in The LoL City.",
    link: "https://drive.google.com/file/d/1sUK1VVkDXsiBoxacP5eztT_n5SDPRWWr/view?usp=drive_link",
    linkText: "VIEW IMAGE",
    tags: ["the lol city attacks", "bombing", "attack", "president", "conflict", "the lol"]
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
    desc: "Classified archival footage from the Neverland Era (2020). Documents early experimental redstone testing and biological containment procedures.",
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

// ── National register ─────────────────────────────────────────
// Every official government document, read from the shared
// register (root repo _data/documents.yml → /data/documents.json),
// so the ISC search and the gov Legal Archive never drift apart.
const REGISTER_URL = '/data/documents.json';
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function formatDate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
  return m ? (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : String(d || '');
}

function registerToAsset(doc) {
  const link = doc.doc
    ? 'https://docs.google.com/document/d/' + doc.doc + '/view'
    : (doc.original ? 'https://drive.google.com/file/d/' + doc.original + '/view' : null);
  const parts = [doc.type, doc.issuer ? 'issued by ' + doc.issuer : '', formatDate(doc.date), doc.status].filter(Boolean);
  return {
    category: 'Legal Documentation',
    title: doc.title + ' (' + doc.ref + ')',
    desc: parts.join(' · ') + '.' + (doc.former_ref ? ' Formerly ' + doc.former_ref + '.' : ''),
    link: link,
    linkText: doc.doc ? 'READ DOCUMENT' : 'VIEW FILE',
    tags: [doc.ref, doc.former_ref || '', doc.type || '', doc.issuer || '', String(doc.date || ''), 'legal', 'law', 'government', 'register']
  };
}

// The TLIO declaration is already in ASSETS with its intelligence
// context, so the register copy of ISC-2023-0001 is skipped.
function mergeRegister(docs) {
  const have = new Set(ASSETS.map(a => a.title));
  docs.filter(d => d && d.ref && d.ref !== 'ISC-2023-0001')
      .map(registerToAsset)
      .forEach(a => { if (!have.has(a.title)) ASSETS.push(a); });
}

// ── Rendering ─────────────────────────────────────────────────
const searchInput = document.getElementById('archive-search');

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function updateCounts() {
  document.getElementById('total-count').textContent = ASSETS.length;
  document.getElementById('cat-count').textContent   = new Set(ASSETS.map(a => a.category)).size;
}

function setQuery(q) {
  searchInput.value = q;
  filterResults();
  searchInput.focus();
}

function filterResults() {
  const q    = searchInput.value.toLowerCase().trim();
  const list = document.getElementById('results-list');
  const none = document.getElementById('no-results');
  const def  = document.getElementById('default-state');
  const cnt  = document.getElementById('results-count');

  if (!q) {
    def.style.display  = 'flex';
    list.style.display = 'none';
    none.style.display = 'none';
    cnt.innerHTML = 'ENTER A QUERY TO SEARCH <strong>' + ASSETS.length + '</strong> DECLASSIFIED ASSETS';
    return;
  }

  def.style.display = 'none';

  const filtered = ASSETS.filter(a =>
    a.title.toLowerCase().includes(q) ||
    a.desc.toLowerCase().includes(q) ||
    a.category.toLowerCase().includes(q) ||
    a.tags.some(t => String(t).toLowerCase().includes(q))
  );

  const label = esc(q.toUpperCase());
  if (!filtered.length) {
    list.style.display = 'none';
    none.style.display = 'flex';
    cnt.innerHTML = 'SHOWING <strong>0</strong> RESULTS FOR "' + label + '"';
    return;
  }

  none.style.display = 'none';
  list.style.display = 'block';
  cnt.innerHTML = 'SHOWING <strong>' + filtered.length + '</strong> RESULT' + (filtered.length !== 1 ? 'S' : '') + ' FOR "' + label + '"';

  const groups = {};
  filtered.forEach(a => {
    if (!groups[a.category]) groups[a.category] = [];
    groups[a.category].push(a);
  });

  list.innerHTML = '';
  let delay = 0;
  Object.entries(groups).forEach(([cat, items]) => {
    const group = document.createElement('div');
    group.className = 'cat-group';
    group.innerHTML = '<p class="cat-label">' + esc(cat) + '</p>';

    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'result-card card-animate';
      card.style.animationDelay = (delay * 0.055) + 's';
      const external = item.link && /^https?:/.test(item.link);
      const action = item.link
        ? '<a href="' + esc(item.link) + '" class="result-link"' + (external ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(item.linkText) + ' →</a>'
        : '<span class="result-link result-link-off" aria-disabled="true">' + esc(item.linkText) + '</span>';
      card.innerHTML =
        '<div class="card-body">' +
          '<span class="card-tag">' + esc(item.category) + '</span>' +
          '<h3>' + esc(item.title) + '</h3>' +
          '<p>' + esc(item.desc) + '</p>' +
        '</div>' + action;
      group.appendChild(card);
      delay++;
    });

    list.appendChild(group);
  });
}

// ── Wiring ────────────────────────────────────────────────────
searchInput.addEventListener('input', filterResults);
searchInput.addEventListener('keydown', e => {
  if (e.key === 'Escape') { searchInput.value = ''; filterResults(); }
});

document.querySelectorAll('.hint-tag[data-query]').forEach(tag => {
  tag.addEventListener('click', () => setQuery(tag.dataset.query));
  tag.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setQuery(tag.dataset.query); }
  });
});

// ?q= opens the page with a search already run (shareable links).
const initialQuery = new URLSearchParams(location.search).get('q');
if (initialQuery) searchInput.value = initialQuery;

updateCounts();
filterResults();

fetch(REGISTER_URL)
  .then(r => (r.ok ? r.json() : []))
  .then(docs => {
    if (Array.isArray(docs)) mergeRegister(docs);
    updateCounts();
    filterResults();
  })
  .catch(() => { /* register offline: the built-in list still works */ });
