/* Drawing of the map. */
import { byId, ctx, formatNumber } from './base.js';
import { cfg } from './config.js';
import { clampZoom, compactMap, frameOf, project, topInset, whole, worldSize } from './map-camera.js';
import { layerTiles } from './map-tiles.js';
import { hasModel3d, modelPicture } from './pictures.js';
import { nowPos } from './position.js';
import { itinerary } from './routes.js';
import { still } from './sky-actions.js';
import { state } from './state.js';
import { displayName, liveTarget, nearest, sorted } from './targets.js';
import { ACCENT, LABEL_BACKGROUND, LABEL_HALO, labelFont } from './themes.js';
import { nextPass } from './words.js';

/* Position of a satellite right now, and its track in real time. */
export function satNow(s) {
  var q = Sky.sat(s, state.position, Date.now());
  return q || s.p;
}

export function satTrack(s) {
  if (!s.gt || Date.now() - s.gt.t > 60000) {
    var L = [],
      t0 = Date.now();
    for (var k = -600; k <= 960; k += 20) {
      var q = Sky.sat(s, state.position, t0 + k * 1000);
      if (q) L.push([q.lat, q.lon, t0 + k * 1000]);
    }
    s.gt = { t: t0, l: L };
  }
  return s.gt.l;
}

var PLANE_SHAPE = new Path2D(
  'M0-15C1.800-15 2.600-11 2.600-7.500L2.600-4 15 4.500 15 7.500 2.600 4 2 10 6 13 6 15 0 13.500-6 15-6 13-2 10-2.600 4-15 7.500-15 4.500-2.600-4-2.600-7.500C-2.600-11-1.800-15 0-15Z',
);
function plane(X, Y, a, s, c) {
  ctx.save();
  ctx.translate(X, Y);
  ctx.rotate(a);
  ctx.scale(s, s);
  ctx.lineWidth = 3 / s;
  ctx.strokeStyle = LABEL_HALO;
  ctx.lineJoin = 'round';
  ctx.stroke(PLANE_SHAPE);
  ctx.fillStyle = c;
  ctx.fill(PLANE_SHAPE);
  ctx.restore();
}

/* Heading still unknown: a dot, never an aircraft turned at random. */
function circleAt(X, Y, r, c) {
  ctx.beginPath();
  ctx.arc(X, Y, r, 0, 7);
  ctx.lineWidth = 4;
  ctx.strokeStyle = LABEL_HALO;
  ctx.stroke();
  ctx.fillStyle = c;
  ctx.fill();
  return r;
}

var BALLOON_SHAPE = new Path2D(
  'M0-15C6.500-15 10-10.500 10-5.500 10 0 4 4.500 1 6.500L1 10 3.500 10 3.500 15-3.500 15-3.500 10-1 10-1 6.500C-4 4.500-10 0-10-5.500-10-10.500-6.500-15 0-15Z',
);
/* A balloon points nowhere: never rotated. */
function isBalloon(p) {
  return p && FAM[p.type] && FAM[p.type].i === 'BAL';
}

function balloon(X, Y, s, c) {
  ctx.save();
  ctx.translate(X, Y);
  ctx.scale(s, s);
  ctx.lineWidth = 3 / s;
  ctx.strokeStyle = LABEL_HALO;
  ctx.lineJoin = 'round';
  ctx.stroke(BALLOON_SHAPE);
  ctx.fillStyle = c;
  ctx.fill(BALLOON_SHAPE);
  ctx.restore();
}

function aircraft(p, X, Y, s) {
  if (isBalloon(p)) balloon(X, Y, s, '#fff');
  else if (p.blur) circleAt(X, Y, 7 * s, '#fff');
  else plane(X, Y, (p.track * Math.PI) / 180, s, '#fff');
}

export function label(s, X, Y, o) {
  if (compactMap) return;
  o = o || {};
  ctx.font = (o.b ? '700 ' : '400 ') + (o.s || 12) + 'px ' + labelFont + ',sans-serif';
  var w = ctx.measureText(s).width;
  X = Math.max(8, Math.min(state.canvasWidth - w - 8, X - w / 2));
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = LABEL_HALO;
  ctx.strokeText(s, X, Y);
  ctx.fillStyle = o.c || '#fff';
  ctx.fillText(s, X, Y);
}

