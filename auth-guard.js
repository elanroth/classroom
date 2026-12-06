// Loaded at the top of room/index.html. The room stays hidden until Firebase
// confirms someone is signed in; anyone else is sent to the sign-in page.
import { auth, onAuthStateChanged, signOut } from "./auth.js";

onAuthStateChanged(auth, (user) => {
  if (!user) {
    location.replace("../");
    return;
  }
  addSignOut(user);
  document.getElementById("auth-gate")?.remove();
});

// A quiet "Sign out" link at the end of the room's footer line.
function addSignOut(user) {
  const foot = document.querySelector(".foot");
  if (!foot || foot.querySelector(".signout")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "signout";
  btn.textContent = "Sign out";
  btn.title = `Signed in as ${user.email}`;
  btn.style.cssText =
    "font:inherit;color:inherit;background:none;border:0;padding:0;margin-left:.5em;text-decoration:underline;cursor:pointer";
  btn.addEventListener("click", () => signOut(auth));
  foot.append(" ", btn);
}
