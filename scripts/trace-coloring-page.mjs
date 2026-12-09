// Turns black-and-white line art (a PNG) into a shared coloring page:
// every enclosed white area becomes a fillable SVG region, and the black
// lines become one vector "ink" path drawn on top. No dependencies.
//
//   node scripts/trace-coloring-page.mjs <spec.json> <out.js> [debug.svg]
//
// spec.json: { id, title, icon, description, image, names: { r012: "Label" },
//              labels: [[x, y, "Label"], ...] }
// `names` labels regions by ID (see the numbers in debug.svg); `labels` points are
// in image pixels and name the region under them. Others get a position-based name.
//
// Region IDs depend on the image and these settings. Do not re-run this for a
// template that has saved pages: changed IDs would orphan their saved colors.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { dirname, resolve } from 'node:path';

const INK_LEVEL = 140;     // gray below this is line work
let GAP_CLOSE = 2;         // px: thicken lines this much when finding regions (spec.gapClose overrides)
const MIN_REGION = 70;     // px²: smaller areas stay plain white
const REGION_EPS = 1.2;    // px: simplification for region outlines (hidden under ink)
const INK_EPS = 0.45;      // px: simplification for the visible lines

function decodePng(buffer) {
  let pos = 8, width, height, depth, type, interlace; const idat = [];
  while (pos < buffer.length) {
    const length = buffer.readUInt32BE(pos), kind = buffer.toString('ascii', pos + 4, pos + 8);
    const data = buffer.subarray(pos + 8, pos + 8 + length);
    if (kind === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); depth = data[8]; type = data[9]; interlace = data[12]; }
    if (kind === 'IDAT') idat.push(data);
    pos += 12 + length;
  }
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[type];
  if (depth !== 8 || !channels || interlace) throw new Error('Need an 8-bit, non-interlaced gray/RGB(A) PNG.');
  const raw = inflateSync(Buffer.concat(idat)), stride = width * channels, out = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? out[y * stride + x - channels] : 0, b = y ? out[(y - 1) * stride + x] : 0;
      const c = x >= channels && y ? out[(y - 1) * stride + x - channels] : 0;
      let v = line[x];
      if (filter === 1) v += a; else if (filter === 2) v += b; else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * stride + x] = v & 255;
    }
  }
  const gray = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const p = i * channels;
    let g = channels < 3 ? out[p] : 0.299 * out[p] + 0.587 * out[p + 1] + 0.114 * out[p + 2];
    if (channels === 2 || channels === 4) g = 255 - (255 - g) * out[p + channels - 1] / 255;
    gray[i] = g;
  }
  return { width, height, gray };
}

// Douglas–Peucker on a closed loop of [x, y] points.
function simplifyLoop(points, eps) {
  if (points.length < 8) return points;
  let far = 0, best = -1;
  for (let i = 1; i < points.length; i++) {
    const d = (points[i][0] - points[0][0]) ** 2 + (points[i][1] - points[0][1]) ** 2;
    if (d > best) { best = d; far = i; }
  }
  const run = (pts) => {
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [s, e] = stack.pop(); const [x1, y1] = pts[s], [x2, y2] = pts[e];
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      let idx = -1, max = eps;
      for (let i = s + 1; i < e; i++) {
        const d = Math.abs(dy * (pts[i][0] - x1) - dx * (pts[i][1] - y1)) / len;
        if (d > max) { max = d; idx = i; }
      }
      if (idx > 0) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
    }
    return pts.filter((_, i) => keep[i]);
  };
  const a = run(points.slice(0, far + 1)), b = run([...points.slice(far), points[0]]);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}
const loopArea = (pts) => Math.abs(pts.reduce((sum, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return sum + x * ny - nx * y; }, 0)) / 2;
const fmt = (n, digits) => String(+n.toFixed(digits));
const loopPath = (pts, digits) => `M${pts.map(([x, y]) => `${fmt(x, digits)} ${fmt(y, digits)}`).join(' ')}Z`;

