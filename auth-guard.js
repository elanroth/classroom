// Loaded at the top of room/index.html. The room stays hidden until Firebase
// confirms someone is signed in; anyone else is sent to the sign-in page.
// Once signed in, it adds the view bar and, for the Editor view, loads the editor.
import { auth, onAuthStateChanged, signOut } from "./auth.js";

// The views in the bar at the top. "param" is the ?view= value in the room's URL.
const VIEWS = [
  { param: "", label: "OT/PT" },
  { param: "editor", label: "Editor" },
];
const current = new URLSearchParams(location.search).get("view") || "";

let started = false;
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.replace("../");
    return;
  }
  if (started) return;
  started = true;
  addViewBar(user);
  if (current === "editor") {
    try {
      const { startEditor } = await import("./room/editor.js");
      await startEditor();
    } catch (err) {
      console.error("The editor didn't start", err);
    }
  }
  document.getElementById("auth-gate")?.remove();
});

function addViewBar(user) {
  const css = document.createElement("style");
  css.textContent = `
    .viewbar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 10px;
      padding: 8px max(16px, env(safe-area-inset-right, 0px)) 8px max(16px, env(safe-area-inset-left, 0px));
      background: var(--card); border-bottom: 2px solid var(--line); font-family: var(--f-body); }
    .viewbar .vb-name { font: 800 1.05rem var(--f-display); color: var(--ink); margin-right: 6px; }
    .viewbar .vb-tabs { display: flex; gap: 6px; }
    .viewbar .vb-tab { font: 800 .95rem var(--f-body); color: var(--ink); text-decoration: none; padding: 6px 16px;
      border-radius: 999px; border: 2px solid var(--line); background: var(--soft); }
    .viewbar .vb-tab:hover { border-color: var(--blue); }
    .viewbar .vb-tab[aria-current="page"] { background: var(--ink); color: var(--card); border-color: var(--ink); }
    .viewbar .vb-tab:focus-visible, .viewbar .vb-out:focus-visible { outline: 3px solid var(--orange); outline-offset: 2px; }
    .viewbar .vb-space { flex: 1; }
    .viewbar .vb-out { font: 700 .9rem var(--f-body); color: var(--muted); background: none; border: 0; cursor: pointer;
      text-decoration: underline; padding: 4px; }
    @media (max-width: 560px) { .viewbar .vb-name { display: none; } }
  `;
  document.head.append(css);

  const bar = document.createElement("nav");
  bar.className = "viewbar";
  bar.setAttribute("aria-label", "Views");
  bar.innerHTML = `<span class="vb-name">Classroom</span><div class="vb-tabs"></div><span class="vb-space"></span>`;
  const tabs = bar.querySelector(".vb-tabs");
  for (const v of VIEWS) {
    const a = document.createElement("a");
    a.className = "vb-tab";
    a.href = v.param ? `?view=${v.param}` : "./";
    a.textContent = v.label;
    if (v.param === current) a.setAttribute("aria-current", "page");
    tabs.append(a);
  }
  const out = document.createElement("button");
  out.type = "button";
  out.className = "vb-out";
  out.textContent = "Sign out";
  out.title = `Signed in as ${user.email}`;
  out.addEventListener("click", () => signOut(auth));
  bar.append(out);
  document.body.prepend(bar);
}
