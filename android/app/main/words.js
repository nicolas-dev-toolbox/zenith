/* Times and directions in words. */
import { reach } from './config.js';
import { homePosition, lost, nowPos } from './position.js';
import { state } from './state.js';

export function withArticle(a) {
  var d = Sky.dir(a);
  return (/^[eo]/.test(d) ? 'the ¦before a vowel' : 'the ¦masculine') + d;
}

export function clockTime(t) {
  return new Date(t).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
}

export function dayAndTime(t) {
  var d = new Date(t),
    n = new Date(),
    k = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(n).setHours(0, 0, 0, 0)) / 864e5);
  return (
    (k <= 0
      ? d.getHours() >= 18
        ? 'tonight'
        : 'today'
      : k === 1
        ? 'tomorrow'
        : d.toLocaleDateString(LOC, { weekday: 'long' })) +
    ' at ' +
    clockTime(t)
  );
}

/* Circle: only what passes inside is shown and counted */
export function inside(p) {
  return p.lk && p.lk.d <= reach(p.alt) + (p.id === state.selectedId ? 0.4 : 0);
}

/* Next closest pass inside the circle, in seconds. */
export function nextPass() {
  var best = null,
    h = homePosition();
  Object.values(state.planes).forEach(function (plane) {
    if (!plane.seen || plane.gs < 30 || lost(plane)) return;
    var q = nowPos(plane),
      e = Sky.en(h, q.lat, q.lon),
      v = (plane.gs * 1.852) / 3600,
      vx = v * Math.sin(plane.track / 57.2958),
      vy = v * Math.cos(plane.track / 57.2958),
      A = vx * vx + vy * vy,
      B = e[0] * vx + e[1] * vy,
      R0 = reach(plane.alt),
      C = e[0] * e[0] + e[1] * e[1] - R0 * R0,
      D = B * B - A * C;
    if (C <= 0 || D < 0 || B >= 0) return;
    var t = (-B - Math.sqrt(D)) / A;
    if (t < 300 && (best == null || t < best)) {
      best = t;
      nextPass.p = plane;
      nextPass.az = Sky.norm(Math.atan2(e[0] + vx * t, e[1] + vy * t) * 57.2958);
    }
  });
  nextPass.t = best == null ? 0 : Date.now() + best * 1e3;
  return best;
}

export function dayName() {
  if (Date.now() - state.dayFigures.t < 4e3) return state.dayFigures;
  var d = new Date();
  d.setHours(0, 0, 0, 0);
  var count = 0,
    newOnes = 0;
  ['v', 's'].forEach(function (k) {
    var L = Col.all(k);
    Object.keys(L).forEach(function (i) {
      if (L[i].l >= +d) count++;
    });
  });
  ['t', 's'].forEach(function (k) {
    var L = Col.all(k);
    Object.keys(L).forEach(function (i) {
      if (L[i].f >= +d) newOnes++;
    });
  });
  state.dayFigures = {
    t: Date.now(),
    n: count,
    w: newOnes,
    m: Game.missions().filter(function (m) {
      return m.ok;
    }).length,
  };
  return state.dayFigures;
}

export function timeAgo(t) {
  var m = Math.round((Date.now() - t) / 6e4);
  return m < 1
    ? 'just now'
    : m < 60
      ? PHR('{0} min ago', m)
      : m < 1440
        ? PHR('{0} h ago', Math.round(m / 60))
        : PHR('on {0}', new Date(t).toLocaleDateString(LOC, { day: 'numeric', month: 'long' }));
}
