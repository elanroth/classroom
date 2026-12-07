// Classroom editor: the "Editor" view of the room (room/?view=editor).
//
// It works on the real room drawing instead of a copy. Every object in the room's SVG
// becomes a "widget" that can be shown, hidden and moved, so a placed widget keeps its
// real activity: in Play mode, tapping it opens the same window as in the OT/PT view.
//
// How the drawing is split up: the room's SVG marks each object with an HTML comment
// (<!-- calendar -->, <!-- desk -->, ...). Nodes after a comment belong to that object.
// SECTIONS below maps those comments to widget keys. The wall and floor become a fixed
// background placed behind everything, so a widget dragged anywhere stays visible.
// A widget's nodes stay at their original places in the drawing (wrapped in <g> layers
// that share one transform), so things overlap exactly as they do in the original room.

const SVGNS = "http://www.w3.org/2000/svg";
const DRAFT_KEY = "classroom-editor-draft"; // the classroom being edited, kept between visits
const SAVED_KEY = "classroom-editor-saved"; // named classrooms people saved
const VIEW_W = 1400, VIEW_H = 760;

// Every widget, in palette order. "where" picks its palette group.
const WIDGETS = [
  { key: "banner", name: "Room banner", where: "wall" },
  { key: "window", name: "Window", where: "wall" },
  { key: "calendar", name: "Calendar", where: "wall" },
  { key: "weatherchart", name: "Weather chart", where: "wall" },
  { key: "clock", name: "Clock", where: "wall" },
  { key: "timer", name: "Visual timer", where: "wall" },
  { key: "feelings", name: "Feelings poster", where: "wall" },
  { key: "firstthen", name: "First / Then board", where: "wall" },
  { key: "spinner", name: "Movement Spinner", where: "wall" },
  { key: "alphabet", name: "Alphabet worksheet", where: "wall" },
  { key: "chalkboard", name: "Chalkboard", where: "wall" },
  { key: "lights", name: "Light switch", where: "wall" },
  { key: "calmsign", name: "Calm corner sign", where: "wall" },
  { key: "sensorysign", name: "Sensory Spot sign", where: "wall" },
  { key: "desk", name: "Desk & worksheets", where: "furniture" },
  { key: "computer", name: "Computer", where: "furniture" },
  { key: "tray", name: "Paper tray", where: "furniture" },
  { key: "cubby", name: "Fine motor bins", where: "furniture" },
  { key: "music", name: "Music player", where: "furniture" },
  { key: "plant", name: "Plant", where: "furniture" },
  { key: "path", name: "Movement path", where: "floor" },
  { key: "swing", name: "Therapy swing", where: "floor" },
  { key: "peanutball", name: "Peanut ball", where: "floor" },
  { key: "physioball", name: "Physioball", where: "floor" },
  { key: "puzzle", name: "Puzzle pieces", where: "floor" },
  { key: "beanbag", name: "Bean bag", where: "floor" },
  { key: "yoga", name: "Yoga mat", where: "floor" },
];
const GROUPS = [
  { where: "wall", label: "On the wall" },
  { where: "furniture", label: "Furniture" },
  { where: "floor", label: "Floor & movement" },
];
const BY_KEY = Object.fromEntries(WIDGETS.map((w) => [w.key, w]));

// Room SVG comment → widget key. "wall", "floor" and "sensory spot" are split by node below.
const SECTIONS = {
  "window": "window",
  "calendar": "calendar",
  "weather chart": "weatherchart",
  "clock": "clock",
  "visual timer": "timer",
  "feelings poster": "feelings",
  "light switch": "lights",
  "alphabet worksheet pinned to wall": "alphabet",
  "move & freeze spinner poster": "spinner",
  "first / then board": "firstthen",
  "calm corner sign": "calmsign",
  "plant": "plant",
  "cubby with fine motor bins": "cubby",
  "music player": "music",
  "desk": "desk",
  "computer": "computer",
  "pencil cup": "desk",
  "papers": "desk",
  "writing paper tray (under the desk)": "tray",
  "swing": "swing",
  "peanut ball": "peanutball",
  "puzzle pieces (visual processing)": "puzzle",
  "bean bag": "beanbag",
  "chalkboard": "chalkboard",
  "yoga mat": "yoga",
};

