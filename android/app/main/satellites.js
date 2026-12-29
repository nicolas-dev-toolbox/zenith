/* Satellites: orbits, positions, the one opened from a notification. */
import { byId, toast } from './base.js';
import { cacheGet, cachePut } from './cache.js';
import { cfg } from './config.js';
import { sideText } from './distances.js';
import { setView } from './gestures.js';
import { apply } from './life.js';
import { httpGet, httpGetJson } from './network.js';
import { nextOnes, scanSats } from './passes.js';
import { homePosition, observer } from './position.js';
import { choose } from './sky-actions.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { pickTarget } from './targets.js';
import { dayAndTime } from './words.js';

/* ── satellites ── */
export var satAll = false;
var satTry = 0;
export function loadSats() {
  var h = homePosition();
  if (!h) return;
  if (!state.demoMode)
    Satcat.loading(httpGetJson).then(function () {
      Col.regroup(Satcat.rawText);
    });
  clearTimeout(satTry);
  state.satState = 'load';
  state.satellitePhotoFor = h;
  function grp(g) {
    var k = 'tle:' + g,
      c = cacheGet(k, 12 * 36e5);
    if (c) return Promise.resolve(c);
    return httpGet('https://celestrak.org/NORAD/elements/gp.php?GROUP=' + g + '&FORMAT=tle')
      .then(function (t) {
        if (!/^1 /m.test(t)) throw 0;
        cachePut(k, t);
        return t;
      })
      .catch(function (e) {
        var o = cacheGet(k, 21 * 864e5);
        if (o) return o;
        throw e;
      });
  }
  Promise.all([
    grp('stations').catch(function () {
      return '';
    }),
    grp('visual').catch(function () {
      return '';
    }),
  ]).then(function (answers) {
    var stations = Sky.parse(answers[0], 1).filter(function (s) {
        return s.name === 'ISS' || s.name === 'Tiangong station';
      }),
      ids = {};
    stations.forEach(function (s) {
      ids[s.id] = 1;
    });
    Sky.parse(answers[1]).forEach(function (s) {
      if (!ids[s.id]) {
        ids[s.id] = 1;
        s.big = s.name === 'ISS' || s.name === 'Tiangong station';
        stations.push(s);
      }
    });
    state.satellites = stations;
    state.satState = stations.length ? 'ok' : 'err';
    satAll = !!answers[1];
    /* Both lists, otherwise try again: the ISS alone is not enough. */ if (!answers[0] || !answers[1])
      satTry = setTimeout(loadSats, 12e4);
    nextOnes();
    updSats();
    apply();
    updSats();
    scanSats();
    pickTarget();
    render();
  });
}

/* Followed space object: the one of a notification or message that was tapped. A satellite crosses the circle in a few seconds: without this nobody arrives in time. Shown on the map from 15 min before to 15 min after its pass; beyond that, its details. */
export var pinnedObject = null;
export function followLink(id) {
  var satellite = state.satellites.find(function (q) {
    return q.id === id;
  });
  if (!satellite || !state.position) return false;
  var n = Date.now(),
    L = Sky.overflights(satellite, state.position, n - 216e5, n + 9e5, cfg.radius).sort(function (a, b) {
      return Math.abs(a.t - n) - Math.abs(b.t - n);
    }),
    pass = L[0];
  if (window.Hangar && !byId('hg').hidden) Hangar.close();
  byId('set').hidden = true;
  if (pass && Math.abs(pass.t - n) < 9e5) {
    pinnedObject = { id: id, t: pass.t, d: pass.d };
    if (state.view === 'aim' && pass.t < n - 3e4) setView('map');
    updSats();
    choose(id);
    return true;
  }
  var e = Col.get('s', id) || {};
  Hangar.open({ sat: satellite });
  var t = pass ? pass.t : e.l;
  toast(
    satellite.name +
      (t
        ? ' passed ' +
          dayAndTime(t).replace('¦to', '¦to') +
          (pass ? ', ' + sideText(pass.d) + '' : '') +
          '. It is already far away.'
        : ' is already far away.'),
  );
  return true;
}

export function updSats() {
  var place = observer();
  if (!place || !state.satellites.length) return;
  var now = Date.now(),
    s = Sky.sun(now),
    dark = Sky.sunAlt(place, now) < -6;
  state.satellites.forEach(function (a) {
    a.p = Sky.sat(a, place, now, s);
    a.dark = dark;
    a.eye = !!(a.p && dark && a.p.lit && a.p.el > 10);
  });
  /* Only those whose path crosses the circle, a minute and a half before and after the pass. */
  if (pinnedObject && now > pinnedObject.t + 9e5) pinnedObject = null;
  state.visibleOnes = state.satellites
    .filter(function (a) {
      if (!a.p) return false;
      if (pinnedObject && a.id === pinnedObject.id) {
        a.cp = { t: pinnedObject.t, d: pinnedObject.d };
        a.cv = 0;
        return true;
      }
      if (a.p.el < 20) return false;
      if (!a.cp || now - a.cv > 2e4 || now < a.cv) {
        a.cv = now;
        a.cp = Sky.overflights(a, place, now - 12e4, now + 12e4, cfg.radius)[0] || { t: 0, d: 1e9 };
      }
      return a.cp.d <= cfg.radius && now - a.cp.t > -9e4 && now - a.cp.t < 45e3;
    })
    .sort(function (a, b) {
      return b.big - a.big || a.cp.d - b.cp.d;
    });
}
