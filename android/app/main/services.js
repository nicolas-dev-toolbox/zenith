/* Aircraft services, used in relay. */
import { dialog } from './base.js';
import { homePosition } from './position.js';
import { state } from './state.js';
import { sorted } from './targets.js';
import { nextPass } from './words.js';

export var RADAR = [
  function (q) {
    return 'https://opendata.adsb.fi/api/v3/lat/' + q[0] + '/lon/' + q[1] + '/dist/60';
  },
  function (q) {
    return 'https://api.flyitalyadsb.com/v2/lat/' + q[0] + '/lon/' + q[1] + '/dist/111';
  },
  function (q) {
    return 'https://api.adsb.lol/v2/point/' + q[0] + '/' + q[1] + '/60';
  },
  function (q) {
    return dialog(q, 111, function (a, b, c, d) {
      return 'https://opensky-network.org/api/states/all?lamin=' + a + '&lomin=' + b + '&lamax=' + c + '&lomax=' + d;
    });
  },
  function (q) {
    return 'https://avioadsb.org/v1/point/' + q[0] + '/' + q[1] + '/60';
  },
];
export var SERVICES = [
  ['opendata.adsb.fi', 'adsb.fi'],
  ['api.flyitalyadsb.com', 'FlyItalyADSB'],
  ['api.adsb.lol', 'adsb.lol'],
  ['opensky-network.org', 'OpenSky'],
  ['avioadsb.org', 'AvioADSB'],
  ['live.glidernet.org', 'Open Glider Network'],
  ['api.v2.sondehub.org', 'SondeHub, weather balloons'],
];
try {
  var savedSource = JSON.parse(localStorage.getItem('src2')) || [0, 0];
  state.serviceIndex = RADAR[savedSource[0]] ? savedSource[0] : 0;
  state.sourceAnswerAt = savedSource[1];
} catch (e) {}

export function crowded() {
  return state.serviceIndex > 1 && state.serviceIndex < 5;
}

/* Delay before the next reading (ms): aircraft move by themselves on screen in between, so ask only when it brings something. */
export function readingDelay() {
  if (!state.lastOk || state.demoMode) return 0;
  var h = homePosition(),
    m = crowded() ? 2e4 : 1e4,
    L = sorted();
  if (L.length || (state.selectedId && state.planes[state.selectedId])) return m;
  var s = nextPass();
  return s != null ? Math.max(m, Math.min(3e4, s * 500)) : 3e4;
}

/* Aircraft list of a response, in the common format. */
export function parse(j) {
  if ('states' in j) return opensky(j.states, Date.now() / 1e3);
  var L = j.ac || j.aircraft;
  if (!Array.isArray(L)) throw 0;
  return L;
}

/* OpenSky: arrays in metric units, without the aircraft model (found later from the aircraft address). */
function opensky(S, now) {
  return (S || [])
    .filter(function (s) {
      return s[6] != null && s[5] != null && (s[8] || s[7] != null || s[13] != null);
    })
    .map(function (s) {
      var a = {
        hex: s[0],
        flight: s[1] || '',
        lat: s[6],
        lon: s[5],
        os: 1,
        seen_pos: s[3] ? Math.max(0, now - s[3]) : 60,
        alt_baro: s[8] ? 'ground' : (s[7] != null ? s[7] : s[13]) / 0.3048,
      };
      if (s[13] != null) a.alt_geom = s[13] / 0.3048;
      if (s[9] != null) a.gs = s[9] * 1.943844;
      if (s[10] != null) a.track = s[10];
      if (s[11] != null) a.baro_rate = s[11] * 196.85;
      return a;
    });
}
