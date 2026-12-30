/* The game around the collection: rarity, points, levels, discoveries to reveal, wanted notices, challenges.
   Everything is computed again from the collection: nothing unlocked can be lost. D.g = state of the game itself. */
var Game = (function () {
  var NIV = [
    null,
    { n: 'Common', x: 10 },
    { n: 'Uncommon', x: 25 },
    { n: 'Rare', x: 60 },
    { n: 'Epic', x: 150 },
    { n: 'Legendary', x: 400 },
    { n: 'Mythic', x: 1000 },
  ];
  var USE = {
    L: 'Airliners',
    A: 'Business jets',
    G: 'Light aircraft',
    M: 'Military and State',
    H: 'Helicopters',
  };
  var RANKS = [
    [1, 'Curious'],
    [4, 'Lookout'],
    [8, 'Observer'],
    [13, 'Spotter'],
    [20, 'Plane hunter'],
    [28, 'Sky ace'],
    [38, 'Master of the sky'],
    [50, 'Legend'],
  ];
  var ESPR = {
    iss: 6,
    tiangong: 5,
    hubble: 5,
    rocketstage: 1,
    satellite: 2,
    stray: 2,
    meteor: 3,
    fireball: 5,
    asteroid: 4,
    grazer: 6,
    comet: 4,
    greatcomet: 6,
  };
  function rarityOf(k, id, kind) {
    if (k === 's') {
      var e = Col.get('s', id);
      kind = kind || (e && e.kind);
      return ESPR[kind] || (/^roc/.test(kind || '') ? 1 : 2);
    }
    var z = RARE[k][id];
    return z ? z.r : k === 't' ? 1 : 4;
  }
  function saved() {
    return Col.game();
  }
  function base() {
    var x = 0,
      K = ['t', 's'],
      n = 0;
    K.forEach(function (k) {
      var L = Col.all(k);
      Object.keys(L).forEach(function (i) {
        x += NIV[rarityOf(k, i)].x;
        n += L[i].n;
      });
    });
    return { x: x, n: n };
  }
  /* One point per pass, rarity points at the first encounter, challenges and wanted notices. */
  /* Medal of each item, by number of passes; the rarer it is, the fewer it takes. */
  var MED = ['', 'Bronze', 'Silver', 'Gold'],
    MEDAL_STEPS = [0, 1, 3, 8];
  function thresholds(z) {
    return z < 2 ? [5, 25, 100] : z < 3 ? [4, 15, 50] : z < 4 ? [3, 8, 25] : [2, 5, 12];
  }
  function medal(k, id, kind) {
    var e = Col.get(k, id),
      z = rarityOf(k, id, kind),
      S = thresholds(z),
      n = e ? e.n + (e.b || 0) : 0,
      m = S.filter(function (s) {
        return n >= s;
      }).length;
    return { m: m, n: n, d: e ? e.d : null, next: S[m] || 0, z: z };
  }
  function medalPoints() {
    var t = 0;
    ['t', 's'].forEach(function (k) {
      Object.keys(Col.all(k)).forEach(function (i) {
        var m = medal(k, i);
        for (var j = 1; j <= m.m; j++) t += Math.round((NIV[m.z].x * MEDAL_STEPS[j]) / 4);
      });
    });
    return t;
  }
  /* Editions: special versions of an item, earned by the real conditions of the pass. Bits of e.e. */
  var EDITIONS = [
    { b: 1, n: 'Night', d: 'seen between 10 pm and 6 am', x: 1 },
    { b: 2, n: 'Low pass', d: 'seen below 600 m altitude', x: 2 },
    { b: 4, n: 'Zénith', d: 'passed less than 300 m from you', x: 4 },
    { b: 8, n: 'Sunset', d: 'seen while the sun was setting', x: 1 },
    { b: 32, n: 'Full moon', d: 'seen at night, under the full moon', x: 2 },
    { b: 16, n: 'Storm', d: 'seen during a storm', x: 4 },
    { b: 64, n: 'Snow', d: 'seen while it was snowing', x: 5 },
    { b: 128, n: 'Eyewitness', d: 'kept in the ring of the finder as it passed above you, outdoors', x: 3 },
    { b: 256, n: 'Relay', d: 'passed above a friend and above you the same day', x: 4 },
    { b: 512, n: 'Forecast', d: 'its passes guessed better than a friend', x: 4 },
  ];
  /* Versions of a card: the classic one, those given by the real sky, those of the monthly series. Displayed: the classic one, unless another is chosen. */
  var EDITION_ORDER = [512, 256, 64, 16, 4, 128, 32, 2, 8, 1],
    MONTHS = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
  function monthNumber(m) {
    return MONTHS[+m.slice(5) - 1];
  }
  function towards(k, id) {
    var owned = editions(k, id)
        .slice()
        .sort(function (a, b) {
          return EDITION_ORDER.indexOf(a.b) - EDITION_ORDER.indexOf(b.b);
        })
        .map(function (d) {
          return { c: d.b, n: d.n, d: d.d };
        }),
      S = (k === 't' && (saved().se || {})[id]) || [];
    return S.slice()
      .reverse()
      .map(function (m) {
        return {
          c: m,
          n: 'Series: ' + monthNumber(m),
          d: 'earned in the series of ' + monthNumber(m) + ' ' + m.slice(0, 4),
        };
      })
      .concat(owned, [{ c: 0, n: 'Classic', d: '' }]);
  }
  function cur(k, id) {
    var L = towards(k, id),
      c = (saved().vc || {})[k + id];
    return (
      L.find(function (v) {
        return v.c === c;
      }) || L[L.length - 1]
    );
  }
  function chosen(k, id, c) {
    var G = saved();
    (G.vc = G.vc || {})[k + id] = c;
    Col.save();
  }
  /* A card to reveal: always a new card. Evolutions and versions of an owned card are told in one line, never put back in a pack. */
  function keyOf(x) {
    return x.k + x.id + (x.ev ? '|e' + x.ev : '') + (x.ed ? '|v' + x.ed : '');
  }
  function card(x) {
    return { k: x.k, id: x.id, ev: x.ev, ed: x.ed, z: rarityOf(x.k, x.id) };
  }
  function pts(x) {
    var b = NIV[rarityOf(x.k, x.id)].x;
    if (x.ev) return Math.round((b * MEDAL_STEPS[x.ev]) / 4);
    if (x.ed) {
      var d = EDITIONS.find(function (e) {
        return e.b === x.ed;
      });
      return d ? Math.round((b * d.x) / 4) : MPT;
    }
    return b;
  }
  /* Owned cards that gained a medal or a version since last time. On the very first run, what exists is noted without announcing anything. */
  function evolution() {
    var game = saved(),
      firstTime = !game.ev,
      added = 0,
      messages = [];
    if (firstTime) {
      game.ev = {};
      game.eb = {};
    }
    var Q = (game.q = (game.q || []).filter(function (y) {
      return !y.ev && !y.ed;
    }));
    ['t', 's'].forEach(function (k) {
      Object.keys(Col.all(k)).forEach(function (i) {
        var c = k + i,
          m = medal(k, i).m,
          b = k === 't' ? Col.get(k, i).e || 0 : 0,
          a = game.ev[c] || 0,
          v = game.eb[c] || 0;
        if (m <= a && (b | v) === v) return;
        var isNew = Q.some(function (y) {
          return keyOf(y) === c;
        });
        if (!firstTime && !isNew) {
          messages.push(k === 't' ? typeName(i) : Col.get(k, i).name);
        }
        game.ev[c] = Math.max(m, a);
        game.eb[c] = v | b;
        added = 1;
      });
    });
    return { n: added, M: messages };
  }
  /* What the sky was really doing during a pass: Sun and Moon computed, weather recorded (Open-Meteo, hour by hour). Only if we know the user was there. o = position, T = {hour: [weather code, temperature]}. */
  function skies(place, tint, H) {
    var G = saved(),
      now = Date.now(),
      V = Col.all('v'),
      mask = 0;
    if (!G.me || Sky.km(G.me.la, G.me.lo, place.lat, place.lon) > 30) G.me = { la: place.lat, lo: place.lon, t: now };
    function isLate(t) {
      if (t >= G.me.t) return true;
      var j = new Date(t).toISOString().slice(0, 10),
        h = (G.hj || {})[j] && (H || {})[j];
      return !!h && Sky.km(h.ref[0], h.ref[1], place.lat, place.lon) < 10;
    }
    Object.keys(V).forEach(function (i) {
      var v = V[i],
        entry = v.type && Col.get('t', v.type),
        t = v.l;
      if (!entry || !t || t < now - 6048e5 || !isLate(t)) return;
      var s = Sky.sunPos(place, t).alt,
        b = 0;
      if (s > -4 && s < 5 && Sky.sunPos(place, t + 6e5).alt < s) b |= 8;
      if (s < -6) {
        var l = Sky.moonPhase(place, t);
        if (l.gapTo > 168 && l.alt > 5) b |= 32;
      }
      var w = (tint || {})[Math.floor(t / 36e5)];
      if (w) {
        if (w[0] >= 95) b |= 16;
        if ((w[0] >= 71 && w[0] <= 77) || w[0] === 85 || w[0] === 86) b |= 64;
      }
      if (b && ((entry.e || 0) | b) !== entry.e) {
        entry.e = (entry.e || 0) | b;
        mask++;
      }
    });
    if (tint)
      ['t'].forEach(function (k) {
        var L = Col.all(k);
        Object.keys(L).forEach(function (i) {
          var e = L[i],
            w = e.f && !e.mt && tint[Math.floor(e.f / 36e5)];
          if (w && isLate(e.f)) {
            e.mt = w;
            mask++;
          }
        });
      });
    if (mask) Col.save();
    return mask;
  }
  /* Monthly series: eight aircraft drawn from what really passes here; seen during the month, they earn its frame forever. */
  function series() {
    var game = saved(),
      today = new Date(Date.now()),
      month = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2);
    if (game.sm && game.sm.m === month) return game.sm;
    var types = Col.all('t'),
      isUsable = function (t) {
        return RARE.t[t] && GLO[t] && !FAM[t];
      },
      mine = Object.keys(types)
        .filter(isUsable)
        .sort(function (a, b) {
          return types[b].n - types[a].n || (a < b ? -1 : 1);
        });
    if (mine.length < 8) return null;
    var s = ((+month.slice(0, 4) * 12 + +month.slice(5)) * 7919) % 233280,
      chosen = [];
    function pickOne(P, n) {
      P = P.filter(function (t) {
        return chosen.indexOf(t) < 0;
      });
      while (n-- > 0 && P.length) {
        s = (s * 9301 + 49297) % 233280;
        chosen.push(P.splice(Math.floor((s / 233280) * P.length), 1)[0]);
      }
    }
    pickOne(mine.slice(0, 16), 5);
    pickOne(
      mine
        .filter(function (t) {
          return rarityOf('t', t) > 1;
        })
        .slice(0, 12),
      2,
    );
    pickOne(
      Object.keys(game.pr || {})
        .map(function (x) {
          return x.slice(1);
        })
        .filter(function (t) {
          return isUsable(t) && !types[t] && rarityOf('t', t) < 4;
        }),
      1,
    );
    pickOne(mine.slice(0, 30), 8 - chosen.length);
    /* First series: it counts from now; the next ones, from the first of the month. */
    if (game.sm)
      (game.sh = game.sh || []).push({ m: game.sm.m, n: Object.keys(game.sm.f).length, t: game.sm.L.length });
    game.sm = {
      m: month,
      t: game.sm ? +new Date(today.getFullYear(), today.getMonth(), 1) : Date.now(),
      L: chosen,
      f: {},
    };
    Col.save();
    return game.sm;
  }
  var PSM = 600;
  function seriesView() {
    var game = saved(),
      month = series(),
      found = 0;
    seriesView.M = [];
    if (!month) return 0;
    month.L.forEach(function (t) {
      var e = Col.get('t', t);
      if (month.f[t] || !e || e.l < month.t) return;
      month.f[t] = e.l;
      found++;
      var A = (game.se = game.se || {});
      (A[t] = A[t] || []).push(month.m);
      game.mp = (game.mp || 0) + MPT;
      seriesView.M.push(typeName(t));
    });
    if (
      found &&
      !month.ok &&
      month.L.every(function (t) {
        return month.f[t];
      })
    ) {
      month.ok = 1;
      game.mp += PSM;
      found = -1;
    }
    return found;
  }
  function editions(k, id) {
    var e = Col.get(k, id),
      b = (e && e.e) || 0;
    return EDITIONS.filter(function (d) {
      return b & d.b;
    });
  }
  function editionPoints() {
    var t = 0;
    ['t'].forEach(function (k) {
      Object.keys(Col.all(k)).forEach(function (i) {
        editions(k, i).forEach(function (d) {
          t += Math.round((NIV[rarityOf(k, i)].x * d.x) / 4);
        });
      });
    });
    return t;
  }
  /* Score from 40 to 99: the level gives the range, the number of aircraft or routes places it inside. */
  var TR = [0, [40, 54], [55, 67], [68, 78], [79, 87], [88, 94], [95, 99]],
    ratings = {};
  function ratingOf(family, id, kind) {
    var z = rarityOf(family, id, kind),
      tier = TR[z];
    if (family === 's') return id === 'sat:25544' ? tier[1] : Math.round((tier[0] + tier[1]) / 2);
    if (!ratings[family]) {
      ratings[family] = {};
      for (var q = 1; q < 7; q++) {
        var L = Object.keys(RARE[family])
          .filter(function (i) {
            return RARE[family][i].r === q;
          })
          .sort(function (a, b) {
            return RARE[family][b].n - RARE[family][a].n;
          });
        L.forEach(function (i, j) {
          ratings[family][i] = L.length > 1 ? j / (L.length - 1) : 0.5;
        });
      }
    }
    return Math.round(tier[0] + (tier[1] - tier[0]) * (ratings[family][id] || 0));
  }
  /* Daily missions: three small ones, drawn each morning, plus a chest if all three are done. */
  function ofToday() {
    var V = Col.all('v'),
      m = lastDay();
    return Object.keys(V)
      .filter(function (i) {
        return V[i].l >= m;
      })
      .map(function (i) {
        return V[i];
      });
  }
  function lastDay() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return +d;
  }
  function dist(L, f) {
    var o = {};
    L.forEach(function (v) {
      var c = f(v);
      if (c) o[c] = 1;
    });
    return Object.keys(o).length;
  }
  function fromU(u) {
    return function (L) {
      return L.filter(function (v) {
        return RARE.t[v.type] && RARE.t[v.type].u === u;
      }).length;
    };
  }
  var MIS = [
    {
      id: 'l3',
      n: 'See 3 different airliners',
      m: 3,
      v: function (L) {
        return dist(L, function (v) {
          return RARE.t[v.type] && RARE.t[v.type].u === 'L' && v.type;
        });
      },
    },
    {
      id: 'p10',
      n: 'Count 10 aircraft',
      m: 10,
      v: function (L) {
        return L.length;
      },
    },
    {
      id: 't6',
      n: 'See 6 different models',
      m: 6,
      v: function (L) {
        return dist(L, function (v) {
          return v.type;
        });
      },
    },
    { id: 'h1', n: 'See a helicopter', m: 1, v: fromU('H') },
    { id: 'g1', n: 'See a light aircraft', m: 1, v: fromU('G') },
    { id: 'a1', n: 'See a business jet', m: 1, v: fromU('A') },
    {
      id: 'f3',
      n: 'See 3 different manufacturers',
      m: 3,
      v: function (L) {
        return dist(L, function (v) {
          return GLO[v.type] && GLO[v.type].f;
        });
      },
    },
    {
      id: 'z2',
      n: 'See an aircraft pass within 2 km of you',
      m: 1,
      v: function (L) {
        return L.filter(function (v) {
          return v.d != null && v.d <= 2;
        }).length;
      },
    },
    {
      id: 'r2',
      n: 'See 2 uncommon or better aircraft',
      m: 2,
      v: function (L) {
        return L.filter(function (v) {
          return v.type && rarityOf('t', v.type) > 1;
        }).length;
      },
    },
    {
      id: 'am',
      n: 'See an aircraft before 8 am',
      m: 1,
      v: function (L) {
        return L.filter(function (v) {
          return new Date(v.t).getHours() < 8;
        }).length;
      },
    },
  ];
  function missions() {
    var game = saved(),
      day = lastDay();
    if (
      !game.mj ||
      game.mj.j !== day ||
      game.mj.L.some(function (i) {
        return !MIS.some(function (m) {
          return m.id === i;
        });
      })
    ) {
      var s = (Math.round(day / 864e5) * 7919) % 233280,
        P = MIS.filter(function (m) {
          return m.id !== 'am' || new Date().getHours() < 7;
        }),
        o = [];
      while (o.length < 3) {
        s = (s * 9301 + 49297) % 233280;
        o.push(P.splice(Math.floor((s / 233280) * P.length), 1)[0].id);
      }
      game.mj = { j: day, L: o, f: {}, v: {} };
      Col.save();
    }
    var D = ofToday();
    return game.mj.L.map(function (id) {
      var m = MIS.find(function (z) {
          return z.id === id;
        }),
        v = Math.max(game.mj.v[id] || 0, m.v(D));
      game.mj.v[id] = v;
      return { id: id, n: m.n, m: m.m, v: Math.min(v, m.m), ok: !!game.mj.f[id] };
    });
  }
  var MPT = 40,
    VAULT = 100;
  var PAL = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master'];
  /* Airlines are no longer collected: the points they had earned are counted once and for all, the level does not drop. */
  function before() {
    var game = saved();
    if (game.an == null) {
      var total = 0,
        A = Col.all('a');
      Object.keys(A).forEach(function (i) {
        var z = RARE.a[i] ? RARE.a[i].r : 4,
          S = thresholds(z),
          e = A[i];
        total += NIV[z].x;
        S.forEach(function (q, j) {
          if (e.n >= q) total += Math.round((NIV[z].x * MEDAL_STEPS[j + 1]) / 4);
        });
        EDITIONS.forEach(function (d) {
          if ((e.e || 0) & d.b) total += Math.round((NIV[z].x * d.x) / 4);
        });
      });
      ['cies', 'pays', 'liv'].forEach(function (i) {
        for (var j = 0; j < ((game.pf || {})[i] || 0); j++) total += [40, 80, 150, 300, 600, 1000][j];
      });
      var X = { cie: 400, low: 300, med: 400, cargo: 400 };
      Object.keys(X).forEach(function (i) {
        if ((game.set || {})[i]) total += X[i];
      });
      game.an = total;
    }
    return game.an;
  }
  function points() {
    var b = base(),
      t =
        b.x + b.n + (saved().wb || 0) + medalPoints() + editionPoints() + (saved().mp || 0) + before() + Play.points();
    CHALLENGES.forEach(function (d) {
      t += d.pal.slice(0, isDone(d)).reduce(function (s, p, i) {
        return s + reward(d, i);
      }, 0);
    });
    SETS.forEach(function (s) {
      if ((saved().set || {})[s.id]) t += s.x;
    });
    return t;
  }
  /* Calibrated by simulation (node tools/level-simulation.js): level 3 on the first day, 11 in a week, 19 in a month, 41 in a year. */
  function threshold(n) {
    return Math.round((160 * Math.pow(n - 1, 1.8)) / 10) * 10;
  }
  function level(p) {
    var n = 1;
    while (threshold(n + 1) <= p) n++;
    var R = RANKS[0][1];
    RANKS.forEach(function (z) {
      if (n >= z[0]) R = z[1];
    });
    return { n: n, rank: R, p: p, a: p - threshold(n), b: threshold(n + 1) - threshold(n) };
  }
  function count(k, f) {
    return Object.keys(Col.all(k)).filter(
      f ||
        function () {
          return true;
        },
    ).length;
  }
  function addPoints(z) {
    return ['t', 's'].reduce(function (s, k) {
      return (
        s +
        count(k, function (i) {
          return rarityOf(k, i) >= z;
        })
      );
    }, 0);
  }
  /* Object categories: L airliners, A business, G light, M military and state, H helicopters (military included), S space. */
  function cat(x, c) {
    if (!c) return true;
    if (typeof x !== 'string') return c === 'S';
    var u = RARE.t[x] ? RARE.t[x].u : '';
    return c === 'H' ? u === 'H' || (!!GLO[x] && GLO[x].c === 'H') : u === c;
  }
  function use(u) {
    return count('t', function (t) {
      return cat(t, u);
    });
  }
  function seenWith(f) {
    var V = Col.all('v'),
      n = 0;
    Object.keys(V).forEach(function (i) {
      n = Math.max(n, f(V[i]));
    });
    return n;
  }
  function counter(id, name, description, steps, key) {
    return {
      id: id,
      n: name,
      d: description,
      pal: steps,
      v: function () {
        return Play.count(key);
      },
    };
  }
  var CHALLENGES = [
    {
      id: 'types',
      n: 'Hangar tour',
      d: 'different aircraft',
      pal: [5, 10, 25, 50, 100, 200],
      v: function () {
        return count('t');
      },
    },
    {
      id: 'civ',
      n: 'Main lines',
      d: 'different airliners',
      pal: [3, 8, 15, 30, 60],
      v: function () {
        return use('L');
      },
    },
    {
      id: 'leger',
      n: 'Flying club spirit',
      d: 'different light aircraft',
      pal: [2, 5, 12, 30, 60],
      v: function () {
        return use('G');
      },
    },
    {
      id: 'marq',
      n: 'Every workshop',
      d: 'different manufacturers',
      pal: [3, 8, 15, 30, 60],
      v: function () {
        return dist(Object.keys(Col.all('t')), function (t) {
          return GLO[t] && GLO[t].f;
        });
      },
    },
    {
      id: 'pass',
      n: 'Heavy traffic',
      d: 'passes in your circle',
      pal: [10, 100, 500, 1000, 5000],
      v: function () {
        return base().n;
      },
    },
    {
      id: 'rare',
      n: 'Eagle eye',
      d: 'rare or better finds',
      pal: [1, 5, 15, 40, 100],
      v: function () {
        return addPoints(3);
      },
    },
    {
      id: 'epic',
      n: 'Lucky strike',
      d: 'epic or better finds',
      pal: [1, 3, 10, 30],
      v: function () {
        return addPoints(4);
      },
    },
    {
      id: 'leg',
      n: 'Day of glory',
      d: 'legendary or better finds',
      pal: [1, 3, 10],
      v: function () {
        return addPoints(5);
      },
    },
    {
      id: 'esp',
      n: 'Head in the stars',
      d: 'different space objects',
      pal: [1, 5, 15, 40],
      v: function () {
        return count('s');
      },
    },
    {
      id: 'iss',
      n: 'Hello, crew',
      d: 'passes of the Space Station',
      pal: [1, 3, 8],
      v: function () {
        var e = Col.get('s', 'sat:25544');
        return e ? e.n : 0;
      },
    },
    {
      id: 'heli',
      n: 'Rotary wings',
      d: 'different helicopters',
      pal: [1, 3, 6, 12],
      v: function () {
        return use('H');
      },
    },
    {
      id: 'mil',
      n: 'Roundels',
      d: 'different military and State aircraft',
      pal: [1, 3, 8, 15],
      v: function () {
        return use('M');
      },
    },
    {
      id: 'biz',
      n: 'Red carpet',
      d: 'different business jets',
      pal: [1, 5, 10, 25],
      v: function () {
        return use('A');
      },
    },
    {
      id: 'quad',
      n: 'Four engines',
      d: 'different four-engine jets',
      pal: [1, 3, 5],
      v: function () {
        return count('t', function (t) {
          return GLO[t] && GLO[t].c === 'J' && GLO[t].m[0] === '4';
        });
      },
    },
    {
      id: 'suite',
      n: 'Never empty-handed',
      d: 'days in a row with a new find',
      pal: [2, 4, 7, 14, 30],
      v: function () {
        var o = {},
          m = 0;
        ['t', 's'].forEach(function (k) {
          var L = Col.all(k);
          Object.keys(L).forEach(function (i) {
            if (L[i].f > 1e12) o[Math.round(firstDay(L[i].f) / 864e5)] = 1;
          });
        });
        Object.keys(o).forEach(function (d) {
          d = +d;
          if (o[d - 1]) return;
          var n = 1;
          while (o[d + n]) n++;
          m = Math.max(m, n);
        });
        return m;
      },
    },
    {
      id: 'med',
      n: 'Wall of medals',
      d: 'gold medals',
      pal: [1, 5, 15, 40, 100],
      v: function () {
        var n = 0;
        ['t', 's'].forEach(function (k) {
          Object.keys(Col.all(k)).forEach(function (i) {
            if (medal(k, i).m === 3) n++;
          });
        });
        return n;
      },
    },
    {
      id: 'zen',
      n: 'Right overhead',
      d: 'Zénith editions',
      pal: [1, 5, 15, 40, 100],
      v: function () {
        return ['t'].reduce(function (s, k) {
          return (
            s +
            count(k, function (i) {
              return (Col.get(k, i).e || 0) & 4;
            })
          );
        }, 0);
      },
    },
    counter('oracle', 'Forecaster', 'forecasts won against a friend', [1, 5, 15, 40], 'pn'),
    counter('squad', 'Squadron leader', 'cards of your squadron that flew', [5, 25, 100, 300], 'sn'),
    counter('eyes', 'With your own eyes', 'aircraft held in the finder', [1, 10, 50, 200], 'wn'),
    counter('guess', 'Trained eye', 'models recognised by their shape', [10, 50, 200, 600], 'gn'),
    counter('relay', 'Passing the baton', 'aircraft shared with a friend', [1, 10, 50], 'ln'),
    {
      id: 'fleet',
      n: 'Fleet manager',
      d: 'single aircraft, by registration',
      pal: [50, 200, 1000, 3000],
      v: function () {
        return Object.keys(Col.fleet()).length;
      },
    },
    {
      id: 'places',
      n: 'Globetrotter',
      d: 'regions stamped in your logbook',
      pal: [2, 5, 15, 40],
      v: function () {
        return Play.places().length;
      },
    },
    {
      id: 'nuit',
      n: 'Night owl',
      d: 'aircraft seen between midnight and 5 am',
      pal: [1, 10, 40],
      v: function () {
        var V = Col.all('v');
        return Object.keys(V).filter(function (i) {
          return new Date(V[i].l).getHours() < 5;
        }).length;
      },
    },
    {
      id: 'fid',
      n: 'Old friend',
      d: 'passes of the same aircraft',
      pal: [3, 10, 25],
      v: function () {
        return seenWith(function (v) {
          return v.n;
        });
      },
    },
    {
      id: 'jour',
      n: 'Rush hour',
      d: 'aircraft in a single day',
      pal: [10, 30, 80],
      v: function () {
        var V = Col.all('v'),
          o = {},
          m = 0;
        Object.keys(V).forEach(function (i) {
          var j = new Date(V[i].l).toDateString();
          o[j] = (o[j] || 0) + 1;
          m = Math.max(m, o[j]);
        });
        return m;
      },
    },
  ];
  /* Series of aircraft to complete. */
  var SETS = [
    ['a320', 'The A320 family', 'A318 A319 A320 A321 A19N A20N A21N', 300],
    ['b737', 'The 737 family', 'B737 B738 B739 B37M B38M', 300],
    ['long', 'Long-haul giants', 'A332 A333 A339 A359 A35K A388 B744 B748 B772 B77W B788 B789 B78X', 800],
    ['reg', 'Regionals', 'AT75 AT76 DH8D CRJ9 E170 E190 E195 BCS3', 500],
    ['quatre', 'Four-engine jets', 'A343 A346 A388 B744 B748 A124 C17', 900],
    ['club', 'The flying club', 'DR40 C152 C172 C182 P28A DA40 SR22', 400],
    ['heli', 'The rescuers', 'EC35 EC45 AS50 A139 EC30', 400],
    ['helimil', 'Military rotors', 'NH90 TIGR AS32 EC25 GAZL H60 H47', 900],
    ['chasse', 'The fighters', 'RFAL MIR2 EUFI F16 F18S F35', 1200],
    ['mil', 'The Air Force', 'RFAL MIR2 AJET A400 C130 C30J PC21 A332', 900],
    ['feu', 'Firefighters of the sky', 'CL2T DH8D AT8T BE20 EC45', 700],
    ['biz', 'The jet set', 'C25A C510 C56X E55P F2TH FA7X CL60 GLEX GLF6 PC24', 600],
    ['anciens', 'The legends', 'DC3 AN2 T6 SPIT P51 DH82 J3', 1500],
  ].map(function (s) {
    return {
      id: s[0],
      n: s[1],
      k: 't',
      L: s[2].split(' ').filter(function (i) {
        return GLO[i];
      }),
      x: s[3],
    };
  });
  /* The highest value ever reached is the reference. */
  function val(d) {
    var m = saved().m || (saved().m = {}),
      v = d.v();
    if (v > (m[d.id] || 0)) m[d.id] = v;
    return m[d.id] || 0;
  }
  function isDone(d) {
    var v = val(d);
    return d.pal.filter(function (p) {
      return v >= p;
    }).length;
  }
  function reward(d, i) {
    return [40, 80, 150, 300, 600, 1000][i];
  }
  /* What is flying right now around the real position (reading area, wider than the circle): only used to offer reachable targets. */
  function zone(L) {
    var G = saved(),
      p = G.pr || (G.pr = {}),
      n = 0;
    L.forEach(function (v) {
      if (v.type && RARE.t[v.type] && !p['t' + v.type]) {
        p['t' + v.type] = 1;
        n++;
      }
    });
    if (Object.keys(p).length > 400) G.pr = {};
    if (n) Col.save();
  }
  /* Wanted notices: three targets a week, from the most common to the rarest, renewed on Monday. */
  function monday(t) {
    var d = new Date(t);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return +d;
  }
  function notices() {
    var game = saved(),
      week = monday(Date.now());
    if (
      !game.w ||
      game.w.s !== week ||
      game.w.L.some(function (c) {
        return c[0] !== 't' || (!c[2] && unfindable(c[1]));
      })
    ) {
      var taken = [],
        seed = (week / 864e5) | 0;
      function pickNotice(family, z, count) {
        var pr = saved().pr || {};
        for (; z <= 5; z++) {
          var candidates = Object.keys(RARE[family]).filter(function (i) {
              return (
                RARE[family][i].r === z &&
                !Col.has(family, i) &&
                !(family === 't' && (Col.eu(i) || unfindable(i))) &&
                taken.indexOf(i) < 0
              );
            }),
            L2 = candidates.filter(function (i) {
              return pr[family + i];
            });
          if (L2.length) candidates = L2;
          candidates = candidates
            .sort(function (a, b) {
              return RARE[family][b].n - RARE[family][a].n;
            })
            .slice(0, count);
          if (candidates.length) {
            seed = (seed * 9301 + 49297) % 233280;
            var i = candidates[Math.floor((seed / 233280) * candidates.length)];
            taken.push(i);
            return [family, i, 0];
          }
        }
        return null;
      }
      game.w = {
        s: week,
        t: Date.now(),
        L: [pickNotice('t', 1, 8), pickNotice('t', 2, 20), pickNotice('t', 3, 30)].filter(Boolean),
      };
      Col.save();
    }
    return game.w;
  }
  function bonus(c) {
    return 2 * NIV[rarityOf(c[0], c[1])].x + 40;
  }
  /* Call after each addition: ticks the targets and series; returns what was just achieved, in words. */
  function firstDay(t) {
    var d = new Date(t);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function summary() {
    var game = saved(),
      w = notices(),
      messages = [],
      changed = 0;
    messages = Play.summary();
    w.L.forEach(function (c) {
      if (!c[2] && Col.has(c[0], c[1])) {
        c[2] = Date.now();
        game.wb = (game.wb || 0) + bonus(c);
        messages.push('Bounty collected');
        changed = 1;
      }
    });
    var ms = missions(),
      nf = 0;
    ms.forEach(function (m) {
      if (m.ok) nf++;
      else if (m.v >= m.m) {
        game.mj.f[m.id] = 1;
        game.mp = (game.mp || 0) + MPT;
        nf++;
        changed = 1;
        messages.push('Mission of the day completed: ' + m.n);
      }
    });
    if (nf === 3 && !game.mj.c) {
      game.mj.c = 1;
      game.mp += VAULT;
      changed = 1;
      messages.unshift('All three missions of the day are done, +' + VAULT + ' points');
    }
    game.set = game.set || {};
    SETS.forEach(function (s) {
      if (
        !game.set[s.id] &&
        s.L.length &&
        s.L.every(function (i) {
          return Col.has(s.k, i);
        })
      ) {
        game.set[s.id] = Date.now();
        messages.push('Series complete: ' + s.n);
        (game.qd = game.qd || []).push({ s: s.id });
        changed = 1;
      }
    });
    game.pf = game.pf || {};
    CHALLENGES.forEach(function (d) {
      var f = isDone(d);
      if (f > (game.pf[d.id] || 0)) {
        game.pf[d.id] = f;
        if (game.vu) {
          messages.push('Trophy: ' + PAL[f - 1].toLowerCase() + ': ' + d.n);
          (game.qd = game.qd || []).push({ d: d.id, l: f });
        }
        changed = 1;
      }
    });
    if (!game.vu) {
      game.vu = 1;
      changed = 1;
    }
    var sv = seriesView(),
      ev = evolution();
    if (sv || ev.n) changed = 1;
    ev.M = seriesView.M.concat(ev.M).filter(function (x, i, L) {
      return L.indexOf(x) === i;
    });
    if (ev.M.length)
      messages.push(ev.M.length > 1 ? PHR('{0} upgraded cards', ev.M.length) : PHR('Upgraded card: {0}', ev.M[0]));
    if (sv < 0) messages.unshift('Series: ' + monthNumber(game.sm.m) + ' completed, +' + PSM + ' points');
    if (changed) Col.save();
    return messages;
  }
  /* Discoveries not revealed yet. */
  function file() {
    return (saved().q || []).filter(function (x) {
      return x.k !== 'a' && !x.ev && !x.ed && Col.has(x.k, x.id);
    });
  }
  function empty(L) {
    var G = saved();
    G.q = (G.q || []).filter(function (x) {
      return !L.some(function (y) {
        return keyOf(y) === keyOf(x);
      });
    });
    clearTimeout(empty.t);
    empty.t = setTimeout(function () {
      Col.save();
      if (window.ZENITH && ZENITH.badgeDot) ZENITH.badgeDot();
    }, 400);
  }
  /* Highest elevation of a satellite seen from here: some never climb enough. */
  function maxEl(s, lat) {
    var i = s.rec.inclo;
    if (i > Math.PI / 2) i = Math.PI - i;
    var c = Math.max(0, (Math.abs(lat) * Math.PI) / 180 - i);
    if (!c) return 90;
    var a = Math.pow(398600.4 / Math.pow(s.rec.no / 60, 2), 1 / 3),
      k = 6371 / a;
    return (Math.atan2(Math.cos(c) - k, Math.sin(c)) * 180) / Math.PI;
  }
  function tropha() {
    var G = saved(),
      q = (G.qd || []).filter(function (x) {
        return x.d
          ? CHALLENGES.some(function (d) {
              return d.id === x.d;
            })
          : SETS.some(function (z) {
              return z.id === x.s;
            });
      });
    G.qd = [];
    return q;
  }
  return {
    medN: function (z, n) {
      return thresholds(z).filter(function (s) {
        return n >= s;
      }).length;
    },
    vers: towards,
    cur: cur,
    chosen: chosen,
    keyOf: keyOf,
    card: card,
    pts: pts,
    skies: skies,
    series: series,
    monthNumber: monthNumber,
    PSM: PSM,
    cat: cat,
    zone: zone,
    NIV: NIV,
    ED: EDITIONS,
    editions: editions,
    ratingOf: ratingOf,
    missions: missions,
    MPT: MPT,
    VAULT: VAULT,
    MED: MED,
    PAL: PAL,
    med: medal,
    tropha: tropha,
    threshold: threshold,
    USE: USE,
    RANKS: RANKS,
    CHALLENGES: CHALLENGES,
    SETS: SETS,
    r: rarityOf,
    points: points,
    level: level,
    val: val,
    isDone: isDone,
    reward: reward,
    notices: notices,
    bonus: bonus,
    bilan: summary,
    file: file,
    empty: empty,
    maxEl: maxEl,
    monday: monday,
  };
})();
