# Coloring Book

A standalone coloring book for phones, tablets, and computers. Choose a sheet, pick a color, and tap an area to fill it.

[Open the coloring book](https://jooziv.github.io/coloring-book/)

## Features

- Seven sheets, including Unicorn Meadow, Mermaid Lagoon, and Fairy Garden
- Automatic progress saving in this browser, with one saved picture per sheet
- Palette, custom colors, eraser, undo, and redo
- Pinch to zoom and pan, plus zoom and Fit buttons
- PNG downloads at 2000 pixels along the longest edge
- Keyboard coloring with Tab and Enter or Space
- Confirmation before clearing a saved picture

## Run locally

Use any static web server. For example, from this directory run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The app uses browser ES modules and needs to be served over HTTP or HTTPS.

## GitHub Pages

In repository Settings → Pages, choose **Deploy from a branch**, **main**, and **/ (root)**. All app URLs are relative, and sheet links use a hash, so the app works under a repository subdirectory and after refreshing a sheet link. No compilation, dependencies, account, database, or server-side service is required.

## Saving

Progress is stored in this browser's local storage. Clearing site data removes it, and private browsing may remove it when the private session ends. PNG downloads let you keep a separate copy. If saving fails, the editor displays a warning and continues to hold the current colors in memory. Undo and redo history lasts until you leave or reload the sheet.

Changes from another tab refresh the open sheet and clear its undo history. This app is intended for solo coloring. Opening the same sheet in multiple tabs at the same time can produce competing saves.

## Artwork and source

The SVG renderer, original Space Explorers, Garden Friends, Ocean Adventure, and Christmas Tree Celebration sheets, gesture helper, and tracing tool were extracted from the Family Chat project. The standalone gallery, editor, persistence, and export flow run entirely in the browser.

The three new illustrations were generated with OpenAI's built-in image generation tool and converted into fillable SVG regions using the included tracing script. Original PNGs, specifications, and generation prompts are in `source-art/`.

- `app.js` — navigation, coloring, local persistence, controls, and export
- `art/pages.js` — sheet catalog and original vector scenes
- `art/art.js` — shared SVG renderer
- `art/traced/` — traced, fillable artwork
- `pinch.js` — two-finger gesture handling
- `scripts/trace-coloring-page.mjs` — dependency-free PNG tracer

## Add a sheet

Prepare black-and-white PNG line art with closed contours, bold lines, and generous enclosed regions. Add a JSON spec in `source-art/`, then run:

```sh
node scripts/trace-coloring-page.mjs source-art/example.json art/traced/example.js example-debug.svg
```

Inspect the debug SVG for leaking areas. Add names to the spec for important regions, retrace, then import the resulting module into `art/pages.js` and add it to `PAGES` using the existing `traced()` adapter.

Keep template and region IDs stable once a sheet is published. A replacement illustration should get a new template ID so existing saved pictures keep matching their regions.
