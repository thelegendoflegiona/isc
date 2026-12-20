/* ═══════════════════════════════════════════════════════
   cases.js — ISC public Case Tracker and Most Wanted board
   (/isc/cases/).

   Reads isc_public: one doc per player, written by the ISC
   Internal Portal (assets/js/intel-dossiers.js) only for entries
   an officer pressed PUBLISH on, or for a file listed on Most
   Wanted. Anyone may read that collection; the full files
   (isc_dossiers) stay ISC-only.

     isc_public/{key}
       { ign, standing, wanted, wantedReason, reviewBy,
         entries[{ id, date, type, status, title, text, ref }],
         updatedAt }

   Files past their review date are hidden here until an officer
   reviews them (the Privacy Notice promises yearly reviews).
   Everything is put on the page with textContent, never innerHTML.
═══════════════════════════════════════════════════════ */
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-app.js";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";

const FB_CONFIG = {
  apiKey:            "AIzaSyAgrLJDO8F6yyVLFubiZdRGiEl5ICRSAdQ",
  authDomain:        "the-legend-of-legiona-the-lol.firebaseapp.com",
  projectId:         "the-legend-of-legiona-the-lol",
  storageBucket:     "the-legend-of-legiona-the-lol.firebasestorage.app",
  messagingSenderId: "29247096448",
  appId:             "1:29247096448:web:370f536ad630c088b94865",
};

const TYPES = {
  case: 'Case',
  offence: 'Rule breach',
  allegation: 'Allegation',
  sanction: 'Sanction',
  merit: 'Commendation',
  appointment: 'Appointment'
};
const STATUSES = {
  proven: 'Proven',
  admitted: 'Admitted',
  alleged: 'Alleged',
  disputed: 'Disputed',
  unresolved: 'Unresolved',
  cleared: 'Cleared',
  withdrawn: 'Withdrawn'
};
const OPEN = ['alleged', 'disputed', 'unresolved'];
const CASE_TYPES = ['case', 'offence', 'allegation', 'sanction'];
const STANDING = { watch: 'Watch', barred: 'Barred', caution: 'Caution', clear: 'Clear', commended: 'Commended' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATE_RE = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/;

const $ = (id) => document.getElementById(id);
const str = (v) => (v == null ? '' : String(v));
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null && text !== '') n.textContent = text;
  return n;
}
function fmtDate(d) {
  const m = DATE_RE.exec(str(d));
  if (!m) return 'Date unknown';
  return (m[3] ? (+m[3]) + ' ' : '') + (m[2] ? MONTHS[+m[2] - 1] + ' ' : '') + m[1];
}
// Today in Malaysia time, as YYYY-MM-DD.
function todayMyt() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function isOpen(x) { return CASE_TYPES.includes(x.type) && OPEN.includes(x.status); }
function isClosed(x) { return CASE_TYPES.includes(x.type) && !isOpen(x); }
function stateLabel(x) {
  if (!CASE_TYPES.includes(x.type)) return x.status ? STATUSES[x.status] || '' : '';
  if (isOpen(x)) return 'Open · ' + (STATUSES[x.status] || 'Under review') + ', not proven';
  if (x.status === 'cleared' || x.status === 'withdrawn') return 'Closed · ' + STATUSES[x.status];
  if (x.status === 'proven' || x.status === 'admitted') return 'Closed · ' + STATUSES[x.status];
  return 'Closed';
}
function stateCls(x) {
  if (!CASE_TYPES.includes(x.type)) return 'good';
  if (isOpen(x)) return 'open';
  if (x.status === 'cleared' || x.status === 'withdrawn') return 'good';
  return 'bad';
}

let players = [];   // visible public files
let rows = [];      // flattened entries, newest first
let playerKey = ''; // #p-<key> filter

