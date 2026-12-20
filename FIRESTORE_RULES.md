# Firestore rules for the ISC portal

The Firestore security rules are not stored in any repo. They live in the
Firebase Console: **the-legend-of-legiona-the-lol, then Firestore Database,
then Rules**. This file has the parts the ISC portal needs, so you can paste
them in.

## 1. Live panels (`isc_board`)

The System, Personnel, Logs and Threats panels on `/isc/intel/` read and write
the `isc_board` collection. Only accounts whose `admins/{uid}` document has
`role` set to `super-admin` or `isc-officer` may use it.

Your rules already define `isIscOfficer()` (role `super-admin` or
`isc-officer`; a doc with no role counts as super-admin in the rules). Paste
this **inside** `match /databases/{database}/documents { … }`, under the
`isc_clearance` block:

```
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
      allow read, delete: if isIscOfficer();
      allow create, update: if isIscOfficer() && validIscBoardEntry();
    }
```

Tested in the Firestore emulator (20 Dec 2026): isc-officer and super-admin
can add, edit, delete; dept-admin, a role of "admin", and signed-out visitors
are refused; a spoofed `updatedBy`, extra fields, a bad panel or an empty
title are refused.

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
| `paizshop-admin` | no               | no (Paiz Shop only) |

A role of `"admin"` (the example in the old rules comment) is **not** one of
these and gets no access to either portal. Change it to `super-admin`.

To set one: go to Firestore, open `admins`, then the account's document, then
**Add field**: `role` (string) = `super-admin`.

## 3. Citizen registry (`citizens_private`)

The registry panel only reads `citizens_private`. If an `isc-officer` sees
"ACCESS DENIED BY FIRESTORE RULES", your rule for that collection allows
super-admins only. Add `isc-officer` to the read condition. Never give
`isc-officer` write access there, because the gov dashboard is the only place
that should change citizen records.

## Player files (`isc_dossiers`, `isc_standing`)

The **Player files** panel on `/isc/intel/` keeps one conduct file per player,
keyed by in-game name. Paste this into your rules next to the `isc_board`
block and publish. The full, tested rules file (25 emulator checks) is in the
project files as `isc-admin/firestore.rules`.

```
    function iscKeyOk(key) {
      return key.matches('^[a-z0-9_]{1,40}$');
    }
    function validIscDossier(key) {
      let d = request.resource.data;
      let f = ['ign', 'aliases', 'citizenId', 'standing', 'summary', 'entries', 'reviewBy', 'updatedAt', 'updatedBy'];
      return iscKeyOk(key)
        && d.keys().hasOnly(f) && d.keys().hasAll(f)
        && d.ign is string && d.ign.size() > 0 && d.ign.size() <= 40
        && d.aliases is list && d.aliases.size() <= 10
        && d.citizenId is string && d.citizenId.size() <= 40
        && d.summary is string && d.summary.size() <= 1000
        && d.standing in ['commended', 'clear', 'caution', 'watch', 'barred']
        && d.entries is list && d.entries.size() <= 150
        && d.reviewBy is string && (d.reviewBy == '' || d.reviewBy.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$'))
        && d.updatedAt == request.time
        && d.updatedBy == request.auth.token.email;
    }
    match /isc_dossiers/{key} {
      allow read, delete: if isIscOfficer();
      allow create, update: if isIscOfficer() && validIscDossier(key);
    }
    function validIscStanding(key) {
      let d = request.resource.data;
      let f = ['ign', 'citizenId', 'standing', 'offences', 'merits', 'open', 'updatedAt', 'updatedBy'];
      return iscKeyOk(key)
        && d.keys().hasOnly(f) && d.keys().hasAll(f)
        && d.ign is string && d.ign.size() > 0 && d.ign.size() <= 40
        && d.citizenId is string && d.citizenId.size() <= 40
        && d.standing in ['commended', 'clear', 'caution', 'watch', 'barred']
        && d.offences is int && d.offences >= 0 && d.offences <= 999
        && d.merits is int && d.merits >= 0 && d.merits <= 999
        && d.open is int && d.open >= 0 && d.open <= 999
        && d.updatedAt == request.time
        && d.updatedBy == request.auth.token.email;
    }
    match /isc_standing/{key} {
      allow read: if hasAdminRole(['super-admin', 'dept-admin', 'isc-officer']);
      allow delete: if isIscOfficer();
      allow create, update: if isIscOfficer() && validIscStanding(key);
    }
```

| Collection | Read | Write |
|---|---|---|
| `isc_dossiers` (full file) | super-admin, isc-officer | super-admin, isc-officer |
| `isc_standing` (standing + counts only) | super-admin, dept-admin, isc-officer | super-admin, isc-officer |

Privacy: files hold in-game names and in-game roleplay events only. Never
phone numbers, real names, schools or coordinates (the editor refuses text
that looks like a phone number). The seed data is **not** in this repo; import
it from the private project file with **IMPORT JSON**.
