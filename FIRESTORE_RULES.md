# Firestore rules for the ISC portal

The Firestore security rules are not stored in any repo. They live in the
Firebase Console: **the-legend-of-legiona-the-lol, then Firestore Database,
then Rules**. This file has the parts the ISC portal needs, so you can paste
them in.

## 1. Live panels (`isc_board`)

The System, Personnel, Logs and Threats panels on `/isc/intel/` read and write
the `isc_board` collection. Only accounts whose `admins/{uid}` document has
`role` set to `super-admin` or `isc-officer` may use it.

Paste this **inside** the existing `match /databases/{database}/documents { … }`
block, next to your other `match` rules. Do not paste a second
`rules_version` or `service` line.

```
    // ── ISC live panels (/isc/intel/) ──────────────────────────────
    function iscBoardRole() {
      return request.auth != null
        && exists(/databases/$(database)/documents/admins/$(request.auth.uid))
        ? get(/databases/$(database)/documents/admins/$(request.auth.uid)).data.get('role', '')
        : '';
    }
    function isIscStaff() {
      return iscBoardRole() in ['super-admin', 'isc-officer'];
    }
    function validIscBoardEntry() {
      let d = request.resource.data;
      return d.keys().hasOnly(['panel', 'title', 'sub', 'body', 'tag', 'level', 'order', 'updatedAt', 'updatedBy'])
        && d.panel in ['system', 'personnel', 'logs', 'threats']
        && d.title is string && d.title.size() > 0 && d.title.size() <= 80
        && d.sub is string && d.sub.size() <= 60
        && d.body is string && d.body.size() <= 600
        && d.tag is string && d.tag.size() <= 40
        && d.level in ['', 'on', 'warn', 'off', 'low', 'med', 'high']
        && d.order is int && d.order >= -999 && d.order <= 999
        && d.updatedAt == request.time
        && d.updatedBy == request.auth.token.email;
    }
    match /isc_board/{entryId} {
      allow read, delete: if isIscStaff();
      allow create, update: if isIscStaff() && validIscBoardEntry();
    }
```

Then press **Publish**. Open `/isc/intel/` and the status line under the four
panels should say "LIVE PANELS ARE EMPTY". Press **Import current entries**
once to copy the old built-in text into Firestore. After that, every entry has
EDIT and ✕ buttons, and each panel has **+ ADD**.

## 2. Roles (`admins/{uid}`)

Since 8 Dec 2026, `/gov/assets/js/auth-guard.js` refuses an admin document
with no `role` field. Every document in `admins` needs one of these:

| role          | Gov admin dashboard | ISC portal |
|---------------|---------------------|------------|
| `super-admin` | yes                 | yes        |
| `dept-admin`  | yes                 | no         |
| `isc-officer` | no                  | yes        |

To set one: go to Firestore, open `admins`, then the account's document, then
**Add field**: `role` (string) = `super-admin`.

## 3. Citizen registry (`citizens_private`)

The registry panel only reads `citizens_private`. If an `isc-officer` sees
"ACCESS DENIED BY FIRESTORE RULES", your rule for that collection allows
super-admins only. Add `isc-officer` to the read condition. Never give
`isc-officer` write access there, because the gov dashboard is the only place
that should change citizen records.