function findRegions({ width: W, height: H, gray }) {
  const ink = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) ink[i] = gray[i] < INK_LEVEL ? 1 : 0;
  // Thicken the lines a little so hairline gaps don't merge neighbouring areas.
  const blocked = new Uint8Array(ink);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!ink[y * W + x]) continue;
    for (let dy = -GAP_CLOSE; dy <= GAP_CLOSE; dy++) for (let dx = -GAP_CLOSE; dx <= GAP_CLOSE; dx++) {
      const nx = x + dx, ny = y + dy;
      if (dx * dx + dy * dy <= GAP_CLOSE * GAP_CLOSE && nx >= 0 && ny >= 0 && nx < W && ny < H) blocked[ny * W + nx] = 1;
    }
  }
  const label = new Int32Array(W * H), queue = new Int32Array(W * H), sizes = [0];
  let count = 0;
  for (let start = 0; start < W * H; start++) {
    if (blocked[start] || label[start]) continue;
    count++; let head = 0, tail = 0; queue[tail++] = start; label[start] = count;
    while (head < tail) {
      const p = queue[head++], x = p % W;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
        if (q >= 0 && q < W * H && !blocked[q] && !label[q]) { label[q] = count; queue[tail++] = q; }
      }
    }
    sizes.push(tail);
  }
  // Drop specks; renumber the rest in scan order (that order is the stable ID).
  const remap = new Int32Array(count + 1); let kept = 0;
  for (let i = 0; i < W * H; i++) {
    const l = label[i];
    if (l > 0 && remap[l] === 0) remap[l] = sizes[l] >= MIN_REGION ? ++kept : -1;
  }
  for (let i = 0; i < W * H; i++) label[i] = label[i] > 0 ? remap[label[i]] : 0;
  // Grow regions under the lines so fills meet with no white seams (ink covers the join).
  let head = 0, tail = 0;
  for (let i = 0; i < W * H; i++) if (label[i] > 0) queue[tail++] = i;
  while (head < tail) {
    const p = queue[head++], x = p % W;
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
      if (q >= 0 && q < W * H && label[q] === 0 && blocked[q]) { label[q] = label[p]; queue[tail++] = q; }
    }
  }
  return { label, kept };
}

// Pixel-edge outlines for every region, chained into closed loops.
function regionOutlines({ width: W, height: H }, label, kept) {
  const edges = Array.from({ length: kept + 1 }, () => new Map());
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : label[y * W + x]);
  const add = (l, x1, y1, x2, y2) => {
    if (l <= 0) return;
    const key = y1 * (W + 1) + x1, list = edges[l].get(key);
    if (list) list.push([x2, y2]); else edges[l].set(key, [[x2, y2]]);
  };
  for (let y = 0; y <= H; y++) for (let x = 0; x < W; x++) {
    const up = at(x, y - 1), down = at(x, y);
    if (up !== down) { add(up, x + 1, y, x, y); add(down, x, y, x + 1, y); }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x <= W; x++) {
    const left = at(x - 1, y), right = at(x, y);
    if (left !== right) { add(left, x, y, x, y + 1); add(right, x, y + 1, x, y); }
  }
  return edges.map((map) => {
    const loops = [];
    for (const [key, list] of map) {
      while (list.length) {
        const sx = key % (W + 1), sy = Math.floor(key / (W + 1)), pts = [[sx, sy]];
        let [x, y] = list.pop();
        while (!(x === sx && y === sy)) {
          pts.push([x, y]);
          const next = map.get(y * (W + 1) + x); [x, y] = next.pop();
        }
        loops.push(pts);
      }
    }
    return loops;
  });
}

// Marching squares at the ink threshold gives smooth, sub-pixel line work.
function inkOutline({ width: W, height: H, gray }) {
  const v = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 255 : gray[y * W + x]);
  const segs = new Map(); // edge-crossing id -> list of connected crossing ids
  const pos = new Map();
  const cross = (x1, y1, x2, y2) => {
    const id = x1 === x2 ? `v${x1},${y1}` : `h${x1},${y1}`;
    if (!pos.has(id)) {
      const a = v(x1, y1), b = v(x2, y2), t = (INK_LEVEL - a) / (b - a);
      pos.set(id, [x1 + (x2 - x1) * t + 0.5, y1 + (y2 - y1) * t + 0.5]);
    }
    return id;
  };
  const link = (a, b) => { (segs.get(a) || segs.set(a, []).get(a)).push(b); (segs.get(b) || segs.set(b, []).get(b)).push(a); };
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const a = v(x, y) < INK_LEVEL, b = v(x + 1, y) < INK_LEVEL, c = v(x + 1, y + 1) < INK_LEVEL, d = v(x, y + 1) < INK_LEVEL;
    const code = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0);
    if (code === 0 || code === 15) continue;
    const top = () => cross(x, y, x + 1, y), right = () => cross(x + 1, y, x + 1, y + 1);
    const bottom = () => cross(x, y + 1, x + 1, y + 1), left = () => cross(x, y, x, y + 1);
    const centerInk = (v(x, y) + v(x + 1, y) + v(x + 1, y + 1) + v(x, y + 1)) / 4 < INK_LEVEL;
    switch (code) {
      case 1: case 14: link(left(), top()); break;
      case 2: case 13: link(top(), right()); break;
      case 4: case 11: link(right(), bottom()); break;
      case 8: case 7: link(bottom(), left()); break;
      case 3: case 12: link(left(), right()); break;
      case 6: case 9: link(top(), bottom()); break;
      case 5: if (centerInk) { link(left(), bottom()); link(top(), right()); } else { link(left(), top()); link(right(), bottom()); } break;
      case 10: if (centerInk) { link(left(), top()); link(right(), bottom()); } else { link(top(), right()); link(bottom(), left()); } break;
    }
  }
  const loops = [], used = new Set();
  for (const start of segs.keys()) {
    if (used.has(start)) continue;
    const ids = [start]; used.add(start);
    let prev = null, cur = start;
    for (;;) {
      const next = segs.get(cur).find((n) => n !== prev && !used.has(n));
      if (!next) break;
      used.add(next); ids.push(next); prev = cur; cur = next;
    }
    loops.push(ids.map((id) => pos.get(id)));
  }
  return loops;
}

