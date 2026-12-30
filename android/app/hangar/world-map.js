/* The map of the logbook: the world, and its regions that light up one by one. Drawn on a canvas; one finger moves it, two zoom. */
import { state } from './state.js';

const DATA = 'https://raw.githubusercontent.com/nicolas-dev-toolbox/zenith/sky/shapes/',
  SEA = '#0c1f3d',
  LAND = '#27456e',
  BORDER = '#0c1f3d',
  VISITED = '#35598a',
  FOUND = ['#ff8a3c', '#ffcf6b'],
  RAD = Math.PI / 180,
  /* Miller projection, in degrees: the poles stay reasonable. */
  flat = (lat) => (1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))) / RAD,
  NORTH = flat(84),
  SOUTH = flat(-57),
  WORLD_VIEW = { k: 0, x: 0, y: -(NORTH + SOUTH) / 2 };

/* ── data ── */
let loadingWorld = null;
function world() {
  loadingWorld =
    loadingWorld ||
    new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = 'world-map.js';
      s.onload = () =>
        ok(
          WORLD.map(([code, count, rings]) => ({
            code,
            count,
            path: pathOf(rings, 10),
            frame: frameOf({ rings, units: 10 }),
          })),
        );
      s.onerror = ko;
      document.head.appendChild(s);
    });
  return loadingWorld;
}

const countries = {};
/* Regions of a country: {code: {name, rings, units}}; asked once, again later if the network was missing. */
export function regionsOf(country) {
  const key = country || 'XX';
  if (!countries[key])
    countries[key] = ZENITH.json(DATA + key + '.json')
      .then((found) => {
        const regions = {};
        Object.keys(found).forEach((i) => {
          const [units, names, rings] = found[i];
          regions[i] = { units, rings, name: names[LG] || names.en };
        });
        return regions;
      })
      .catch(() => {
        delete countries[key];
        return null;
      });
  return countries[key];
}