/* ── Load ── */
async function load() {
  setState('', false);
  $('cases-count').textContent = 'LOADING THE LEDGER…';
  try {
    const app = getApps().length ? getApps()[0] : initializeApp(FB_CONFIG);
    const snap = await getDocs(collection(getFirestore(app), 'isc_public'));
    const today = todayMyt();
    players = [];
    snap.forEach((d) => {
      const x = d.data() || {};
      if (!x.ign) return;
      if (x.reviewBy && x.reviewBy < today) return; // past review: hidden until reviewed
      players.push({
        key: d.id,
        ign: str(x.ign),
        standing: str(x.standing),
        wanted: x.wanted === true,
        wantedReason: str(x.wantedReason),
        entries: (Array.isArray(x.entries) ? x.entries : []).filter((e) => e && TYPES[e.type])
      });
    });
    players.sort((a, b) => a.ign.localeCompare(b.ign, undefined, { sensitivity: 'base' }));
    rows = [];
    players.forEach((p) => p.entries.forEach((e) => rows.push({
      key: p.key, ign: p.ign,
      id: str(e.id), date: str(e.date), type: e.type, status: str(e.status),
      title: str(e.title), text: str(e.text), ref: str(e.ref).toUpperCase()
    })));
    rows.sort((a, b) => b.date.localeCompare(a.date) || a.ign.localeCompare(b.ign));
    stats();
    renderWanted();
    readHash();
  } catch (e) {
    players = []; rows = [];
    $('wanted-grid').textContent = '';
    $('wanted-grid').appendChild(el('p', 'cases-empty', '// UNAVAILABLE'));
    $('cases-count').textContent = '';
    $('cases-list').textContent = '';
    const denied = e && e.code === 'permission-denied';
    setState(denied
      ? 'The public case tracker is not switched on yet. Check back soon.'
      : 'Could not load the case ledger. Check your connection and try again.', !denied);
  }
}

function setState(msg, retry) {
  $('cases-state-box').hidden = !msg;
  $('cases-state-msg').textContent = msg || '';
  $('cases-retry').hidden = !retry;
}

function stats() {
  $('st-total').textContent = rows.length;
  $('st-open').textContent = rows.filter(isOpen).length;
  $('st-closed').textContent = rows.filter(isClosed).length;
  $('st-merit').textContent = rows.filter((x) => x.type === 'merit').length;
}

/* ── Most Wanted ── */
function avatar(ign) {
  const src = window.mcAvatarUrl ? window.mcAvatarUrl(ign, '', 'helm') : '';
  const box = el('div', 'wanted-face');
  box.setAttribute('aria-hidden', 'true');
  box.appendChild(el('span', 'wanted-ph', ign.slice(0, 1).toUpperCase()));
  if (src) {
    const img = el('img');
    img.src = src; img.alt = ''; img.width = 72; img.height = 72; img.loading = 'lazy';
    img.addEventListener('error', () => img.remove());
    box.appendChild(img);
  }
  return box;
}

function renderWanted() {
  const grid = $('wanted-grid');
  grid.textContent = '';
  const list = players.filter((p) => p.wanted);
  if (!list.length) {
    grid.appendChild(el('p', 'cases-empty', 'No one is on the Most Wanted board right now.'));
    return;
  }
  list.forEach((p) => {
    const open = p.entries.filter(isOpen).length;
    const card = el('article', 'wanted-card');
    card.setAttribute('aria-labelledby', 'w-' + p.key);
    const top = el('div', 'wanted-top');
    top.appendChild(avatar(p.ign));
    const id = el('div', 'wanted-id');
    id.appendChild(el('span', 'wanted-band', 'WANTED // IN-GAME'));
    const h = el('h3', 'wanted-name', p.ign);
    h.id = 'w-' + p.key;
    id.appendChild(h);
    id.appendChild(el('span', 'st-tag ' + (p.standing === 'barred' ? 'off' : 'warn'), (STANDING[p.standing] || p.standing).toUpperCase()));
    top.appendChild(id);
    card.appendChild(top);
    if (p.wantedReason) card.appendChild(el('p', 'wanted-reason', p.wantedReason));
    const foot = el('div', 'wanted-foot');
    foot.appendChild(el('span', null, open + ' open case' + (open !== 1 ? 's' : '') + ' · ' + p.entries.length + ' public entr' + (p.entries.length !== 1 ? 'ies' : 'y')));
    if (p.entries.length) {
      const a = el('a', 'result-link', 'SEE ENTRIES');
      a.href = '#p-' + p.key;
      a.appendChild(el('span', 'visually-hidden', ' for ' + p.ign));
      a.appendChild(el('span', null, ' →')).setAttribute('aria-hidden', 'true');
      foot.appendChild(a);
    }
    card.appendChild(foot);
    grid.appendChild(card);
  });
}

