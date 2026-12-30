/* Fingers on the map and in the viewfinder. */
import { byId, canvas, native } from './base.js';
import { cfg, saveSettings } from './config.js';
import { clampZoom, mapCenterY, worldSize } from './map-camera.js';
import { homePosition } from './position.js';
import { updSats } from './satellites.js';
import { choose } from './sky-actions.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { camStop, focalPixels } from './viewfinder.js';

export function setView(v) {
  if (v === state.view) return;
  state.view = v;
  state.aligned = false;
  byId('cal').textContent = 'Off target?';
  byId('hint').textContent = '';
  if (v === 'aim') {
    state.focal = native.focal();
    var o = homePosition();
    state.declination = native.declination(o.lat, o.lon, o.alt);
    native.sensors(true);
    native.askCamera();
  } else {
    native.sensors(false);
    camStop();
  }
  updSats();
  render();
  Guides.visit('sky/' + v);
}

/* Tap: choose a target; drag in the viewfinder: realign the compass. */
var pointers = {};
var lastTapAt = 0;
function pinchCenter() {
  var k = Object.keys(pointers),
    a = pointers[k[0]],
    b = pointers[k[1]] || a;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), n: k.length };
}

function zoomAt(X, Y, d) {
  var k = worldSize(),
    wx = state.camera.x + (X - state.canvasWidth / 2) / k,
    wy = state.camera.y + (Y - mapCenterY()) / k;
  state.camera.z = clampZoom(state.camera.z + d);
  k = worldSize();
  state.camera.x = wx - (X - state.canvasWidth / 2) / k;
  state.camera.y = wy - (Y - mapCenterY()) / k;
}

canvas.addEventListener('pointerdown', function (e) {
  var r = canvas.getBoundingClientRect();
  pointers[e.pointerId] = { x: e.clientX - r.left, y: e.clientY - r.top };
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (_) {}
  if (!state.dragState) state.dragState = { x: e.clientX, y: e.clientY, mv: 0, a: cfg.azOff, e: cfg.elOff };
  state.dragState.m = pinchCenter();
  if (state.dragState.m.n > 1) state.dragState.mv = 1;
});

canvas.addEventListener('pointermove', function (e) {
  if (!state.dragState || !pointers[e.pointerId]) return;
  var r = canvas.getBoundingClientRect(),
    dx = e.clientX - state.dragState.x,
    dy = e.clientY - state.dragState.y;
  pointers[e.pointerId] = { x: e.clientX - r.left, y: e.clientY - r.top };
  if (!state.dragState.mv && Math.hypot(dx, dy) > 10) {
    state.dragState.mv = 1;
    state.dragState.m = pinchCenter();
    if (state.view === 'map') {
      state.mapMode = 'free';
      render();
    }
  }
  if (!state.dragState.mv) return;
  if (state.view === 'map') {
    var m = pinchCenter(),
      o = state.dragState.m;
    state.cameraGoal = null;
    state.camera.x -= (m.x - o.x) / worldSize();
    state.camera.y -= (m.y - o.y) / worldSize();
    if (m.n > 1 && o.n > 1 && o.d > 10 && m.d > 10) zoomAt(m.x, m.y, Math.log2(m.d / o.d));
    state.camera.x -= Math.floor(state.camera.x);
    state.camera.y = Math.max(0.02, Math.min(0.98, state.camera.y));
    state.dragState.m = m;
    return;
  }
  /* Only during a requested realignment, and only left and right: the height comes from gravity, which is never wrong. */ if (
    state.orientation &&
    state.aligned
  ) {
    var k = 57.3 / focalPixels(),
      el = Math.min(60, Math.abs(Sky.aim(state.orientation).el));
    cfg.azOff = ((state.dragState.a + (dx * k) / Math.cos(el / 57.3) + 540) % 360) - 180;
  }
});

function onPointerUp(event) {
  delete pointers[event.pointerId];
  if (!state.dragState) return;
  if (Object.keys(pointers).length) {
    state.dragState.m = pinchCenter();
    return;
  }
  var d = state.dragState;
  state.dragState = null;
  if (d.mv) {
    if (state.view === 'aim' && state.aligned) saveSettings(false);
    return;
  }
  if (event.type !== 'pointerup') return;
  var r = canvas.getBoundingClientRect(),
    tapX = event.clientX - r.left,
    tapY = event.clientY - r.top,
    b = null,
    bd = 34;
  state.tapTargets.forEach(function (h) {
    var q = Math.hypot(h[0] - tapX, h[1] - tapY);
    if (q < bd) {
      bd = q;
      b = h[2];
    }
  });
  if (b) choose(b);
  if (!b && state.view === 'map' && Date.now() - lastTapAt < 320) {
    lastTapAt = 0;
    var k = worldSize(),
      nz = clampZoom(state.camera.z + 1.5),
      k2 = 256 * Math.pow(2, nz);
    state.cameraGoal = {
      x: state.camera.x + (tapX - state.canvasWidth / 2) * (1 / k - 1 / k2),
      y: state.camera.y + (tapY - mapCenterY()) * (1 / k - 1 / k2),
      z: nz,
    };
    state.mapMode = 'free';
    render();
  } else lastTapAt = Date.now();
}

canvas.addEventListener('pointerup', onPointerUp);

canvas.addEventListener('pointercancel', onPointerUp);
