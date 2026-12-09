import { pageById, pageSize, PALETTE } from './pages.js';
const NS = 'http://www.w3.org/2000/svg';
const node = (tag, attrs = {}) => {
  const element = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
  return element;
};
export function createArt(templateId, colors = {}, { onRegion, preview = false } = {}) {
  const page = pageById(templateId);
  if (!page) return node('svg', { viewBox: '0 0 1000 800' });
  const { width, height } = pageSize(page);
  const svg = node('svg', { xmlns: NS, viewBox: `0 0 ${width} ${height}`, role: onRegion ? 'group' : 'img', 'aria-label': page.title });
  svg.append(node('rect', { width, height, fill: '#ffffff' }));
  // Traced pages draw their outlines as one ink layer; regions only need fills.
  const outline = page.ink ? { stroke: 'none', 'fill-rule': 'evenodd' }
    : { stroke: '#263344', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  page.regions.forEach((region, i) => {
    const fill = colors[region.id] || (preview ? PALETTE[(i * 7 + 6) % PALETTE.length][1] : '#ffffff');
    const element = node(region.tag, { ...region.attrs, 'data-region': region.id,
      fill, ...outline,
      ...(onRegion ? { tabindex: 0, role: 'button', 'aria-label': region.label, class: 'coloring-region' } : {}),
    });
    const title = node('title'); title.textContent = region.label; element.append(title);
    if (onRegion) {
      element.addEventListener('click', (event) => { event.stopPropagation(); onRegion(region.id); });
      element.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onRegion(region.id); }
      });
    }
    svg.append(element);
  });
  const details = node('g', { fill: 'none', stroke: '#263344', 'stroke-width': 5,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none', 'aria-hidden': 'true' });
  page.details.forEach((detail) => details.append(node(detail.tag, detail.attrs)));
  svg.append(details);
  if (page.ink) svg.append(node('path', { d: page.ink, fill: '#263344', 'fill-rule': 'evenodd', 'pointer-events': 'none', 'aria-hidden': 'true' }));
  return svg;
}
export function updateArt(svg, templateId, colors) {
  const page = pageById(templateId);
  for (const region of page?.regions || []) {
    const element = svg.querySelector(`[data-region="${region.id}"]`);
    element?.setAttribute('fill', colors[region.id] || '#ffffff');
  }
}
