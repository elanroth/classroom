# Open Tabs OT/PT Room — Handoff Package

This package has everything needed to rebuild or continue the **Open Tabs OT/PT Room** interactive website. It was exported from the live Claude artifact (version `1795081126-1c6b`) on Dec 6, 2026.

## What's inside

| Path | What it is |
|---|---|
| `SPEC.md` | **Read this first.** The complete spec: every feature, every click, all styles (colors, fonts, sizes, animations), storage, printing, accessibility, the design decisions, links, assets and an acceptance checklist. |
| `source/index.html` | **The original site, byte for byte.** One self-contained file with every image embedded. This is the source of truth. Open it in a browser and it runs. |
| `reference/styles.css` | The page's CSS, pulled out for easy reading. |
| `reference/markup.html` | The page's HTML body, including the full SVG room drawing. |
| `reference/app.js` | All of the page's JavaScript. Embedded images are replaced by `../assets/...` paths. |
| `reference/index-readable.html` | The whole page using the files in `assets/` instead of embedded images. It works the same as the original. |
| `assets/` | Every image in the site as a separate file: the Open Tabs logo, the spinner wall poster, 6 spinner move pictures and 16 First/Then picture symbols. |
| `screenshots/` | The room and six activity windows, captured from the original file. They were captured offline, so the Google fonts (for example the hand-lettered poster font) show in a fallback font here. |

## How to hand this to a new Claude session

Upload the zip (or its contents) and paste something like this:

> I'm attaching a handoff package for my website, the Open Tabs OT/PT Room. Start by reading `README.md` and then `SPEC.md` in full. `source/index.html` is the exact current site and is the source of truth. If the spec and that file ever disagree, the file wins. Please implement the site so it matches the spec and passes the acceptance checklist in SPEC.md §17. Keep all styles, text, behaviors, storage keys, branding and the Mulberry Symbols credit exactly as they are, unless I ask for a change. [Then add what you want: "publish it as an artifact", "turn it into a website I can host at opentabsot.org", "add a new activity for…", etc.]

## Things to know

- **Saving PDFs and pictures uses a Claude-only feature.** Outside Claude, those buttons show a message instead of saving. SPEC.md §16 has the one-function swap that makes them download normally on any website.
- The page needs internet for two things: Google Fonts and the PDF maker (jsPDF from cdnjs). Everything else, including the music, works offline.
- The picture symbols are from Mulberry Symbols (CC BY-SA 4.0), and that credit must stay with them. The code doesn't record where the spinner pictures came from, so check their rights before any public use beyond the school.
