/* Open Glider Network: gliders and small aircraft. */
import { dialog } from './base.js';
import { collect } from './collecting.js';
import { httpGet } from './network.js';
import { ingest } from './planes.js';
import { nowPos } from './position.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { pickTarget } from './targets.js';

export function urlOgn(q) {
  return dialog(q, 45, function (a, b, c, d) {
    return 'https://live.glidernet.org/lxml.php?a=0&c=' + a + '&e=' + b + '&b=' + c + '&d=' + d;
  });
}

/* Open Glider Network: gliders, balloons and small aircraft missing from the other services (daytime only). Same rule in the background watch. */
export function readGliderNetwork(x) {
  var found = [],
    m,
    r = /<m a="([^"]*)"/g;
  while ((m = r.exec(x))) {
    var cells = m[1].split(','),
      kind = +cells[10],
      speed = +cells[8],
      id = (cells[12] || '').toLowerCase(),
      hx = /^[0-9a-f]{6}$/.test(id),
      ball = kind === 11 || kind === 12;
    if (
      cells.length < 14 ||
      !(
        kind === 1 ||
        ball ||
        ([2, 3, 5, 8, 9].indexOf(kind) >= 0 && hx && /^[A-Z0-9]{1,2}-[A-Z0-9]{3,5}$/.test(cells[3]))
      ) ||
      (!ball && !(speed >= 30)) ||
      !(+cells[6] <= 60) ||
      isNaN(+cells[4])
    )
      continue;
    found.push({
      hex: hx ? id : 'ogn' + cells[13],
      lat: +cells[0],
      lon: +cells[1],
      t: kind === 1 ? 'GLID' : kind === 11 ? 'BALL' : kind === 12 ? 'SHIP' : '',
      r: cells[3].indexOf('-') > 0 ? cells[3] : '',
      alt_geom: cells[4] / 0.3048,
      track: +cells[7],
      gs: speed / 1.852,
      baro_rate: cells[9] * 196.85,
      seen_pos: +cells[6],
      os: 1,
    });
  }
  return found;
}

/* Aircraft without model or registration: often a leisure pilot tracked by an app (SafeSky) that keeps it anonymous. Open Glider Network at least says what it is; matched by position, altitude, speed and heading. Never worth a card. */
var KIND_OF = {
  2: 'Tow plane',
  3: 'Light helicopter',
  5: 'Skydiving plane',
  6: 'Hang glider',
  7: 'Paraglider',
  8: 'Small propeller plane',
};
function anonymous(x) {
  var U = Object.values(state.planes).filter(function (p) {
    return p.live && !p.type && !p.reg && !p.blur;
  });
  if (!U.length) return;
  (x.match(/<m a="[^"]*"/g) || []).forEach(function (m) {
    var f = m.slice(6, -1).split(','),
      n = KIND_OF[+f[10]],
      v = +f[8] / 1.852,
      g = +f[6];
    if (!n || f.length < 14 || !(g <= 180)) return;
    var z = Sky.move(+f[0], +f[1], v, +f[7], g);
    var p = U.find(function (p) {
      var q = nowPos(p);
      return (
        Sky.km(z[0], z[1], q.lat, q.lon) < 4 &&
        Math.abs(+f[4] - p.alt) < 200 &&
        Math.abs(v - p.gs) < 20 &&
        Math.abs(((p.track - +f[7] + 540) % 360) - 180) < 40
      );
    });
    if (p) p.sortKey = n;
  });
}

export function readGliders(q) {
  var h = new Date().getHours();
  if (h < 8 || h > 20 || Date.now() - state.ognAt < 28e3) return;
  state.ognAt = Date.now();
  httpGet(urlOgn(q))
    .then(function (t) {
      if (!state.demoMode) anonymous(t);
      var L = readGliderNetwork(t).filter(function (a) {
        var p = state.planes[a.hex];
        return !p || p.ogn;
      });
      if (!L.length || state.demoMode) return;
      ingest(L);
      L.forEach(function (a) {
        if (state.planes[a.hex]) state.planes[a.hex].ogn = 1;
      });
      collect();
      pickTarget();
      render();
    })
    .catch(function () {});
}
