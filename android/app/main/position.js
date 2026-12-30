/* Current position, and position of an aircraft now. */
import { crowded } from './services.js';
import { state } from './state.js';

export function homePosition() {
  return state.position;
}

export function observer() {
  return state.position;
}

/* How long a position is carried forward without news (seconds). */
function longest(p) {
  return p.sonde ? 330 : crowded() ? 120 : 45;
}

/* No news for too long: it stands still on the map, so nothing is counted down from it. */
export function lost(p) {
  return (Date.now() - p.t) / 1000 > longest(p);
}

export function nowPos(p) {
  var dt = Math.min(longest(p), (Date.now() - p.t) / 1000),
    q = Sky.move(p.lat, p.lon, p.gs, p.track, dt);
  var c = p.fix ? Math.exp(-(Date.now() - p.fix[2]) / 900) : 0;
  return {
    lat: q[0] + (c > 0.01 ? p.fix[0] * c : 0),
    lon: q[1] + (c > 0.01 ? p.fix[1] * c : 0),
    alt: p.alt + p.vs * dt,
  };
}

/* ── aircraft ── */
/* Speed (knots) and heading worked out from successive positions when the service does not give them. */
export function measurePass(p) {
  var T = p.tr,
    b = T[T.length - 1],
    i = T.length - 2;
  while (i > 0 && b[3] - T[i][3] < 12e3) i--;
  var a = T[i];
  if (!a || b[3] - a[3] < 5e3 || b[3] - a[3] > 18e4) return null;
  var n = (b[0] - a[0]) * 110.57,
    e = (b[1] - a[1]) * 111.32 * Math.cos(b[0] / 57.2958),
    v = ((Math.hypot(n, e) / (b[3] - a[3])) * 36e5) / 1.852;
  return v > 900 ? null : { v: v, c: Sky.norm(Math.atan2(e, n) * 57.2958) };
}
