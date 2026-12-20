# ISC — Internal Security Control

Source of the Internal Security Control site, the intelligence agency of
The Legend of Legiona. Served by GitHub Pages at
**https://thelegendoflegiona.github.io/isc/**.

| Page | Path | What it is |
| --- | --- | --- |
| Home | `/isc/` | Front door and links to the three portals |
| National Access | `/isc/national/` | Founding declaration (ISC-2023-0001), mandate, lineage PPTL → TLIO → ISC, timeline, ISC documents |
| Archive Search | `/isc/search/` | Declassified ISC files plus every document in the national register |
| Internal Portal | `/isc/intel/` | Officers only: live System / Personnel / Logs / Threats panels (editable), ISC records, citizen registry |
| 404 | any missing `/isc/...` path | "Record not found" page with an archive search box |

## How it fits with the other sites

The site is plain HTML, CSS and JavaScript (no build step). It is one part of a
single domain, so it uses files that live in sibling repos:

- **Design kit and network bar** — `/brand/v1/lol.css` and
  `/brand/v1/network-bar.js` from the root site repo
  (`thelegendoflegiona.github.io`). Every page uses `<body data-lol-register="agency">`.
- **National register** — `/data/documents.json`, built from the root repo's
  `_data/documents.yml`. Archive Search and the Records section of National
  Access read it, so a new law or ISC document shows up here without editing
  this repo.
- **Visit stats** — `/gov/assets/js/stats.js` from the `gov` repo.
- **Sign-in** — the internal portal uses the shared login at `/gov/login/` and
  the role check in `/gov/assets/js/auth-guard.js`. Only admins whose
  `admins/{uid}` document has the role `super-admin` or `isc-officer` get in.
  The citizen registry reads the `citizens_private` Firestore collection.
- **Avatars** — `/gov/assets/js/avatar.js`.

## Files

```
index.html            Home
national/index.html   National Access
search/index.html     Archive Search
intel/index.html      Internal Portal (Firebase config + auth module)
404.html              Not-found page
assets/css/style.css  All ISC styles
assets/js/isc.js      Shared: MYT clock, footer year, scroll reveal
assets/js/national.js National Access: ISC documents from the register
assets/js/search.js   Archive Search: ISC files (ASSETS list) + register
assets/js/intel.js    Internal Portal: registry, filters, CSV export, sign-out, ISC records, denied/timeout screens
assets/js/intel-board.js  Internal Portal: live editable panels (Firestore `isc_board`)
FIRESTORE_RULES.md    Rules to paste in the Firebase Console (isc_board, roles, registry)
```

## Editing content

- **Add a declassified file to the search:** add an entry to `ASSETS` at the
  top of `assets/js/search.js` (`category`, `title`, `desc`, `link`,
  `linkText`, `tags`, and optionally `link2` / `link2Text` for a second button).
- **Add a law or official document:** add it to `_data/documents.yml` in the
  root site repo, not here.
- **Timeline and history:** `national/index.html`. Dates were checked against
  the founding group's log and the root site's `_data/history.yml`; keep the
  two in step. Never publish phone numbers, real names or coordinates.

## Testing locally

Pages use root-relative paths (`/isc/...`, `/brand/...`, `/gov/...`), so serve
them from a folder that mirrors the live domain:

```sh
# from a folder containing the built root site, with gov in gov/ and this repo in isc/
python3 -m http.server 8000
# then open http://localhost:8000/isc/
```

The internal portal needs Firebase, so locally it redirects to `/gov/login/`
unless you are signed in.

## Security

See [SECURITY.md](SECURITY.md). The internal portal's screen guards (blur on
window switch, blocked shortcuts, no printing) are deterrents only; what keeps
citizen data private is the Firestore security rules.
