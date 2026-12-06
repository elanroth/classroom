import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

const auth = getAuth(initializeApp(firebaseConfig));
const $ = (id) => document.getElementById(id);

function show(id) {
  for (const s of ["loading", "login", "app"]) $(s).hidden = s !== id;
}

onAuthStateChanged(auth, (user) => {
  if (user) {
    $("who").textContent = user.email;
    show("app");
  } else {
    show("login");
  }
});

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-msg").textContent = "";
  try {
    await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
  } catch (err) {
    $("login-msg").textContent = "Wrong email or password.";
    console.error(err);
  }
});

$("reset").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!email) {
    $("login-msg").textContent = "Type your email first, then click this again.";
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (err) {
    console.error(err);
  }
  // Same message either way, so the page doesn't reveal which emails have accounts.
  $("login-msg").textContent = "If that email has an account, a reset link is on its way.";
});

$("signout").addEventListener("click", () => signOut(auth));
