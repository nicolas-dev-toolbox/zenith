/* Position received, first drawing, clock. */
import { markPresence } from './away.js';
import { byId, ctx, native } from './base.js';
import { countSatellites, presentRecap } from './collecting.js';
import { cfg, saveSettings } from './config.js';
import { heavens } from './heavens.js';
import { apply } from './life.js';
import { drawMap } from './map.js';
import { pixelRatio, resizeCanvas } from './map-camera.js';
import { preloadTiles } from './map-tiles.js';
import { fillPics } from './pictures.js';
import { homePosition, measurePass } from './position.js';
import { pollSky } from './read-sky.js';
import { loadSats, updSats } from './satellites.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { drawAim } from './viewfinder.js';
import { showWelcome } from './welcome.js';
import { updateWidget } from './widget.js';
import { dayName } from './words.js';

/* The next image is asked for first, and a drawing that fails costs one image: the map must never stay black. */
function frame() {
  requestAnimationFrame(frame);
  try {
    drawFrame();
  } catch (e) {
    if (!frame.failed) console.error('map', e && e.stack);
    frame.failed = true;
  }
}

function drawFrame() {
  if (
    state.active &&
    !state.onIsland &&
    homePosition() &&
    byId('set').hidden &&
    byId('hg').hidden &&
    byId('po').hidden
  ) {
    resizeCanvas();
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (state.view === 'aim') drawAim();
    else drawMap();
  }
}

/* ── position ── */
window.__loc = function (l, err) {
  if (l) {
    var o = state.position;
    state.position = { lat: l.lat, lon: l.lon, alt: l.alt || 50 };
    state.locErr = '';
    byId('welcome').hidden = true;
    if (!started) {
      /* Once only: a position arriving later must not take the place of the guide of the page in front. */
      Guides.visit('sky/map');
      start();
    } else {
      if (o && Sky.km(o.lat, o.lon, state.position.lat, state.position.lon) > 5) pollSky();
      if (
        state.satellitePhotoFor &&
        Sky.km(state.satellitePhotoFor.lat, state.satellitePhotoFor.lon, state.position.lat, state.position.lon) > 50
      )
        loadSats();
    }
    return;
  }
  if (state.position)
    state.locErr =
      err === 'denied'
        ? 'Location denied: using the last known position'
        : 'Location is off: using the last known position';
  else showWelcome(err);
};

export function restoreTargets() {
  /* Left over from an opening more than a minute ago: these aircraft are far away. */ var nw = Date.now();
  Object.keys(state.planes).forEach(function (k) {
    if (nw - state.planes[k].seen > 6e4) delete state.planes[k];
  });
  if (nw - state.lastOk > 6e4) state.lastOk = 0;
  try {
    var tracks = JSON.parse(native.tracks()),
      knownTypes = native.knownTypes ? JSON.parse(native.knownTypes() || '{}') : {};
    Object.keys(tracks).forEach(function (hex) {
      var plane =
          state.planes[hex] ||
          (state.planes[hex] = {
            id: hex,
            tr: [],
            seen: 0,
            t: 0,
            lat: 0,
            lon: 0,
            alt: 0,
            gs: 0,
            track: 0,
            vs: 0,
            call: '',
            reg: '',
            type: '',
            desc: '',
          }),
        f = plane.tr.length ? plane.tr[plane.tr.length - 1][3] : 0;
      tracks[hex].forEach(function (q) {
        if (q[3] > f) plane.tr.push(q);
      });
      if (!plane.seen) {
        var z = plane.tr[plane.tr.length - 1];
        plane.lat = z[0];
        plane.lon = z[1];
        plane.alt = z[2];
        plane.t = z[3];
        plane.seen = z[3];
        var c = knownTypes[hex] || [],
          v = Col.get('v', hex) || {},
          m = measurePass(plane);
        plane.type = c[0] || v.type || '';
        plane.call = c[1] || '';
        plane.reg = c[2] || v.reg || '';
        /* Heading and speed from its track; without a track, a dot, never an aircraft at 0 km/h facing north. */ if (
          m &&
          m.v > 25
        ) {
          plane.gs = m.v;
          plane.track = m.c;
          plane.measured = 1;
        }
        plane.blur = !plane.measured;
      }
    });
  } catch (e) {}
}

var started = false;
function start() {
  if (native.inset) {
    state.deviceInset = native.inset() / (window.devicePixelRatio || 1);
    document.documentElement.style.setProperty('--top', state.deviceInset + 'px');
  }
  Promise.all(
    [
      '800 40px Anybody',
      '400 12px B612',
      '700 12px B612',
      '800 20px Schibsted',
      '600 20px Mona',
      'italic 900 40px Archivo',
      '800 15px Archivo',
      '300 40px Hanken',
    ].map(function (f) {
      return document.fonts.load(f, 'aéłş');
    }),
  ).then(function () {
    state.ready = true;
    state.fittedSizes = {};
    byId('c1').dataset.t = byId('c2').dataset.t = '';
    render();
  });
  resizeCanvas();
  render();
  restoreTargets();
  pollSky();
  state.satAt = Date.now();
  loadSats();
  if (started) return;
  started = true;
  preloadTiles();
  setTimeout(fillPics, 12000);
  if (cfg.ver !== 33 && !state.demoMode) {
    /* Notified for each pass in the circle, collection kept while the app is closed. */ cfg.quiet = true;
    if (cfg.ver === 32) {
      cfg.ver = 33;
      saveSettings(true);
    } else {
      cfg.ver = 33;
      cfg.collect = true;
      Alerts.get(cfg).on = true;
      Alerts.sync(cfg);
      saveSettings(true);
    }
  }
  setInterval(function () {
    pollSky();
    apply();
    if (state.active) heavens();
    if (state.active) presentRecap();
    updateWidget(dayName().n);
  }, 6000);
  setInterval(function () {
    if (!state.active) return;
    if (Date.now() - state.lastUp > 9000) markPresence();
    updSats();
    countSatellites();
    if (byId('set').hidden) render();
  }, 1000);
  requestAnimationFrame(frame);
}
