/* Reading the sky: merge the services, decide when to ask again. */
import { balloons } from './balloons.js';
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
     A meaningless reading is treated the same way, and the services complete each other. Every 5 min another service, each in turn, adds what it alone can see; if it sees clearly more aircraft it goes first (15 min). Same rule in the background watch. */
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
    if (state.serviceIndex && Date.now() - state.sourceAnswerAt > 9e5) state.serviceIndex = 0;
    var count = RADAR.length,
      first = state.serviceIndex,
      tries = 0,
      att = 0,
      finished = false,
      better = null,
      isGood = null,
      blanks = 0,
      rep = 0,
      err,
      whole = Date.now() - state.thinAt > 6e4,
      ctrl = Date.now() - ctrlAt > 3e5,
      dec = ctrl ? state.turnAround++ % (count - 1) : 0,
      timer;
    function keep(i) {
      if (i === state.serviceIndex) return;
      state.serviceIndex = i;
      state.sourceAnswerAt = Date.now();
      try {
        localStorage.setItem('src2', JSON.stringify([i, state.sourceAnswerAt]));
      } catch (e) {}
    }
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      clearTimeout(limit);
      if (isGood) {
        keep(isGood.i);
        state.thinAt = 0;
        STATUS = { n: isGood.n, rep: rep };
        return resolve(isGood.L);
      }
      if (better) {
        state.thinAt = Date.now();
        STATUS = { n: airborne(better), rep: rep };
        return resolve(better);
      }
      if (blanks) {
        if (blanks > 1) {
          emptyAt = Date.now();
          STATUS = { n: 0, rep: blanks };
        } else if (Date.now() - emptyAt > 3e5 || !STATUS.rep || STATUS.n) STATUS = { n: 0, rep: blanks };
        return resolve([]);
      }
      reject(err);
    }
    var limit = setTimeout(finish, 13e3);
    function tryNext() {
      clearTimeout(timer);
      if (finished) return;
      if (tries >= count) {
        if (!att) finish();
        return;
      }
      var index = tries ? (first + 1 + ((tries - 1 + dec) % (count - 1))) % count : first;
      tries++;
      att++;
      timer = setTimeout(tryNext, 2500);
      httpGetJson(RADAR[index](here))
        .then(function (j) {
          if (finished) return;
          var list = parse(j),
            doubtful;
          att--;
          rep++;
          doubtful = airborne(list);
          if (!doubtful) {
            blanks++;
            return isGood || blanks > 2 || Date.now() - emptyAt < 18e4 ? finish() : tryNext();
          }
          if (isThinReading(list)) {
            better = better ? merge(better, list) : list;
            return isGood || !whole ? finish() : tryNext();
          }
          if (!isGood) {
            isGood = { L: list, n: doubtful, i: index };
            if (!ctrl || rep > 1) return finish();
            ctrlAt = Date.now();
            return tryNext();
          }
          if (doubtful > isGood.n * 1.3 + 2) isGood = { L: union(list, isGood.L), n: doubtful, i: index };
          else isGood.L = union(isGood.L, list);
          finish();
        })
        .catch(function (e) {
          att--;
          if (err == null || e !== -1) err = e;
          if (finished) return;
          if (better && !whole) finish();
          else tryNext();
        });
    }
    tryNext();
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