function drawPosition(X, Y) {
  ctx.lineWidth = 5;
  ctx.strokeStyle = LABEL_HALO;
  ctx.beginPath();
  ctx.arc(X, Y, 6, 0, 7);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(X, Y, 3, 0, 7);
  ctx.fill();
}

function drawSatellite(X, Y, s, color) {
  ctx.save();
  ctx.translate(X, Y);
  ctx.rotate(-0.6);
  ctx.scale(s, s);
  [
    [-16, -5, 10, 10],
    [6, -5, 10, 10],
    [-4, -2, 8, 4],
    [-3, -7, 6, 14],
  ].forEach(function (r) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = LABEL_HALO;
    ctx.strokeRect(r[0], r[1], r[2], r[3]);
  });
  ctx.fillStyle = color;
  [
    [-16, -5, 10, 10],
    [6, -5, 10, 10],
    [-4, -2, 8, 4],
    [-3, -7, 6, 14],
  ].forEach(function (r) {
    ctx.fillRect(r[0], r[1], r[2], r[3]);
  });
  ctx.restore();
}

function tracePath(pts) {
  ctx.beginPath();
  var o = null;
  pts.forEach(function (p) {
    var a = project(p[0], p[1]);
    if (o && Math.abs(a[0] - o[0]) < worldSize() * 0.4) ctx.lineTo(a[0], a[1]);
    else ctx.moveTo(a[0], a[1]);
    o = a;
  });
}

function stroke(pts, c, w, d) {
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.setLineDash([]);
  tracePath(pts);
  ctx.strokeStyle = LABEL_BACKGROUND;
  ctx.lineWidth = w + 3;
  if (d) ctx.setLineDash(d);
  ctx.stroke();
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.setLineDash([]);
}

function airport(a) {
  var q = project(a.lat, a.lon);
  ctx.fillStyle = LABEL_HALO;
  ctx.fillRect(q[0] - 7, q[1] - 7, 14, 14);
  ctx.fillStyle = '#fff';
  ctx.fillRect(q[0] - 5, q[1] - 5, 10, 10);
  label(a.c || a.n, q[0], q[1] - 18, { s: 13, b: 1 });
}

/* Treatment of the satellite image per theme. */
function themeWash() {
  var T = cfg.theme;
  if (T !== 'format') return;
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, state.canvasWidth, state.canvasHeight);
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = '#6e6e6e';
  ctx.fillRect(0, 0, state.canvasWidth, state.canvasHeight);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#4f9068';
  ctx.fillRect(0, 0, state.canvasWidth, state.canvasHeight);
  ctx.globalCompositeOperation = 'source-over';
}

var zoomJump = 1;
var topViews = {};
var HERO_SIZES = { ciel: 78, affiche: 62, format: 66, livree: 62, hublot: 68 };
/* The selected aircraft: 3D model seen from above, otherwise a silhouette. */
function drawHero(X, Y, angle, t) {
  var size = (compactMap ? 46 : HERO_SIZES[cfg.theme]) * (state.mapMode === 'route' ? 0.66 : 1),
    u = hasModel3d(t) ? modelPicture(t, 'top') : null,
    image = null;
  if (u) {
    image = topViews[u.length + u.slice(-40)];
    if (!image) {
      image = topViews[u.length + u.slice(-40)] = new Image();
      image.src = u;
    }
  }
  if (isBalloon(t)) {
    balloon(X, Y, Math.max(1.4, size / 44), ACCENT);
    return size / 2;
  }
  if (!image || !image.complete || !image.naturalWidth) {
    plane(X, Y, angle, Math.max(1.4, size / 44), ACCENT);
    return size / 2;
  }
  ctx.save();
  ctx.translate(X - size * 0.1, Y + size * 0.17);
  ctx.rotate(angle);
  ctx.scale(size / 33, size / 33);
  ctx.fillStyle = 'rgba(0,0,0,.32)';
  ctx.fill(PLANE_SHAPE);
  ctx.restore();
  ctx.save();
  ctx.translate(X, Y);
  ctx.rotate(angle);
  ctx.drawImage(image, -size / 2, -size / 2, size, size);
  ctx.restore();
  return size / 2;
}