/* ── Ledger ── */
function renderLedger() {
  const q = str($('cases-q').value).trim().toLowerCase();
  const type = $('cases-type').value;
  const state = $('cases-state').value;
  const list = rows.filter((x) => {
    if (playerKey && x.key !== playerKey) return false;
    if (type && x.type !== type) return false;
    if (state === 'open' && !isOpen(x)) return false;
    if (state === 'closed' && !isClosed(x)) return false;
    if (q && (x.ign + ' ' + x.title + ' ' + x.text + ' ' + x.ref).toLowerCase().indexOf(q) === -1) return false;
    return true;
  });

  const note = $('cases-player');
  note.textContent = '';
  const who = playerKey && players.find((p) => p.key === playerKey);
  note.hidden = !who;
  if (who) {
    note.appendChild(el('span', null, 'Showing entries for ' + who.ign + '. '));
    const b = el('button', 'hint-tag', 'SHOW EVERYONE');
    b.type = 'button';
    b.addEventListener('click', () => { history.replaceState(null, '', location.pathname + location.search); playerKey = ''; renderLedger(); });
    note.appendChild(b);
  }

  $('cases-count').textContent = rows.length
    ? list.length + ' of ' + rows.length + ' public entr' + (rows.length !== 1 ? 'ies' : 'y')
    : '';
  const ol = $('cases-list');
  ol.textContent = '';
  if (!rows.length) {
    setState('No entries have been published yet.', false);
    return;
  }
  setState(list.length ? '' : 'No entries match your filters.', false);
  list.forEach((x) => ol.appendChild(item(x)));
}

function item(x) {
  const li = el('li', 'case-item s-' + stateCls(x));
  const top = el('div', 'case-top');
  top.appendChild(el('span', 'case-date', fmtDate(x.date)));
  top.appendChild(el('span', 'case-type', TYPES[x.type].toUpperCase()));
  const st = stateLabel(x);
  if (st) top.appendChild(el('span', 'case-state ' + stateCls(x), st.toUpperCase()));
  if (x.ref) {
    const a = el('a', 'case-ref', x.ref);
    a.href = '/isc/search/?q=' + encodeURIComponent(x.ref);
    a.title = 'Search the archive for ' + x.ref;
    top.appendChild(a);
  }
  li.appendChild(top);
  const h = el('h3', 'case-title');
  const who = el('a', 'case-ign', x.ign);
  who.href = '#p-' + x.key;
  who.title = 'Show all entries for ' + x.ign;
  h.appendChild(who);
  h.appendChild(el('span', 'case-sep', ' — '));
  h.appendChild(document.createTextNode(x.title));
  li.appendChild(h);
  if (x.text) li.appendChild(el('p', 'case-text', x.text));
  return li;
}

function readHash() {
  const m = /^#p-([a-z0-9_]{1,40})$/.exec(location.hash);
  playerKey = m && players.some((p) => p.key === m[1]) ? m[1] : '';
  renderLedger();
  if (playerKey) {
    const target = $('ledger-h');
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
}

['cases-q', 'cases-type', 'cases-state'].forEach((id) => $(id).addEventListener(id === 'cases-q' ? 'input' : 'change', renderLedger));
$('cases-retry').addEventListener('click', load);
window.addEventListener('hashchange', () => { if (players.length) readHash(); });

load();
