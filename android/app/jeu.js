/* The game around the collection: rarity, points, levels, discoveries to reveal, wanted notices, challenges.
   Everything is computed again from the collection: nothing unlocked can be lost. D.g = state of the game itself. */
var Jeu = (function () {
  var NIV = [
    null,
    { n: 'Commun', x: 10 },
    { n: 'Peu commun', x: 25 },
    { n: 'Rare', x: 60 },
    { n: 'Épique', x: 150 },
    { n: 'Légendaire', x: 400 },
    { n: 'Mythique', x: 1000 },
  ];
  var USE = {
    L: 'Avions de ligne',
    A: 'Avions d\u2019affaires',
    G: 'Avions légers',
    M: 'Militaires et État',
    H: 'Hélicoptères',
  };
  var RANG = [
    [1, 'Curieux'],
    [4, 'Guetteur'],
    [8, 'Observateur'],
    [13, 'Spotter'],
    [20, 'Chasseur d\u2019avions'],
    [28, 'As du ciel'],
    [38, 'Maître du ciel'],
    [50, 'Légende'],
  ];
  var ESPR = { iss: 6, tiangong: 5, hubble: 5, fusee: 1, satellite: 2 };
  function r(k, id, kind) {
    if (k === 's') {
      var e = Col.get('s', id);
      kind = kind || (e && e.kind);
      return ESPR[kind] || (/fus/i.test(kind || '') ? 1 : 2);
    }
    var z = RARE[k][id];
    return z ? z.r : k === 't' ? 1 : 4;
  }
  function g() {
    return Col.game();
  }
  function base() {
    var x = 0,
      K = ['t', 's'],
      n = 0;
    K.forEach(function (k) {
      var L = Col.all(k);
      Object.keys(L).forEach(function (i) {
        x += NIV[r(k, i)].x;
        n += L[i].n;
      });
    });
    return { x: x, n: n };
  }
  /* One point per pass, rarity points at the first encounter, challenges and wanted notices. */
  /* Medal of each item, by number of passes; the rarer it is, the fewer it takes. */
  var MED = ['', 'Bronze', 'Argent', 'Or'],
    MX = [0, 1, 3, 8];
  function thresholds(z) {
    return z < 2 ? [5, 25, 100] : z < 3 ? [4, 15, 50] : z < 4 ? [3, 8, 25] : [2, 5, 12];
  }
  function medal(k, id, kind) {
    var e = Col.get(k, id),
      z = r(k, id, kind),
      S = thresholds(z),
      n = e ? e.n : 0,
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
        for (var j = 1; j <= m.m; j++) t += Math.round((NIV[m.z].x * MX[j]) / 4);
      });
    });
    return t;
  }
  /* Editions: special versions of an item, earned by the real conditions of the pass. Bits of e.e. */
  var ED = [
    { b: 1, n: 'Nuit', d: 'croisé entre 22 h et 6 h', x: 1 },
    { b: 2, n: 'Rase-mottes', d: 'croisé à moins de 600 m d\u2019altitude', x: 2 },
    { b: 4, n: 'Zénith', d: 'passé à moins de 300 m à côté de toi', x: 4 },
    { b: 8, n: 'Coucher de soleil', d: 'croisé pendant que le soleil se couchait', x: 1 },
    { b: 32, n: 'Pleine lune', d: 'croisé la nuit, sous la pleine lune', x: 2 },
    { b: 16, n: 'Orage', d: 'croisé pendant un orage', x: 4 },
    { b: 64, n: 'Neige', d: 'croisé pendant qu\u2019il neigeait', x: 5 },
  ];
  /* Versions of a card: the classic one, those given by the real sky, those of the monthly series. Displayed: the classic one, unless another is chosen. */
  var RV = [64, 16, 4, 32, 2, 8, 1],
    MOIS = [
      'janvier',
      'février',
      'mars',
      'avril',
      'mai',
      'juin',
      'juillet',
      'août',
      'septembre',
      'octobre',
      'novembre',
      'décembre',
    ];
  function monthNumber(m) {
    return MOIS[+m.slice(5) - 1];
  }
  function towards(k, id) {
    var L = editions(k, id)
        .slice()
        .sort(function (a, b) {
          return RV.indexOf(a.b) - RV.indexOf(b.b);
        })
        .map(function (d) {
          return { c: d.b, n: d.n, d: d.d };
        }),
      S = (k === 't' && (g().se || {})[id]) || [];
    return S.slice()
      .reverse()
      .map(function (m) {
        return { c: m, n: 'Série de ' + monthNumber(m), d: 'gagnée dans la série de ' + monthNumber(m) + ' ' + m.slice(0, 4) };
      })
      .concat(L, [{ c: 0, n: 'Classique', d: '' }]);
  }
  function cur(k, id) {
    var L = towards(k, id),
      c = (g().vc || {})[k + id];
    return (
      L.find(function (v) {
        return v.c === c;
      }) || L[L.length - 1]
    );
  }
  function chosen(k, id, c) {
    var G = g();
    (G.vc = G.vc || {})[k + id] = c;
    Col.save();
  }
  /* A card to reveal: always a new card. Evolutions and versions of an owned card are told in one line, never put back in a pack. */
  function keyOf(x) {
    return x.k + x.id + (x.ev ? '|e' + x.ev : '') + (x.ed ? '|v' + x.ed : '');
  }
  function card(x) {
    return { k: x.k, id: x.id, ev: x.ev, ed: x.ed, z: r(x.k, x.id) };
  }
  function pts(x) {
    var b = NIV[r(x.k, x.id)].x;
    if (x.ev) return Math.round((b * MX[x.ev]) / 4);
    if (x.ed) {
      var d = ED.find(function (e) {
        return e.b === x.ed;
      });
      return d ? Math.round((b * d.x) / 4) : MPT;
    }
    return b;
  }
  /* Owned cards that gained a medal or a version since last time. On the very first run, what exists is noted without announcing anything. */
  function evolution() {
    var G = g(),
      nu = !G.ev,
      n = 0,
      M = [];
    if (nu) {
      G.ev = {};
      G.eb = {};
    }
    var Q = (G.q = (G.q || []).filter(function (y) {
      return !y.ev && !y.ed;
    }));
    ['t', 's'].forEach(function (k) {
      Object.keys(Col.all(k)).forEach(function (i) {
        var c = k + i,
          m = medal(k, i).m,
          b = k === 't' ? Col.get(k, i).e || 0 : 0,
          a = G.ev[c] || 0,
          v = G.eb[c] || 0;
        if (m <= a && (b | v) === v) return;
        var isNew = Q.some(function (y) {
          return keyOf(y) === c;
        });
        if (!nu && !isNew) {
          M.push(k === 't' ? typeName(i) : Col.get(k, i).name);
        }
        G.ev[c] = Math.max(m, a);
        G.eb[c] = v | b;
        n = 1;
      });
    });
    return { n: n, M: M };
  }
  /* What the sky was really doing during a pass: Sun and Moon computed, weather recorded (Open-Meteo, hour by hour). Only if we know the user was there. o = position, T = {hour: [weather code, temperature]}. */
  function skies(o, T, H) {
    var G = g(),
      now = Date.now(),
      V = Col.all('v'),
      n = 0;
    if (!G.me || Sky.km(G.me.la, G.me.lo, o.lat, o.lon) > 30) G.me = { la: o.lat, lo: o.lon, t: now };
    function la(t) {
      if (t >= G.me.t) return true;
      var j = new Date(t).toISOString().slice(0, 10),
        h = (G.hj || {})[j] && (H || {})[j];
      return !!h && Sky.km(h.ref[0], h.ref[1], o.lat, o.lon) < 10;
    }
    Object.keys(V).forEach(function (i) {
      var v = V[i],
        e = v.type && Col.get('t', v.type),
        t = v.l;
      if (!e || !t || t < now - 6048e5 || !la(t)) return;
      var s = Sky.sunPos(o, t).alt,
        b = 0;
      if (s > -4 && s < 5 && Sky.sunPos(o, t + 6e5).alt < s) b |= 8;
      if (s < -6) {
        var l = Sky.moonPhase(o, t);
        if (l.gapTo > 168 && l.alt > 5) b |= 32;
      }
      var w = (T || {})[Math.floor(t / 36e5)];
      if (w) {
        if (w[0] >= 95) b |= 16;
        if ((w[0] >= 71 && w[0] <= 77) || w[0] === 85 || w[0] === 86) b |= 64;
      }
      if (b && ((e.e || 0) | b) !== e.e) {
        e.e = (e.e || 0) | b;
        n++;
      }
    });
    if (T)
      ['t'].forEach(function (k) {
        var L = Col.all(k);
        Object.keys(L).forEach(function (i) {
          var e = L[i],
            w = e.f && !e.mt && T[Math.floor(e.f / 36e5)];
          if (w && la(e.f)) {
            e.mt = w;
            n++;
          }
        });
      });
    if (n) Col.save();
    return n;
  }
  /* Monthly series: eight aircraft drawn from what really passes here; seen during the month, they earn its frame forever. */
  function series() {
    var G = g(),
      d = new Date(Date.now()),
      m = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
    if (G.sm && G.sm.m === m) return G.sm;
    var C = Col.all('t'),
      ok = function (t) {
        return RARE.t[t] && GLO[t] && !FAM[t];
      },
      A = Object.keys(C)
        .filter(ok)
        .sort(function (a, b) {
          return C[b].n - C[a].n || (a < b ? -1 : 1);
        });
    if (A.length < 8) return null;
    var s = ((+m.slice(0, 4) * 12 + +m.slice(5)) * 7919) % 233280,
      L = [];
    function un(P, n) {
      P = P.filter(function (t) {
        return L.indexOf(t) < 0;
      });
      while (n-- > 0 && P.length) {
        s = (s * 9301 + 49297) % 233280;
        L.push(P.splice(Math.floor((s / 233280) * P.length), 1)[0]);
      }
    }
    un(A.slice(0, 16), 5);
    un(
      A.filter(function (t) {
        return r('t', t) > 1;
      }).slice(0, 12),
      2,
    );
    un(
      Object.keys(G.pr || {})
        .map(function (x) {
          return x.slice(1);
        })
        .filter(function (t) {
          return ok(t) && !C[t] && r('t', t) < 4;
        }),
      1,
    );
    un(A.slice(0, 30), 8 - L.length);
    /* First series: it counts from now; the next ones, from the first of the month. */
    if (G.sm) (G.sh = G.sh || []).push({ m: G.sm.m, n: Object.keys(G.sm.f).length, t: G.sm.L.length });
    G.sm = { m: m, t: G.sm ? +new Date(d.getFullYear(), d.getMonth(), 1) : Date.now(), L: L, f: {} };
    Col.save();
    return G.sm;
  }
  var PSM = 600;
  function seriesView() {
    var G = g(),
      S = series(),
      n = 0;
    seriesView.M = [];
    if (!S) return 0;
    S.L.forEach(function (t) {
      var e = Col.get('t', t);
      if (S.f[t] || !e || e.l < S.t) return;
      S.f[t] = e.l;
      n++;
      var A = (G.se = G.se || {});
      (A[t] = A[t] || []).push(S.m);
      G.mp = (G.mp || 0) + MPT;
      seriesView.M.push(typeName(t));
    });
    if (
      n &&
      !S.ok &&
      S.L.every(function (t) {
        return S.f[t];
      })
    ) {
      S.ok = 1;
      G.mp += PSM;
      n = -1;
    }
    return n;
  }
  function editions(k, id) {
    var e = Col.get(k, id),
      b = (e && e.e) || 0;
    return ED.filter(function (d) {
      return b & d.b;
    });
  }
  function editionPoints() {
    var t = 0;
    ['t'].forEach(function (k) {
      Object.keys(Col.all(k)).forEach(function (i) {
        editions(k, i).forEach(function (d) {
          t += Math.round((NIV[r(k, i)].x * d.x) / 4);
        });
      });
    });
    return t;
  }
  /* Score from 40 to 99: the level gives the range, the number of aircraft or routes places it inside. */
  var TR = [0, [40, 54], [55, 67], [68, 78], [79, 87], [88, 94], [95, 99]],
    RG = {};
  function ratingOf(k, id, kind) {
    var z = r(k, id, kind),
      T = TR[z];
    if (k === 's') return id === 'sat:25544' ? T[1] : Math.round((T[0] + T[1]) / 2);
    if (!RG[k]) {
      RG[k] = {};
      for (var q = 1; q < 7; q++) {
        var L = Object.keys(RARE[k])
          .filter(function (i) {
            return RARE[k][i].r === q;
          })
          .sort(function (a, b) {
            return RARE[k][b].n - RARE[k][a].n;
          });
        L.forEach(function (i, j) {
          RG[k][i] = L.length > 1 ? j / (L.length - 1) : 0.5;
        });
      }
    }
    return Math.round(T[0] + (T[1] - T[0]) * (RG[k][id] || 0));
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
      n: 'Croiser 3 avions de ligne différents',
      m: 3,
      v: function (L) {
        return dist(L, function (v) {
          return RARE.t[v.type] && RARE.t[v.type].u === 'L' && v.type;
        });
      },
    },
    {
      id: 'p10',
      n: 'Compter 10 appareils',
      m: 10,
      v: function (L) {
        return L.length;
      },
    },
    {
      id: 't6',
      n: 'Croiser 6 modèles différents',
      m: 6,
      v: function (L) {
        return dist(L, function (v) {
          return v.type;
        });
      },
    },
    { id: 'h1', n: 'Croiser un hélicoptère', m: 1, v: fromU('H') },
    { id: 'g1', n: 'Croiser un avion léger', m: 1, v: fromU('G') },
    { id: 'a1', n: 'Croiser un avion d\u2019affaires', m: 1, v: fromU('A') },
    {
      id: 'f3',
      n: 'Croiser 3 constructeurs différents',
      m: 3,
      v: function (L) {
        return dist(L, function (v) {
          return GLO[v.type] && GLO[v.type].f;
        });
      },
    },
    {
      id: 'z2',
      n: 'Voir un avion passer à moins de 2 km à côté de toi',
      m: 1,
      v: function (L) {
        return L.filter(function (v) {
          return v.d != null && v.d <= 2;
        }).length;
      },
    },
    {
      id: 'r2',
      n: 'Croiser 2 appareils peu communs ou mieux',
      m: 2,
      v: function (L) {
        return L.filter(function (v) {
          return v.type && r('t', v.type) > 1;
        }).length;
      },
    },
    {
      id: 'am',
      n: 'Croiser un avion avant 8 h',
      m: 1,
      v: function (L) {
        return L.filter(function (v) {
          return new Date(v.t).getHours() < 8;
        }).length;
      },
    },
  ];
  function missions() {
    var G = g(),
      j = lastDay();
    if (
      !G.mj ||
      G.mj.j !== j ||
      G.mj.L.some(function (i) {
        return !MIS.some(function (m) {
          return m.id === i;
        });
      })
    ) {
      var s = (Math.round(j / 864e5) * 7919) % 233280,
        P = MIS.filter(function (m) {
          return m.id !== 'am' || new Date().getHours() < 7;
        }),
        o = [];
      while (o.length < 3) {
        s = (s * 9301 + 49297) % 233280;
        o.push(P.splice(Math.floor((s / 233280) * P.length), 1)[0].id);
      }
      G.mj = { j: j, L: o, f: {}, v: {} };
      Col.save();
    }
    var D = ofToday();
    return G.mj.L.map(function (id) {
      var m = MIS.find(function (z) {
          return z.id === id;
        }),
        v = Math.max(G.mj.v[id] || 0, m.v(D));
      G.mj.v[id] = v;
      return { id: id, n: m.n, m: m.m, v: Math.min(v, m.m), ok: !!G.mj.f[id] };
    });
  }
  var MPT = 40,
    VAULT = 100;
  var PAL = ['Bronze', 'Argent', 'Or', 'Platine', 'Diamant', 'Maître'];
  /* Airlines are no longer collected: the points they had earned are counted once and for all, the level does not drop. */
  function before() {
    var G = g();
    if (G.an == null) {
      var t = 0,
        A = Col.all('a');
      Object.keys(A).forEach(function (i) {
        var z = RARE.a[i] ? RARE.a[i].r : 4,
          S = thresholds(z),
          e = A[i];
        t += NIV[z].x;
        S.forEach(function (q, j) {
          if (e.n >= q) t += Math.round((NIV[z].x * MX[j + 1]) / 4);
        });
        ED.forEach(function (d) {
          if ((e.e || 0) & d.b) t += Math.round((NIV[z].x * d.x) / 4);
        });
      });
      ['cies', 'pays', 'liv'].forEach(function (i) {
        for (var j = 0; j < ((G.pf || {})[i] || 0); j++) t += [40, 80, 150, 300, 600, 1000][j];
      });
      var X = { cie: 400, low: 300, med: 400, cargo: 400 };
      Object.keys(X).forEach(function (i) {
        if ((G.set || {})[i]) t += X[i];
      });
      G.an = t;
    }
    return G.an;
  }
  function points() {
    var b = base(),
      t = b.x + b.n + (g().wb || 0) + medalPoints() + editionPoints() + (g().mp || 0) + before();
    CHALLENGES.forEach(function (d) {
      t += d.pal.slice(0, isDone(d)).reduce(function (s, p, i) {
        return s + reward(d, i);
      }, 0);
    });
    SETS.forEach(function (s) {
      if ((g().set || {})[s.id]) t += s.x;
    });
    return t;
  }
  /* Calibrated by simulation (node test/ui.js sim): level 3 on the first day, 11 in a week, 19 in a month, 41 in a year. */
  function threshold(n) {
    return Math.round((160 * Math.pow(n - 1, 1.8)) / 10) * 10;
  }
  function level(p) {
    var n = 1;
    while (threshold(n + 1) <= p) n++;
    var R = RANG[0][1];
    RANG.forEach(function (z) {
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
          return r(k, i) >= z;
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
  function vs(f) {
    var V = Col.all('v'),
      n = 0;
    Object.keys(V).forEach(function (i) {
      n = Math.max(n, f(V[i]));
    });
    return n;
  }
  var CHALLENGES = [
    {
      id: 'types',
      n: 'Tour du hangar',
      d: 'appareils différents',
      pal: [5, 10, 25, 50, 100, 200],
      v: function () {
        return count('t');
      },
    },
    {
      id: 'civ',
      n: 'Grandes lignes',
      d: 'avions de ligne différents',
      pal: [3, 8, 15, 30, 60],
      v: function () {
        return use('L');
      },
    },
    {
      id: 'leger',
      n: 'Esprit d\u2019aéroclub',
      d: 'avions légers différents',
      pal: [2, 5, 12, 30, 60],
      v: function () {
        return use('G');
      },
    },
    {
      id: 'marq',
      n: 'Tous les ateliers',
      d: 'constructeurs différents',
      pal: [3, 8, 15, 30, 60],
      v: function () {
        return dist(Object.keys(Col.all('t')), function (t) {
          return GLO[t] && GLO[t].f;
        });
      },
    },
    {
      id: 'pass',
      n: 'Trafic dense',
      d: 'passages dans ton cercle',
      pal: [10, 100, 500, 1000, 5000],
      v: function () {
        return base().n;
      },
    },
    {
      id: 'rare',
      n: 'Œil de lynx',
      d: 'découvertes rares ou mieux',
      pal: [1, 5, 15, 40, 100],
      v: function () {
        return addPoints(3);
      },
    },
    {
      id: 'epic',
      n: 'Coup de chance',
      d: 'découvertes épiques ou mieux',
      pal: [1, 3, 10, 30],
      v: function () {
        return addPoints(4);
      },
    },
    {
      id: 'leg',
      n: 'Jour de gloire',
      d: 'découvertes légendaires ou mieux',
      pal: [1, 3, 10],
      v: function () {
        return addPoints(5);
      },
    },
    {
      id: 'esp',
      n: 'La tête dans les étoiles',
      d: 'objets spatiaux différents',
      pal: [1, 5, 15, 40],
      v: function () {
        return count('s');
      },
    },
    {
      id: 'iss',
      n: 'Bonjour l\u2019équipage',
      d: 'passages de la Station spatiale',
      pal: [1, 3, 8],
      v: function () {
        var e = Col.get('s', 'sat:25544');
        return e ? e.n : 0;
      },
    },
    {
      id: 'heli',
      n: 'Voilure tournante',
      d: 'hélicoptères différents',
      pal: [1, 3, 6, 12],
      v: function () {
        return use('H');
      },
    },
    {
      id: 'mil',
      n: 'Cocardes',
      d: 'militaires et avions d\u2019État différents',
      pal: [1, 3, 8, 15],
      v: function () {
        return use('M');
      },
    },
    {
      id: 'biz',
      n: 'Tapis rouge',
      d: 'avions d\u2019affaires différents',
      pal: [1, 5, 10, 25],
      v: function () {
        return use('A');
      },
    },
    {
      id: 'quad',
      n: 'Quatre moteurs',
      d: 'quadriréacteurs différents',
      pal: [1, 3, 5],
      v: function () {
        return count('t', function (t) {
          return GLO[t] && GLO[t].c === 'J' && GLO[t].m[0] === '4';
        });
      },
    },
    {
      id: 'suite',
      n: 'Jamais bredouille',
      d: 'jours d\u2019affilée avec une nouveauté',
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
      n: 'Mur de médailles',
      d: 'fiches en or',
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
      n: 'Pile au zénith',
      d: 'fiches en édition Zénith',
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
    {
      id: 'nuit',
      n: 'Oiseau de nuit',
      d: 'appareils vus entre minuit et 5 h',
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
      n: 'Vieille connaissance',
      d: 'passages d\u2019un même appareil',
      pal: [3, 10, 25],
      v: function () {
        return vs(function (v) {
          return v.n;
        });
      },
    },
    {
      id: 'jour',
      n: 'Heure de pointe',
      d: 'appareils en une seule journée',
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
    ['a320', 'La famille A320', 'A318 A319 A320 A321 A19N A20N A21N', 300],
    ['b737', 'La famille 737', 'B737 B738 B739 B37M B38M', 300],
    ['long', 'Les géants long-courriers', 'A332 A333 A339 A359 A35K A388 B744 B748 B772 B77W B788 B789 B78X', 800],
    ['reg', 'Les régionaux', 'AT75 AT76 DH8D CRJ9 E170 E190 E195 BCS3', 500],
    ['quatre', 'Les quatre moteurs', 'A343 A346 A388 B744 B748 A124 C17', 900],
    ['club', 'L\u2019aéroclub', 'DR40 C152 C172 C182 P28A DA40 SR22', 400],
    ['heli', 'Les secouristes', 'EC35 EC45 AS50 A139 EC30', 400],
    ['helimil', 'Rotors en treillis', 'NH90 TIGR AS32 EC25 GAZL H60 H47', 900],
    ['chasse', 'Les chasseurs', 'RFAL MIR2 EUFI F16 F18S F35', 1200],
    ['mil', 'L\u2019armée de l\u2019Air', 'RFAL MIR2 AJET A400 C130 C30J PC21 A332', 900],
    ['feu', 'Les pompiers du ciel', 'CL2T DH8D AT8T BE20 EC45', 700],
    ['biz', 'La jet-set', 'C25A C510 C56X E55P F2TH FA7X CL60 GLEX GLF6 PC24', 600],
    ['anciens', 'Les légendes', 'DC3 AN2 T6 SPIT P51 DH82 J3', 1500],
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
    var m = g().m || (g().m = {}),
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
    var G = g(),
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
    var G = g(),
      s = monday(Date.now());
    if (
      !G.w ||
      G.w.s !== s ||
      G.w.L.some(function (c) {
        return c[0] !== 't' || (!c[2] && unfindable(c[1]));
      })
    ) {
      var taken = [],
        seed = (s / 864e5) | 0;
      function un(k, z, n) {
        var pr = g().pr || {};
        for (; z <= 5; z++) {
          var L = Object.keys(RARE[k]).filter(function (i) {
              return (
                RARE[k][i].r === z &&
                !Col.has(k, i) &&
                !(k === 't' && (Col.eu(i) || unfindable(i))) &&
                taken.indexOf(i) < 0
              );
            }),
            L2 = L.filter(function (i) {
              return pr[k + i];
            });
          if (L2.length) L = L2;
          L = L.sort(function (a, b) {
            return RARE[k][b].n - RARE[k][a].n;
          }).slice(0, n);
          if (L.length) {
            seed = (seed * 9301 + 49297) % 233280;
            var i = L[Math.floor((seed / 233280) * L.length)];
            taken.push(i);
            return [k, i, 0];
          }
        }
        return null;
      }
      G.w = { s: s, t: Date.now(), L: [un('t', 1, 8), un('t', 2, 20), un('t', 3, 30)].filter(Boolean) };
      Col.save();
    }
    return G.w;
  }
  function bonus(c) {
    return 2 * NIV[r(c[0], c[1])].x + 40;
  }
  /* Call after each addition: ticks the targets and series; returns what was just achieved, in words. */
  function firstDay(t) {
    var d = new Date(t);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function summary() {
    var G = g(),
      w = notices(),
      o = [],
      ch = 0;
    w.L.forEach(function (c) {
      if (!c[2] && Col.has(c[0], c[1])) {
        c[2] = Date.now();
        G.wb = (G.wb || 0) + bonus(c);
        o.push('Avis de recherche rempli');
        ch = 1;
      }
    });
    var ms = missions(),
      nf = 0;
    ms.forEach(function (m) {
      if (m.ok) nf++;
      else if (m.v >= m.m) {
        G.mj.f[m.id] = 1;
        G.mp = (G.mp || 0) + MPT;
        nf++;
        ch = 1;
        o.push('Mission du jour réussie : ' + m.n);
      }
    });
    if (nf === 3 && !G.mj.c) {
      G.mj.c = 1;
      G.mp += VAULT;
      ch = 1;
      o.unshift('Les trois missions du jour sont faites, +' + VAULT + ' points');
    }
    G.set = G.set || {};
    SETS.forEach(function (s) {
      if (
        !G.set[s.id] &&
        s.L.length &&
        s.L.every(function (i) {
          return Col.has(s.k, i);
        })
      ) {
        G.set[s.id] = Date.now();
        o.push('Série complète : ' + s.n);
        (G.qd = G.qd || []).push({ s: s.id });
        ch = 1;
      }
    });
    G.pf = G.pf || {};
    CHALLENGES.forEach(function (d) {
      var f = isDone(d);
      if (f > (G.pf[d.id] || 0)) {
        G.pf[d.id] = f;
        if (G.vu) {
          o.push('Trophée ' + PAL[f - 1].toLowerCase() + ' : ' + d.n);
          (G.qd = G.qd || []).push({ d: d.id, l: f });
        }
        ch = 1;
      }
    });
    if (!G.vu) {
      G.vu = 1;
      ch = 1;
    }
    var sv = seriesView(),
      ev = evolution();
    if (sv || ev.n) ch = 1;
    ev.M = seriesView.M.concat(ev.M).filter(function (x, i, L) {
      return L.indexOf(x) === i;
    });
    if (ev.M.length)
      o.push(ev.M.length > 1 ? PHR('{0} cartes améliorées', ev.M.length) : PHR('Carte améliorée : {0}', ev.M[0]));
    if (sv < 0) o.unshift('Série de ' + monthNumber(G.sm.m) + ' terminée, +' + PSM + ' points');
    if (ch) Col.save();
    return o;
  }
  /* Discoveries not revealed yet. */
  function file() {
    return (g().q || []).filter(function (x) {
      return x.k !== 'a' && !x.ev && !x.ed && Col.has(x.k, x.id);
    });
  }
  function empty(L) {
    var G = g();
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
    var G = g(),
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
    serie: series,
    monthNumber: monthNumber,
    PSM: PSM,
    cat: cat,
    zone: zone,
    NIV: NIV,
    ED: ED,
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
    RANG: RANG,
    CHALLENGES: CHALLENGES,
    SETS: SETS,
    r: r,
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