// Starting layouts ("default views"). Widgets start where they sit in the OT/PT room.
const ALL = WIDGETS.map((w) => w.key);
const TEMPLATES = [
  { key: "empty", name: "Empty room", items: [] },
  { key: "morning", name: "Morning meeting", items: ["banner", "window", "calendar", "weatherchart", "clock", "feelings", "firstthen", "chalkboard", "music", "plant"] },
  { key: "calm", name: "Calm corner", items: ["window", "feelings", "lights", "calmsign", "beanbag", "music", "plant", "timer", "yoga", "firstthen"] },
  { key: "movement", name: "Movement room", items: ["spinner", "path", "swing", "peanutball", "physioball", "sensorysign", "yoga", "clock", "timer"] },
  { key: "table", name: "Table work", items: ["desk", "computer", "tray", "alphabet", "cubby", "chalkboard", "firstthen", "timer", "calendar", "clock", "puzzle"] },
  { key: "full", name: "Full OT/PT room", items: ALL },
];

const WALLS = [
  { key: "lavender", name: "Lavender", color: "#E8DCFA" },
  { key: "sky", name: "Sky", color: "#D6EAFB" },
  { key: "mint", name: "Mint", color: "#D9F2E3" },
  { key: "peach", name: "Peach", color: "#FCE3D2" },
  { key: "butter", name: "Butter", color: "#FBF0C4" },
];

// ---- state ----
const state = {
  layout: null, // { name, wall, items: { key: [dx, dy] } }
  mode: "arrange", // or "play"
  selected: null,
};
const W = {}; // key → { layers: [<g>], box: {x,y,width,height} }
let scene, frame, wallRect, ui, selRect, els = {};

export async function startEditor() {
  scene = document.getElementById("scene");
  frame = document.getElementById("frame");
  if (!scene || !frame) throw new Error("room drawing not found");
  splitScene();
  buildEditorUI();
  wireArranging();
  const draft = readJSON(DRAFT_KEY);
  applyLayout(draft && draft.items ? draft : fromTemplate("empty"));
  setMode("arrange");
}

// ---- splitting the drawing into widgets ----
function splitScene() {
  const defs = scene.querySelector("defs");
  const bg = document.createElementNS(SVGNS, "g");
  bg.id = "w-bg";
  let section = "";
  let run = null; // the current layer being filled
  const nodes = [...scene.childNodes];
  for (const n of nodes) {
    if (n.nodeType === Node.COMMENT_NODE) { section = n.data.trim(); run = null; continue; }
    if (n.nodeType !== Node.ELEMENT_NODE || n === defs || n.id === "dim") { run = null; continue; }
    const key = widgetFor(n, section);
    if (!key) { bg.append(n); run = null; continue; } // wall or floor
    if (!run || run.dataset.w !== key) {
      run = document.createElementNS(SVGNS, "g");
      run.setAttribute("class", "w-layer");
      run.dataset.w = key;
      scene.insertBefore(run, n);
      (W[key] ||= { layers: [] }).layers.push(run);
    }
    run.append(n);
  }
  scene.insertBefore(bg, defs ? defs.nextSibling : scene.firstChild);
  wallRect = bg.querySelector("rect");

  for (const w of WIDGETS) {
    if (!W[w.key]) { console.warn("Widget not found in the room:", w.key); continue; }
    W[w.key].box = unionBox(W[w.key].layers.map((l) => l.getBBox()));
  }

  // Top layer for the selection outline, above the dim overlay.
  ui = document.createElementNS(SVGNS, "g");
  ui.id = "w-ui";
  ui.setAttribute("pointer-events", "none");
  selRect = document.createElementNS(SVGNS, "rect");
  selRect.setAttribute("class", "w-sel");
  selRect.setAttribute("rx", "10");
  ui.append(selRect);
  scene.append(ui);
}

function widgetFor(n, section) {
  if (section === "wall") return n.id === "banner" ? "banner" : null;
  if (section === "floor") return n.id === "mat" || n.id === "stations" ? "path" : null;
  if (section === "sensory spot") {
    const hit = n.matches(".hit") ? n : n.querySelector(".hit");
    return hit && hit.dataset.tab === "sites" ? "sensorysign" : "physioball";
  }
  return SECTIONS[section] || null;
}