export function drawMap() {
  var view = {};

  state.tapTargets = [];
  view.chosen = liveTarget(state.selectedId);
  view.satellite = view.chosen && view.chosen.rec ? satNow(view.chosen) : null;

  aimCamera(view);
  ctx.fillStyle = '#0c1a1f';
  ctx.fillRect(0, 0, state.canvasWidth, state.canvasHeight);
  layerTiles('sat');
  if (!compactMap) layerTiles('lab');
  themeWash();
  view.mine = project(state.position.lat, state.position.lon);
  view.radius = ((cfg.radius * 1000) / (40075016.7 * Math.cos((state.position.lat * Math.PI) / 180))) * worldSize();
  if (view.radius > 14 && view.radius < 3 * state.canvasWidth) {
    ctx.beginPath();
    ctx.arc(view.mine[0], view.mine[1], view.radius, 0, 7);
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (view.radius > 50)
      label(cfg.radius + '\u00a0km', view.mine[0] - view.radius * 0.72, view.mine[1] - view.radius * 0.72, {
        s: 12,
        b: 1,
      });
  }
  if (view.chosen && !view.chosen.rec) {
    drawRoute(view);
  }
  if (view.satellite) {
    drawSatelliteTrack(view);
  }
  drawPosition(view.mine[0], view.mine[1]);
  /* Empty sky: radar sweep in the circle, and a mark that beats where the next one will enter. */
  if (!view.chosen && view.radius > 14 && view.radius < 3 * state.canvasWidth && ctx.createConicGradient) {
    drawSweep(view);
  }
  drawTargets(view);
  var h = state.tileErrors > 3 && !state.tileLoads ? 'Satellite imagery unavailable, trying again' : state.locErr;
  if (byId('hint').textContent !== h) byId('hint').textContent = h;
}

/* Default view: my circle; for a satellite, it and me, following it. */
/* The sheet of the Sky theme covers the bottom of the map. */
function aimCamera(view) {
  view.closest = nearest();

  var low =
    cfg.theme === 'ciel' &&
    !compactMap &&
    document.body.classList.contains('compact') === false &&
    !document.body.classList.contains('aim')
      ? 26
      : 0;
  if (state.mapMode === 'circle') {
    state.cameraGoal = null;
    var rk = cfg.radius,
      rp = Math.max(40, Math.min(state.canvasWidth / 2 - 22, (state.canvasHeight - topInset - low) / 2 - 14)),
      frame =
        view.satellite && state.keepScale
          ? frameOf([
              [state.position.lat, state.position.lon],
              [view.satellite.lat, view.satellite.lon],
            ])
          : {
              x: Sky.wx(state.position.lon),
              y: Sky.wy(state.position.lat),
              z: clampZoom(
                Math.log2(rp / ((rk * 1000) / (40075016.7 * Math.cos((state.position.lat * Math.PI) / 180))) / 256),
              ),
            },
      e0 = zoomJump || still ? 1 : 0.18;
    if (view.satellite && state.keepScale)
      frame.y += (compactMap ? 0 : Math.min(34, state.canvasHeight * 0.12)) / (256 * Math.pow(2, frame.z));
    frame.y += low / 2 / (256 * Math.pow(2, frame.z));
    ['x', 'y', 'z'].forEach(function (k) {
      state.camera[k] += (frame[k] - state.camera[k]) * e0;
    });
    zoomJump = 0;
  }
  /* Computed again on every frame: follows the aircraft, the incoming route and the size of the map. */ if (
    state.mapMode === 'route' &&
    view.chosen
  )
    whole();
  if (state.cameraGoal) {
    ['x', 'y', 'z'].forEach(function (k) {
      state.camera[k] += (state.cameraGoal[k] - state.camera[k]) * 0.2;
    });
    if (
      Math.abs(state.cameraGoal.z - state.camera.z) < 0.004 &&
      Math.hypot(state.cameraGoal.x - state.camera.x, state.cameraGoal.y - state.camera.y) * worldSize() < 0.6
    ) {
      state.camera = state.cameraGoal;
      state.cameraGoal = null;
    }
  }
}

