/* Distances in words. */
import { formatNumber } from './base.js';
import { nowPos } from './position.js';
import { state } from './state.js';

/* Collection: everything that passes over, app open or closed (reading of the background watch). */
/* Distance on the ground between its path and the user, ignoring altitude. t = seconds until the closest point (negative: already passed). */
export function gapTo(p) {
  var q = nowPos(p),
    n = (q.lat - state.position.lat) * 111.2,
    e = (q.lon - state.position.lon) * 111.32 * Math.cos(state.position.lat / 57.2958),
    a = p.track / 57.2958,
    v = (p.gs * 1.852) / 3600,
    ve = v * Math.sin(a),
    vn = v * Math.cos(a),
    t = v ? -(e * ve + n * vn) / (v * v) : 0;
  return { t: t, d: t > 0 ? Math.hypot(e + ve * t, n + vn * t) : Math.hypot(e, n) };
}

/* Distance on the ground between its path and you: "850 m to your side". Never a word that reads as a height. */
export function sideText(d) {
  return d < 0.15 ? 'right above you' : metresText(d) + ' from you';
}

export function SideText(d) {
  var s = sideText(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function metresText(km) {
  var m = km * 1000;
  return formatNumber(m < 1000 ? Math.round(m / 10) * 10 : Math.round(m / 50) * 50) + '\u00a0m';
}

/* Shortest distance on the ground between two readings, in a straight line. */
export function nearestDistance(p) {
  var q = nowPos(p),
    n = (q.lat - state.position.lat) * 111.2,
    e = (q.lon - state.position.lon) * 111.32 * Math.cos(state.position.lat / 57.2958),
    a = p.track / 57.2958,
    v = (p.gs * 1.852) / 3600,
    ve = v * Math.sin(a),
    vn = v * Math.cos(a),
    t = v ? Math.max(-6, Math.min(6, -(e * ve + n * vn) / (v * v))) : 0;
  return Math.hypot(e + ve * t, n + vn * t);
}