function unionBox(boxes) {
  const x1 = Math.min(...boxes.map((b) => b.x)), y1 = Math.min(...boxes.map((b) => b.y));
  const x2 = Math.max(...boxes.map((b) => b.x + b.width)), y2 = Math.max(...boxes.map((b) => b.y + b.height));
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

// ---- layouts ----
function fromTemplate(key) {
  const t = TEMPLATES.find((t) => t.key === key) || TEMPLATES[0];
  return { name: state.layout?.name || "My classroom", wall: state.layout?.wall || "lavender",
    items: Object.fromEntries(t.items.map((k) => [k, [0, 0]])) };
}

function applyLayout(layout) {
  state.layout = {
    name: String(layout.name || "My classroom").slice(0, 60),
    wall: WALLS.some((w) => w.key === layout.wall) ? layout.wall : "lavender",
    items: {},
  };
  for (const [k, pos] of Object.entries(layout.items || {})) {
    if (W[k] && Array.isArray(pos)) state.layout.items[k] = [Number(pos[0]) || 0, Number(pos[1]) || 0];
  }
  select(null);
  render();
}

function render() {
  for (const w of WIDGETS) {
    if (!W[w.key]) continue;
    const pos = state.layout.items[w.key];
    for (const layer of W[w.key].layers) {
      layer.style.display = pos ? "" : "none";
      if (pos) layer.setAttribute("transform", `translate(${pos[0]} ${pos[1]})`);
    }
    const card = els.palette.querySelector(`[data-w="${w.key}"]`);
    if (card) card.classList.toggle("placed", !!pos);
  }
  wallRect?.setAttribute("fill", WALLS.find((w) => w.key === state.layout.wall).color);
  els.name.value = state.layout.name;
  els.walls.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.wall === state.layout.wall)));
  const count = Object.keys(state.layout.items).length;
  els.empty.hidden = count > 0;
  drawSelection();
  saveDraft();
}

function saveDraft() {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(state.layout)); } catch {}
}

function place(key, center) {
  const box = W[key].box;
  let dx = 0, dy = 0;
  if (center) {
    dx = center.x - (box.x + box.width / 2);
    dy = center.y - (box.y + box.height / 2);
  } else if (state.layout.items[key]) {
    [dx, dy] = state.layout.items[key];
  }
  state.layout.items[key] = clampMove(key, dx, dy);
  select(key);
  render();
}

function removeWidget(key) {
  if (!key || !state.layout.items[key]) return;
  delete state.layout.items[key];
  if (state.selected === key) select(null);
  render();
  say(`${BY_KEY[key].name} removed.`);
}

// Keep the whole widget inside the room.
function clampMove(key, dx, dy) {
  const b = W[key].box;
  const fit = (d, start, size, max) => Math.min(max - start - size, Math.max(-start, d));
  return [Math.round(fit(dx, b.x, b.width, VIEW_W)), Math.round(fit(dy, b.y, b.height, VIEW_H))];
}

// ---- selection ----
function select(key) {
  state.selected = key && state.layout?.items[key] ? key : null;
  if (els.remove) {
    els.remove.disabled = !state.selected;
    els.selName.textContent = state.selected ? `Selected: ${BY_KEY[state.selected].name}` : "";
  }
  drawSelection();
}

function drawSelection() {
  const key = state.mode === "arrange" ? state.selected : null;
  if (!key || !state.layout.items[key]) { selRect.style.display = "none"; return; }
  const b = W[key].box, [dx, dy] = state.layout.items[key], pad = 8;
  selRect.style.display = "";
  selRect.setAttribute("x", b.x + dx - pad);
  selRect.setAttribute("y", b.y + dy - pad);
  selRect.setAttribute("width", b.width + pad * 2);
  selRect.setAttribute("height", b.height + pad * 2);
}

// ---- modes ----
function setMode(mode) {
  state.mode = mode;
  document.body.classList.toggle("w-arranging", mode === "arrange");
  els.modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  els.hint.textContent = mode === "arrange"
    ? "Drag widgets from the list into the room, or tap one to add it. Drag them to arrange. Drag one out of the room to remove it."
    : "Play mode: tap anything in your classroom to open its activity, just like the OT/PT room.";
  drawSelection();
}

