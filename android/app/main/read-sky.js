/* Reading the sky: merge the services, decide when to ask again. */
import { balloons } from './balloons.js';
import { bestService, rememberService } from './best-service.js';
import { collect } from './collecting.js';
import { demoTick } from './demo.js';
import { readGliders } from './gliders.js';
import { httpGet, httpGetJson, lastNet } from './network.js';
import { ingest, isThinReading, merge } from './planes.js';
import { homePosition } from './position.js';
import { RADAR, parse, readingDelay } from './services.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { pickTarget } from './targets.js';

/* Adds to A the aircraft only B knows. */
function union(A, B) {
  var h = {};
  A.forEach(function (a) {
    h[a.hex] = 1;
  });
  return A.concat(
    B.filter(function (b) {
      return b.lat != null && !h[b.hex] && !(b.seen_pos > 45);
    }),
  );
}

/* No answer after 2.5 s: the next service is asked at the same time.
     An empty list is never taken at its word: it has to be confirmed, by three services if possible.
     A meaningless reading is treated the same way, and the services complete each other. Every 5 min another service, each in turn, adds what it alone can see; if it sees clearly more aircraft it goes first, and is remembered for this place (best-service.js). Same rule in the background watch. */
export function airborne(L) {
  return L.filter(function (a) {
    return a.lat != null && a.alt_baro !== 'ground';
  }).length;
}

export var STATUS = { n: 0, rep: 0 };
var ctrlAt = Date.now() - 24e4;
var emptyAt = 0;
function readSky(here) {
  return new Promise(function (resolve, reject) {
    var reading = { here: here, resolve: resolve, reject: reject };

    if (Date.now() - state.sourceAnswerAt > 9e5) state.serviceIndex = bestService(here, RADAR.length);
    reading.count = RADAR.length;
    reading.first = state.serviceIndex;
    reading.tries = 0;
    reading.att = 0;
    reading.finished = false;
    reading.better = null;
    reading.isGood = null;
    reading.blanks = 0;
    reading.rep = 0;
    reading.whole = Date.now() - state.thinAt > 6e4;
    reading.ctrl = Date.now() - ctrlAt > 3e5;
    reading.dec = reading.ctrl ? state.turnAround++ % (reading.count - 1) : 0;
    reading.limit = setTimeout(endReading.bind(null, reading), 13e3);

    trySource(reading);
  });
}

function keepSource(reading, i) {
  if (i === state.serviceIndex) return;
  state.serviceIndex = i;
  state.sourceAnswerAt = Date.now();
  try {
    localStorage.setItem('src2', JSON.stringify([i, state.sourceAnswerAt]));
  } catch (e) {}
}

function endReading(reading) {
  if (reading.finished) return;
  reading.finished = true;
  clearTimeout(reading.timer);
  clearTimeout(reading.limit);
  if (reading.isGood) {
    keepSource(reading, reading.isGood.i);
    state.thinAt = 0;
    STATUS = { n: reading.isGood.n, rep: reading.rep };
    return reading.resolve(reading.isGood.L);
  }
  if (reading.better) {
    state.thinAt = Date.now();
    STATUS = { n: airborne(reading.better), rep: reading.rep };
    return reading.resolve(reading.better);
  }
  if (reading.blanks) {
    if (reading.blanks > 1) {
      emptyAt = Date.now();
      STATUS = { n: 0, rep: reading.blanks };
    } else if (Date.now() - emptyAt > 3e5 || !STATUS.rep || STATUS.n) STATUS = { n: 0, rep: reading.blanks };
    return reading.resolve([]);
  }
  reading.reject(reading.err);
}

