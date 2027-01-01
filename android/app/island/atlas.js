/* The map of the world under the flights and the routes: one finger moves it, two zoom, and the buttons do both. */
import { $ } from './base.js';
import { svg } from './icons.js';
import { now } from './now.js';

const RAD = Math.PI / 180,
  SCALE = 5,
  WIDE = 1.3,
  /* Miller projection: the far north stays reasonable. */
  flat = (la) => (1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * Math.max(-75, Math.min(84, la)) * RAD))) / RAD;
export const mapPoint = (la, lo) => [lo * SCALE, -flat(la) * SCALE];
/** The curve of a trip, always bent towards the north, like the real ones from here. */
export const bend = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 8 - Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.13];

let land = '';
/* The countries of the logbook serve here too: read once, when a map is first opened. */
function world() {
  if (land || world.asked) return land;
  world.asked = 1;
  const s = document.createElement('script');
  s.src = 'world-map.js';
  s.onload = () => {
    land = WORLD.map(
      ([, , rings]) =>
        '<path d="' +
        rings
          .map((r) => {
            let d = '';
            for (let i = 0; i < r.length; i += 2)
              d +=
                (i ? 'L' : 'M') +
                mapPoint(r[i + 1] / 10, r[i] / 10)
                  .map((n) => n.toFixed(1))
                  .join(' ');
            return d + 'Z';
          })
          .join('') +
        '"/>',
    ).join('');
    if (now.sheet === 'routes' || now.sheet === 'flights') now.redraw();
  };
  s.onerror = () => (world.asked = 0);
  document.head.appendChild(s);
  return '';
}

/* What each map shows: kept while the page is drawn again, forgotten when it is about something else. */
const views = {};
/** around: points that must be seen at first; of: what the map is about. */
export function atlas(name, of, around, drawing) {
  let v = views[name];
  if (v?.of !== of) {
    const x = around.map((p) => p[0]),
      y = around.map((p) => p[1]),
      w = Math.max(Math.max(...x) - Math.min(...x), (Math.max(...y) - Math.min(...y)) * WIDE, 70) * 1.45;
    v = views[name] = {
      of,
      x: (Math.max(...x) + Math.min(...x)) / 2,
      y: (Math.max(...y) + Math.min(...y)) / 2,
      w,
    };
    v.first = { ...v };
  }
  setTimeout(() => settle(name));
  return `<div class="map fo" data-atlas="${name}"><svg viewBox="${frame(v)}" preserveAspectRatio="xMidYMid slice"><g class="wd">${world()}</g>${drawing}</svg><div class="zm"><button data-zm="1.6" aria-label="Closer">${svg('add')}</button><button data-zm="0.625" aria-label="Further">${svg('remove')}</button><button data-zm="0" aria-label="Show the whole trip">${svg('above')}</button></div></div>`;
}
const frame = (v) => [v.x - v.w / 2, v.y - v.w / WIDE / 2, v.w, v.w / WIDE].map((n) => n.toFixed(2)).join(' ');
export const scaleOf = (name) => (views[name]?.w || 340) / 340;
/* Names and dots keep their size whatever the zoom; two names never cover each other. */
function settle(name) {
  const box = $('sheet').querySelector(`[data-atlas=${name}]`),
    v = views[name];
  if (!box) return;
  v.w = Math.max(25, Math.min(2100, v.w));
  v.x = Math.max(-900, Math.min(900, v.x));
  v.y = Math.max(-640, Math.min(520, v.y));
  const s = v.w / 340,
    map = box.querySelector('svg'),
    taken = [];
  map.setAttribute('viewBox', frame(v));
  map.style.setProperty('--s', s);
  for (const t of [...map.querySelectorAll('text.hi'), ...map.querySelectorAll('text:not(.hi)')]) {
    const w = t.textContent.length * 3.9 * s,
      x = +t.getAttribute('x'),
      y = +t.getAttribute('y'),
      free = t.matches('.hi') || !taken.some((q) => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < 15 * s);
    t.style.display = free ? '' : 'none';
    if (free) taken.push([x, y, w]);
  }
  now.mapMoved?.();
}
const fingers = new Map();
let held = '',
  travel = 0,
  span = 0;
const two = () => {
  const [a, b] = [...fingers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};
$('sheet').addEventListener('pointerdown', (e) => {
  const box = e.target.closest('[data-atlas]');
  if (!box || e.target.closest('.zm')) return;
  if (!fingers.size) travel = 0;
  held = box.dataset.atlas;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size > 1) span = two();
});
addEventListener('pointermove', (e) => {
  const o = fingers.get(e.pointerId),
    box = o && $('sheet').querySelector(`[data-atlas=${held}]`);
  if (!box) return;
  const v = views[held],
    unit = v.w / Math.max(box.clientWidth, box.clientHeight * WIDE),
    dx = e.clientX - o.x,
    dy = e.clientY - o.y;
  travel += Math.abs(dx) + Math.abs(dy);
  o.x = e.clientX;
  o.y = e.clientY;
  if (travel < 8) return;
  v.x -= (dx * unit) / fingers.size;
  v.y -= (dy * unit) / fingers.size;
  if (fingers.size > 1) {
    const d = two();
    v.w *= span / Math.max(20, d);
    span = d;
  }
  settle(held);
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => fingers.delete(e.pointerId));
/* A map that was moved has not been tapped. */
$('sheet').addEventListener(
  'click',
  (e) => {
    const z = e.target.closest('[data-zm]'),
      box = e.target.closest('[data-atlas]');
    if (!box) return;
    const v = views[box.dataset.atlas];
    if (z) {
      if (+z.dataset.zm) v.w /= +z.dataset.zm;
      else Object.assign(v, v.first);
      settle(box.dataset.atlas);
    }
    if (z || travel > 8) e.stopImmediatePropagation();
  },
  true,
);
