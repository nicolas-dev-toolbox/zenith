/* Collection: what really passed overhead. t = types, a = airlines, p = airline-type pairs, s = space objects; {n passes, f first, l last}. */
var Col = (function () {
  var D = { t: {}, a: {}, p: {}, s: {}, v: {}, g: {} },
    H = 36e5,
    fresh = [],
    lazy = 0;
  function load() {
    var j = '';
    try {
      j = N.getCol ? N.getCol() : '';
    } catch (e) {}
    if (!j)
      try {
        j = localStorage.getItem('col') || '';
      } catch (e) {}
    if (j)
      try {
        var o = JSON.parse(j);
        ['t', 'a', 'p', 's', 'v'].forEach(function (k) {
          D[k] = o[k] || {};
        });
        Object.keys(D.s).forEach(function (i) {
          D.s[i].name = TN(D.s[i].name);
        });
        D.r = o.r;
        D.g = o.g || {};
        byRarity();
      } catch (e) {}
  }
  /* Once: photos kept before the rule of media.js are read again; those of another model, or of a general search, go. No card is touched. */
  function byRarity() {
    if (D.g.med >= 3) return;
    Object.keys(D.v).forEach(function (i) {
      var v = D.v[i];
      if (v.pic && !(/Planespotters/.test(v.cr || '') && Media.photo(v.link, v.type, null, v.reg))) {
        delete v.pic;
        delete v.cr;
        delete v.link;
      }
    });
    Object.keys(D.t).forEach(function (t) {
      delete D.t[t].im;
      delete D.t[t].ic;
    });
    D.g.med = 3;
  }
  function save() {
    var j = JSON.stringify(D);
    if (N.setCol) N.setCol(j);
    else
      try {
        localStorage.setItem('col', j);
      } catch (e) {}
  }
  /* "Overhead" = inside the circle, nothing else. */
  function over(d, radius) {
    return d <= radius;
  }
  /* Photo of the aircraft that passed, for the thumbnail when its livery does not exist in 3D. */
  function pic(id, src, cr, link) {
    var v = D.v[id];
    if (v && v.pic !== src) {
      v.pic = src;
      v.cr = cr;
      v.link = link;
      save();
    }
  }
  /* Photo kept for a type, when the aircraft that passed has none of its own. */
  function photo(t, src, cr) {
    var e = D.t[t];
    if (!e || e.im === src) return;
    if (src) {
      e.im = src;
      e.ic = cr || '';
    } else {
      delete e.im;
      delete e.ic;
    }
    lazy = 1;
  }
  /* o = circumstances of the first encounter: flight, registration, altitude. */
  function add(k, id, t, o) {
    if (!id) return false;
    var e = D[k][id],
      n = !e;
    if (n) {
      e = D[k][id] = { n: 0, f: t };
      if (o) e.o = { c: o.call || '', g: o.reg || '', h: Math.round(o.alt || 0) };
    }
    e.n++;
    e.l = Math.max(e.l || 0, t);
    return n;
  }
  /* New: announced at once, and kept to be revealed in the Hangar. */
  function brandNew(x) {
    fresh.push(x);
    (D.g.q = D.g.q || []).push(x);
  }
  function al(call) {
    return /^[A-Z]{3}\d/.test(call || '') && AIRLINES[call.slice(0, 3)] ? call.slice(0, 3) : '';
  }
  /* Airline of an aircraft, only if it goes with its model. */
  function airlineCode(v) {
    return sureAirline(v.type, al(v.call));
  }
  /* v = {id, type, call, reg}. The same aircraft counts again only after an hour without a pass. */
  /* Editions earned by this pass: night, low, right overhead (d = distance on the ground in km). */
  function edit(v, t, A) {
    var h = new Date(t).getHours(),
      b = (h >= 22 || h < 6 ? 1 : 0) | (v.alt > 30 && v.alt < 600 ? 2 : 0) | (v.d != null && v.d <= 0.3 ? 4 : 0);
    if (!b) return;
    [
      ['t', v.type],
      ['a', A],
    ].forEach(function (c) {
      var e = c[1] && D[c[0]][c[1]];
      if (e && ((e.e || 0) | b) !== e.e) {
        e.e = (e.e || 0) | b;
        lazy = 1;
      }
    });
  }
  /* d = distance on the ground in km: the smallest of the pass for the aircraft, the record for the type and the airline. */
  function near(v) {
    if (v.d == null || v.d > (window.__rayon || 25)) return;
    var e = D.v[v.id],
      L = [
        ['t', v.type],
        ['a', airlineCode(v)],
      ];
    if (e && !(e.d <= v.d)) {
      e.d = v.d;
      lazy = 1;
    }
    L.forEach(function (c) {
      var q = c[1] && D[c[0]][c[1]];
      if (q && !(q.d <= v.d)) {
        q.d = v.d;
        lazy = 1;
      }
    });
  }
  /* Two official codes for the same model (E75L and E75S: Embraer 175): the card already owned counts, no identical second one is given. Same rule in the background watch. Returns the code already owned, or ''. */
  var MEME = null;
  function eu(t) {
    if (!t || D.t[t]) return t || '';
    if (!MEME) {
      MEME = {};
      Object.keys(GLO).forEach(function (c) {
        var n = GLO[c].f + ' ' + GLO[c].n;
        (MEME[n] = MEME[n] || []).push(c);
      });
    }
    var g = GLO[t];
    return (
      (g &&
        MEME[g.f + ' ' + g.n].find(function (c) {
          return D.t[c];
        })) ||
      ''
    );
  }
  function plane(v, t) {
    v.type = eu(v.type) || v.type;
    edit(v, t, airlineCode(v));
    var neu = plane0(v, t);
    if (neu) edit(v, t, airlineCode(v));
    near(v);
    return neu;
  }
  function plane0(v, t) {
    var o = D.v[v.id],
      A = airlineCode(v);
    if (o && t - o.l < H) {
      if (t > o.l + 6e4) {
        o.l = t;
        lazy = 1;
      }
      if (!o.type && v.type) type(v.id, v.type, v.reg);
      if (!o.call && v.call) {
        o.call = v.call;
        if (A) {
          add('a', A, t);
          if (v.type) add('p', A + '-' + v.type, t);
          save();
        }
      }
      return false;
    }
    if (o && o.type !== (v.type || '')) o = { n: o.n };
    D.v[v.id] = {
      pic: o && o.pic,
      cr: o && o.cr,
      link: o && o.link,
      n: (o ? o.n : 0) + 1,
      t: t,
      l: t,
      type: v.type || '',
      call: v.call || '',
      reg: v.reg || '',
    };
    if (v.type && add('t', v.type, t, v)) brandNew({ k: 't', id: v.type });
    if (A) add('a', A, t, v);
    if (A && v.type) add('p', A + '-' + v.type, t);
    var K = Object.keys(D.v);
    if (K.length > 4000)
      K.sort(function (a, b) {
        return D.v[a].l - D.v[b].l;
      })
        .slice(0, 200)
        .forEach(function (q) {
          delete D.v[q];
        });
    save();
    return true;
  }
  /* An aircraft counted without a type has just been identified: its card is unlocked, at the time of its pass. */
  function type(id, t, reg) {
    var o = D.v[id];
    if (!o || o.type || !t) return false;
    o.type = t = eu(t) || t;
    o.reg = o.reg || reg || '';
    var A = airlineCode(o),
      n = add('t', t, o.l, o),
      e = D.t[t];
    if (o.d != null && !(e.d <= o.d)) e.d = o.d;
    if (n) brandNew({ k: 't', id: t });
    if (A) add('p', A + '-' + t, o.l);
    save();
    return true;
  }
  /* Catch-up. H = {day: {ref: [lat, lon], p: [[id, time, distance km, altitude m, flight, type, registration]]}}. Never a duplicate: each aircraft is completed up to its real number of passes. A day only applies within 5 km of the reference point. */
  function histo(H, o) {
    var G = (D.g.hj = D.g.hj || {}),
      R = { n: 0, k: 0 },
      cum = {},
      MX = window.__rayon || 25;
    Object.keys(H || {})
      .sort()
      .forEach(function (j) {
        var x = H[j],
          c = Math.cos(o.lat / 57.2958);
        if (Math.hypot((x.ref[0] - o.lat) * 111.2, (x.ref[1] - o.lon) * 111.32 * c) > 5) return;
        var J = {};
        x.p.forEach(function (p) {
          if (p[2] > MX) return;
          cum[p[0]] = (cum[p[0]] || 0) + 1;
          (J[p[0]] = J[p[0]] || []).push(p);
        });
        if (G[j]) return;
        G[j] = 1;
        Object.keys(J).forEach(function (id) {
          var L = J[id],
            e = D.v[id],
            m = Math.min(L.length, Math.max(0, cum[id] - (e ? e.n : 0)));
          L.slice(L.length - m).forEach(function (p) {
            var t = p[1],
              v = { id: id, alt: p[3], d: p[2], call: p[4], type: eu(p[5]) || p[5], reg: p[6] },
              A = airlineCode(v),
              e = D.v[id];
            if (!e) e = D.v[id] = { n: 0, t: t, l: t, type: v.type, call: v.call, reg: v.reg };
            e.n++;
            if (t > e.l) {
              e.l = e.t = t;
            }
            if (v.type) {
              if (add('t', v.type, t, v)) {
                brandNew({ k: 't', id: v.type });
                R.k++;
              } else if (t < D.t[v.type].f) D.t[v.type].f = t;
            }
            if (A) {
              add('a', A, t, v);
              if (v.type) add('p', A + '-' + v.type, t);
            }
            edit(v, t, A);
            near(v);
            R.n++;
          });
          e = D.v[id];
          if (e && !e.type && L[0][5] && type(id, L[0][5], L[0][6])) R.k++;
        });
      });
    save();
    return R;
  }
  function kind(s) {
    var L = Live.object(s.raw);
    return L
      ? L.k
      : s.name === 'ISS'
        ? 'iss'
        : /Hubble/.test(s.name)
          ? 'hubble'
          : s.name === 'Station Tiangong'
            ? 'tiangong'
            : /R\/B|DEB/.test(s.raw || '')
              ? 'fusee'
              : 'satellite';
  }
  function space(s, t, d) {
    var e = D.s[s.id];
    if (e && d != null && !(e.d <= d)) {
      e.d = d;
      lazy = 1;
    }
    if (e && t - e.l < H) return false;
    if (add('s', s.id, t)) brandNew({ k: 's', id: s.id });
    e = D.s[s.id];
    if (d != null && !(e.d <= d)) e.d = d;
    e.name = s.name;
    e.kind = kind(s);
    save();
    return true;
  }
  /* An object already seen takes its real model as soon as it exists, without waiting for another pass. */
  function regroup(raw) {
    var ch = 0;
    Object.keys(D.s).forEach(function (i) {
      var w = raw(i),
        L = Live.object(w),
        m = w && Sky.nice(w);
      if (m && D.s[i].name !== m) {
        D.s[i].name = m;
        ch = 1;
      }
      if (L && D.s[i].kind !== L.k) {
        D.s[i].kind = L.k;
        ch = 1;
      }
    });
    if (ch) save();
    return ch;
  }
  /* Path of the last followed pass, in km around the user: shown on the back of the card. pts = [[lat, lon]…]. */
  function trace(t, pts, o, whenText, call) {
    var e = D.t[t];
    if (!e || pts.length < 3 || !o) return;
    var c = 111.32 * Math.cos(o.lat / 57.2958),
      P = pts
        .map(function (p) {
          return [(p[1] - o.lon) * c, (p[0] - o.lat) * 111.2];
        })
        .filter(function (p) {
          return Math.hypot(p[0], p[1]) < 32;
        });
    if (P.length < 3) return;
    var n = Math.min(12, P.length),
      R = [];
    for (var i = 0; i < n; i++) {
      var p = P[Math.round((i * (P.length - 1)) / (n - 1))];
      R.push([+p[0].toFixed(1), +p[1].toFixed(1)]);
    }
    if (Math.hypot(R[0][0] - R[n - 1][0], R[0][1] - R[n - 1][1]) < 1) return;
    e.tr = { p: R, t: whenText, c: call || '' };
    lazy = 1;
  }
  function flush() {
    if (lazy) {
      lazy = 0;
      save();
    }
  }
  function news() {
    var f = fresh;
    fresh = [];
    return f;
  }
  load();
  /* Distances recorded when the circle was adjustable no longer mean anything: the object stays unlocked, its distance is erased until the next real pass. */
  (function () {
    var R = window.__rayon || 25;
    ['v', 't', 'a', 's'].forEach(function (k) {
      Object.keys(D[k]).forEach(function (i) {
        if (D[k][i].d > R) delete D[k][i].d;
      });
    });
  })();
  /* v3.2 had set aside what the old rule had validated; everything is put back, nothing is ever removed. */
  if (D.r !== 3) {
    var old = null;
    try {
      old = JSON.parse(localStorage.getItem('col-ancienne') || 'null');
    } catch (e) {}
    if (old)
      ['t', 'a', 'p', 's', 'v'].forEach(function (k) {
        var o = old[k] || {};
        Object.keys(o).forEach(function (i) {
          var a = D[k][i],
            b = o[i];
          if (!a) D[k][i] = b;
          else {
            a.n += b.n || 0;
            if (b.f) a.f = Math.min(a.f || b.f, b.f);
            a.l = Math.max(a.l || 0, b.l || 0);
          }
        });
      });
    D.r = 3;
    save();
    try {
      localStorage.removeItem('col-ancienne');
    } catch (e) {}
  }
  return {
    eu: eu,
    trace: trace,
    regroup: regroup,
    save: save,
    game: function () {
      return D.g;
    },
    pic: pic,
    photo: photo,
    type: type,
    histo: histo,
    plane: plane,
    space: space,
    over: over,
    kind: kind,
    news: news,
    flush: flush,
    al: al,
    airlineCode: airlineCode,
    has: function (k, id) {
      return !!D[k][id];
    },
    get: function (k, id) {
      return D[k][id];
    },
    all: function (k) {
      return D[k];
    },
    count: function (k) {
      return Object.keys(D[k]).length;
    },
  };
})();
/* Name of a type: the usual one if it belongs to this code only, otherwise the one of the world glossary. */
var typeName = (function () {
  var NOM = { B733: 'Boeing 737-300', AT75: 'ATR 72-500' },
    c = {};
  Object.keys(TYPES).forEach(function (t) {
    c[TYPES[t][0]] = (c[TYPES[t][0]] || 0) + 1;
  });
  return function (t) {
    var g = GLO[t];
    return NOM[t] || (g ? (g.f + ' ' + g.n).trim() : TYPES[t] ? TYPES[t][0] : t);
  };
})();
function kindOf(t) {
  var g = GLO[t];
  if (!g) return '';
  if (FAM[t]) return FAM[t].g;
  var n = +(g.m.match(/\d/) || [0])[0],
    e = g.c === 'H' || g.c === 'G' || g.c === 'V' ? g.m.replace(/\d/, '') : g.c,
    m =
      {
        J: n > 1 ? 'réacteurs' : 'réacteur',
        T: n > 1 ? 'turbopropulseurs' : 'turbopropulseur',
        P: n > 1 ? 'moteurs à pistons' : 'moteur à pistons',
        E: n > 1 ? 'moteurs électriques' : 'moteur électrique',
      }[e] || '';
  if (g.c === 'H' && e === 'T') m = n > 1 ? 'turbines' : 'turbine';
  return (
    (g.c === 'H' ? 'Hélicoptère, ' : g.c === 'G' ? 'Autogire, ' : g.c === 'V' ? 'Convertible, ' : '') +
    (n ? n + ' ' + m : m)
  );
}
