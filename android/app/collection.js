/* Collection: what really passed overhead. t = types, a = airlines, p = airline-type pairs, s = space objects; {n passes, f first, l last}. */
var Col = (function () {
  var data = { t: {}, a: {}, p: {}, s: {}, v: {}, g: {}, f: {} },
    HOUR = 36e5,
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
          data[k] = o[k] || {};
        });
        Object.keys(data.s).forEach(function (i) {
          data.s[i].name = TN(data.s[i].name);
          if (data.s[i].kind) data.s[i].kind = OldNames.kind(data.s[i].kind);
        });
        data.r = o.r;
        data.f = o.f || {};
        data.g = o.g || {};
        OldNames.paints(data.g.st);
        byRarity();
      } catch (e) {}
  }
  /* Once: photos kept before the rule of media.js are read again; those of another model, or of a general search, go. No card is touched. */
  function byRarity() {
    if (data.g.med >= 3) return;
    Object.keys(data.v).forEach(function (i) {
      var v = data.v[i];
      if (v.pic && !(/Planespotters/.test(v.cr || '') && Media.photo(v.link, v.type, null, v.reg))) {
        delete v.pic;
        delete v.cr;
        delete v.link;
      }
    });
    Object.keys(data.t).forEach(function (t) {
      delete data.t[t].im;
      delete data.t[t].ic;
    });
    data.g.med = 3;
  }
  function save() {
    var j = JSON.stringify(data);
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
    var v = data.v[id];
    if (v && v.pic !== src) {
      v.pic = src;
      v.cr = cr;
      v.link = link;
      save();
    }
  }
  /* Photo kept for a type, when the aircraft that passed has none of its own. */
  function photo(t, src, cr) {
    var e = data.t[t];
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
  /* Passes per model and per local day, for the forecasts between friends. A month is enough. */
  var KEPT_DAYS = 32;
  function dayOf(t) {
    return Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / 864e5);
  }
  function tally(type, t) {
    var days = (data.g.dy = data.g.dy || {}),
      mine = (days[type] = days[type] || {}),
      j = dayOf(t);
    mine[j] = (mine[j] || 0) + 1;
    Object.keys(mine).forEach(function (d) {
      if (d < dayOf(Date.now()) - KEPT_DAYS) delete mine[d];
    });
  }
  function passes(type, from, count) {
    var mine = (data.g.dy || {})[type] || {},
      n = 0;
    for (var d = from; d < from + count; d++) n += mine[d] || 0;
    return n;
  }
  /* What each month brought, for the summaries: {"2026-12": {n passes, t, a, s {model, airline, object: passes}, h [passes by hour], d [closest distance in km, model, airline]}}. Two years are kept. */
  var KEPT_MONTHS = 25;
  function monthOf(t) {
    var d = new Date(t);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
  }
  function month(t) {
    var all = (data.g.mo = data.g.mo || {}),
      m = monthOf(t);
    if (!all[m]) {
      all[m] = { n: 0, t: {}, a: {}, s: {}, h: [] };
      Object.keys(all)
        .sort()
        .slice(0, -KEPT_MONTHS)
        .forEach(function (old) {
          delete all[old];
        });
    }
    return all[m];
  }
  function countPass(t, n) {
    var m = month(t),
      h = new Date(t).getHours();
    m.n += n || 1;
    m.h[h] = (m.h[h] || 0) + 1;
  }
  function closestOf(v, t) {
    var m = month(t);
    if (v.d != null && v.type && !(m.d && m.d[0] <= v.d)) m.d = [v.d, v.type, airlineCode(v)];
  }
  /* Months before the summaries existed: exact for what was met in a single month, the last pass alone for the rest. */
  function firstMonths() {
    if (data.g.mo) return;
    data.g.mo = {};
    ['t', 'a', 's'].forEach(function (k) {
      Object.keys(data[k]).forEach(function (id) {
        var e = data[k][id];
        if (!e.l) return;
        month(e.l)[k][id] = monthOf(e.f) === monthOf(e.l) ? e.n : 1;
        if (k === 's') countPass(e.l, month(e.l).s[id]);
      });
    });
    Object.keys(data.v).forEach(function (i) {
      if (!data.v[i].l) return;
      countPass(data.v[i].l, data.v[i].n);
      closestOf(data.v[i], data.v[i].l);
    });
  }
  /* o = circumstances of the first encounter: flight, registration, altitude. */
  function add(k, id, t, o) {
    if (!id) return false;
    var e = data[k][id],
      n = !e;
    if (n) {
      e = data[k][id] = { n: 0, f: t };
      if (o) e.o = { c: o.call || '', g: o.reg || '', h: Math.round(o.alt || 0) };
    }
    e.n++;
    if (k === 't') tally(id, t);
    if (k !== 'p') {
      var m = month(t)[k];
      m[id] = (m[id] || 0) + 1;
    }
    e.l = Math.max(e.l || 0, t);
    return n;
  }
  /* New: announced at once, and kept to be revealed in the Hangar. */
  function brandNew(x) {
    fresh.push(x);
    (data.g.q = data.g.q || []).push(x);
  }
  function airlineOfCall(call) {
    return /^[A-Z]{3}\d/.test(call || '') && AIRLINES[call.slice(0, 3)] ? call.slice(0, 3) : '';
  }
  /* Airline of an aircraft, only if it goes with its model. */
  function airlineCode(v) {
    return sureAirline(v.type, airlineOfCall(v.call));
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
      var e = c[1] && data[c[0]][c[1]];
      if (e && ((e.e || 0) | b) !== e.e) {
        e.e = (e.e || 0) | b;
        lazy = 1;
      }
    });
  }
  /* d = distance on the ground in km: the smallest of the pass for the aircraft, the record for the type and the airline. */
  function near(v, t) {
    if (v.d == null || v.d > (window.__radius || 25)) return;
    closestOf(v, t);
    var e = data.v[v.id],
      L = [
        ['t', v.type],
        ['a', airlineCode(v)],
      ];
    if (e && !(e.d <= v.d)) {
      e.d = v.d;
      lazy = 1;
    }
    L.forEach(function (c) {
      var q = c[1] && data[c[0]][c[1]];
      if (q && !(q.d <= v.d)) {
        q.d = v.d;
        lazy = 1;
      }
    });
  }
  /* Two official codes for the same model (E75L and E75S: Embraer 175): the card already owned counts, no identical second one is given. Same rule in the background watch. Returns the code already owned, or ''. */
  var SAME = null;
  function ownedTwin(t) {
    if (!t || data.t[t]) return t || '';
    if (!SAME) {
      SAME = {};
      Object.keys(GLO).forEach(function (c) {
        var n = GLO[c].f + ' ' + GLO[c].n;
        (SAME[n] = SAME[n] || []).push(c);
      });
    }
    var g = GLO[t];
    return (
      (g &&
        SAME[g.f + ' ' + g.n].find(function (c) {
          return data.t[c];
        })) ||
      ''
    );
  }
  function plane(v, t) {
    v.type = ownedTwin(v.type) || v.type;
    edit(v, t, airlineCode(v));
    var neu = plane0(v, t);
    if (neu) edit(v, t, airlineCode(v));
    near(v, t);
    return neu;
  }
  function plane0(pass, time) {
    var known = data.v[pass.id],
      airline = airlineCode(pass);
    if (known && time - known.l < HOUR) {
      if (time > known.l + 6e4) {
        known.l = time;
        lazy = 1;
      }
      if (!known.type && pass.type) type(pass.id, pass.type, pass.reg);
      if (!known.call && pass.call) {
        known.call = pass.call;
        if (airline) {
          add('a', airline, time);
          if (pass.type) add('p', airline + '-' + pass.type, time);
          save();
        }
      }
      return false;
    }
    if (known && known.type !== (pass.type || '')) known = { n: known.n };
    data.v[pass.id] = {
      pic: known && known.pic,
      cr: known && known.cr,
      link: known && known.link,
      n: (known ? known.n : 0) + 1,
      t: time,
      l: time,
      type: pass.type || '',
      call: pass.call || '',
      reg: pass.reg || '',
    };
    countPass(time);
    if (pass.type && add('t', pass.type, time, pass)) brandNew({ k: 't', id: pass.type });
    if (airline) add('a', airline, time, pass);
    if (airline && pass.type) add('p', airline + '-' + pass.type, time);
    var K = Object.keys(data.v);
    if (K.length > 4000)
      K.sort(function (a, b) {
        return data.v[a].l - data.v[b].l;
      })
        .slice(0, 200)
        .forEach(function (q) {
          var old = data.v[q];
          if (old.type && old.reg) data.f[q] = [old.type, airlineCode(old), old.reg, old.t];
          delete data.v[q];
        });
    save();
    return true;
  }
  /* Every single aircraft seen, even those too old for the list of passes: {id: [type, airline, registration, last pass]}. */
  function fleet() {
    var all = Object.assign({}, data.f);
    Object.keys(data.v).forEach(function (i) {
      var v = data.v[i],
        airline = v.type && v.reg && airlineCode(v);
      if (v.type && v.reg) all[i] = [v.type, airline || (all[i] && all[i][0] === v.type ? all[i][1] : ''), v.reg, v.t];
    });
    return all;
  }
  /* An aircraft counted without a type has just been identified: its card is unlocked, at the time of its pass. */
  function type(id, t, reg) {
    var o = data.v[id];
    if (!o || o.type || !t) return false;
    o.type = t = ownedTwin(t) || t;
    o.reg = o.reg || reg || '';
    var A = airlineCode(o),
      n = add('t', t, o.l, o),
      e = data.t[t];
    if (o.d != null && !(e.d <= o.d)) e.d = o.d;
    if (n) brandNew({ k: 't', id: t });
    if (A) add('p', A + '-' + t, o.l);
    save();
    return true;
  }
  /* Catch-up. H = {day: {ref: [lat, lon], p: [[id, time, distance km, altitude m, flight, type, registration]]}}. Never a duplicate: each aircraft is completed up to its real number of passes. A day only applies within 5 km of the reference point. */
  function histo(H, o) {
    var merged = (data.g.hj = data.g.hj || {}),
      result = { n: 0, k: 0 },
      cum = {},
      MX = window.__radius || 25;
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
        if (merged[j]) return;
        merged[j] = 1;
        Object.keys(J).forEach(function (id) {
          var passes = J[id],
            known = data.v[id],
            m = Math.min(passes.length, Math.max(0, cum[id] - (known ? known.n : 0)));
          passes.slice(passes.length - m).forEach(function (p) {
            var time = p[1],
              pass = { id: id, alt: p[3], d: p[2], call: p[4], type: ownedTwin(p[5]) || p[5], reg: p[6] },
              airline = airlineCode(pass),
              e = data.v[id];
            if (!e) e = data.v[id] = { n: 0, t: time, l: time, type: pass.type, call: pass.call, reg: pass.reg };
            e.n++;
            if (time > e.l) {
              e.l = e.t = time;
            }
            if (pass.type) {
              if (add('t', pass.type, time, pass)) {
                brandNew({ k: 't', id: pass.type });
                result.k++;
              } else if (time < data.t[pass.type].f) data.t[pass.type].f = time;
            }
            if (airline) {
              add('a', airline, time, pass);
              if (pass.type) add('p', airline + '-' + pass.type, time);
            }
            edit(pass, time, airline);
            near(pass, time);
            countPass(time);
            result.n++;
          });
          known = data.v[id];
          if (known && !known.type && passes[0][5] && type(id, passes[0][5], passes[0][6])) result.k++;
        });
      });
    save();
    return result;
  }
  function kind(s) {
    if (s.kind) return s.kind;
    var L = Live.object(s.raw);
    return L
      ? L.k
      : s.name === 'ISS'
        ? 'iss'
        : /Hubble/.test(s.name)
          ? 'hubble'
          : s.name === 'Tiangong station'
            ? 'tiangong'
            : /R\/B|DEB/.test(s.raw || '')
              ? 'rocketstage'
              : 'satellite';
  }
  function space(s, t, d) {
    var e = data.s[s.id];
    if (e && d != null && !(e.d <= d)) {
      e.d = d;
      lazy = 1;
    }
    if (e && t - e.l < HOUR) return false;
    countPass(t);
    if (add('s', s.id, t)) brandNew({ k: 's', id: s.id });
    e = data.s[s.id];
    if (d != null && !(e.d <= d)) e.d = d;
    e.name = s.name;
    e.kind = kind(s);
    if (s.facts) e.x = s.facts;
    save();
    return true;
  }
  /* An object already seen takes its real model as soon as it exists, without waiting for another pass. */
  function regroup(raw) {
    var changed = 0;
    Object.keys(data.s).forEach(function (i) {
      var w = raw(i),
        L = Live.object(w),
        m = w && Sky.nice(w);
      if (m && data.s[i].name !== m) {
        data.s[i].name = m;
        changed = 1;
      }
      if (L && data.s[i].kind !== L.k) {
        data.s[i].kind = L.k;
        changed = 1;
      }
    });
    if (changed) save();
    return changed;
  }
  /* Path of the last followed pass, in km around the user: shown on the back of the card. pts = [[lat, lon]…]. */
  function trace(t, pts, o, whenText, call) {
    var entry = data.t[t];
    if (!entry || pts.length < 3 || !o) return;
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
    entry.tr = { p: R, t: whenText, c: call || '' };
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
    var R = window.__radius || 25;
    ['v', 't', 'a', 's'].forEach(function (k) {
      Object.keys(data[k]).forEach(function (i) {
        if (data[k][i].d > R) delete data[k][i].d;
      });
    });
  })();
  /* v3.2 had set aside what the old rule had validated; everything is put back, nothing is ever removed. */
  if (data.r !== 3) {
    var old = null;
    try {
      old = JSON.parse(localStorage.getItem('col-ancienne') || 'null');
    } catch (e) {}
    if (old)
      ['t', 'a', 'p', 's', 'v'].forEach(function (k) {
        var o = old[k] || {};
        Object.keys(o).forEach(function (i) {
          var a = data[k][i],
            b = o[i];
          if (!a) data[k][i] = b;
          else {
            a.n += b.n || 0;
            if (b.f) a.f = Math.min(a.f || b.f, b.f);
            a.l = Math.max(a.l || 0, b.l || 0);
          }
        });
      });
    data.r = 3;
    save();
    try {
      localStorage.removeItem('col-ancienne');
    } catch (e) {}
  }
  /* A summary is never worth losing the app: whatever an old entry looks like, the collection opens. */
  try {
    firstMonths();
  } catch (e) {
    setTimeout(function () {
      throw e;
    });
  }
  return {
    dayOf: dayOf,
    monthOf: monthOf,
    months: function () {
      return data.g.mo;
    },
    passes: passes,
    fleet: fleet,
    eu: ownedTwin,
    trace: trace,
    regroup: regroup,
    save: save,
    game: function () {
      return data.g;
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
    al: airlineOfCall,
    airlineCode: airlineCode,
    has: function (k, id) {
      return !!data[k][id];
    },
    get: function (k, id) {
      return data[k][id];
    },
    all: function (k) {
      return data[k];
    },
    count: function (k) {
      return Object.keys(data[k]).length;
    },
  };
})();
/* Name of a type: the usual one if it belongs to this code only, otherwise the one of the world glossary. */
var typeName = (function () {
  var OLD_NAMES = { B733: 'Boeing 737-300', AT75: 'ATR 72-500' },
    c = {};
  Object.keys(TYPES).forEach(function (t) {
    c[TYPES[t][0]] = (c[TYPES[t][0]] || 0) + 1;
  });
  return function (t) {
    var g = GLO[t];
    return OLD_NAMES[t] || (g ? (g.f + ' ' + g.n).trim() : TYPES[t] ? TYPES[t][0] : t);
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
        J: n > 1 ? 'jet engines' : 'jet engine',
        T: n > 1 ? 'turboprops' : 'turboprop',
        P: n > 1 ? 'piston engines' : 'piston engine',
        E: n > 1 ? 'electric motors' : 'electric motor',
      }[e] || '';
  if (g.c === 'H' && e === 'T') m = n > 1 ? 'turbines' : 'turbine';
  return (
    (g.c === 'H' ? 'Helicopter, ' : g.c === 'G' ? 'Autogyro, ' : g.c === 'V' ? 'Tiltrotor, ' : '') +
    (n ? n + ' ' + m : m)
  );
}
