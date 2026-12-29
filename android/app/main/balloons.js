/* SondeHub: weather and amateur balloons. */
import { collect } from './collecting.js';
import { httpGetJson } from './network.js';
import { ingest } from './planes.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { pickTarget } from './targets.js';

/* SondeHub: weather balloons and amateur balloons. The service asks not to be polled: every 30 min, or 5 min when a balloon is within 150 km. A probe on the ground is ignored. Same rule in the background watch. */
var PROBE_TYPES = [
  [/RS41/, 'RS41'],
  [/M10/, 'MM10'],
  [/M20/, 'MM20'],
  [/DFM/, 'GDFM'],
  [/IMET/, 'IMET'],
];
var soundAt = 0;
try {
  soundAt = +localStorage.getItem('sonT') + 3e5 || 0;
} catch (e) {}

export function urlBalloons(q, amateur) {
  return (
    'https://api.v2.sondehub.org/' +
    (amateur ? 'amateur' : 'sondes') +
    '?lat=' +
    q[0] +
    '&lon=' +
    q[1] +
    '&distance=150000&last=900'
  );
}

export function balloonsondes(j, now, amateur) {
  return Object.keys(j || {})
    .map(function (serial) {
      var sonde = j[serial];
      if (sonde && sonde.lat == null) {
        var z = Object.keys(sonde).sort();
        sonde = sonde[z[z.length - 1]];
      }
      if (!sonde || sonde.lat == null || sonde.lon == null || sonde.alt == null) return null;
      var g = (now - Date.parse(sonde.datetime)) / 1e3,
        climb = +sonde.vel_v || 0,
        speed = +sonde.vel_h || 0,
        heading = +sonde.heading || 0;
      if (!(g > -120 && g < 900)) return null;
      g = Math.max(0, g);
      var alt = sonde.alt + climb * g;
      if (alt < 300 || (Math.abs(climb) < 1 && sonde.alt < 2500)) return null;
      var ty = amateur
          ? 'HAMB'
          : (PROBE_TYPES.find(function (t) {
              return t[0].test(String(sonde.type).toUpperCase());
            }) || [0, 'SOND'])[1],
        p = Sky.move(sonde.lat, sonde.lon, speed * 1.943844, heading, g);
      return {
        hex: 'so-' + serial,
        lat: p[0],
        lon: p[1],
        t: ty,
        r: serial,
        alt_geom: alt / 0.3048,
        gs: speed * 1.943844,
        track: heading,
        baro_rate: climb * 196.85,
        seen_pos: 0,
        os: 1,
      };
    })
    .filter(Boolean);
}

export function balloons(q) {
  var n = Date.now();
  if (n < soundAt) return;
  soundAt = n + 18e5;
  try {
    localStorage.setItem('sonT', n);
  } catch (e) {}
  [0, 1].forEach(function (amateur) {
    setTimeout(function () {
      httpGetJson(urlBalloons(q, amateur))
        .then(function (j) {
          if (state.demoMode) return;
          var L = balloonsondes(j, Date.now(), amateur);
          if (!L.length) return;
          soundAt = Math.min(soundAt, n + 3e5);
          ingest(L);
          L.forEach(function (a) {
            if (state.planes[a.hex]) state.planes[a.hex].sonde = 1;
          });
          collect();
          pickTarget();
          render();
        })
        .catch(function () {});
    }, amateur * 1800);
  });
}