// ---- dragging inside the room (arrange mode) ----
function svgPoint(clientX, clientY) {
  const m = scene.getScreenCTM().inverse();
  const p = new DOMPoint(clientX, clientY).matrixTransform(m);
  return { x: p.x, y: p.y };
}

function insideFrame(clientX, clientY) {
  const r = scene.getBoundingClientRect();
  return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
}

function wireArranging() {
  const arranging = () => state.mode === "arrange";

  // While arranging, taps and Enter/Space must not open activities.
  frame.addEventListener("click", (e) => { if (arranging()) { e.stopPropagation(); e.preventDefault(); } }, true);
  frame.addEventListener("keydown", (e) => {
    if (!arranging()) return;
    if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); e.preventDefault(); return; }
    const key = state.selected;
    if (!key) return;
    const step = e.shiftKey ? 40 : 10;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault(); e.stopPropagation();
      const [dx, dy] = state.layout.items[key];
      state.layout.items[key] = clampMove(key, dx + moves[e.key][0], dy + moves[e.key][1]);
      render();
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault(); e.stopPropagation();
      removeWidget(key);
    }
  }, true);
  // Keyboard users select a widget by focusing it.
  scene.addEventListener("focusin", (e) => {
    const layer = e.target.closest?.(".w-layer");
    if (arranging() && layer) select(layer.dataset.w);
  });

  frame.addEventListener("pointerdown", (e) => {
    if (!arranging() || e.button > 0) return;
    const layer = e.target.closest?.(".w-layer");
    if (!layer) { select(null); return; }
    e.preventDefault();
    const key = layer.dataset.w;
    select(key);
    const start = svgPoint(e.clientX, e.clientY);
    const [sx, sy] = state.layout.items[key];
    let moved = false;
    document.body.classList.add("w-dragging");
    const onMove = (ev) => {
      const p = svgPoint(ev.clientX, ev.clientY);
      const dx = p.x - start.x, dy = p.y - start.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      const out = !insideFrame(ev.clientX, ev.clientY);
      frame.classList.toggle("w-drop-out", out);
      state.layout.items[key] = out ? [sx + dx, sy + dy] : clampMove(key, sx + dx, sy + dy);
      for (const l of W[key].layers) l.setAttribute("transform", `translate(${state.layout.items[key][0]} ${state.layout.items[key][1]})`);
      drawSelection();
    };
    const onUp = (ev) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.classList.remove("w-dragging");
      frame.classList.remove("w-drop-out");
      if (moved && !insideFrame(ev.clientX, ev.clientY)) { removeWidget(key); return; }
      if (moved) { const [dx, dy] = state.layout.items[key]; state.layout.items[key] = clampMove(key, dx, dy); }
      render();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }, true);
}

// ---- dragging from the palette ----
function wirePaletteCard(card, key) {
  card.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    let ghost = null;
    const onMove = (ev) => {
      if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
      if (!ghost) {
        ghost = card.querySelector("svg").cloneNode(true);
        ghost.classList.add("w-ghost");
        document.body.append(ghost);
        document.body.classList.add("w-dragging");
      }
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
      frame.classList.toggle("w-drop-ok", insideFrame(ev.clientX, ev.clientY));
    };
    const onUp = (ev) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.classList.remove("w-dragging");
      frame.classList.remove("w-drop-ok");
      if (ghost) {
        ghost.remove();
        if (ev.type === "pointerup" && insideFrame(ev.clientX, ev.clientY)) {
          const was = !!state.layout.items[key];
          if (state.mode !== "arrange") setMode("arrange");
          place(key, svgPoint(ev.clientX, ev.clientY));
          say(`${BY_KEY[key].name} ${was ? "moved" : "added"}.`);
        }
      } else if (ev.type === "pointerup") {
        tapCard(key);
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
  // Keyboard: Enter or Space adds it (or selects it if it's already in the room).
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapCard(key); }
  });
}

function tapCard(key) {
  if (state.mode !== "arrange") setMode("arrange");
  if (state.layout.items[key]) { select(key); say(`${BY_KEY[key].name} is already in the room. It's selected.`); return; }
  place(key, null); // its spot in the OT/PT room
  say(`${BY_KEY[key].name} added.`);
}

