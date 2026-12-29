/* Collection : ce qui est vraiment passé au-dessus de soi. t = types, a = compagnies, p = couples compagnie-type, s = objets spatiaux ; {n passages, f premier, l dernier} */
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
        trie();
      } catch (e) {}
  }
  /* une fois : les photos gardées avant la règle de media.js sont relues ; celles d'un autre modèle, ou d'une recherche générale, partent. Aucune carte n'est touchée */
  function trie() {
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
  /* « au-dessus » = dans le cercle choisi, rien d'autre */
  function over(d, radius) {
    return d <= radius;
  }
  /* photo de l'appareil croisé, pour la vignette quand sa livrée n'existe pas en 3D */
  function pic(id, src, cr, link) {
    var v = D.v[id];
    if (v && v.pic !== src) {
      v.pic = src;
      v.cr = cr;
      v.link = link;
      save();
    }
  }
  /* photo retenue pour un type, quand l'appareil croisé n'en a pas à lui */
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
  /* o = circonstances de la première rencontre : vol, immatriculation, altitude */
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
  /* nouveau : annoncé tout de suite, et gardé pour être révélé dans le Hangar */
  function neuf(x) {
    fresh.push(x);
    (D.g.q = D.g.q || []).push(x);
  }
  function al(call) {
    return /^[A-Z]{3}\d/.test(call || '') && AIRLINES[call.slice(0, 3)] ? call.slice(0, 3) : '';
  }
  /* compagnie d'un appareil, seulement si elle va avec son modèle */
  function cie(v) {
    return cieSure(v.type, al(v.call));
  }
  /* v = {id, type, call, reg}. Un même appareil ne recompte qu'après une heure sans passage. */
  /* éditions gagnées par ce passage : nuit, bas, pile au-dessus (d = distance au sol en km) */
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
  /* d = écart au zénith en km : le plus petit du passage sur l'appareil, le record sur le type et la compagnie */
  function pres(v) {
    if (v.d == null || v.d > (window.__rayon || 25)) return;
    var e = D.v[v.id],
      L = [
        ['t', v.type],
        ['a', cie(v)],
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
  /* deux codes officiels pour un même modèle (E75L et E75S : Embraer 175) : la carte déjà obtenue compte, on n'en donne pas une deuxième identique. Même règle dans Store.fresh et Journal.nouveau. Renvoie le code déjà obtenu, ou '' */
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
    edit(v, t, cie(v));
    var neu = plane0(v, t);
    if (neu) edit(v, t, cie(v));
    pres(v);
    return neu;
  }
  function plane0(v, t) {
    var o = D.v[v.id],
      A = cie(v);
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
    if (v.type && add('t', v.type, t, v)) neuf({ k: 't', id: v.type });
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
  /* un appareil compté sans type vient d'être identifié : sa carte est débloquée, à l'heure de son passage */
  function type(id, t, reg) {
    var o = D.v[id];
    if (!o || o.type || !t) return false;
    o.type = t = eu(t) || t;
    o.reg = o.reg || reg || '';
    var A = cie(o),
      n = add('t', t, o.l, o),
      e = D.t[t];
    if (o.d != null && !(e.d <= o.d)) e.d = o.d;
    if (n) neuf({ k: 't', id: t });
    if (A) add('p', A + '-' + t, o.l);
    save();
    return true;
  }
  /* rattrapage. H = {jour: {ref: [lat, lon], p: [[id, heure, écart km, altitude m, vol, type, immatriculation]]}}. Jamais de double : pour chaque appareil, on complète jusqu'au nombre réel de passages, sans dépasser. Un jour n'est appliqué que si l'on est à moins de 5 km du point de référence. */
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
              A = cie(v),
              e = D.v[id];
            if (!e) e = D.v[id] = { n: 0, t: t, l: t, type: v.type, call: v.call, reg: v.reg };
            e.n++;
            if (t > e.l) {
              e.l = e.t = t;
            }
            if (v.type) {
              if (add('t', v.type, t, v)) {
                neuf({ k: 't', id: v.type });
                R.k++;
              } else if (t < D.t[v.type].f) D.t[v.type].f = t;
            }
            if (A) {
              add('a', A, t, v);
              if (v.type) add('p', A + '-' + v.type, t);
            }
            edit(v, t, A);
            pres(v);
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
    var L = Live.objet(s.raw);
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
    if (add('s', s.id, t)) neuf({ k: 's', id: s.id });
    e = D.s[s.id];
    if (d != null && !(e.d <= d)) e.d = d;
    e.name = s.name;
    e.kind = kind(s);
    save();
    return true;
  }
  /* un objet déjà croisé prend son vrai modèle dès qu'il existe, sans attendre un nouveau passage */
  function refam(raw) {
    var ch = 0;
    Object.keys(D.s).forEach(function (i) {
      var w = raw(i),
        L = Live.objet(w),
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
  /* trajectoire du dernier passage suivi, en km autour de soi : montrée au dos de la carte. pts = [[lat, lon]…] */
  function trace(t, pts, o, quand, call) {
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
    e.tr = { p: R, t: quand, c: call || '' };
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
  /* les écarts relevés quand le cercle était réglable (jusqu'à 25 km) n'ont plus de sens : l'objet reste débloqué, sa distance s'efface jusqu'au prochain vrai passage */
  (function () {
    var R = window.__rayon || 25;
    ['v', 't', 'a', 's'].forEach(function (k) {
      Object.keys(D[k]).forEach(function (i) {
        if (D[k][i].d > R) delete D[k][i].d;
      });
    });
  })();
  /* v3.2 avait mis de côté ce que l'ancienne règle avait validé ; tout est remis, rien n'est plus jamais retiré */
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
    refam: refam,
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
    cie: cie,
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
/* nom d'un type : usuel s'il est propre à ce code, sinon celui du glossaire mondial */
var nomType = (function () {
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
function genre(t) {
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
