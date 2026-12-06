# Classroom

A small static site that shows your classroom after you sign in.

- **Live site:** https://elanroth.github.io/classroom/
- **Hosting:** GitHub Pages, served from the `main` branch of this public repo.
- **Sign-in:** Firebase Authentication (email + password), project `classroom-elanroth`.

## Files

| File | What it is |
|---|---|
| `index.html` | The page: a sign-in form, and the classroom shown after sign-in |
| `app.js` | Firebase sign-in, sign-out and password reset |
| `firebase-config.js` | Public Firebase project config (not a secret) |
| `style.css` | Styles |
| `assets/classroom.svg` | Placeholder classroom picture: replace it with the real classroom |
| `firebase.json` | Firebase settings; turns on email/password sign-in |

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

The sign-in hides the classroom from anyone without an account, but everything in this repo
is public and downloaded by the browser, so a determined person could read `index.html` or the picture
directly from the Pages URL. That is fine for a placeholder. When the classroom holds anything
truly private, keep that content in Firestore or Firebase Storage with security rules that
require a signed-in user, and load it from `app.js` after sign-in.
