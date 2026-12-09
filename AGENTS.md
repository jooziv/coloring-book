# Working on Coloring Book

This is a static browser app hosted on GitHub Pages. The main content workflow is to turn line art into SVG coloring regions, register the sheet in the catalog, and verify it in the editor.

## Project map

- `source-art/<id>.png` contains the original line art.
- `source-art/<id>.json` contains the tracing specification and optional region labels.
- `source-art/prompts.json` records prompts for generated illustrations.
- `scripts/trace-coloring-page.mjs` converts a PNG into fillable SVG paths and an outline layer.
- `art/traced/<id>.js` contains the generated sheet module.
- `art/pages.js` imports sheets, adapts traced modules, and exports `PAGES`.
- `art/art.js` renders previews, tappable SVGs, and export artwork.
- `app.js` handles coloring, local saving, undo/redo, navigation, and PNG downloads.

## Before editing

Inspect `git status --short` and the relevant diff. Preserve unrelated changes. Follow the user's instructions for committing and publishing.

Saved colors are keyed by template ID and region ID. Keep published IDs stable. For replacement art or tracing changes to a published sheet, create a new template ID and sibling files so existing saved pictures keep working. Inspect the current catalog before choosing an ID.

## 1. Obtain the line art

### When the user provides a coloring sheet

Inspect the image first. Use the supplied artwork as the source, preserving its subject and composition. If it is a photograph of a printed sheet, straighten and crop the paper and remove lighting gradients before tracing. Preserve the original input if cleanup is needed.

The tracer accepts **8-bit, non-interlaced grayscale, RGB, or RGBA PNGs**. Convert JPEG, WebP, PDF, palette PNG, or other unsupported input into a compatible PNG using an available image conversion tool. Saving a file with a `.png` extension does not convert its contents.

Place the trace-ready PNG at `source-art/<id>.png`. Use a short descriptive lowercase ID with hyphens, such as `woodland-picnic`.

### When the user requests a new sheet

Use the environment's image-generation tool when available, following its skill instructions. Generate each distinct scene as its own illustration. Copy the final image into `source-art/<id>.png`; project assets need a repository-local source file.

Use this prompt as a starting point, adapting the subject and detail level to the request:

> Create a children's tap-to-fill coloring sheet showing [scene]. Use a pure white background and thick, smooth black outlines. Use large friendly shapes with fully enclosed, continuous contours. Include generous enclosed coloring regions, few tiny details, and clear margins. Keep faces and important objects recognizable. No shading, gray washes, textures, text, logos, or watermarks. This is production line art for an interactive coloring book, with areas that must be easy to tap on a phone.

Request a square composition for the current gallery unless the user prefers another shape. The renderer also supports portrait and landscape art. Inspect the result for broken outlines, tiny fragments, confusing overlaps, and unwanted marks. Iterate on the image if needed before tracing.

Record the final prompt under the sheet ID in the `prompts` object in `source-art/prompts.json`. Preserve existing prompts and record the tool used if it differs from the existing entry.

## 2. Create the tracing spec

Create `source-art/<id>.json` using this structure:

```json
{
  "id": "woodland-picnic",
  "title": "Woodland picnic",
  "icon": "🦊",
  "description": "Woodland friends sharing a picnic under a leafy tree.",
  "image": "woodland-picnic.png",
  "gapClose": 2,
  "names": {}
}
```

The `image` path is resolved relative to the JSON file. Choose a useful title, description, and icon for the actual scene.

`gapClose` controls how much the detection mask thickens the lines to close small gaps. Start at 2 pixels for art around the current 1254-pixel sheet size. Larger settings can close leaks but can also erase narrow coloring regions. Inspect the output after changing it. The visible ink is traced separately from the detection mask.

## 3. Run the tracer

Run commands from the repository root. Keep debug output outside the published app directory.

```sh
mkdir -p /tmp/coloring-book-trace
node scripts/trace-coloring-page.mjs \
  source-art/woodland-picnic.json \
  art/traced/woodland-picnic.js \
  /tmp/coloring-book-trace/woodland-picnic-debug.svg
```

The script reports image dimensions, region count, and outline size. It flood-fills separate white areas, drops tiny regions, traces the region boundaries into paths, and emits a separate vector ink layer. The debug SVG colors and numbers the detected regions.

Open or render the debug SVG and inspect the picture. A successful process exit alone does not establish that the regions are correct.

- Confirm important objects have fillable regions.
- Look for areas that should be separate but share one region, especially faces, hair, clothing, wings, and backgrounds.
- Check for slivers or tiny islands that will be hard to tap.
- Check that the outline layer remains clear and that fills reach the line edges.

For leaks, repair the source contour or adjust `gapClose` carefully, then trace again. For excessive tiny regions, simplify the source artwork. Do these iterations before publishing the new template.

## 4. Label important regions

Use numbers from the debug SVG to add descriptive labels to the spec:

```json
"names": {
  "r012": "Fox's scarf",
  "r019": "Picnic blanket"
}
```

Alternatively, `"labels": [[420, 280, "Fox's scarf"]]` labels the detected region under an image-pixel coordinate. Keep those coordinates inside the area. The tracer warns when a point lands on a line.

Run the tracer again after editing labels. Prefer recognizable names for major regions because they become keyboard and screen-reader labels. Unnamed regions receive position-based labels automatically. Label-only changes should preserve region IDs when the PNG and tracing settings stay identical.

## 5. Register the sheet

Add a namespace import near the top of `art/pages.js`:

```js
import * as woodlandPicnic from './traced/woodland-picnic.js';
```

Add `traced(woodlandPicnic)` to the exported `PAGES` array. The existing `traced()` adapter turns generated path tuples into the renderer's region objects. Do not edit the generated module by hand to register it.

The gallery, editor, saving, zoom, and PNG export all use the catalog. A new sheet should use those existing entry points without sheet-specific application code.

## 6. Verify in the app

Serve the repository over HTTP or HTTPS. For example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/`. ES modules need a web server. For GitHub Pages compatibility, also verify a repository-subdirectory URL such as `/coloring-book/` and refresh a sheet link containing `#/sheet/<id>`. Keep asset and module paths relative.

Check the changed sheet on a mobile-sized viewport and desktop:

1. Find its preview and title in the gallery, then open it.
2. Tap several important regions. Verify they fill independently and leave outlines intact.
3. Try a palette color, a custom color, the eraser, undo, and redo.
4. Zoom into a small region and return to Fit. Check pinch and pan on a touch-capable device when available.
5. Reload and confirm the saved colors return.
6. Download a PNG. Inspect its artwork and verify the longest side is 2000 pixels.
7. Verify keyboard focus and Enter or Space coloring on labeled regions.
8. Check for browser errors, missing imports, horizontal page overflow, and broken existing sheet previews.

Use an isolated browser profile for destructive checks such as Start fresh so existing personal coloring is preserved. Run `git diff --check` before delivery. Report any checks that could not be completed.

## Delivery

Include the source PNG, spec, generated module, catalog entry, and generation prompt when applicable. Summarize the new sheet and verification results. Update the README's sheet count or feature description when adding or removing catalog entries.

GitHub Pages serves the `main` branch at the repository root. Follow the user's requested commit and publishing workflow. After a requested publication, check the Pages build and verify the live sheet URL.
