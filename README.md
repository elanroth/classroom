# Classroom: Open Tabs OT/PT Room

The Open Tabs OT/PT Room, an interactive illustrated therapy room, behind a Firebase sign-in.

- **Live site:** https://elanroth.github.io/classroom/ (sign-in page; the room is at `/classroom/room/`)
- **Hosting:** GitHub Pages, served from the `main` branch of this public repo.
- **Sign-in:** Firebase Authentication (email + password), project `classroom-elanroth`.

## Files

| File | What it is |
|---|---|
| `index.html` | Sign-in page, styled to match the room. Sends signed-in people to `room/`. |
| `room/index.html` | **The room.** This is `source/index.html` from the handoff package, byte for byte, with two changes listed below. |
| `auth.js` | Shared Firebase sign-in setup |
| `auth-guard.js` | Keeps the room hidden until someone is signed in, adds the view bar (OT/PT · Editor · Sign out) and starts the editor |
| `room/editor.js` | The Editor view (`room/?view=editor`): build your own classroom from the room's widgets |
| `firebase-config.js` | Public Firebase project config (not a secret) |
| `assets/open-tabs-logo.png` | Logo for the sign-in page |
| `handoff/` | The handoff package's `README.md`, `SPEC.md` (the full spec of the room) and screenshots, kept for reference |
| `firebase.json` | Firebase settings; turns on email/password sign-in |

## Views

A bar at the top of the room switches between views. Add more in `VIEWS` in `auth-guard.js`.

- **OT/PT** (`room/`): the Open Tabs OT/PT Room exactly as it came in the handoff.
- **Editor** (`room/?view=editor`): starts with an empty classroom. Drag widgets from the list
  into the room, drag them around, or drag one out of the room to remove it. "Start from" offers
  ready-made rooms (Empty, Morning meeting, Calm corner, Movement room, Table work, Full OT/PT room),
  and the wall color can change. **Play** mode makes every widget open its real activity.

How the editor works: it uses the real room drawing. The room's SVG labels each object with a
comment (`<!-- calendar -->`, `<!-- desk -->`, …); the editor groups each object's parts into a
widget it can hide and move, and puts the wall and floor behind everything. Each widget exists
once (there is one calendar, one swing, …), because each is the room's real object.

Saving: the classroom being edited and any named classrooms are kept **in this browser**
(`localStorage` keys `classroom-editor-draft` and `classroom-editor-saved`), so they don't follow
a person to another computer yet. Moving them into Firestore per account would fix that.

## Changes from the handoff source

`room/index.html` differs from the handoff's `source/index.html` in only two places:

1. **Sign-in gate:** two tags at the very start of `<head>` (a style that hides the page and a script that loads `auth-guard.js`).
2. **Downloads:** `useCap("downloads")` falls back to a normal browser download when the page isn't running inside Claude (SPEC.md §16), so "Save printable PDF" and "Save picture" work on this site.

Everything else, including all text, styles, behaviors, storage keys, images and links, is unchanged.

## Google Drive links (to revisit)

These two links are live as they were in the source and still point at Google Drive:

- **Computer → Morning Chill:** https://docs.google.com/presentation/d/13t5HBcG6wWfZh1qjPFtgcTglTzuUx0P9VxcQCI65Q14/edit
- **Movement Spinner → Movement Videos:** https://docs.google.com/presentation/d/1rdAIyT0RCCJqRTcnuWMTmHUnofltM2Du/edit?usp=sharing&ouid=112278462222808990581&rtpof=true&sd=true

Both decks must be shared as "Anyone with the link can view" for visitors to open them.

## Shared login

Anyone can sign in with username **test** and password **test**. Because that login is shared,
the sign-in is a light lock rather than real protection: anyone who knows it can get in.

How it works: Firebase needs an email and a 6+ character password, so the sign-in page turns a
username without "@" into `username@classroom.test` and adds `#classroom` to its password. The
Firebase account is `test@classroom.test` with password `test#classroom`. To retire this login,
delete that user in the Firebase console. To add another username, add a user named
`name@classroom.test` whose password is the chosen password followed by `#classroom`.

## Giving someone access

There is no sign-up form. Add people yourself:
Firebase console → **Authentication → Users → Add user** (email + a temporary password),
then send them the link. They can use "Forgot password?" on the sign-in page to set their own.

Console: https://console.firebase.google.com/project/classroom-elanroth/authentication/users

## Run it locally

```bash
cd ~/classroom && python3 -m http.server 8000
```

Then open http://localhost:8000.

## What the lock does and does not protect

The sign-in keeps the room off screen for anyone without an account, but this repo is public and
its files are downloaded by the browser, so a determined person could open `room/index.html`'s
source directly. That's fine for the room as it is. Anything truly private (student data, for
example) should live in Firestore or Firebase Storage with security rules that require a
signed-in user, and be loaded after sign-in.

## Credits

The First / Then picture symbols are from **Mulberry Symbols by Steve Lee, CC BY-SA 4.0
(mulberrysymbols.org)**; four were drawn to match. The handoff notes that the source of the
spinner poster and move pictures isn't recorded, so check their rights before use beyond the school.