/* ── shapes ── */
function pathOf(rings, units) {
  const path = new Path2D();
  rings.forEach((ring) => {
    for (let i = 0; i < ring.length; i += 2) path[i ? 'lineTo' : 'moveTo'](ring[i] / units, -flat(ring[i + 1] / units));
    path.closePath();
  });
  return path;
}
/* Frame of the largest ring: small islands far away do not widen it. */
function frameOf({ rings, units }) {
  const xs = [],
    ys = [];
  for (let i = 0; i < rings[0].length; i += 2) {
    xs.push(rings[0][i] / units);
    ys.push(-flat(rings[0][i + 1] / units));
  }
  return { west: Math.min(...xs), east: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

/* ── the map itself: m = {canvas, ctx, width, height, lands, detailed, found, view, picked…} ── */
const alive = (m) => m.canvas.isConnected && m.token === state.drawToken,
  /* Smallest scale: the whole world, from edge to edge. */
  least = (m) => m.width / 360,
  clamp = (v, low, high) => (low > high ? (low + high) / 2 : Math.max(low, Math.min(high, v)));

function hold(m, v) {
  const k = clamp(v.k, least(m), least(m) * 200),
    halfW = m.width / 2 / k,
    halfH = m.height / 2 / k;
  return { k, x: clamp(v.x, -180 + halfW, 180 - halfW), y: clamp(v.y, -NORTH + halfH, -SOUTH - halfH) };
}

function draw(m) {
  const { ctx, view } = m;
  if (!alive(m) || !view) return;
  ctx.setTransform(m.ratio, 0, 0, m.ratio, 0, 0);
  ctx.fillStyle = SEA;
  ctx.fillRect(0, 0, m.width, m.height);
  ctx.translate(m.width / 2, m.height / 2);
  ctx.scale(view.k, view.k);
  ctx.translate(-view.x, -view.y);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.7 / view.k;
  ctx.strokeStyle = BORDER;
  ctx.fillStyle = LAND;
  m.lands.forEach((land) => {
    if (m.detailed[land.code]) return;
    ctx.fill(land.path);
    ctx.stroke(land.path);
  });
  const regions = Object.values(m.detailed).flat();
  regions.forEach((r) => paint(m, r));
  regions.filter((r) => m.found[r.i]).forEach((r) => mark(m, r));
}

function paint(m, region) {
  const { ctx } = m;
  if (m.found[region.i]) {
    const f = region.frame,
      g = ctx.createLinearGradient(f.west, f.top, f.east, f.bottom);
    FOUND.forEach((c, i) => g.addColorStop(i, c));
    ctx.fillStyle = g;
  } else ctx.fillStyle = VISITED;
  ctx.fill(region.path);
  ctx.stroke(region.path);
  if (region.i !== m.picked) return;
  ctx.save();
  ctx.lineWidth = 2.5 / m.view.k;
  ctx.strokeStyle = '#fff';
  ctx.stroke(region.path);
  ctx.restore();
}

/* A region found is a speck on the world: a mark shows it until it is large enough. */
function mark(m, { frame }) {
  const { ctx } = m,
    k = m.view.k;
  if (Math.max(frame.east - frame.west, frame.bottom - frame.top) * k > 16) return;
  ctx.beginPath();
  ctx.arc((frame.west + frame.east) / 2, (frame.top + frame.bottom) / 2, 5 / k, 0, 7);
  ctx.fillStyle = FOUND[1];
  ctx.fill();
  ctx.save();
  ctx.lineWidth = 2 / k;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.restore();
}

function measure(m) {
  const r = m.canvas.getBoundingClientRect();
  m.width = r.width;
  m.height = r.height;
  m.canvas.width = Math.round(r.width * m.ratio);
  m.canvas.height = Math.round(r.height * m.ratio);
  m.view = hold(m, m.view || WORLD_VIEW);
}

function glide(m, goal) {
  if (!m.view) return;
  const from = m.view,
    to = hold(m, goal),
    start = performance.now(),
    mine = ++m.moving,
    time = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 700;
  (function step(now) {
    if (mine !== m.moving || !alive(m)) return;
    const t = clamp((now - start) / time, 0, 1),
      e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2,
      k = from.k * (to.k / from.k) ** e,
      /* The centre follows the zoom, otherwise it rushes across the map. */
      w = Math.abs(to.k / from.k - 1) < 0.01 ? e : (1 / from.k - 1 / k) / (1 / from.k - 1 / to.k);
    m.view = hold(m, { k, x: from.x + (to.x - from.x) * w, y: from.y + (to.y - from.y) * w });
    draw(m);
    if (t < 1) requestAnimationFrame(step);
    else explore(m);
  })(start);
}

function lookAt(m, f, margin) {
  glide(m, {
    k: Math.min(m.width / ((f.east - f.west) * margin), m.height / ((f.bottom - f.top) * margin)),
    x: (f.west + f.east) / 2,
    y: (f.top + f.bottom) / 2,
  });
}

function pickAt(m, clientX, clientY, onPick) {
  const r = m.canvas.getBoundingClientRect(),
    x = (clientX - r.left - m.width / 2) / m.view.k + m.view.x,
    y = (clientY - r.top - m.height / 2) / m.view.k + m.view.y,
    hit = Object.values(m.detailed)
      .flat()
      .find((q) => m.ctx.isPointInPath(q.path, ...transformed(m, x, y)));
  m.picked = hit ? hit.i : '';
  if (hit) {
    draw(m);
    return onPick({ name: hit.name, place: m.found[hit.i] || null });
  }
  /* A country still in one piece: go there, its regions appear on arrival. */
  const land = m.lands.find((l) => m.ctx.isPointInPath(l.path, ...transformed(m, x, y)));
  onPick(land && land.count ? { country: land.code } : null);
  if (land && land.count) lookAt(m, land.frame, 1.12);
  else draw(m);
}

/* Regions of a country, drawn from now on. */
async function detail(m, country) {
  if (m.detailed[country]) return;
  const regions = await regionsOf(country);
  if (!regions || m.detailed[country]) return;
  m.detailed[country] = Object.keys(regions).map((i) => ({
    i,
    name: regions[i].name,
    path: pathOf(regions[i].rings, regions[i].units),
    frame: frameOf(regions[i]),
  }));
  draw(m);
}

/* Close enough, the countries in view show their regions: ten at a time at most, the largest on screen first. */
function explore(m) {
  const { k, x, y } = m.view,
    halfW = m.width / 2 / k,
    halfH = m.height / 2 / k,
    onScreen = (f) =>
      Math.max(0, Math.min(f.east, x + halfW) - Math.max(f.west, x - halfW)) *
      Math.max(0, Math.min(f.bottom, y + halfH) - Math.max(f.top, y - halfH)) *
      k *
      k;
  if (k < least(m) * 3) return;
  m.lands
    .filter((l) => l.count > 1 && !m.detailed[l.code])
    .map((l) => ({ code: l.code, area: onScreen(l.frame) }))
    .filter((l) => l.area > (m.width * m.height) / 250)
    .sort((a, b) => b.area - a.area)
    .slice(0, 10)
    .forEach((l) => detail(m, l.code));
}
/* isPointInPath wants the pixels of the canvas, under the current transform. */
function transformed(m, x, y) {
  const t = m.ctx.getTransform();
  return [x * t.a + t.e, y * t.d + t.f];
}

/* One finger moves the map, two zoom, a tap names the region. */
function listen(m, onPick) {
  const fingers = new Map(),
    middle = (L, i) => L.reduce((s, p) => s + p[i], 0) / L.length,
    spread = (L) => (L.length > 1 ? Math.hypot(L[0][0] - L[1][0], L[0][1] - L[1][1]) || 1 : 1);
  let travelled = 0;
  m.canvas.addEventListener('pointerdown', (e) => {
    m.canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 1) travelled = 0;
    m.moving++;
  });
  m.canvas.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId) || !m.view) return;
    const before = [...fingers.values()];
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const after = [...fingers.values()],
      dx = middle(after, 0) - middle(before, 0),
      dy = middle(after, 1) - middle(before, 1),
      r = m.canvas.getBoundingClientRect(),
      cx = middle(after, 0) - r.left - m.width / 2,
      cy = middle(after, 1) - r.top - m.height / 2,
      k = hold(m, { ...m.view, k: (m.view.k * spread(after)) / spread(before) }).k;
    travelled += Math.hypot(dx, dy) + Math.abs(spread(after) - spread(before));
    /* What is under the fingers stays under the fingers. */
    m.view = hold(m, { k, x: m.view.x + (cx - dx) / m.view.k - cx / k, y: m.view.y + (cy - dy) / m.view.k - cy / k });
    draw(m);
  });
  const lift = (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size) return;
    if (e.type === 'pointerup' && travelled < 8 && m.view) pickAt(m, e.clientX, e.clientY, onPick);
    else if (m.view) explore(m);
  };
  m.canvas.addEventListener('pointerup', lift);
  m.canvas.addEventListener('pointercancel', lift);
}

