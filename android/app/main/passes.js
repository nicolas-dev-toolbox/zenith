/* Next passes of the satellites, computed in a Worker. */
import { awayPasses, awayPeriod } from './away.js';
import { byId } from './base.js';
import { badgeDot, present } from './collecting.js';
import { cfg, saveSettings } from './config.js';
import { SideText } from './distances.js';
import { satAll } from './satellites.js';
import { settings } from './settings.js';
import { state } from './state.js';
import { clockTime } from './words.js';

/* Passes computed in a Worker: the screen must never wait for them. Fallback if the Worker is refused: one day of one object at a time, and nothing while the Hangar is open. */
var passWorker = null;
var queueLength = 0;
var queue = {};
function thread() {
  if (!passWorker)
    passWorker = Promise.all(
      ['satellite.min.js', 'sky.js'].map(function (f) {
        return fetch(f).then(function (r) {
          if (!r.ok) throw 0;
          return r.text();
        });
      }),
    ).then(function (T) {
      var worker = new Worker(
        URL.createObjectURL(
          new Blob(
            [
              'var window=self;' +
                T.join('\n') +
                ';onmessage=function(e){var m=e.data,R=[];m.s.forEach(function(r){try{Sky.survols(r,m.o,m.a,m.b,m.r).forEach(function(c){R.push([r.id,c])})}catch(x){}});postMessage({n:m.n,R:R})}',
            ],
            { type: 'text/javascript' },
          ),
        ),
      );
      worker.onmessage = function (e) {
        var f = queue[e.data.n];
        delete queue[e.data.n];
        if (f) f.ok(e.data.R);
      };
      worker.onerror = function () {
        var Q = queue;
        queue = {};
        passWorker = Promise.reject();
        passWorker.catch(function () {});
        Object.keys(Q).forEach(function (n) {
          Q[n].ko();
        });
      };
      return worker;
    });
  return passWorker;
}

function overfly(from, to, onPass, finished) {
  var place = { lat: state.position.lat, lon: state.position.lon, alt: state.position.alt },
    queueOfSats = state.satellites.slice(),
    satelliteById = {};
  queueOfSats.forEach(function (s) {
    satelliteById[s.id] = s;
  });
  function slow() {
    var Q = [];
    queueOfSats.forEach(function (s) {
      for (var t = from; t < to; t += 864e5) Q.push([s, t, Math.min(to, t + 864e5)]);
    });
    (function go() {
      if (byId('hg').hidden) {
        var t1 = performance.now();
        while (Q.length && performance.now() - t1 < 5) {
          var q = Q.shift();
          Sky.overflights(q[0], place, q[1], q[2], cfg.radius).forEach(function (c) {
            onPass(q[0], c);
          });
        }
      }
      if (Q.length) setTimeout(go, 30);
      else finished();
    })();
  }
  if (window.__noStream) return slow();
  thread()
    .then(function (w) {
      var n = ++queueLength;
      queue[n] = {
        ok: function (R) {
          R.forEach(function (r) {
            onPass(satelliteById[r[0]], r[1]);
          });
          finished();
        },
        ko: slow,
      };
      w.postMessage({
        n: n,
        s: queueOfSats.map(function (s) {
          return { id: s.id, rec: s.rec };
        }),
        o: place,
        a: from,
        b: to,
        r: cfg.radius,
      });
    })
    .catch(slow);
}

/* Space objects that passed while away: same rule as aircraft, the ground point under the object entered the circle, day or night, lit or not. "satVu" = how far they were really counted: it only moves once the computation ended with every orbit, so nothing is lost if the app closes or orbits are missing (3 days at most). */
export function scanSats() {
  if (!state.scanFrom || !state.position || !satAll || state.demoMode) return;
  var a = Math.max(state.scanFrom, Date.now() - 2592e5),
    end = Date.now(),
    count = awayPeriod.n,
    got = 0,
    V = [];
  state.scanFrom = 0;
  if (end - a < 3e4) return;
  overfly(
    a,
    end,
    function (s, c) {
      V.push([s, c]);
    },
    function () {
      V.sort(function (x, y) {
        return x[1].t - y[1].t;
      }).forEach(function (v) {
        var s = v[0],
          c = v[1],
          nu = !Col.has('s', s.id),
          q = Sky.sat(s, state.position, c.t);
        if (Col.space(s, c.t, c.d) && awayPeriod.n === count) {
          awayPasses.push({
            sp: 1,
            id: s.id,
            name: s.name,
            kind: Col.kind(s),
            alt: q ? q.h * 1000 : 0,
            d: c.d,
            t: c.t,
            nt: nu,
          });
          got = 1;
        }
      });
      try {
        localStorage.setItem('satVu', end);
      } catch (e) {}
      unseen();
      if (got && awayPeriod.n === count) {
        Col.news();
        awayPasses.sort(function (x, y) {
          return y.t - x.t;
        });
        if (window.Hangar && Hangar.refresh) Hangar.refresh();
        badgeDot();
        present();
      }
    },
  );
}

/* Next passes, 5 days: shown in the settings and details, and handed to the background watch. */
/* Announced as never seen: only the first coming pass of an object missing from the collection. */
export function unseen() {
  var seen = {};
  state.passes.forEach(function (p) {
    p.nu = !Col.has('s', p.id) && !seen[p.id];
    seen[p.id] = 1;
  });
  cfg.passes = state.passes;
  saveSettings(false);
}

export function nextOnes() {
  if (!state.position || !state.satellites.length) return;
  var t = Date.now(),
    coming = [];
  overfly(
    t,
    t + 432e6,
    function (s, c) {
      var q = Sky.sat(s, state.position, c.t);
      coming.push({
        id: s.id,
        name: s.name,
        t: c.t,
        d: c.d,
        text:
          SideText(c.d) +
          ', à ' +
          clockTime(c.t) +
          (q && q.lit && Sky.sunAlt(state.position, c.t) < -6 ? '. Visible to the naked eye, look up' : ''),
      });
    },
    function () {
      state.passes = coming.sort(function (a, b) {
        return a.t - b.t;
      });
      unseen();
      if (!byId('set').hidden) settings();
    },
  );
}
