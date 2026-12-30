/* What the player decides: the squadron of the day, guessing a model, the fleets, the logbook of places, relays with friends.
   Only rules here, no screen. Nothing is drawn at random, nothing owned is ever lost. State kept in Col.game(): sq squadron, gu guesses, rg places, rl relays, fm best fleet steps, xp points earned here. */
var Play = (function () {
  var SLOTS = 5,
    FLOWN = 40,
    ALL_FLOWN = 100,
    GUESSES = 5,
    GUESSED = 10,
    PERFECT = 50,
    SEEN = 20,
    PLACE = 100,
    RELAY = 60,
    FORECAST = 80,
    FLEET_STEPS = [5, 15, 40, 100],
    FLEET_POINTS = [30, 80, 200, 500],
    /* Passes a day to expect, by level of rarity in the world, before knowing better. */
    WORLD = [0, 4, 1.5, 0.5, 0.15, 0.05, 0.02],
    DAY = 864e5,
    pending = [];
  function saved() {
    return Col.game();
  }
  function today() {
    var d = new Date(Date.now());
    d.setHours(0, 0, 0, 0);
    return +d;
  }
  function earn(n) {
    saved().xp = (saved().xp || 0) + n;
  }

  /* ── squadron: five cards chosen by the player; each one that flies above that day moves forward ── */
  function squadron() {
    var G = saved(),
      q = (G.sq = G.sq || { j: today(), L: [], t: {}, f: {} });
    if (q.j !== today()) {
      pending = pending.concat(settle(q));
      /* The same cards stay in place, ready for the new day. */
      q.j = today();
      q.f = {};
      q.c = 0;
      q.L.forEach(function (type) {
        if (type) q.t[type] = q.j;
      });
    }
    return q;
  }
  /* The rarer a model is here, the more its pass counts. A few days of history prove nothing: the rarity in the world counts for a week, then what this phone has really seen takes over. */
  function progress(type, already) {
    var e = Col.get('t', type);
    if (!e) return 1;
    var perDay =
      (e.n - (already || 0) + 7 * WORLD[Math.min(6, Game.r('t', type) || 1)]) / ((Date.now() - e.f) / DAY + 7);
    return perDay >= 3 ? 1 : perDay >= 1 ? 2 : perDay >= 1 / 7 ? 3 : 5;
  }
  function settle(q) {
    var V = Col.all('v'),
      news = [];
    q.L.forEach(function (type) {
      if (!type || q.f[type]) return;
      var pass = 0;
      Object.keys(V).forEach(function (i) {
        var v = V[i];
        if (v.type === type && v.t >= q.t[type] && v.t < q.j + DAY && (!pass || v.t < pass)) pass = v.t;
      });
      if (!pass) return;
      var e = Col.get('t', type),
        /* The pass that has just been counted does not lower the gain that was announced. */ gain = progress(type, 1);
      q.f[type] = [pass, gain];
      e.b = (e.b || 0) + gain;
      saved().sn = (saved().sn || 0) + 1;
      earn(FLOWN);
      news.push(PHR('Squadron: {0} has flown', typeName(type)) + ', +' + FLOWN + ' points');
    });
    if (!q.c && flown(q) === SLOTS) {
      q.c = 1;
      earn(ALL_FLOWN);
      news.unshift('Your whole squadron has flown, +' + ALL_FLOWN + ' points');
    }
    return news;
  }
  function flown(q) {
    return q.L.filter(function (type) {
      return type && q.f[type];
    }).length;
  }
  /* A card that has flown stays until tomorrow; the others can be changed at any time, and count from then on. */
  function enlist(slot, type) {
    var q = squadron();
    if (!Col.has('t', type) || q.L.indexOf(type) >= 0 || q.f[q.L[slot]]) return false;
    while (q.L.length < SLOTS) q.L.push('');
    q.L[slot] = type;
    q.t[type] = Date.now();
    Col.save();
    return true;
  }

  function dismiss(slot) {
    var q = squadron();
    if (!q.L[slot] || q.f[q.L[slot]]) return false;
    delete q.t[q.L[slot]];
    q.L[slot] = '';
    Col.save();
    return true;
  }

  /* ── guess: five silhouettes a day, taken from what flew here ── */
  function family(type) {
    var g = GLO[type] || {},
      name = String(g.n || type);
    if (/^A3[12][0-9]/.test(name) && !/^A310/.test(name)) return 'A320';
    return (g.f || '') + ' ' + name.replace(/^([A-Za-z]*\s?-?\d{2,3}).*$/, '$1');
  }
  function shapeFile(type) {
    var m = MODELS[type] || {};
    return m.x || m.m || type;
  }
  function guesses() {
    var G = saved();
    if (!G.gu || G.gu.j !== today()) G.gu = { j: today(), L: draw(), a: [] };
    return G.gu;
  }
  /* The same questions all day: they depend on the date and on the collection of that moment. */
  function draw() {
    var seed = (Math.round(today() / DAY) * 7919) % 233280,
      drawable = function (type) {
        return GLO[type] && RARE.t[type] && !FAM[type] && Hangar.thumbnailFor(type);
      },
      T = Col.all('t'),
      mine = Object.keys(T)
        .filter(drawable)
        .sort(function (a, b) {
          return T[b].l - T[a].l || (a < b ? -1 : 1);
        })
        .slice(0, 25),
      others = Hangar.types.concat(Object.keys(MODELS)).filter(function (type, i, all) {
        return all.indexOf(type) === i && drawable(type);
      }),
      questions = [];
    function pick(list) {
      seed = (seed * 9301 + 49297) % 233280;
      return list.splice(Math.floor((seed / 233280) * list.length), 1)[0];
    }
    if (mine.length < GUESSES)
      mine = mine.concat(
        others.filter(function (type) {
          return mine.indexOf(type) < 0;
        }),
      );
    var again = missed().filter(drawable);
    while (questions.length < GUESSES && mine.length) {
      var type = again.length ? take(mine, again.shift()) : pick(mine),
        kind = RARE.t[type].u,
        choices = [type],
        distinct = function (candidate) {
          return choices.every(function (c) {
            return family(c) !== family(candidate) && shapeFile(c) !== shapeFile(candidate);
          });
        };
      /* Same kind first, so that it is not too easy; never two models that look the same. */
      [
        function (c) {
          return RARE.t[c].u === kind;
        },
        function () {
          return true;
        },
      ].forEach(function (rule) {
        var pool = others.filter(rule);
        while (choices.length < 4 && pool.length) {
          var candidate = pick(pool);
          if (distinct(candidate)) choices.push(candidate);
        }
      });
      var confused = (saved().gz || {})[type];
      if (confused && choices.indexOf(confused[0]) < 0 && drawable(confused[0])) {
        choices = choices.filter(function (c, i) {
          return !i || (family(c) !== family(confused[0]) && shapeFile(c) !== shapeFile(confused[0]));
        });
        choices.splice(1, choices.length > 3 ? 1 : 0, confused[0]);
      }
      var order = [];
      while (choices.length) order.push(pick(choices));
      questions.push(confused ? [type, order, 1] : [type, order]);
    }
    return questions;
  }
  /* What was missed comes back the days after, two at most, with the model it was mistaken for among the choices. */
  function missed() {
    var Z = saved().gz || {};
    return Object.keys(Z)
      .filter(function (type) {
        return Z[type][1] < today();
      })
      .sort(function (a, b) {
        return Z[a][1] - Z[b][1];
      })
      .slice(0, 2);
  }
  function take(list, type) {
    var at = list.indexOf(type);
    if (at >= 0) list.splice(at, 1);
    return type;
  }
  function answer(type) {
    var g = guesses(),
      q = g.L[g.a.length];
    if (!q) return null;
    var right = q[0] === type;
    var Z = (saved().gz = saved().gz || {});
    if (right) delete Z[q[0]];
    else Z[q[0]] = [type, today()];
    g.a.push(right ? 1 : 0);
    if (right) {
      saved().gn = (saved().gn || 0) + 1;
      earn(GUESSED);
    }
    if (g.a.length === g.L.length && g.a.length === GUESSES && g.a.indexOf(0) < 0) earn(PERFECT);
    Col.save();
    return right;
  }

  /* ── fleets: every single aircraft of an airline, by registration ── */
  function fleets() {
    var O = Col.fleet(),
      A = {};
    Object.keys(O).forEach(function (id) {
      var x = O[id];
      if (!x[1]) return;
      var f = (A[x[1]] = A[x[1]] || { a: x[1], n: 0, t: {}, l: 0 });
      f.n++;
      (f.t[x[0]] = f.t[x[0]] || []).push({ id: id, reg: x[2], t: x[3] });
      f.l = Math.max(f.l, x[3]);
    });
    return Object.keys(A)
      .map(function (a) {
        return A[a];
      })
      .sort(function (x, y) {
        return y.n - x.n || y.l - x.l;
      });
  }
  function fleetStep(n) {
    return FLEET_STEPS.filter(function (s) {
      return n >= s;
    }).length;
  }
  function checkFleets() {
    var G = saved(),
      first = !G.fm,
      best = (G.fm = G.fm || {}),
      news = [];
    fleets().forEach(function (f) {
      var s = fleetStep(f.n);
      if (s <= (best[f.a] || 0)) return;
      for (var i = best[f.a] || 0; i < s; i++) earn(FLEET_POINTS[i]);
      best[f.a] = s;
      if (!first) news.push(PHR('Fleet: {0} aircraft of {1}', FLEET_STEPS[s - 1], AIRLINES[f.a] || f.a));
    });
    return news;
  }

  /* ── places: one stamp per region of the world where something passed above ── */
  function stamp(region, passes, types) {
    types = [].concat(types || []);
    var R = (saved().rg = saved().rg || {}),
      s = R[region.i],
      now = Date.now();
    if (!s) {
      s = R[region.i] = { c: region.c, t: now, n: 0, y: types[0] || '', k: [] };
      earn(PLACE);
      pending.push(PHR('New stamp in your logbook: {0}', region.name) + ', +' + PLACE + ' points');
    }
    s.m = region.name;
    s.l = now;
    s.n += passes;
    if (!s.y && types[0]) s.y = types[0];
    s.k = s.k || knownHere(s, Object.keys(R).length);
    types.forEach(function (type) {
      if (s.k.indexOf(type) < 0) s.k.push(type);
    });
  }
  /* Stamp given before the models were noted: they are certain only while there is a single region. */
  function knownHere(s, regions) {
    var V = Col.all('v'),
      L = [];
    if (regions > 1) return L;
    Object.keys(V).forEach(function (i) {
      if (V[i].type && V[i].l >= s.t && L.indexOf(V[i].type) < 0) L.push(V[i].type);
    });
    return L;
  }
  function places() {
    var R = saved().rg || {};
    return Object.keys(R)
      .map(function (i) {
        return Object.assign({ i: i }, R[i]);
      })
      .sort(function (a, b) {
        return b.t - a.t;
      });
  }

  /* ── relays: the same aircraft, the same day, above a friend and above me ── */
  function relayed(type, friend, name, day) {
    var L = (saved().rl = saved().rl || []),
      known = L.some(function (r) {
        return r.t === type && r.p === friend && r.j === day;
      }),
      e = Col.get('t', type);
    if (known || !e) return false;
    L.push({ t: type, p: friend, n: name, j: day });
    if (L.length > 300) L.shift();
    e.e = (e.e || 0) | 256;
    saved().ln = (saved().ln || 0) + 1;
    earn(RELAY);
    Col.save();
    return true;
  }

  /* ── forecast won against a friend: a version of the card, and a step towards its medal ── */
  function forecast(type) {
    var e = Col.get('t', type);
    if (!e) return;
    e.e = (e.e || 0) | 512;
    e.b = (e.b || 0) + progress(type);
    saved().pn = (saved().pn || 0) + 1;
    earn(FORECAST);
    Col.save();
  }

  /* ── seen with your own eyes: the viewfinder was held on it ── */
  function witness(id, type) {
    var W = (saved().ey = saved().ey || {}),
      e = Col.get('t', type);
    if (!e || W[id] === today()) return false;
    W[id] = today();
    Object.keys(W).forEach(function (i) {
      if (W[i] !== today()) delete W[i];
    });
    e.w = (e.w || 0) + 1;
    e.e = (e.e || 0) | 128;
    saved().wn = (saved().wn || 0) + 1;
    earn(SEEN);
    Col.save();
    return true;
  }

  /* After each addition; what was just achieved, in words. */
  function summary() {
    var before = saved().xp || 0,
      q = squadron(),
      news = pending.concat(settle(q), checkFleets());
    pending = [];
    if ((saved().xp || 0) !== before) Col.save();
    return news;
  }
  return {
    SLOTS: SLOTS,
    FLOWN: FLOWN,
    ALL_FLOWN: ALL_FLOWN,
    GUESSED: GUESSED,
    PERFECT: PERFECT,
    SEEN: SEEN,
    RELAY: RELAY,
    FORECAST: FORECAST,
    FLEET_STEPS: FLEET_STEPS,
    FLEET_POINTS: FLEET_POINTS,
    points: function () {
      return saved().xp || 0;
    },
    count: function (k) {
      return saved()[k] || 0;
    },
    squadron: squadron,
    progress: progress,
    flown: flown,
    enlist: enlist,
    guesses: guesses,
    answer: answer,
    fleets: fleets,
    fleetStep: fleetStep,
    stamp: stamp,
    places: places,
    relayed: relayed,
    witness: witness,
    forecast: forecast,
    dismiss: dismiss,
    summary: summary,
  };
})();