function trySource(reading) {
  clearTimeout(reading.timer);
  if (reading.finished) return;
  if (reading.tries >= reading.count) {
    if (!reading.att) endReading(reading);
    return;
  }
  var index = reading.tries
    ? (reading.first + 1 + ((reading.tries - 1 + reading.dec) % (reading.count - 1))) % reading.count
    : reading.first;
  reading.tries++;
  reading.att++;
  reading.timer = setTimeout(trySource.bind(null, reading), 2500);
  httpGetJson(RADAR[index](reading.here))
    .then(function (j) {
      if (reading.finished) return;
      var list = parse(j),
        doubtful;
      reading.att--;
      reading.rep++;
      doubtful = airborne(list);
      if (!doubtful) {
        reading.blanks++;
        return reading.isGood || reading.blanks > 2 || Date.now() - emptyAt < 18e4
          ? endReading(reading)
          : trySource(reading);
      }
      if (isThinReading(list)) {
        reading.better = reading.better ? merge(reading.better, list) : list;
        return reading.isGood || !reading.whole ? endReading(reading) : trySource(reading);
      }
      if (!reading.isGood) {
        reading.isGood = { L: list, n: doubtful, i: index };
        if (!reading.ctrl || reading.rep > 1) return endReading(reading);
        ctrlAt = Date.now();
        return trySource(reading);
      }
      if (doubtful > reading.isGood.n * 1.3 + 2) {
        reading.isGood = { L: union(list, reading.isGood.L), n: doubtful, i: index };
        rememberService(reading.here, index);
      } else {
        if (!index && doubtful >= reading.isGood.n) rememberService(reading.here, 0);
        reading.isGood.L = union(reading.isGood.L, list);
      }
      endReading(reading);
    })
    .catch(function (e) {
      reading.att--;
      if (reading.err == null || e !== -1) reading.err = e;
      if (reading.finished) return;
      if (reading.better && !reading.whole) endReading(reading);
      else trySource(reading);
    });
}

/* No service sees everything: while the app is open, a second one, in turn among those with a large budget, is read every 20 s. */
var SECOND_SERVICES = [0, 1];
var pairAt = 0;
var pairIndex = 0;
var pairOff = {};
function supplement(q) {
  var n = Date.now();
  if (n - pairAt < 2e4) return;
  var L = SECOND_SERVICES.filter(function (i) {
    return i !== state.serviceIndex && !(pairOff[i] > n);
  });
  if (!L.length) return;
  pairAt = n;
  var index = L[pairIndex++ % L.length];
  httpGetJson(RADAR[index](q))
    .then(function (j) {
      if (state.demoMode || !state.active) return;
      var A = parse(j),
        t = Date.now();
      if (isThinReading(A)) return;
      A = A.filter(function (a) {
        var p = state.planes[a.hex],
          s = a.seen_pos || 0;
        return a.lat != null && s <= 45 && (!p || t - 1000 * s > p.t + 5e3);
      });
      if (!A.length) return;
      ingest(A);
      collect();
      pickTarget();
      render();
    })
    .catch(function () {
      pairOff[index] = Date.now() + 12e4;
    });
}

export function pollSky(force) {
  var h = homePosition(),
    now = Date.now();
  if (!h || !state.active) return;
  if (state.demoMode) {
    demoTick();
    return;
  }
  if (
    (state.running && now - state.running < 15e3) ||
    (!force && (now < state.notBefore || now - state.polAt < readingDelay()))
  )
    return;
  state.running = state.polAt = now;
  var q = [h.lat.toFixed(2), h.lon.toFixed(2)];
  readSky(q).then(
    function (ac) {
      state.running = 0;
      state.netErr = 0;
      state.notBefore = 0;
      state.lastOk = Date.now();
      if (state.demoMode) return;
      readGliders(q);
      balloons(q);
      supplement(q);
      try {
        ingest(ac);
        collect();
      } catch (e) {
        console.error('releve', e && e.message);
      }
      pickTarget();
      render();
    },
    function () {
      state.running = 0;
      state.netErr++;
      state.notBefore = Date.now() + Math.min(30, 6 * state.netErr) * 1e3;
      /* Is the internet working? Ask another service. */ if (Date.now() - lastNet > 1e4)
        httpGet('https://api.open-meteo.com/v1/forecast?latitude=0&longitude=0&current=cloud_cover')
          .catch(function () {})
          .then(render);
      render();
    },
  );
}

/* '' while the last reading is less than 90 s old; otherwise what is really missing: the internet, or only the service that tracks aircraft. */
export function outage() {
  if (!state.netErr || (state.lastOk && Date.now() - state.lastOk < 9e4) || (!state.lastOk && state.netErr < 2))
    return '';
  return Date.now() - lastNet < 45e3 ? 'service' : 'internet';
}