// A small picture of a widget for its palette card.
function thumbnail(key) {
  const b = W[key].box, pad = 6;
  const svg = document.createElementNS(SVGNS, "svg");
  svg.setAttribute("viewBox", `${b.x - pad} ${b.y - pad} ${b.width + pad * 2} ${b.height + pad * 2}`);
  svg.setAttribute("aria-hidden", "true");
  for (const layer of W[key].layers) {
    const c = layer.cloneNode(true);
    c.style.display = "";
    c.removeAttribute("transform");
    // No duplicate ids (the room repaints its parts by id) and nothing focusable.
    for (const el of [c, ...c.querySelectorAll("*")]) {
      el.removeAttribute("id");
      el.removeAttribute("tabindex");
      el.removeAttribute("role");
      el.classList?.remove("hit", "w-layer");
    }
    svg.append(c);
  }
  return svg;
}

// ---- the editor's controls ----
function buildEditorUI() {
  injectCSS();
  document.body.classList.add("w-editor");
  const wrap = frame.parentElement;

  const bar = document.createElement("section");
  bar.className = "w-bar";
  bar.setAttribute("aria-label", "Classroom editor");
  bar.innerHTML = `
    <div class="w-row">
      <label class="w-name">Classroom name <input id="wName" maxlength="60" autocomplete="off" /></label>
      <div class="w-seg" role="group" aria-label="Mode">
        <button type="button" class="w-btn ghost" data-mode="arrange">✋ Arrange</button>
        <button type="button" class="w-btn ghost" data-mode="play">▶ Play</button>
      </div>
    </div>
    <div class="w-row">
      <span class="w-label">Start from</span>
      <div class="w-templates" role="group" aria-label="Start from a ready-made room"></div>
    </div>
    <div class="w-row">
      <span class="w-label">Wall</span>
      <div class="w-walls" role="group" aria-label="Wall color"></div>
      <span class="w-spacer"></span>
      <span class="w-sel-name" aria-live="polite"></span>
      <button type="button" class="w-btn ghost" id="wRemove" disabled>Remove</button>
      <button type="button" class="w-btn ghost" id="wClear">Clear room</button>
    </div>
    <div class="w-row">
      <span class="w-label">My classrooms</span>
      <button type="button" class="w-btn green" id="wSave">Save</button>
      <select id="wSaved" aria-label="Saved classrooms"></select>
      <button type="button" class="w-btn ghost" id="wOpen">Open</button>
      <button type="button" class="w-btn ghost" id="wDelete">Delete</button>
      <span class="w-msg" role="status" aria-live="polite"></span>
    </div>
    <p class="w-hint"></p>`;

  const main = document.createElement("div");
  main.className = "w-main";
  const palette = document.createElement("aside");
  palette.className = "w-palette";
  palette.setAttribute("aria-label", "Widgets");
  palette.innerHTML = `<h2 class="w-ph">Widgets</h2>`;
  for (const g of GROUPS) {
    const h = document.createElement("h3");
    h.textContent = g.label;
    const list = document.createElement("div");
    list.className = "w-cards";
    for (const w of WIDGETS.filter((w) => w.where === g.where && W[w.key])) {
      const card = document.createElement("div");
      card.className = "w-card";
      card.dataset.w = w.key;
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${w.name}: drag into the room, or press Enter to add`);
      card.append(thumbnail(w.key));
      const name = document.createElement("span");
      name.textContent = w.name;
      card.append(name);
      wirePaletteCard(card, w.key);
      list.append(card);
    }
    palette.append(h, list);
  }

  const stage = document.createElement("div");
  stage.className = "w-stage";
  const empty = document.createElement("p");
  empty.className = "w-empty";
  empty.textContent = "Your room is empty. Drag widgets in from the list, or pick a ready-made room above.";
  wrap.insertBefore(bar, frame);
  wrap.insertBefore(main, frame);
  stage.append(frame, empty);
  main.append(palette, stage);

  els = {
    bar, palette, empty,
    name: bar.querySelector("#wName"),
    modeBtns: [...bar.querySelectorAll("[data-mode]")],
    walls: bar.querySelector(".w-walls"),
    remove: bar.querySelector("#wRemove"),
    selName: bar.querySelector(".w-sel-name"),
    saved: bar.querySelector("#wSaved"),
    msg: bar.querySelector(".w-msg"),
    hint: bar.querySelector(".w-hint"),
  };

  const tWrap = bar.querySelector(".w-templates");
  for (const t of TEMPLATES) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "w-btn ghost";
    b.textContent = t.name;
    b.addEventListener("click", () => {
      const has = Object.keys(state.layout.items).length > 0;
      if (has && !confirm(`Start over from "${t.name}"? This replaces what's in your room now.`)) return;
      applyLayout(fromTemplate(t.key));
      say(`Started from "${t.name}".`);
    });
    tWrap.append(b);
  }
  for (const w of WALLS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "w-swatch";
    b.dataset.wall = w.key;
    b.style.background = w.color;
    b.title = w.name;
    b.setAttribute("aria-label", `${w.name} wall`);
    b.addEventListener("click", () => { state.layout.wall = w.key; render(); });
    els.walls.append(b);
  }
  els.modeBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  els.name.addEventListener("input", () => { state.layout.name = els.name.value.slice(0, 60); saveDraft(); });
  els.remove.addEventListener("click", () => removeWidget(state.selected));
  bar.querySelector("#wClear").addEventListener("click", () => {
    if (!Object.keys(state.layout.items).length) return;
    if (!confirm("Take everything out of the room?")) return;
    state.layout.items = {};
    select(null);
    render();
    say("The room is empty.");
  });
  bar.querySelector("#wSave").addEventListener("click", saveNamed);
  bar.querySelector("#wOpen").addEventListener("click", openNamed);
  bar.querySelector("#wDelete").addEventListener("click", deleteNamed);
  fillSaved();
}