function drawRoute(view) {
  view.now = nowPos(view.chosen);

  var r = (state.flightDetails[view.chosen.id] || {}).route;

  var I = itinerary(view.chosen, view.now);
  /* The whole itinerary, always: solid orange = observed route, dotted orange = assumed start, dotted white = what is left. The dots follow the heading at the aircraft: never a false turn. */
  I.av.forEach(function (l) {
    stroke(l, ACCENT, 3, [2, 7]);
  });
  if (I.ap.length) stroke(I.ap, '#fff', 3, [2, 7]);
  I.flown.forEach(function (l) {
    stroke(l, ACCENT, 4);
  });
  if (r) {
    airport(r.o);
    airport(r.d);
  }
}

function drawSatelliteTrack(view) {
  var T = satTrack(view.chosen),
    tn = Date.now(),
    here = [[view.satellite.lat, view.satellite.lon]];
  stroke(
    T.filter(function (k) {
      return k[2] < tn;
    }).concat(here),
    ACCENT,
    4,
  );
  stroke(
    here.concat(
      T.filter(function (k) {
        return k[2] > tn;
      }),
    ),
    '#fff',
    2.5,
    [2, 7],
  );
}

function drawSweep(view) {
  var seconds = Date.now() / 1e3;
  if (!still) {
    var A = (seconds * 0.9) % 6.2832,
      g = ctx.createConicGradient(A, view.mine[0], view.mine[1]);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.78, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,.34)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(view.mine[0], view.mine[1], view.radius, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(view.mine[0], view.mine[1]);
    ctx.lineTo(view.mine[0] + Math.cos(A) * view.radius, view.mine[1] + Math.sin(A) * view.radius);
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (nextPass.t > Date.now()) {
    var az = (nextPass.az - 90) / 57.2958,
      bt = still ? 0.5 : (seconds % 1.2) / 1.2,
      ex = view.mine[0] + Math.cos(az) * view.radius,
      ey = view.mine[1] + Math.sin(az) * view.radius;
    ctx.fillStyle = ACCENT;
    ctx.beginPath();
    ctx.arc(ex, ey, 6, 0, 7);
    ctx.fill();
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 1 - bt;
    ctx.beginPath();
    ctx.arc(ex, ey, 6 + bt * 20, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawTargets(view) {
  view.closest.forEach(function (p) {
    var q = nowPos(p),
      a = project(q.lat, q.lon);
    if (a[0] < -20 || a[1] < -20 || a[0] > state.canvasWidth + 20 || a[1] > state.canvasHeight + 20) return;
    ctx.globalAlpha = 0.72;
    aircraft(p, a[0], a[1], 0.72);
    ctx.globalAlpha = 1;
    label(displayName(p) + ', ' + formatNumber(p.lk.d) + '\u00a0km', a[0], a[1] + 20, { s: 11 });
  });
  sorted().forEach(function (p) {
    if (p === view.chosen) return;
    var q = nowPos(p),
      a = project(q.lat, q.lon);
    if (a[0] < -20 || a[1] < -20 || a[0] > state.canvasWidth + 20 || a[1] > state.canvasHeight + 20) return;
    aircraft(p, a[0], a[1], 0.9);
    state.tapTargets.push([a[0], a[1], p.id]);
  });
  /* Always at its real place: off screen, it is not drawn. */
  state.visibleOnes.forEach(function (v) {
    var S0 = v === view.chosen,
      g = S0 ? view.satellite : v.p,
      a = project(g.lat, g.lon);
    if (a[0] < -30 || a[1] < -30 || a[0] > state.canvasWidth + 30 || a[1] > state.canvasHeight + 30) return;
    drawSatellite(a[0], a[1], S0 ? 1.2 : 0.9, S0 ? ACCENT : '#fff');
    label(v.name, a[0], a[1] + 26, { b: S0, s: 12 });
    state.tapTargets.push([a[0], a[1], v.id]);
  });
  if (view.chosen && !view.chosen.rec) {
    var c = project(view.now.lat, view.now.lon);
    var hz = view.chosen.blur
      ? circleAt(c[0], c[1], 9, ACCENT)
      : drawHero(c[0], c[1], (view.chosen.track * Math.PI) / 180, view.chosen);
    state.tapTargets.push([c[0], c[1], view.chosen.id]);
  }
}