/* The mainland of a country: its regions far from the ones found (overseas) are left out of the frame. */
function mainland(m, code) {
  const L = m.detailed[code || 'XX'] || [],
    mine = L.filter((r) => m.found[r.i]).map((r) => r.frame),
    near = L.map((r) => r.frame).filter((f) =>
      mine.some((q) => Math.abs(q.west - f.west) < 14 && Math.abs(q.top - f.top) < 10),
    );
  return (
    near.length && {
      west: Math.min(...near.map((f) => f.west)),
      east: Math.max(...near.map((f) => f.east)),
      top: Math.min(...near.map((f) => f.top)),
      bottom: Math.max(...near.map((f) => f.bottom)),
    }
  );
}

async function fill(m, places) {
  m.lands = await world();
  measure(m);
  draw(m);
  await Promise.all([...new Set(places.map((p) => p.c || 'XX'))].map((country) => detail(m, country)));
}

export function worldMap(canvas, places, onPick) {
  const m = {
    canvas,
    ctx: canvas.getContext('2d'),
    ratio: Math.min(3, devicePixelRatio || 1),
    token: state.drawToken,
    found: Object.fromEntries(places.map((p) => [p.i, p])),
    detailed: {},
    lands: [],
    view: null,
    moving: 0,
    picked: '',
  };
  listen(m, onPick);
  return {
    ready: fill(m, places).catch(() => {}),
    everything() {
      m.picked = '';
      glide(m, WORLD_VIEW);
    },
    country(code) {
      m.picked = '';
      const frame = mainland(m, code);
      if (frame) lookAt(m, frame, 1.12);
    },
    region(place) {
      const r = (m.detailed[place.c || 'XX'] || []).find((q) => q.i === place.i);
      if (!r) return;
      m.picked = r.i;
      lookAt(m, r.frame, 3);
    },
    totals: () => m.lands.reduce((o, l) => ((o[l.code] = Math.max(o[l.code] || 0, l.count)), o), {}),
  };
}