const POSITION = (x, y, W, H) => {
  const row = ['top', 'middle', 'bottom'][Math.min(2, Math.floor(3 * y / H))];
  const col = ['left', 'center', 'right'][Math.min(2, Math.floor(3 * x / W))];
  return row === 'middle' && col === 'center' ? 'the middle' : row === 'middle' ? `the ${col}` : col === 'center' ? `the ${row}` : `the ${row} ${col}`;
};

const [specFile, outFile, debugFile] = process.argv.slice(2);
const spec = JSON.parse(readFileSync(specFile, 'utf8'));
if (spec.gapClose) GAP_CLOSE = spec.gapClose;
const image = decodePng(readFileSync(resolve(dirname(specFile), spec.image)));
const { width: W, height: H } = image;
const { label, kept } = findRegions(image);
const outlines = regionOutlines(image, label, kept);

const names = new Map();
for (const [id, name] of Object.entries(spec.names || {})) names.set(Number(id.slice(1)), name);
for (const [x, y, name] of spec.labels || []) {
  const l = label[Math.round(y) * W + Math.round(x)];
  if (l > 0 && !names.has(l)) names.set(l, name);
  else if (l <= 0) console.warn(`label "${name}" at ${x},${y} is on a line, not in an area`);
}
const regions = [];
for (let l = 1; l <= kept; l++) {
  const loops = outlines[l].map((pts) => simplifyLoop(pts, REGION_EPS)).filter((pts) => pts.length >= 3);
  if (!loops.length) continue;
  let sx = 0, sy = 0, n = 0;
  for (let i = 0; i < W * H; i += 3) if (label[i] === l) { sx += i % W; sy += Math.floor(i / W); n++; }
  const name = names.get(l) || `Spot near ${POSITION(sx / (n || 1), sy / (n || 1), W, H)}`;
  regions.push([`r${String(l).padStart(3, '0')}`, name, loops.map((pts) => loopPath(pts, 0)).join('')]);
}
const ink = inkOutline(image).map((pts) => simplifyLoop(pts, INK_EPS)).filter((pts) => pts.length >= 3 && loopArea(pts) >= 3)
  .map((pts) => loopPath(pts, 1)).join('');
// Optional debug SVG: random fills with each region's ID at its most interior pixel.
if (debugFile) {
  const dist = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) dist[i] = label[i] > 0 ? 1e9 : 0;
  const same = (i, j) => j >= 0 && j < W * H && label[j] === label[i];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!dist[i]) continue;
    dist[i] = Math.min(dist[i], x && same(i, i - 1) ? dist[i - 1] + 1 : 1, y && same(i, i - W) ? dist[i - W] + 1 : 1); }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!dist[i]) continue;
    dist[i] = Math.min(dist[i], x < W - 1 && same(i, i + 1) ? dist[i + 1] + 1 : 1, y < H - 1 && same(i, i + W) ? dist[i + W] + 1 : 1); }
  const best = new Map();
  for (let i = 0; i < W * H; i++) if (label[i] > 0 && dist[i] > (best.get(label[i])?.[0] || 0)) best.set(label[i], [dist[i], i % W, Math.floor(i / W)]);
  const hue = (i) => `hsl(${(i * 137) % 360} 70% 75%)`;
  writeFileSync(debugFile, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>` +
    regions.map(([id, , d], i) => `<path d="${d}" fill="${hue(i)}" fill-rule="evenodd"/>`).join('') +
    `<path d="${ink}" fill="#000" fill-rule="evenodd" opacity=".55"/>` + regions.map(([id]) => { const [r, x, y] = best.get(Number(id.slice(1))) || [0, 0, 0];
      return `<text x="${x}" y="${y}" font-size="${Math.max(9, Math.min(22, r * 1.1))}" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" fill="#c00">${id.slice(1)}</text>`; }).join('') + '</svg>');
}

const meta = { id: spec.id, title: spec.title, icon: spec.icon, description: spec.description, width: W, height: H };
writeFileSync(outFile, `// Generated by scripts/trace-coloring-page.mjs from ${spec.image}. Do not edit by hand;
// region IDs are referenced by saved pages, so don't regenerate once this page is in use.
export default ${JSON.stringify(meta)};
export const regions = ${JSON.stringify(regions).replace(/\],\[/g, '],\n[')};
export const ink = ${JSON.stringify(ink)};
`);
console.log(`${spec.id}: ${W}x${H}, ${regions.length} regions (${names.size} named), ink ${(ink.length / 1024).toFixed(0)} KB`);