// ---- named classrooms (kept in this browser) ----
function savedList() { return readJSON(SAVED_KEY) || {}; }

function fillSaved(selectName) {
  const list = savedList();
  const names = Object.keys(list).sort((a, b) => a.localeCompare(b));
  els.saved.innerHTML = "";
  if (!names.length) {
    const o = new Option("No saved classrooms yet", "");
    o.disabled = true;
    els.saved.append(o);
  }
  for (const n of names) els.saved.append(new Option(n, n));
  if (selectName) els.saved.value = selectName;
}

function saveNamed() {
  const name = (els.name.value.trim() || "My classroom").slice(0, 60);
  state.layout.name = name;
  const list = savedList();
  const existed = name in list;
  list[name] = JSON.parse(JSON.stringify(state.layout));
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); } catch { say("Couldn't save in this browser."); return; }
  fillSaved(name);
  render();
  say(existed ? `Updated "${name}".` : `Saved "${name}".`);
}

function openNamed() {
  const name = els.saved.value;
  const item = savedList()[name];
  if (!item) { say("Pick a saved classroom first."); return; }
  applyLayout(item);
  say(`Opened "${name}".`);
}

function deleteNamed() {
  const name = els.saved.value;
  const list = savedList();
  if (!list[name]) { say("Pick a saved classroom first."); return; }
  if (!confirm(`Delete "${name}"? This can't be undone.`)) return;
  delete list[name];
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); } catch {}
  fillSaved();
  say(`Deleted "${name}".`);
}

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
}

let msgTimer;
function say(text) {
  els.msg.textContent = text;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => { els.msg.textContent = ""; }, 4000);
}

