// Two-finger pinch/pan tracking on top of touch events (pointer events get cancelled when the browser
// takes over a pan). Callers turn the callbacks into zoom + scroll. See docs/frontend.md ("Zoom").
let pinching = false, lastPinch = 0;

/** True while two fingers are down and for 400ms after, so a stray click on lift-off can be ignored. */
const pinchedRecently = () => pinching || Date.now() - lastPinch < 400;

function trackPinch(el, { onStart, onMove, onEnd } = {}) {
  let startDist = 0, frame = 0, latest = null;
  const measure = (touches) => {
    const [a, b] = [touches[0], touches[1]];
    return { midX: (a.clientX + b.clientX) / 2, midY: (a.clientY + b.clientY) / 2, dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
  };
  const flush = () => { frame = 0; if (latest && pinching) { const m = latest; latest = null; onMove?.(m); } };
  const finish = () => {
    if (!pinching) return;
    pinching = false; lastPinch = Date.now(); latest = null;
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    onEnd?.();
  };
  const start = (e) => {
    if (e.touches.length !== 2) return;
    const m = measure(e.touches);
    if (m.dist < 1) return;
    pinching = true; startDist = m.dist;
    onStart?.({ midX: m.midX, midY: m.midY, dist: m.dist });
  };
  const move = (e) => {
    if (!pinching || e.touches.length !== 2) return;
    e.preventDefault();
    const m = measure(e.touches);
    latest = { midX: m.midX, midY: m.midY, scale: m.dist / startDist };
    if (!frame) frame = requestAnimationFrame(flush);
  };
  const end = (e) => { if (e.touches.length < 2) finish(); };
  el.addEventListener('touchstart', start, { passive: true });
  el.addEventListener('touchmove', move, { passive: false });
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);
  return function dispose() {
    el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move);
    el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end);
    finish();
  };
}

export { trackPinch, pinchedRecently };
