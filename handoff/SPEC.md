# Open Tabs OT/PT Room — Full Build Spec

This spec covers everything the live page does, how it looks and why it was built that way. Another builder (or another Claude session) can use it to rebuild the site exactly or carry on from it.

- **Live artifact:** "Open Tabs OT/PT Room" (claude.ai artifact `b751ed3c-2397-47ff-880f-a2280a3eae59`, version `1795081126-1c6b`)
- **Canonical source:** `source/index.html` (one self-contained file, 506,855 bytes, sha256 `b7aecd59…0d76d`). **If this spec and that file ever disagree, the file wins.**
- **Readable copies:** `reference/` has the same page split into `styles.css`, `markup.html` and `app.js`, plus `index-readable.html`. In these copies every embedded base64 image is replaced with a path into `assets/`.
- **Owner/brand:** Beth Roth, OT, under the "Open Tabs" brand (https://opentabsot.org). The audience is a special-needs elementary school in New York City: kids, their families and school staff.

---

## Contents

1. [What the site is](#1-what-the-site-is)
2. [Tech stack and dependencies](#2-tech-stack-and-dependencies)
3. [Page layout](#3-page-layout)
4. [Visual design system (all styles)](#4-visual-design-system)
5. [The illustrated room (SVG scene)](#5-the-illustrated-room)
6. [Global behaviors](#6-global-behaviors)
7. [Every clickable thing in the room](#7-every-clickable-thing-in-the-room)
8. [Every activity window, click by click](#8-every-activity-window)
9. [Saving, printing and downloads](#9-saving-printing-and-downloads)
10. [Sound and speech](#10-sound-and-speech)
11. [What is remembered (storage)](#11-what-is-remembered)
12. [Accessibility](#12-accessibility)
13. [Design decisions and the reasons behind them](#13-design-decisions)
14. [External links (complete list)](#14-external-links)
15. [Assets and credits](#15-assets-and-credits)
16. [Implementation notes for the next build](#16-implementation-notes)
17. [Acceptance checklist](#17-acceptance-checklist)

---

## 1. What the site is

The page is an interactive, illustrated **occupational/physical therapy room**. At the top is a front-view drawing of a classroom: wall, window, calendar, clock, posters, desk, computer, swing, balls, mat and so on. Tapping any object opens an activity window. Below the drawing is a row of chips listing every item. A progress bar of stars tracks how many of the **21 items** have been explored.

It serves three audiences at once:

- **Kids** tap, play and follow short spoken or written instructions.
- **Families** get home-practice ideas, printables and vetted websites.
- **Staff** use it on a classroom board for morning meeting, transitions, regulation and fine-motor work.

Most windows have a dashed **"For grown-ups"** box. It explains why the activity helps, safety notes, and how to make it easier or harder.

---

## 2. Tech stack and dependencies

| Thing | Detail |
|---|---|
| Format | One static HTML file. Vanilla JS in an IIFE with `"use strict"`. No framework, no build step. |
| Graphics | Inline SVG for the room (viewBox `0 0 1400 760`). Canvas 2D for drawing, tracing, puzzles, mazes and games. |
| Fonts | Google Fonts: **Baloo 2** (600/700/800), **Nunito** (400/600/700/800), **Patrick Hand**. Loaded via `fonts.googleapis.com` with `preconnect`. |
| PDF | **jsPDF 2.5.1** from `https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js` (used as `window.jspdf.jsPDF`) |
| Audio | Web Audio API. Every sound and all three music stations are synthesized live. There are no audio files. |
| Speech | `speechSynthesis` (rate 0.92, pitch 1.05). Hidden if the browser lacks it. |
| Downloads | Claude artifact capability `window.claude.use("downloads")` → `ns.save({ filename, data: Blob })`. See §9 and §16 for running outside Claude. |
| Storage | `localStorage`, wrapped in try/catch (best effort). See §11. |
| Images | All images are base64 data URIs inside the HTML. Extracted copies are in `assets/`. |
| Time zone | Everything date/time-related uses **America/New_York** via `Intl.DateTimeFormat`, whatever the viewer's time zone. |

The first line of the file is a tiny reset (`<head><style>:root{color-scheme…}`) that the Claude artifact host adds. It sets safe-area padding and a 14px system font that the page then overrides. Keeping it is harmless.

---

## 3. Page layout

```
.wrap (max-width 1180px, centered, grid, gap 18px, padding 20px top / 48px bottom, side padding ≥16px + safe-area)
├── header.top  (CSS grid)
│     ├── .top-title  → h1 "OT/PT Room" (multicolor letters) + p.sub "Tap anything in our OT room to explore it."
│     ├── a.brand-link.head-brand → Open Tabs logo (links to opentabsot.org, new tab)
│     └── .progress  → 21 stars + "Explored N of 21" (aria-live)
├── .scene-frame#frame → hover label .tag#tag + <svg#scene viewBox 0 0 1400 760>
├── h2.list-head "Everything in the room"
├── .chips#chips → one pill button per item (21)
└── p.foot "These are ideas to try with a grown-up nearby. Your child's OT can tailor any activity to fit them."

Fixed layers (outside .wrap):
├── .overlay#overlay[hidden] > .modal#modal[role=dialog] > .screen#screen
│      ├── header.m-head (sticky): .m-badge (item color + icon) · h2#mTitle · 🔊 #sayBtn · ✕ #closeBtn
│      ├── .m-body#mBody (content swapped per activity)
│      └── .m-foot → Open Tabs logo link (140px, bordered)
├── .toast#toast (role=status)
└── .confetti#confetti
```

**Header grid:** `grid-template-columns: minmax(0,1fr) auto`, with areas `"title brand" / "title prog"`. The logo width is `clamp(110px, 20vw, 210px)`, on a white pill with radius 10px, padding 4px 6px and shadow `0 2px 8px rgba(31,42,68,.18)`. It lifts 2px on hover.

**Breakpoints:**
- `≤760px`: areas become `"title brand" / "prog prog"`, and the progress pill aligns to the start.
- `≤560px`: the progress pill gets radius 18px, stars shrink to 13px and the spinner card grid drops to 3 columns.

---

## 4. Visual design system

### 4.1 Color tokens (CSS custom properties on `:root`)

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F1F3F9` | `#141A2A` |
| `--ink` | `#1F2A44` | `#EEF2FA` |
| `--muted` | `#56627C` | `#A6B1C8` |
| `--card` | `#FFFFFF` | `#1D2639` |
| `--soft` | `#F5F6FB` | `#243049` |
| `--line` | `#D9DDEA` | `#34405A` |
| `--red` | `#E0443A` | `#FF7A6E` |
| `--orange` | `#E07A12` | `#FFA94D` |
| `--yellow` | `#FFC93C` | `#FFD45E` |
| `--blue` | `#2F6FDB` | `#7AA8FF` |
| `--green` | `#23935E` | `#5BD39A` |
| `--purple` | `#7E52CF` | `#B79BFF` |
| `--frame` | `#3A4A6B` | `#0B1020` |
| `--shadow` | `0 10px 30px rgba(31,42,68,.14)` | `0 10px 30px rgba(0,0,0,.45)` |

Dark mode turns on with `prefers-color-scheme: dark`, unless `:root[data-theme="light"]` is set. `:root[data-theme="dark"]` forces it on. In dark mode, solid (non-ghost) `.btn` text becomes `#0E1526`. **The SVG room keeps its own hard-coded colors in both themes.**

**Shared accent palette (`PAL`)** is used for pennants, the calendar scallops, confetti and bin contents:
`#E0443A, #FFC93C, #2F6FDB, #5DBB86, #7E52CF, #FF9F68, #3FB8C6, #E8457A`

**Per-item colors** fill the chip dot and the window header badge:

| Item key | Name | Color | Icon key |
|---|---|---|---|
| calendar | Calendar | `#E0443A` | calendar |
| weather | Weather chart | `#2F6FDB` | weather |
| clock | Clock & timer | `#E07A12` | clock |
| timer | Visual timer | `#E0443A` | timer |
| firstthen | First / Then board | `#3A4A6B` | ft |
| feelings | Feelings poster | `#7E52CF` | feelings |
| computer | Computer | `#2B3550` | computer |
| papers | Worksheets | `#E8457A` | papers |
| bins | Fine motor bins | `#3FB8C6` | bins |
| path | Movement path | `#23935E` | path |
| swing | Therapy swing | `#2F6FDB` | swing |
| ball | Peanut ball | `#E0443A` | ball |
| sensory | Calm corner | `#5DBB86` | sensory |
| physio | Sensory Spot | `#E07A12` | physio |
| yoga | Yoga mat | `#7E52CF` | yoga |
| board | Chalkboard | `#2F5A46` | board |
| music | Music | `#E8457A` | music |
| spin | Movement Spinner | `#FF8A3D` | spin |
| visual | Puzzle pieces | `#0E9AA7` | puzzle |
| lights | Light switch | `#7E52CF` | lights |
| plant | Plant | `#3CA66C` | plant |

The chips and the star progress use this order. Icons are 24×24 stroke SVGs (`stroke="currentColor"`, round caps and joins). Their path data is in the `IC` object in `app.js`. The `books` icon is defined but never used.

### 4.2 Typography

| Role | Font | Notes |
|---|---|---|
| Display (`--f-display`) | "Baloo 2", fallbacks "Arial Rounded MT Bold", "Trebuchet MS" | Headings, big text, buttons on picks, counters |
| Body (`--f-body`) | "Nunito", fallbacks "Segoe UI", system-ui | Body text is 16px with line-height 1.5 |
| Hand (`--f-hand`) | "Patrick Hand", fallbacks "Comic Sans MS", "Chalkboard SE" | Hand-lettered text on the SVG posters (`svg .hand`) |

Key sizes:
- `h1`: Baloo 800, `clamp(2.1rem, 5vw, 3.4rem)`, line-height 1, letter-spacing .5px. Each letter is a `<span>` whose color cycles red, blue, orange, green, purple (`nth-child(5n+…)`).
- `.sub`: muted, 700, 1.05rem.
- `.list-head`: Baloo 800, 1.35rem.
- Window title: Baloo 800, `clamp(1.35rem, 3.5vw, 1.8rem)`.
- `.big`: Baloo 800, `clamp(1.6rem, 5vw, 2.4rem)`.
- `.lead`: 1.1rem, 700.
- `.label`: 800, .78rem, uppercase, letter-spacing .08em, muted.
- `h3` in windows: Baloo 800, 1.2rem.

### 4.3 Shapes, spacing and effects
- **Radii:** room frame 26px; window 26px; boxes, picks and resource cards 18px; pills, tabs, buttons and chips 999px; icon buttons are circles.
- **Room frame:** `border: 6px solid var(--frame)`, `box-shadow: var(--shadow)`, fallback background `#E8DCFA`.
- **Window:** `width: min(880px, 100%)`, scrolls inside itself, shadow `0 24px 60px rgba(0,0,0,.35)`. It enters with the `pop` animation (scale .9→1, .28s, `cubic-bezier(.3,1.4,.5,1)`). The backdrop is `rgba(15,22,40,.55)`.
- **Window header:** sticky, with a 2px dashed bottom border in `--line`. The badge is a 44px square (radius 14px) in the item color.
- **Focus ring:** `outline: 3px solid var(--orange); outline-offset: 2px` on chips, buttons, tabs, picks and links. SVG hotspots get a gold glow instead (`drop-shadow` with `#FFB300`).

### 4.4 Component styles (all reusable classes)

| Class | Look |
|---|---|
| `.progress` | White pill with a 2px line border, padding `6px 14px 6px 8px`, 800 .95rem. Stars are 16px, `on` = yellow fill with `#C98A00` stroke and `off` = soft fill with line stroke. |
| `.chip` | Pill, 2px line border, card background, 800 .95rem Nunito, padding `7px 14px 7px 8px`. A 26px colored `.dot` holds a 15px white icon. When explored, a 16px yellow star sits at the end. Hover: lifts 2px and the border turns blue. |
| `.tab` | Pill, 2px line border, soft background, 800 .95rem, padding `6px 14px`. `aria-selected="true"` gives an ink background with card-colored text. |
| `.btn` | Pill, blue background, white text, 800 1rem, padding `10px 18px`, 18px icon. Variants: `.green`, `.red`, `.purple`, and `.ghost` (soft background, ink text, 2px line border). A `.ghost[aria-pressed=true]` turns ink-filled. |
| `.icon-btn` | 42px circle, 2px line border, soft background, 20px icon. |
| `.box` | Soft background, 2px line border, radius 18px, padding `14px 16px`, grid gap 8px. `.box.grown` uses a **dashed** border (the "For grown-ups" box always starts with a `.label`). |
| `.grid2` | `repeat(auto-fit, minmax(240px, 1fr))`, gap 14px |
| `ul.dots` | 11px colored bullet dots (`--c`, default blue) |
| `ol.steps` | 30px numbered circles (`--c`) in Baloo 800; list items are 700 1.05rem |
| `.pick` | Big choice tile: 3px line border, radius 18px, Baloo 800 1rem, 64px SVG. Pressed state: blue border with 14% blue tint. |
| `.res a` | Resource card: soft background, 2px border, radius 18px. Name in Baloo 800 1.1rem, a muted URL line with a 13px external-link icon, and audience pills `.pill.fam` (purple), `.pill.staff` (blue), `.pill.kids` (green). |
| `.crayon` | 34px color circle, 3px card-colored border, ring `0 0 0 2px var(--line)`. Pressed: `0 0 0 3px var(--ink)`. |
| `.sz` | 42px circle holding a dot sized by line width. Pressed: ink ring. |
| `.toast` | Fixed at bottom center, ink background with bg-colored text, pill, 800 weight. It slides up and fades in, then disappears after **2.8s**. |
| `.confetti i` | 46 pieces, 10×14px, radius 3px, PAL colors, random left offset, falling over 1.6s with 540° rotation. Removed after 2.2s. |

### 4.5 Motion (all keyframes)

| Name | Used for | Spec |
|---|---|---|
| hover lift | `.hit:hover` | translateY(-4px) plus a white glow drop-shadow, .18s |
| `nudge` | idle hint on an unexplored item | rotate ±3°, .7s |
| `sway` | swing | rotate ±6° around the pivot (1100, 0), 1.6s × 3 |
| `bounce` | peanut ball, physioball | squash, rise 34px, stretch; .55s × 4 |
| plant grow | `#plantLeaves` | scale with `.5s cubic-bezier(.3,1.6,.5,1)` (springy) |
| `glow` | monitor icons | opacity 1→.55, 3s infinite |
| `fall` | rain .7s and snow 3.2s in the window | translateY -40→170px |
| `blow` | wind streaks | translateX -200→220px, 2.4s |
| `spin` | sun rays | 360° over 18s |
| `pop` | window entry | scale .9→1 |
| `flip` | computer "monitor" window | rotateY(180°) scale .6 → normal, .7s, with perspective 1400px |
| `notefloat` | music notes over the radio while music plays | rise 38px with a fade, 2.4s, staggered .8s |
| `eq` | equalizer bars on the playing station | height 6↔22px, .9s |
| `spshake` | wrong Spot It tap | horizontal shake, .35s |
| `drop` | confetti | as above |

**Reduced motion:** with `prefers-reduced-motion: reduce`, every animation and transition is cut to .001ms and runs once. The ambient loops (rain, snow, wind, sun rays, monitor glow, equalizer) are off, and music notes show statically. Confetti, the idle nudge and the wheel's spin wait are also skipped (the spinner reveals its result after 100ms).

---

## 5. The illustrated room

The SVG is `viewBox="0 0 1400 760"`, `role="group"`, `aria-label="Illustrated OT room"`. All coordinates below are in viewBox units.

### 5.1 Static architecture
- **Wall:** `#E8DCFA` with a dot pattern (34px tile, white dot r2.8 at .75 opacity, `#D3BEF5` dot r2.8), and an 8px top strip in `#D3BEF5`.
- **Wainscot band:** `#BCDCF6` from y 470 to 556, a top rail at y 462 in `#7DB5EA` and a bottom rail at y 550 in `#5A98D6`.
- **Floor:** `#E9BC85` from y 562 down, with plank lines in `#DBA86C`.
- **Banner:** a rope (quadratic curve from 270,12 through 625,30 to 980,12, stroke `#8B5E3C`). Pennants spell **OT/PT ROOM**: 46×38 triangles in `PAL[i%5]` with letters in Baloo 800 16px. Letters are white except on the yellow pennant, where they are ink.
- **Desk:** a perspective top `#F6C46E`, edge `#D99A3E`, legs `#C9862E` and a drawer.
- **Cubby:** wooden, `#F2C27E` with `#C9935A` edges, scaled .85 at the lower left.
- **Dim overlay:** `#dim` covers the whole scene in `#1A2244` at opacity 0. The light switch fades it in and out over .6s.

### 5.2 Live elements on the wall (repainted by script)
- **Calendar** (scalloped border of r11 circles in PAL colors): month name in red Patrick Hand, an S–S header, and the day grid. Today is circled yellow with a red stroke. Past days are grey `#A6B1C8`.
- **Weather chart** (blue-bordered card titled "Today's Weather"): today's chosen weather icon, its name in blue hand lettering (default **"Tap me!"**), "and hot/warm/cool/cold", and a thermometer. The thermometer fill height and color follow the chosen temperature. Default is a grey 30% fill.
- **Window:** the sky color and animation follow the chosen weather (sunny = spinning sun; cloudy = two clouds; rainy = 18 falling streaks; snowy = 20 falling flakes; windy = 5 blowing streaks plus two leaves; foggy = white bands). The tree is white when snowy, orange in fall (Sep–Nov) and green otherwise. A red scalloped valance hangs on top.
- **Clock:** red ring with 12, 3, 6, 9 marked. The hour hand is ink and the minute hand blue, both on **New York** time. A label underneath shows the digital time (for example "3:05 PM"). Updates every 15s, and the calendar and weather repaint when the date changes.
- **Visual timer** (small box under the clock): a red wedge shows the time left on the shared visual timer. A small dot is green while running and grey otherwise.
- **First / Then board:** "First" in blue and "Then" in green, with a yellow arrow between them. It shows the currently chosen picture symbols (44px) and short names, plus a green check badge on each finished side.
- **Feelings poster:** "How do I feel?" with four rows of faces (Sleepy, Calm, Wiggly, Upset; colors `#7AA8FF`, `#5DBB86`, `#FFC93C`, `#FF7A6E`).

### 5.3 Floor movement path
A perspective mat of 8×3 tiles alternates `#B9A2F0` and `#6FB6F2` with a faint white grid. A curvy white "road" (30px) carries a dashed orange center line. A green **START** badge sits at the left. Six stations sit on the road: purple **footprints**, red **handprints**, yellow **hop dots**, an orange **balance line**, green **lily pads** and a yellow **spin star**.

### 5.4 Hover label
Hovering any hotspot shows a dark pill above it (`.tag`, Baloo 700 .95rem, ink background) with the hotspot's `aria-label`. Its position is kept at least 70px inside the frame. It hides on leave or click, and the mat tiles never show it.

---

## 6. Global behaviors

- **Opening an activity:** tapping a hotspot, pressing Enter or Space on a focused hotspot, or tapping a chip all open the item's window. Three hotspots also play an animation first: swing = sway, peanut ball = bounce, physioball = bounce. **The Light switch and Plant never open a window.** They act immediately (§7).
- **Explored progress:** opening any window (or using the lights or plant) marks that item explored. Its chip gets a star, and the progress pill reads "Explored N of 21". When all 21 are done, the pill says **"You explored the whole room!"** and the page plays confetti plus the toast "You explored the whole room! Great job!". The list is saved (§11). (The HTML starts with placeholder text "Explored 0 of 14", which the script replaces immediately.)
- **Idle nudge:** every **4.5s**, if no window is open and reduced motion is off, one random unexplored hotspot wiggles.
- **Window controls:**
  - **✕**, the **Escape** key, or a click on the dark backdrop closes the window. Closing stops speech, clears the window's timers, animation loops and observers, unlocks page scroll and returns focus to whatever opened it.
  - **🔊 "Read it to me"** speaks the title plus every element marked `data-say`, in order.
  - Page scroll is locked while a window is open. The window scrolls to the top on open. Focus moves to the close button.
- **Cross-links inside windows:** a button with `data-go="item:tab"` jumps straight to another activity in the same window (for example from Feelings to Yoga's Mouse pose). The target counts as explored.
- **Toasts:** short messages at the bottom, shown for 2.8s.
- **Confetti** marks successes (see each activity).

---

## 7. Every clickable thing in the room

| Hotspot (`aria-label`) | Opens | Starting tab / sheet | Extra |
|---|---|---|---|
| Window | Weather | — | — |
| Calendar | Calendar | — | — |
| Weather chart | Weather | — | — |
| Clock and timer | Clock & Timer | — | — |
| Visual timer | Visual Timer | — | — |
| Feelings poster | How Do I Feel? | — | — |
| Light switch | *(no window)* | — | Toggles the calm lights (below) |
| Alphabet worksheet (pinned, tilted) | Worksheets | **Letters** | — |
| Movement Spinner (wall poster) | Movement Spinner | — | — |
| First / Then board | First / Then | — | — |
| Calm corner sign (cloud) | Calm Corner | **Balloon breathing** | — |
| Plant | *(no window)* | — | Waters the plant (below) |
| Dough / Beads / Clips / Tweezers bin | Fine Motor Bins | matching bin tab | — |
| Music player (radio) | Music | — | Notes float above it while music plays |
| Computer | OT Websites (monitor style) | Everyone | — |
| Pencil cup | Worksheets | **Grip & scissor tips** | — |
| Tracing worksheet (zig-zag) | Worksheets | Tracing → **Zig-zags** | — |
| Shapes worksheet | Worksheets | Tracing → **Shapes** | — |
| Cutting worksheet | Worksheets | Cutting → **Curvy** | — |
| Lined paper (tray under desk) | Worksheets | **Lined paper** (3 lines) | — |
| Magic c letters (paper under desk) | Worksheets | Letter groups → **Magic c** | — |
| Under-the-line letters | Worksheets | Letter groups → **Under-the-line** | — |
| Therapy swing | Therapy Swing | — | Swing sways |
| Mat tiles (not focusable) | Movement Path | Stop 1 | — |
| Movement path: Footprints / Handprints / Hop dots / Balance line / Lily pads / Spin star | Movement Path | Stops 1–6 | — |
| Peanut ball | Peanut Ball | — | Ball bounces |
| Puzzle pieces | Visual Processing | **Build a puzzle** | — |
| Bean bag | Calm Corner | **Blow it away** | — |
| Chalkboard | Chalkboard | (last mode used; starts as Chalkboard) | — |
| Sensory Spot sign | Sensory Spot | **Sensory websites** | — |
| Physioball | Sensory Spot | **Physioball** | Ball bounces |
| Yoga mat | Yoga Mat | **Yoga poses** | — |

**Light switch:** toggles the room's dim overlay to 38% and moves the switch toggle down.
- Turning on shows the toast *"Calm lights on. Softer light can help busy bodies slow down."*
- Turning off shows *"Lights back on. Ready to move!"*

**Plant:** each tap grows the leaves 17%, springing into place. Past 1.5× they reset to 1×.
- Growing shows *"Thanks for the water! The plant grew a little."*
- Resetting shows *"The plant got a haircut. Water it again to help it grow!"*

**Chips** do the same as the hotspots, with no starting tab, except lights and plant, which toggle directly.

---

## 8. Every activity window

Each subsection covers the window title, what is on screen, then **every control and what it does**.

### 8.1 Calendar — "Our Calendar"
- "Today in New York": **Today is {Weekday}** (big), then the full date.
- A row of 7 weekday pills. Today's is red with white text.
- Box "Yesterday and tomorrow": *"Yesterday was X. Tomorrow will be Y."* plus the season and *"{Month} has N days."*
- Box **"Move of the day"**, which changes by weekday:
  - Sun **Sunday Stretch**: reach up, then touch your toes, 5 times.
  - Mon **Monday Marching**: high knees, 20 steps.
  - Tue **Tuesday Tiptoes**: 20 quiet tiptoe steps.
  - Wed **Wednesday Wall Push-ups**: 10.
  - Thu **Thursday Thumb Taps**: thumb to each fingertip, both hands, 5 times.
  - Fri **Friday Frog Jumps**: 10, "Ribbit!"
  - Sat **Saturday Starfish**: 10 star jumps.
- The month grid: today is yellow with a red ring, and past days are faded.
- No controls apart from 🔊 and ✕.

### 8.2 Weather — "Weather for {Weekday}"
- Prompt: *"Look out the window. What is the weather like in New York City today?"*
- **6 weather picks** (icon tiles): Sunny, Cloudy, Rainy, Snowy, Windy, Foggy. Tapping one saves it for today, repaints the wall chart and window immediately, and plays confetti if a temperature is already chosen.
- Prompt: *"Is it hot, warm, cool, or cold?"*
- **4 temperature picks** (thermometer tiles): Hot (95% fill, `#E0443A`), Warm (72%, `#FF8A3D`), Cool (45%, `#3FB8C6`), Cold (20%, `#2F6FDB`). These save and repaint the same way, with confetti if weather is already chosen.
- Once **both** are chosen, the window shows:
  - The big line *"Today is {weather} and {temperature}."*
  - **What should I wear?** Hot: T-shirt and shorts, sunscreen and a hat, a water bottle. Warm: T-shirt, light pants or shorts. Cool: long sleeves, a light jacket. Cold: a warm coat, hat and mittens, warm socks. The weather adds: rainy, a raincoat and rain boots; snowy, snow boots and snow pants; windy, a jacket with a hood; sunny, sunglasses (only when hot or warm).
  - **Dressing practice:** cold gives the *coat flip* instructions, cool gives *"Practice zipping it up yourself"*, and warm or hot gives *"find the tag, the tag goes in the back."*
- For grown-ups: the calendar and clock use NYC time; weather is the kid's choice and doubles as a morning-meeting check-in. It links to the **National Weather Service NYC forecast**.
- The choice resets each new day.

### 8.3 Clock & Timer — "Clock & Timer"
- "Time in New York": the current time, refreshed every 10s.
- **Visual timer box:** a face with a red wedge that shrinks clockwise, and a countdown "m:ss" (default **2:00**).
  - **1 / 2 / 5 / 10 min** tabs set and reset the length (2 is selected first).
  - **Start** runs the timer and the button becomes **Pause**. Pausing turns it back to Start. Pressing Start after the timer finishes restarts it.
  - **Reset** goes back to the full time.
  - At zero: chime, confetti and the toast *"Time's up! Great waiting."*
  - This timer is **local to this window** and stops when the window closes. It is separate from the wall Visual Timer.
- **Mini First / Then:**
  - "First" choices: Tracing, Cutting, Clean up, Bins. "Then" choices: Swing, Bean bag, Movement path, Free choice.
  - Tapping one updates the big text and the line *"First tracing, then swing."*
  - The button **"Open the big First / Then board"** jumps to 8.5.

### 8.4 Visual Timer — "Visual Timer"
- *"Pick how many minutes and press Start. Watch the red circle get smaller. When the red is gone, time is up!"*
- **1, 2, 3, 5, 10, 15, 20 min** tabs (default **5**). Picking one stops the timer and resets it to that length.
- A large face with the red wedge, and the time left.
- **Start / Pause / Keep going** (the label says "Keep going" when the timer is paused partway).
- **Reset** stops the timer and refills it.
- Note: *"The timer keeps going when you close this window. Watch the red circle on the wall under the clock."* This timer is **global**. It runs on a wall-clock end time (250ms ticks), keeps going while closed, and drives the small wall timer and its green running dot.
- At zero: chime, confetti, the toast and speech **"Time's up!"**

### 8.5 First / Then — "First / Then"
- A big line that changes by stage:
  - Stage 0: *"First {a}, then {b}."*
  - Stage 1: *"Great job! Now it's time for {b}."*
  - Stage 2: *"You did it! All done."*
- **Two big cards** with an arrow between them. **FIRST** is blue (`#2F6FDB`) and **THEN** is green (`#23935E`). Each card has a colored header band and an AAC-style symbol card: a white card with an ink border, the word on top and a 180px picture.
  - The active side is scaled 1.04 with a yellow ring.
  - Finished sides fade to 62% opacity and show a big green ✓.
  - The side currently being filled shows a colored ring.
  - **Tapping a card** selects it as the slot to fill. If the board was partway through, it resets to stage 0.
- **Main button:**
  - Stage 0, "✓ I finished First": moves to stage 1 with a chime, confetti and spoken *"Great job! Now it's time for {b}."*
  - Stage 1, "✓ I finished Then": moves to stage 2 with confetti and spoken *"You did it! All done."* At stage 1 a **"Set a timer"** button also appears and opens Clock & Timer.
  - Stage 2, "↻ Make a new board": resets to stage 0.
- **"Tap a picture to put it in"** with **First / Then** tabs to choose the slot being filled.
- **Picture grid** of 16 symbols: Table time, Work, Writing, Scissors, Coloring, Puzzles, Obstacle course, Dressing, Platform swing, Bolster swing, Peanut ball, Trampoline, Squishes, Fidgets, Cozy Corner, Free choice. Chosen ones carry a small "First" or "Then" badge.
  - Tapping a symbol puts it in the target slot, resets to stage 0, speaks *"First, table time."* (for example), and **switches the target from First to Then automatically**.
- The default board is **Table time → Trampoline**. The board and its stage are saved and mirrored live on the wall board.
- For grown-ups: how to use it consistently. Credits Mulberry Symbols (CC BY-SA 4.0) and notes that 4 pictures were drawn to match.

### 8.6 How Do I Feel? — "How Do I Feel?"
- *"How does your body feel right now? Tap one."* Four face tiles: Sleepy, Calm, Wiggly, Upset.
- Tapping a face shows its line, a tip and **tool buttons**. Buttons jump to other activities. Grey ones are plain suggestions and are not clickable.

| Feeling | Line / tip | Tools (→ destination) |
|---|---|---|
| Sleepy | "My body feels slow and sleepy." / "Let's wake up your body!" | Star pose → Yoga, pose 3 · *Do 10 jumping jacks* · Frog jumps on the path → Path stop 5 · *Drink some cold water* · *Reach up high and stretch* |
| Calm | "I feel calm and ready." / "Your body is ready to learn!" | Try a tracing sheet → Worksheets: Tracing · Play with the fine motor bins → Bins: Beads |
| Wiggly | "My body is wiggly and fast." / "Heavy work can help your body slow down." | Physioball bounce → Sensory Spot: Physioball · Wall push-ups and heavy work → Calm Corner: Heavy work · Bear walk on the path → Path stop 2 · Infinity tracing → Calm Corner: Infinity |
| Upset | "I feel upset or mad." / "It's okay to feel upset. Let's help your body feel safe." | Mouse pose → Yoga, pose 8 · Balloon breathing → Calm Corner · Blow out the candles → Calm Corner: Blow it away · Take a timed break → Clock & Timer |

### 8.7 Computer — "OT Websites" (monitor style)
- The window has a dark bezel (`#26304A`, 14px padding) and flips in like a monitor screen.
- *"Great websites for OT ideas. Pick who you are to see the best ones for you."*
- Tabs: **Everyone**, **Families**, **Staff**, **Kids**, **Morning Chill**. The first four filter the resource cards by audience pill. The full list is in §14.
- The **Morning Chill** tab shows one card with a yellow (`#F2B233`) play tile. It links to the "Morning Chill" Google Slides deck and explains how to press Slideshow for full screen. A grown-up note says the deck must be shared as "Anyone with the link can view".
- Footer: links open in a new tab, and kids should visit with a grown-up.

### 8.8 Worksheets — "Worksheets"
Tabs: **Tracing · Cutting · Letters · Letter groups · Name / Word · Lined paper · Grip & scissor tips**.

Every sheet tab except Tips shares the same layout:
- A sheet picker.
- An instruction line (`data-say`).
- A **drawing canvas** (`.sheet-wrap`, aspect 1000:620, white, radius 16px, crosshair cursor, `touch-action: none`).
- **5 crayons**: blue `#2F6FDB`, red `#E0443A`, green `#23935E`, purple `#7E52CF`, orange `#E07A12`. Strokes are 16 units wide at .82 opacity with round caps.
- A star result area.
- Buttons: **Check my work** (not on lined paper), **↻ Start over** (clears the drawing and stars), and **🖨 Save printable PDF** (or "Save full-page PDF" on lined paper).

Drawing uses pointer events with pointer capture, so it works with mouse, finger or stylus. The canvas redraws at device pixel ratio whenever it is resized.

**Tracing sheets** (dashed grey guides `#A9B4C6`, a green start dot r13, a yellow star at the end of open paths):
- **Straight lines**: 4 horizontal lines.
- **Zig-zags**: 3 rows.
- **Waves**: 3 sine rows.
- **Loops**: 2 rows of loops.
- **Shapes**: circle, square, triangle, diamond.
- Each sheet has its own spoken instruction, for example *"Trace the mountains. Go up and down from the green dot to the star."*

**Cutting sheets** (solid ink 6-unit lines with a red ✂ at each start):
- **Snips**: short lines from the top and bottom edges.
- **Straight**: 3 lines.
- **Curvy**: 2 waves.
- **Zig-zag**: 2 rows.
- **Circle**: a road into a circle.
- The instruction adds *"Practice with your finger first, then save it to print and cut."* The tab opens on Straight.

**Letters:**
- A Capitals / Lowercase toggle and an A–Z letter grid. Picking a letter speaks "Capital B" or "Lowercase b".
- The sheet has a big row of 3 letters and a smaller practice row (6 capitals or 8 lowercase) on 3-line guides: blue top line, dashed blue middle, red baseline, plus a faint descender line for lowercase.
- Every stroke shows a numbered green start dot. Big letters also get a green direction arrowhead.
- Dots on i and j are traced as tiny circles.
- Letter shapes are vector stroke definitions in `UPPER` and `LOWER` (units: top 0, middle 50, baseline 100, descender 150).

**Letter groups:**
- **Magic c letters** (c a d g q) and **Under-the-line letters** (g j p q y). Pick **All** or a single letter.
- "All" traces the whole group: one big row, then a smaller row with the group twice, then a blank row for writing.
- A single letter fills 6 big and 9 small copies with that letter's how-to line. For example a: *"Make a magic c. Go back up to the dashed line and straight down."*
- A "Why practice them together" box explains the shared starting stroke.

**Name / Word:**
- A text box ("Type a name or word (up to 14 letters)") and the button **Make my sheet**.
  - Allowed: letters, space, apostrophe, period and hyphen. The default is **Sam**, and the last word used is remembered.
  - With nothing usable typed, the toast says *"Type a name or word using letters."*
  - Saying the result: *"Let's write {word}"*.
- Case tabs: **As typed / ALL CAPS / lowercase**.
- The sheet has 2 traced rows (a big one and a smaller one with repeated copies) and a **blank row** to write the word independently. Only the first stroke of each letter gets a start dot.

**Lined paper** (blank writing paper, no grading):
- Kinds:
  - **3 lines**: blue top, dashed middle, red baseline.
  - **3 lines, weighted**: the baseline is heavy and dark.
  - **Weighted + highlighted**: the small-letter zone is shaded yellow `#FFF1A6`.
  - **2 lines**: middle plus a heavy baseline.
  - **Fundations-style**: sky line, plane line (dashed), grass line (green) and worm line (brown), each with a small drawn icon (cloud, plane, grass, worm).
- Sizes: **Large (K)**, **Medium (1st–2nd)**, **Small (3rd and up)**. The size choice is remembered.
- The printing tip says to print at 100%, not "fit to page".

**Grip & scissor tips:**
- Holding a pencil (4 tips) and Using scissors (4 tips).
- Grown-up tips: broken crayons, a slant board, scissor skill order, thicker paper, and child-safe scissors.

**Check my work (grading):**
- Tracing, cutting, letters and groups: guide points are sampled every 10 units. A sample counts as covered if any drawn point is within 26 units.
  - ≥85% covered: ★★★ *"Super job! You stayed on the lines."* plus confetti.
  - ≥60%: ★★ *"Great work! Try the parts you missed."*
  - ≥35%: ★ *"Good start! Keep going on every line."*
  - Below that: ☆☆☆ *"Keep going! Follow each line to the end."*
  - With nothing drawn: *"Draw on the lines first!"*
  - The result is spoken aloud.
- Name / Word uses a stricter grader with a 16-unit tolerance. It checks *coverage* (how much of the guide is traced) and *accuracy* (how much of the drawing is on the guide) separately, and also checks the blank-row writing (its span and amount of ink, and flags scribbling).
  - 3 stars needs tracing that is ≥90% covered and ≥85% on the line, **and** the word written in the blank row.
  - Lower results get coaching messages, for example *"Great tracing! Now write it on your own on the last line to earn 3 stars."*

### 8.9 Fine Motor Bins — "Fine Motor Bins"
Tabs: **Playdough · Beads · Clothespins · Tweezers & pom-poms**. Each shows the name (big), **How to play** (4 numbered steps in the bin's color), **Make it easier**, **Make it harder** and **Why it helps**. All content is in the `BINS` object, for example Beads: *"Lacing uses both hands together, with each doing a different job…"*

### 8.10 Movement Path — "Movement Path"
- Header: **"Stop N of 6: {station}"** with **‹ ›** buttons (they wrap around).

| # | Move | Station | Reps |
|---|---|---|---|
| 1 | Stomp Steps | Purple footprints | Path 3 times |
| 2 | Bear Walk | Red handprints | 10 steps, rest, again |
| 3 | Hop Dots | Yellow dots | 5 hops each foot |
| 4 | Tightrope Walk | Orange balance line | 3 times without stepping off |
| 5 | Frog Jumps | Green lily pads | 10 |
| 6 | Star Freeze | Big yellow star | 2 times, once each way |

- Each stop shows its name (big, in the station color), 3 steps, reps, Easier, Harder and **Why it helps**. Star Freeze includes a spinning safety note.
- **▶ Move for 30 seconds:** a 30→1 countdown, then "Done!" with a chime and confetti. Changing stops cancels it.

### 8.11 Therapy Swing — "Therapy Swing"
- *"Swinging helps your body know where it is and how it's moving."*
- Three activity boxes with numbered steps: **Sing and swing**, **Superman reach**, **Swing and catch**.
- Safety first (red dots): an adult is always there; front-and-back only (spinning only with the OT); stop signs (pale, sweaty, yawning, hiccups, funny tummy); a playground swing works at home.

### 8.12 Peanut Ball — "Peanut Ball"
- *"The peanut ball helps make your tummy and back muscles strong, so you can sit tall."*
- **Bounce and count**, **Tummy walk-outs**, **Ball squish**.
- Why it helps: core muscles, calming deep pressure, keep it off the head and neck, the child guides the pressure.

### 8.13 Sensory Spot — "Sensory Spot"
- Tabs: **Physioball · Sensory websites**.
- **Physioball:** four activities (**Bounce and freeze**, **Rock and roll**, **Wall squats**, **Big ball hug**). Safety: ball size so hips and knees are at 90°, spot from the front or side, use a mat away from furniture, stop if dizzy, scared or overexcited.
- **Sensory websites:** *"Calm screen time…"* with cards for Sensory App House, Weave Silk and Fluid (WebGL Fluid Simulation), plus a **"Set a timer first"** button that opens Clock & Timer. Grown-up note: use a tablet or touch screen, a timer and a 2-minute warning.

### 8.14 Yoga Mat — "Yoga Mat"
- Tabs: **Yoga poses · Yoga videos**.
- **Poses:** 8 pose tabs, **Mountain, Tree, Star, Down Dog, Cat, Snake, Butterfly, Mouse**.
  - Each shows a stick figure (200×200 SVG: lavender mat, ink legs, purple torso and arms, skin-tone head), "Pose N of 8", the name (big, purple) and 3 numbered steps.
  - **▶ Hold for 5 breaths:** 5 × ("Breath n: breathe in…" 2.5s, then "breathe out…" 2.5s), then "Great holding!" with a chime and speech.
  - **♪ Yoga music** opens Music and starts the Kids yoga station.
  - **‹ ›** go to the previous or next pose (wrapping).
  - Why it helps: balance, body awareness, strength, calm; let kids make the animal sounds.
- **Videos:** cards for Cosmic Kids Yoga (YouTube), GoNoodle and Kids Yoga Stories.

### 8.15 Chalkboard — "Chalkboard"
- Mode tabs:
  - **Chalkboard**: `#2F5A46`, faint chalk-smudge texture, 10px wooden `#B9814A` frame, chalk strokes at 88% opacity.
  - **Whiteboard**: white.
  - **Glow board**: `#141A2E` with a neon glow (shadow blur 14).
- 6 colors per mode:
  - Chalk: `#F7F5EE #FFE38A #FF9FC2 #9FD9FF #B6F0A8 #FFB27A`
  - White: `#1F2A44 #E0443A #2F6FDB #23935E #7E52CF #E07A12`
  - Glow: `#FF5FA2 #5FF0FF #FFF15F #7DFF8A #B58CFF #FFFFFF`
- **Thin / Medium / Thick** line sizes (6 / 12 / 24 units).
- **Eraser** toggle: paints the background color at 2.4× width. Picking a color turns the eraser off.
- **‹ Undo** removes the last stroke. **↻ Clear the board** removes everything.
- **🖨 Save picture** saves a 2000×1240 PNG with the Open Tabs logo on a white badge at the bottom left. Filename: `my-chalkboard.png`, `my-whiteboard.png` or `my-glow-board.png`.
- Drawings stay while the page is open, including after closing the window and switching modes. Colors follow their position in the list when the mode changes.
- Ideas box: favorite thing, letters/numbers/name, pre-writing shapes, "copy me".

### 8.16 Music — "Music"
- *"Pick some music for our room."* Three station cards, all generated live:
  - **Light jazz** (blue): soft piano voicings, walking bass and brushes at 84 bpm with swing. A 4-chord loop with an improvised melody from bar 3.
  - **Calm lullabies** (pink): a music-box arpeggio over 8 chords at 72 bpm, soft strings, and a bell melody every other 8-bar cycle.
  - **Kids yoga music** (purple): a long drone chord, a soft humming tone and random high chimes.
- Tapping a card plays it (its state changes to "Playing. Tap to stop." with animated equalizer bars). Tapping the playing card stops it.
- **Volume** slider from 0 to 1 (default .6). **Stop music** (red) appears while playing.
- *"Music keeps playing while you explore the room."* The radio in the room shows floating notes while music plays.
- **Find more on YouTube:** search links for "light jazz for kids", "calming disney instrumental lullabies" (button label "Calming Disney music") and "yoga music for kids".
- Grown-up note: the music needs no ads or internet. Disney songs can't be built in, which is why the YouTube search is offered. Keep the volume low for sound-sensitive kids.
- Audio chain: tones → bus → compressor (threshold -20, ratio 3), plus a 2.4s noise-impulse reverb (wet .3) → master gain. Master fades in to volume × .55 over 1.2s and fades out over .4s.

### 8.17 Movement Spinner — "Movement Spinner"
- *"Spin the wheel, then do the move. When the time is up, freeze!"*
- **The wheel** is a 300×300 SVG: a black rim and 6 wedges numbered 1–6 in white Baloo, with a red pointer at the top.
  - Colors: 1 Run in Place `#6A3399`, 2 Right Lunge `#EC4899`, 3 Cross Crawls `#F2B33D`, 4 Squats `#9CCB5B`, 5 Jumping Jacks `#43A856`, 6 Left Lunge `#4FA9E8`.
  - The yellow **SPIN** button in the center (`#FFF35C`, 4px black ring) picks a random move. The wheel spins at least 5 full turns and lands on that wedge with ±15° jitter (4s, `cubic-bezier(.15,.7,.12,1)`). The button is disabled while spinning, and the result panel says "Spinning…".
- **Result** (after 4.2s, with confetti):
  - The move picture, then "N. Move Name" (big, in the move color).
  - Speech: *"{Move}! Ready, go!"*
  - The counter shows "Ready…" for 1.2s, then a **20-second** red-wedge countdown ("N sec").
  - At the end: **FREEZE!** in blue, with a chime, confetti and spoken "Freeze!".
  - **↻ Do it again** restarts the same move.
- **Move cards row:** 6 picture cards (3 per row on narrow screens). Tapping one starts that move directly and highlights it with an orange border and yellow ring.
- **Movement Videos** card links to a Google Slides deck of the movement and dance videos.

### 8.18 Visual Processing — "Visual Processing" (from the Puzzle pieces)
Tabs: **Build a puzzle · Spot It · Mazes · Websites**.

**Build a puzzle:**
- Picture thumbnails:
  - **Rainbow**: drawn in code (sky, sun, rainbow, clouds, hills, flowers).
  - **Rocket**: drawn in code (space, stars, ringed planet, moon, rocket).
  - **Under the sea**: drawn in code (fish, seaweed, bubbles, starfish).
  - **Our room**: a live snapshot of the room drawing.
  - **My photo**: a file picker. The photo is cropped to fill 4:3 and **stays on the device**. If the file isn't a picture, the toast says *"That file didn't open as a picture. Try a photo (JPG or PNG)."*
- Piece counts: **4, 6, 9, 12, 16, 24** (grids 2×2, 3×2, 3×3, 4×3, 4×4, 6×4). Default 6.
- **Picture hint** toggle (on by default) shows the picture faintly (28%) on the board.
- **↻ Mix it up** scatters all pieces again.
- The play area has a dashed border. A 4:3 board shows dashed piece outlines. Real jigsaw pieces (random tabs and blanks) start scattered, mostly off the board.
- Drag a piece with finger or mouse. Dropping it within 30% of a cell of its spot **snaps** it in with a "pop" sound. Status reads *"N of M pieces in place"*. Finishing gives a chime, confetti, *"You finished the puzzle!"* and speech.

**Spot It:**
- *"Two cards always share one picture."*
- Difficulty: **3 pictures / 4 pictures / 6 pictures** per card. The decks are true Spot It sets built from projective planes of order 2, 3 and 5, using 31 emoji (apple, dog, cat … owl, ladybug).
- Two round cards have purple borders, with emoji at random angles and sizes.
- Tapping the shared picture highlights it green on both cards, adds 1 to the "★ N found" score, says *"You found it! It's the {name}."* with a chime, and enables **Next cards**.
- A wrong tap shakes and shows *"Almost! Look at both cards and try another one."*
- There is no timer. The score is kept while the page is open.

**Mazes:**
- **Easy** 6×4, **Medium** 10×7, **Hard** 15×10. A new random maze is made each time (depth-first backtracker).
- Start is a green dot in the top-left cell (labeled "Start"). Finish is a yellow star in the bottom-right cell (labeled "Finish"). The outer wall is open at both ends.
- Trace from the green dot (touching anywhere else says *"Start at the green dot."*). The trail is blue.
- Crossing a wall counts a **bump**: a red ring flashes, the pen lifts, and the message says to continue from the end of the line. Restarting more than .7 of a cell away says *"Keep going from the end of your blue line."*
- Reaching the star: 0 bumps gives ★★★ *"Amazing! You made it without bumping any walls!"*; 1–2 bumps ★★; more ★. With chime, confetti and speech.
- **↻ Start over** clears the trail. **New maze** makes a fresh one.

**Websites:** Puzzle Factory and Eye Can Learn. Grown-up note: some puzzle sites show ads.

### 8.19 Calm Corner — "Calm Corner"
Tabs: **Balloon breathing · Blow it away · Infinity tracing · Heavy work**.

**Balloon breathing:**
- A pink radial-gradient balloon (150px), a text line ("Ready?") and **▶ Start 5 breaths**.
- Each breath: the balloon grows to 1.55× over 4s ("Breathe in... 1–4", with the breath number on the balloon), "Hold..." for 1s, then shrinks while counting "Breathe out... 4–1" (4.5s). Five times in all (about 48s).
- Ends with *"All done. Nice and calm."*, spoken.
- **♪ Calm music** opens Music and plays Calm lullabies.

**Blow it away:**
- Choose **Dandelion** or **Birthday candles**.
- The canvas scene is 1000×560:
  - Dandelion: a meadow with sky, sun, clouds, hills and flowers, and a dandelion of 44 seeds that sways.
  - Birthday candles: a pennant garland, a 2-tier pink cake and 5 striped candles with flickering flames.
- Flow:
  1. **▶ Start**.
  2. A 4-second guided breath in ("Smell the flower/cake... breathe in 1–4") with a growing white ring. Pressing early says *"Wait for it... breathe in first!"*
  3. *"Now blow out slowly! Press and hold the Blow button."* Hold the big purple **Hold to blow** button (or press and hold on the picture, or hold Space or Enter).
     - Holding shows wind streaks. Seeds fly off at about 2.8 per second.
     - Candles each take about 1.2s of continuous blowing. Each candle goes out in turn with a smoke puff and a pop, and recovers if you stop early.
  4. Letting go gives feedback by hold length: under 1s *"Try a longer, slower blow next time!"*, over 3s *"Wow, what a long, slow blow!"*, otherwise *"Nice blowing!"*. After a 1.4s rest the next breath in starts.
- Counters: "Seeds left: N of 44" or "Candles still lit: N of 5".
- Finish: *"You blew every seed away! Great slow breaths."* or *"Happy birthday! You blew out every candle!"*, with a chime, confetti and speech.
- **↻ Start over** resets the game.

**Infinity tracing:**
- A canvas (1000×560, sunset lake scene) with a sideways figure-8 path: a lemniscate centered at (500, 280), shown as a wide translucent band with a dashed white center line.
- Six white direction arrows, and numbered badges **1** (blue) and **2** (purple) on the two loops. A green **START** dot sits in the center.
- A glowing yellow **dot** travels the path (one lap every 9s at medium speed), starting in the middle and going up to the left.
- The child traces with a finger. Strokes are drawn in the chosen color.
- Sliders:
  - **Dot speed** 0.25–2, labeled Very slow / Slow / Medium / Fast / Very fast.
  - **Dot size** 8–40, labeled Small / Medium / Big.
  - **Path width** 16–70, labeled Thin / Medium / Wide.
- **Small / Medium / Large loop** (this also clears the strokes).
- **Colors:** white, yellow, coral, sky, mint, lavender, plus **Rainbow** (strokes cycle through hues and keep cycling).
- Buttons:
  - **Pause the dot / ▶ Start the dot**.
  - **Arrows** toggle.
  - **↻ Clear my lines**.
  - **♪ Calm music / Stop music** (lullaby station).
  - **Full screen**: the canvas fills the screen, with an "Exit full screen" button in the corner. If full screen is unavailable, a toast says so.
- The settings are kept while the page is open.

**Heavy work:**
- Six cards: **Wall push-ups**, **Book carry**, **Basket push**, **Chair push-ups**, **Bear hug**, **Animal walks**.
- The button **Go to the movement path** opens Path stop 2 (Bear Walk).

---

## 9. Saving, printing and downloads

Saving goes through Claude's artifact **downloads** capability: `window.claude.use("downloads")`, then `ns.save({ filename, data })`.
- When the capability is missing (the page opened outside Claude), save buttons show a toast, for example *"Saving printables works when this page is open in Claude."*
- Error handling: `declined` gives *"No problem. Nothing was saved."*, `rate_limited` gives *"A save is already open. Finish that one first."*, and anything else gives *"…couldn't be saved here."*
- The button is disabled while a save is running.

| What | Format | Layout | Filename |
|---|---|---|---|
| Tracing, cutting, letter, group and name sheets | PDF, US Letter **landscape** (1650×1275 canvas at 150 dpi) | "Name: ____" top left, "Date: ____" top right, title (Baloo 64px), instruction line (muted 34px), the sheet at 1.5× scale, footer "Occupational Therapy", **Open Tabs logo** bottom left (210px, a clickable link to opentabsot.org in the PDF) | `tracing-{key}.pdf`, `cutting-{key}.pdf`, `letter-{A-upper\|A-lower\|magic-all\|under-g…}.pdf`, `practice-name-{Word}.pdf` |
| Lined paper | PDF, US Letter **portrait** (1275×1650) | Name and date at the top, then lines filling the page. Line height (top line to baseline) is **1", ¾" or ½"** for Large, Medium and Small. Footer and logo (180px, linked). | `paper-{kind}-{size}.pdf` |
| Board drawing | PNG 2000×1240 | The drawing plus the logo on a white badge | `my-chalkboard.png` etc. |

After saving:
- Worksheets: *"Saved! Print it on regular paper. Card stock is easier to cut."*
- Lined paper: *"Saved! Print it at actual size (100%) so the lines stay the right height."*
- Board pictures: *"Saved your picture!"*

If jsPDF failed to load, the toast says *"The printable maker didn't load. Refresh the page and try again."*

---

## 10. Sound and speech

- **Chime:** three sine notes, C5, E5 and G5, 0.18s apart. Played on most successes.
- **Pop:** a short triangle sweep from 620 to 980 Hz. Played when a puzzle piece snaps or a candle goes out.
- **Music:** see 8.16. One shared `AudioContext` is created on the first sound and resumed if suspended.
- **Speech:** the 🔊 button reads the window aloud, and many events speak on their own (letter names, First/Then steps, results, "Freeze!", "Time's up!"). Opening a new speech cancels the previous one, and so does closing a window.

---

## 11. What is remembered

| Key (`localStorage`) | Holds | Lifetime |
|---|---|---|
| `wiggle-explored` | Array of explored item keys | Permanent |
| `wiggle-weather` | `{date: "YYYY-M-D" (NY), kind, temp}` | Ignored on a new day |
| `wiggle-ft` | `{f, t, stage}` for First / Then | Permanent |
| `wiggle-word` | Last Name/Word sheet text | Permanent |
| `paper-size` | `large` / `medium` / `small` | Permanent |

These are kept **in memory only** and reset on reload: board strokes and mode, music station and volume, puzzle picture, count and hint, the uploaded photo, Spot It size and score, maze size, infinity settings, the blow-game scene, the wall visual timer, the lights state and the plant size.

(The `wiggle-` prefix is a leftover internal name. Keep it so returning visitors keep their progress.)

---

## 12. Accessibility

- Every hotspot is `role="button"` with `tabindex="0"` and a clear `aria-label`, and works with Enter or Space. The decorative mat tiles are `aria-hidden` and not focusable.
- The window is `role="dialog"` with `aria-modal="true"` and labeled by its title. Escape closes it, and focus goes to Close on open and returns to the opener on close.
- Tab sets use `role="tablist"`/`role="tab"` with `aria-selected`. Toggles use `aria-pressed`. Live regions announce the progress pill, timers, results and messages (`aria-live="polite"`). The toast is `role="status"`.
- The h1 has `aria-label="OT/PT Room"` and its colored letter spans are `aria-hidden`.
- Big touch targets throughout (42–64px controls). `touch-action: none` on drawing surfaces stops the page scrolling while drawing.
- Reduced-motion support is in §4.5. Dark mode support is in §4.1.
- Safe-area insets are respected (`viewport-fit=cover`, padding with `env(safe-area-inset-*)`).
- The read-aloud button covers pre-readers.

---

## 13. Design decisions

These decisions show in the finished page and its code comments. The reasons given are the ones the page itself states (mostly in its "For grown-ups" boxes) or that follow directly from how it is built.

1. **A room you can tap, not a menu.** Kids in a special-needs elementary setting can find "the swing" or "the calendar" by sight before they can read a menu. Every activity lives on the object it belongs to, and the chip list under the room gives an accessible text route to the same places.
2. **Three audiences on one page.** Kid-facing text is short, concrete and second person ("Put your feet right on top of them."). Adult guidance sits in dashed "For grown-ups" boxes so it is clearly separate and easy for kids to skip.
3. **Read-aloud everywhere.** A 🔊 button on every window plus automatic speech for key moments supports pre-readers and kids with reading difficulties.
4. **Gamified exploration.** Stars, an idle wiggle on unexplored items and confetti for finishing encourage kids to try everything without pressure. There are no penalties.
5. **New York City time.** The school is in NYC, so the calendar, clock, "today" and the weather check-in all use America/New_York. A family viewing from another time zone still sees the school's day.
6. **Weather is a check-in, not a forecast.** Kids choose the weather by looking out the window, the way morning meeting works. That choice drives clothing and dressing-skill practice. A link to the real NWS forecast is there for adults.
7. **Regulation tools linked to feelings.** The Feelings poster sends each state to a matching tool. Sleepy gets alerting moves, wiggly gets heavy work, upset gets calming input.
8. **Visual supports that match real classroom practice.** A First/Then board with AAC-style Mulberry symbols; visual timers where a red wedge shrinks; the wall timer keeps running after its window closes so it can manage a real transition.
9. **"Make it easier / harder" on every motor activity.** This mirrors how OTs grade activities for each child.
10. **Safety notes where there is real risk.** Swing, physioball, spinning and peanut ball each carry specific stop signs and spotting guidance.
11. **Printables that are clinically sized.** Handwriting paper comes in K, 1–2 and 3+ line heights, printed at true size (1", ¾", ½"), in common OT paper styles (weighted, highlighted, 2-line, Fundations-style). Letters show numbered start dots and direction arrows. Letter groups (magic c, under-the-line) teach a shared starting stroke.
12. **Gentle, encouraging feedback.** Star ratings always come with a next step ("Try the parts you missed"). The maze lets kids continue from where they bumped instead of starting over.
13. **No audio files, no ads, works offline.** Music and sound effects are made live with Web Audio, so the room plays calm music with no ads or embeds. Disney music is offered only as a YouTube search because it can't be built in.
14. **Privacy.** A "My photo" puzzle picture is processed only in the browser and never uploaded. External sites always open in a new tab with "visit with a grown-up" notes.
15. **Branding.** The Open Tabs logo sits in the header, the footer of every window, every PDF (clickable to opentabsot.org) and every saved board picture.
16. **Playful but calm visual style.** Rounded display type (Baloo 2), friendly body type (Nunito) and hand-lettered posters (Patrick Hand); a soft lavender wall and warm wood; bright but limited accent colors; springy micro-animations that switch off for reduced motion; the dim-lights switch for a calmer room.
17. **Built for classroom boards and tablets.** Pointer events throughout (finger, stylus, mouse), large targets, full-screen infinity tracing and responsive layouts.

---

## 14. External links

| Where | Name | URL | Audience pills |
|---|---|---|---|
| Header + window footer | Open Tabs | https://opentabsot.org | — |
| Weather | NWS forecast for NYC | https://forecast.weather.gov/MapClick.php?lat=40.7834&lon=-73.9663 | — |
| Computer | The OT Toolbox | https://www.theottoolbox.com | Staff, Families |
| Computer | Kid Sense | https://childdevelopment.com.au | Families, Staff |
| Computer | STAR Institute | https://sensoryhealth.org | Families, Staff |
| Computer | Understood | https://www.understood.org | Families |
| Computer | AOTA | https://www.aota.org | Staff, Families |
| Computer | Your Therapy Source | https://www.yourtherapysource.com | Staff |
| Computer | Pink Oatmeal | https://pinkoatmeal.com | Staff, Families |
| Computer | GoNoodle | https://www.gonoodle.com | Kids |
| Computer | Cosmic Kids Yoga | https://cosmickids.com | Kids |
| Computer + Sensory Spot | Sensory App House | https://www.sensoryapphouse.com | Kids, Staff |
| Computer + Sensory Spot | Weave Silk | http://weavesilk.com | Kids |
| Computer + Sensory Spot | Fluid by Pavel Dogreat | https://paveldogreat.github.io/WebGL-Fluid-Simulation/ | Kids |
| Computer → Morning Chill | Morning Chill (Google Slides) | https://docs.google.com/presentation/d/13t5HBcG6wWfZh1qjPFtgcTglTzuUx0P9VxcQCI65Q14/edit | — |
| Spinner | Movement Videos (Google Slides) | https://docs.google.com/presentation/d/1rdAIyT0RCCJqRTcnuWMTmHUnofltM2Du/edit?usp=sharing&ouid=112278462222808990581&rtpof=true&sd=true | — |
| Yoga videos | Cosmic Kids Yoga (YouTube) | https://www.youtube.com/@CosmicKidsYoga | — |
| Yoga videos | GoNoodle | https://www.gonoodle.com | — |
| Yoga videos | Kids Yoga Stories | https://www.kidsyogastories.com | — |
| Visual Processing | Puzzle Factory | https://puzzlefactory.com | — |
| Visual Processing | Eye Can Learn | https://eyecanlearn.com | — |
| First / Then credit | Mulberry Symbols | https://mulberrysymbols.org | — |
| Music | YouTube searches | `https://www.youtube.com/results?search_query=` + "light jazz for kids" / "calming disney instrumental lullabies" / "yoga music for kids" | — |

All external links use `target="_blank" rel="noopener"`.

---

## 15. Assets and credits

| File in `assets/` | Used for | Size |
|---|---|---|
| `open-tabs-logo.png` | Header, window footer, PDFs, saved pictures | 400×65 |
| `spinner-wall-poster.jpg` | The Movement Spinner poster drawn on the wall (shown at 164×94, `slice` crop) | 420×240 |
| `spinner-moves/1-run-in-place.jpg` … `6-left-lunge.jpg` | Spinner result picture and move cards | ~240×234 each |
| `first-then-symbols/*.svg` (16) | First / Then symbols: table, work, writing, scissors, coloring, puzzles, obstacle, dressing, platform, bolster, peanut, trampoline, squishes, fidgets, cozy, choice | 850×850 viewBox |

Everything else is drawn in code: the room, puzzles, mazes, scenes, faces, pose figures and icons.

**Credit that must stay:** the picture symbols are from **Mulberry Symbols by Steve Lee, CC BY-SA 4.0 (mulberrysymbols.org)**. The bolster swing, peanut ball, obstacle course and fidgets pictures were drawn to match. The code does not record where the spinner poster and move pictures came from. Check their use rights before publishing outside the school.

---

## 16. Implementation notes

**Quickest faithful build:** use `source/index.html` as is. It is fully self-contained apart from Google Fonts and the jsPDF CDN script. Everything in this spec comes from that file.

**If rebuilding or porting** (for example to a framework or a real website):
- Keep the 1400×760 SVG room coordinates. Hotspots are plain `<g class="hit" data-item data-tab data-sheet>` groups, and one delegated click/keydown handler on the SVG routes them through `activate()` → `openItem(item, {tab, sheet})`.
- There is one shared window. Each `open*()` function renders HTML into `#mBody`, and per-window cleanup functions run on close or switch. Keep this pattern so timers, animation loops, audio and observers are always released.
- **Downloads outside Claude:** `window.claude.use("downloads")` only exists inside Claude. On a normal website, replace the `ns.save({filename, data})` calls with a standard download:
  ```js
  const saveBlob = (filename, blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  ```
  Then change the "works when this page is open in Claude" toasts.
- Drawing surfaces use **logical coordinates** (worksheets and board 1000×620, maze 1000×700, blow and infinity 1000×560, puzzle source 800×600) scaled by device pixel ratio. Grading tolerances are in those units.
- Keep the `localStorage` keys in §11 to preserve existing users' progress.
- Move the `<title>`, fonts and jsPDF `<script>` into `<head>` if you like. They sit in `<body>` only because of how the artifact host wraps the page.

**Quirks in the current build** (decide whether to keep them):
- The header's initial "Explored 0 of 14" text is a stale placeholder. The script immediately shows the real "of 21".
- The chalkboard window title stays "Chalkboard" in Whiteboard and Glow modes.
- The Clock & Timer window's timer is separate from the wall Visual Timer.
- The `books` icon is defined but unused.
- The "Our room" puzzle picture serializes the live SVG to an image, so web fonts may fall back to system fonts inside that picture.

---

## 17. Acceptance checklist

A rebuild matches the original when:

- [ ] The room renders at 1400:760 with all items in §5, the live calendar, clock (NY time), weather chart, window, wall timer and First/Then board.
- [ ] Every hotspot in §7 opens the right window and tab. The swing, peanut ball and physioball animate. The lights and plant act without a window.
- [ ] The hover label, focus glow, Enter/Space activation and idle nudge work.
- [ ] The progress stars count to 21 and are saved. Finishing all 21 gives confetti and a toast.
- [ ] The window opens with pop (computer flips in its monitor frame), closes by ✕, Escape or backdrop, returns focus, and reads aloud with 🔊.
- [ ] Each activity in §8 has its controls, defaults, text and success effects.
- [ ] Worksheets draw, grade (thresholds in 8.8) and save PDFs with the layouts and filenames in §9.
- [ ] Music plays all three stations with volume and stop, and keeps playing between windows.
- [ ] The wall Visual Timer keeps running after its window closes.
- [ ] The storage keys in §11 behave as described.
- [ ] Dark mode, reduced motion and the ≤760px and ≤560px layouts behave as in §4.
- [ ] The Mulberry Symbols credit and Open Tabs branding are present.