function injectCSS() {
  const css = document.createElement("style");
  css.textContent = `
    body.w-editor .wrap { max-width: 1480px; }
    body.w-editor header.top, body.w-editor .list-head, body.w-editor .chips { display: none !important; }
    .w-bar { background: var(--card); border: 2px solid var(--line); border-radius: 18px; padding: 12px 14px;
      display: grid; gap: 10px; box-shadow: var(--shadow); }
    .w-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .w-label { font-weight: 800; font-size: .78rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); min-width: 92px; }
    .w-name { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: .78rem; text-transform: uppercase;
      letter-spacing: .08em; color: var(--muted); flex: 1; min-width: 240px; }
    .w-name input { flex: 1; min-width: 0; font: 800 1.25rem var(--f-display); color: var(--ink); background: var(--soft);
      border: 2px solid var(--line); border-radius: 14px; padding: 4px 12px; text-transform: none; letter-spacing: 0; }
    .w-templates, .w-walls, .w-seg { display: flex; flex-wrap: wrap; gap: 6px; }
    .w-btn { font: 800 .92rem var(--f-body); border: 0; border-radius: 999px; padding: 7px 14px; cursor: pointer;
      background: var(--blue); color: #fff; }
    .w-btn.green { background: var(--green); }
    .w-btn.ghost { background: var(--soft); color: var(--ink); border: 2px solid var(--line); padding: 5px 12px; }
    .w-btn.ghost:hover:not(:disabled) { border-color: var(--blue); }
    .w-btn.ghost[aria-pressed="true"] { background: var(--ink); color: var(--card); border-color: var(--ink); }
    .w-btn:disabled { opacity: .45; cursor: default; }
    .w-swatch { width: 30px; height: 30px; border-radius: 50%; border: 3px solid var(--card); box-shadow: 0 0 0 2px var(--line); cursor: pointer; }
    .w-swatch[aria-pressed="true"] { box-shadow: 0 0 0 3px var(--ink); }
    .w-btn:focus-visible, .w-swatch:focus-visible, .w-card:focus-visible, .w-bar select:focus-visible, .w-name input:focus-visible {
      outline: 3px solid var(--orange); outline-offset: 2px; }
    .w-bar select { font: 700 .92rem var(--f-body); color: var(--ink); background: var(--soft); border: 2px solid var(--line);
      border-radius: 999px; padding: 6px 12px; max-width: 240px; }
    .w-spacer { flex: 1; }
    .w-sel-name { font-weight: 800; color: var(--muted); font-size: .9rem; }
    .w-msg { font-weight: 800; color: var(--green); font-size: .9rem; }
    .w-hint { margin: 0; color: var(--muted); font-weight: 700; font-size: .95rem; }

    .w-main { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 16px; align-items: start; }
    .w-palette { background: var(--card); border: 2px solid var(--line); border-radius: 18px; padding: 10px 10px 14px;
      max-height: calc(100vh - 90px); overflow: auto; position: sticky; top: 70px; }
    .w-ph { font: 800 1.2rem var(--f-display); margin: 2px 4px 4px; }
    .w-palette h3 { font-weight: 800; font-size: .74rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin: 12px 4px 6px; }
    .w-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .w-card { display: grid; justify-items: center; gap: 4px; padding: 8px 6px; border-radius: 14px; border: 2px solid var(--line);
      background: var(--soft); cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; text-align: center;
      font-weight: 800; font-size: .8rem; line-height: 1.15; position: relative; }
    .w-card:hover { border-color: var(--blue); }
    .w-card svg { width: 100%; height: 54px; }
    .w-card.placed { opacity: .55; }
    .w-card.placed::after { content: "✓"; position: absolute; top: 4px; right: 6px; color: var(--green); font-weight: 900; }

    .w-stage { display: grid; gap: 10px; }
    .w-empty { margin: 0; text-align: center; color: var(--muted); font-weight: 700; }
    body.w-arranging .scene-frame .w-layer { cursor: grab; }
    body.w-arranging .scene-frame .hit:hover { transform: none; }
    body.w-dragging, body.w-dragging * { cursor: grabbing !important; user-select: none; -webkit-user-select: none; }
    body.w-arranging #scene { touch-action: none; }
    .scene-frame.w-drop-ok { outline: 4px dashed var(--blue); outline-offset: 4px; }
    .scene-frame.w-drop-out { outline: 4px dashed var(--red); outline-offset: 4px; }
    .w-sel { fill: none; stroke: #FFB300; stroke-width: 4; stroke-dasharray: 10 7; }
    .w-ghost { position: fixed; z-index: 15; width: 130px; height: 90px; transform: translate(-50%, -50%); pointer-events: none;
      filter: drop-shadow(0 6px 10px rgba(0,0,0,.3)); opacity: .9; }
    @media (max-width: 900px) {
      .w-main { grid-template-columns: 1fr; }
      .w-palette { position: static; max-height: none; }
      .w-cards { grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); }
    }
  `;
  document.head.append(css);
}
