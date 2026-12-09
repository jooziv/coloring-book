import { PAGES, PALETTE, pageById, pageSize } from './art/pages.js';
import { createArt, updateArt } from './art/art.js';
import { trackPinch, pinchedRecently } from './pinch.js';

const $ = (selector) => document.querySelector(selector);
const storagePrefix = 'coloring-book:v1:';
const memory = new Map();
let current = null;
let colors = {};
let selected = PALETTE[0][1];
let undo = [];
let redo = [];
let zoom = 1;
let saved = true;
let toastTimer;

function readColors(page) {
  try {
    const raw = localStorage.getItem(storagePrefix + page.id);
    if (!raw) return memory.get(page.id) || {};
    const record = JSON.parse(raw);
    if (!record || record.version !== 1 || !record.colors || typeof record.colors !== 'object') throw new Error('Invalid saved page');
    return Object.fromEntries(page.regions
      .filter((region) => /^#[0-9a-f]{6}$/i.test(record.colors[region.id] || ''))
      .map((region) => [region.id, record.colors[region.id]]));
  } catch {
    return memory.get(page.id) || {};
  }
}

function save() {
  memory.set(current.id, { ...colors });
  try {
    localStorage.setItem(storagePrefix + current.id, JSON.stringify({ version: 1, colors }));
    saved = true;
  } catch {
    if (saved) toast('This browser could not save your colors. Save a picture before leaving.');
    saved = false;
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function renderGallery() {
  $('#pages').replaceChildren(...PAGES.map((page) => {
    const record = readColors(page);
    const count = Object.keys(record).length;
    const card = element('a', 'page-card');
    card.href = '#/sheet/' + page.id;
    card.setAttribute('aria-label', page.title + (count ? ', continue coloring' : ', start coloring'));
    const art = element('div', 'page-art');
    art.append(createArt(page.id, record, { preview: !count }));
    art.setAttribute('aria-hidden', 'true');
    const copy = element('div', 'card-copy');
    const label = element('div');
    label.append(element('div', 'card-title', page.title), element('div', 'card-status', count ? 'Continue · ' + count + ' colored' : 'Start coloring'));
    const arrow = element('span', 'card-arrow', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    copy.append(label, arrow);
    card.append(art, copy);
    return card;
  }));
}

function colorName(color) {
  return color === null ? 'Eraser' : PALETTE.find((item) => item[1] === color)?.[0] || 'Custom color';
}

function chooseColor(color) {
  selected = color;
  for (const swatch of document.querySelectorAll('.swatch')) swatch.setAttribute('aria-pressed', String(swatch.dataset.color === color));
  $('#eraser').setAttribute('aria-pressed', String(color === null));
  $('#color-label').textContent = colorName(color);
}

function paint() {
  updateArt($('#paper svg'), current.id, colors);
  for (const region of current.regions) {
    const target = $('#paper svg').querySelector('[data-region="' + region.id + '"]');
    target.setAttribute('aria-label', region.label + ', ' + (colors[region.id] ? colorName(colors[region.id]) : 'uncolored'));
  }
  $('#undo').disabled = !undo.length;
  $('#redo').disabled = !redo.length;
  $('#save-status').textContent = saved ? 'Saved on this device · ' + Object.keys(colors).length + '/' + current.regions.length + ' colored' : 'Not saved · please save a picture';
}

function apply(id, color) {
  if (color) colors[id] = color;
  else delete colors[id];
  save();
  paint();
}

function fill(id) {
  if (pinchedRecently()) return;
  const before = colors[id] || null;
  if (before === selected) return;
  undo.push({ id, before, after: selected });
  if (undo.length > 100) undo.shift();
  redo = [];
  apply(id, selected);
}

function fitPaper() {
  if (!current) return;
  const stage = $('#stage');
  const size = pageSize(current);
  const width = Math.max(80, Math.min(stage.clientWidth - 32, (stage.clientHeight - 32) * size.width / size.height, 1000));
  $('#paper').style.width = width * zoom + 'px';
  $('#zoom-fit').textContent = zoom === 1 ? 'Fit' : Math.round(zoom * 100) + '%';
  $('#zoom-in').disabled = zoom >= 5;
  $('#zoom-out').disabled = zoom <= 1;
}

function zoomAround(value, x, y) {
  const stage = $('#stage');
  const before = $('#paper').getBoundingClientRect();
  const fx = (x - before.left) / before.width;
  const fy = (y - before.top) / before.height;
  zoom = Math.max(1, Math.min(5, value));
  fitPaper();
  const after = $('#paper').getBoundingClientRect();
  stage.scrollLeft += after.left + fx * after.width - x;
  stage.scrollTop += after.top + fy * after.height - y;
}

function changeZoom(value) {
  const bounds = $('#stage').getBoundingClientRect();
  zoomAround(value, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
}

function route() {
  const id = location.hash.startsWith('#/sheet/') ? location.hash.slice(8) : null;
  const page = pageById(id);
  $('#fresh-dialog').close();
  if (!page) {
    current = null;
    $('#editor').hidden = true;
    $('#gallery').hidden = false;
    document.title = 'Coloring Book';
    renderGallery();
    return;
  }
  current = page;
  colors = readColors(page);
  undo = [];
  redo = [];
  zoom = 1;
  saved = true;
  $('#gallery').hidden = true;
  $('#editor').hidden = false;
  $('#sheet-title').textContent = page.title;
  document.title = page.title + ' · Coloring Book';
  $('#paper').replaceChildren(createArt(page.id, colors, { onRegion: fill }));
  $('#stage').scrollTo(0, 0);
  chooseColor(selected);
  paint();
  requestAnimationFrame(fitPaper);
}

function toast(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 5000);
}

async function downloadPicture() {
  if (!current) return;
  const page = current;
  const snapshot = { ...colors };
  const button = $('#download');
  button.disabled = true;
  let source;
  let file;
  try {
    const svg = createArt(page.id, snapshot);
    const size = pageSize(page);
    const scale = 2000 / Math.max(size.width, size.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(size.width * scale);
    canvas.height = Math.round(size.height * scale);
    svg.setAttribute('width', canvas.width);
    svg.setAttribute('height', canvas.height);
    source = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
    const image = new Image();
    image.src = source;
    await image.decode();
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not create picture');
    file = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = file;
    link.download = page.id + '.png';
    document.body.append(link);
    link.click();
    link.remove();
    toast('Your picture is ready.');
  } catch {
    toast('Could not save the picture. Please try again.');
  } finally {
    if (source) URL.revokeObjectURL(source);
    if (file) setTimeout(() => URL.revokeObjectURL(file), 60000);
    button.disabled = false;
  }
}

$('#palette').replaceChildren(...PALETTE.map(([name, color]) => {
  const button = element('button', 'swatch');
  button.type = 'button';
  button.dataset.color = color;
  button.style.setProperty('--swatch', color);
  button.setAttribute('aria-label', name);
  button.title = name;
  button.onclick = () => chooseColor(color);
  return button;
}));
$('#custom').oninput = (event) => chooseColor(event.target.value);
$('#eraser').onclick = () => chooseColor(null);
$('#undo').onclick = () => {
  const action = undo.pop();
  if (!action) return;
  redo.push(action);
  apply(action.id, action.before);
};
$('#redo').onclick = () => {
  const action = redo.pop();
  if (!action) return;
  undo.push(action);
  apply(action.id, action.after);
};
$('#zoom-in').onclick = () => changeZoom(zoom + .5);
$('#zoom-out').onclick = () => changeZoom(zoom - .5);
$('#zoom-fit').onclick = () => changeZoom(1);
$('#download').onclick = downloadPicture;
$('#fresh').onclick = () => $('#fresh-dialog').showModal();
$('#fresh-dialog').addEventListener('close', () => {
  if ($('#fresh-dialog').returnValue !== 'clear' || !current) return;
  colors = {};
  undo = [];
  redo = [];
  save();
  paint();
  $('#fresh-dialog').returnValue = '';
});

let pinchZoom = 1;
let pinchX = .5;
let pinchY = .5;
trackPinch($('#stage'), {
  onStart({ midX, midY }) {
    const bounds = $('#paper').getBoundingClientRect();
    pinchZoom = zoom;
    pinchX = (midX - bounds.left) / bounds.width;
    pinchY = (midY - bounds.top) / bounds.height;
  },
  onMove({ midX, midY, scale }) {
    zoom = Math.max(1, Math.min(5, pinchZoom * scale));
    fitPaper();
    const bounds = $('#paper').getBoundingClientRect();
    $('#stage').scrollLeft += bounds.left + pinchX * bounds.width - midX;
    $('#stage').scrollTop += bounds.top + pinchY * bounds.height - midY;
  },
});
window.addEventListener('hashchange', route);
window.addEventListener('resize', fitPaper);
window.addEventListener('storage', (event) => {
  if (event.key !== null && !event.key.startsWith(storagePrefix)) return;
  if (event.key === null) memory.clear();
  else memory.delete(event.key.slice(storagePrefix.length));
  if (!current) return renderGallery();
  if (event.key !== null && event.key !== storagePrefix + current.id) return;
  colors = readColors(current);
  undo = [];
  redo = [];
  saved = true;
  paint();
});
route();
