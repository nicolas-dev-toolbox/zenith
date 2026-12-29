/* Everything in the circle, sorted, and the chosen one. */
import { homePosition, nowPos } from './position.js';
import { state } from './state.js';
import { inside } from './words.js';

export function allTargets() {
  var h = homePosition();
  return h
    ? Object.values(state.planes)
        .map(function (p) {
          var q = nowPos(p);
          p.lk = Sky.look(h, q.lat, q.lon, q.alt);
          return p;
        })
        .sort(function (a, b) {
          return a.lk.d - b.lk.d;
        })
    : [];
}

export function sorted() {
  return allTargets().filter(inside);
}

/* Aircraft visible to the eye but outside the circle (more than 8° above the horizon, up to 50 km): shown discreetly on the map and in the viewfinder, never counted. */
/* No nearby aircraft is hidden on the map: outside the circle, it is drawn discreetly with its distance. */
export function nearest() {
  return allTargets()
    .filter(function (p) {
      return !inside(p) && p.lk.d < 50 && (p.lk.d <= 35 || p.lk.el > 8) && (p.gs > 30 || p.blur);
    })
    .sort(function (x, y) {
      return x.lk.d - y.lk.d;
    })
    .slice(0, 14);
}

export function around() {
  return allTargets()
    .filter(function (p) {
      return !inside(p) && p.lk.el > 8 && p.lk.d < 50 && (p.gs > 30 || p.blur);
    })
    .slice(0, 10);
}

export function findTarget(id) {
  return (
    (id &&
      (id.indexOf('sat:') === 0
        ? state.satellites.find(function (s) {
            return s.id === id;
          })
        : state.planes[id])) ||
    null
  );
}

/* A single list: the ISS and stations when they pass, then aircraft, then other visible satellites. */
export function items() {
  return state.visibleOnes.concat(sorted().slice(0, 14));
}

export function liveTarget(id) {
  return (
    (id &&
      (id.indexOf('sat:') === 0
        ? state.visibleOnes.find(function (v) {
            return v.id === id;
          })
        : sorted().find(function (p) {
            return p.id === id;
          }))) ||
    null
  );
}

export function pickTarget() {
  if (state.manual && liveTarget(state.selectedId)) return;
  state.manual = false;
  if (state.mapMode === 'route') {
    state.mapMode = 'circle';
    state.cameraGoal = null;
  }
  var s = sorted()[0] || state.visibleOnes[0];
  state.keepScale = true;
  state.selectedId = s ? s.id : null;
}

export function displayName(p) {
  var T = TYPES[p.type],
    g = GLO[p.type] && typeName(p.type);
  return g && g.length < 25
    ? g
    : T
      ? T[0]
      : GLO[p.type]
        ? typeName(p.type)
        : p.desc
          ? p.desc.toLowerCase().replace(/(^|[\s-])\S/g, function (c) {
              return c.toUpperCase();
            })
          : p.type || (p.sortKey ? p.sortKey : p.live || p.sp ? 'Unidentified aircraft' : 'Scan in progress');
}
