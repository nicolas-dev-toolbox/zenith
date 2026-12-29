/* Hangar: inventory of aircraft, airlines and space objects, with search and a 3D view you can handle. */
var Hangar = (function () {
  var $ = function (i) {
      return document.getElementById(i);
    },
    E = function (s) {
      return ZENITH.esc(s);
    },
    st = [],
    tab = 'col',
    category = '',
    q = '',
    lum = 'now',
    tok = 0;
  /* Space objects: k = family (picture and model), id = catalogue number when the object is unique. */
  var ESP = [
    {
      k: 'iss',
      id: 'sat:25544',
      n: 'International Space Station',
      s: 'ISS, 420 km up',
      w: 'International_Space_Station',
      spec: [
        ['109 m', 'wingspan'],
        ['420 t', 'mass'],
        ['27,600 km/h', 'speed'],
        ['1998', 'first module'],
      ],
      rot: [0.35, 0.5, 0.12],
    },
    {
      k: 'hubble',
      id: 'sat:20580',
      n: 'Hubble telescope',
      s: '540 km up',
      w: 'Hubble_Space_Telescope',
      spec: [
        ['13.2 m', 'length'],
        ['11 t', 'mass'],
        ['27,000 km/h', 'speed'],
        ['1990', 'launch'],
      ],
      rot: [0.3, 0.4, 1.05],
    },
    {
      k: 'fusee',
      n: 'Rocket stage',
      s: 'Example 3D model: an Agena stage',
      w: 'RM-81_Agena',
      spec: [
        ['7.9 m', 'length'],
        ['3.3 t', 'launch mass'],
        ['28,000 km/h', 'orbital speed'],
        ['1959', 'first flight'],
      ],
      rot: [0.1, 1.15, 0.25],
    },
    {
      k: 'satellite',
      n: 'Observation satellite',
      s: 'Example 3D model: Jason-2',
      w: 'OSTM/Jason-2',
      spec: [
        ['1,336 km', 'altitude'],
        ['510 kg', 'mass'],
        ['25,900 km/h', 'speed'],
        ['2008', 'launch'],
      ],
      rot: [0.2, 0.9, 0.15],
    },
    {
      k: 'tiangong',
      id: 'sat:48274',
      n: 'Tiangong station',
      s: 'Chinese space station',
      w: 'Tiangong_space_station',
      spec: [
        ['390 km', 'altitude'],
        ['100 t', 'masse, environ'],
        ['27,600 km/h', 'speed'],
        ['2021', 'first module'],
      ],
      flat: 1,
    },
  ];
  /* One item per displayed model, in alphabetical order. */
  var CANON = [
    'A318',
    'A319',
    'A19N',
    'A320',
    'A20N',
    'A321',
    'A21N',
    'A306',
    'A332',
    'A333',
    'A338',
    'A339',
    'A346',
    'A359',
    'A35K',
    'A388',
    'BCS1',
    'BCS3',
    'AT75',
    'B733',
    'B737',
    'B37M',
    'B738',
    'B38M',
    'B739',
    'B39M',
    'B744',
    'B748',
    'B752',
    'B763',
    'B772',
    'B77L',
    'B77W',
    'B788',
    'B789',
    'B78X',
    'CRJ7',
    'CRJ9',
    'DH8D',
    'E145',
    'E170',
    'E75L',
    'E190',
    'E195',
    'MD11',
    'MD82',
    'C172',
    'C182',
    'C550',
    'DR40',
    'PC12',
    'PC21',
    'P28A',
    'SR22',
    'EC35',
    'EC45',
    'AS50',
    'GAZL',
    'B407',
  ];
  function name(t) {
    return typeName(t);
  }
  function norm(s) {
    return String(s)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }
  /* Start of a word ("iss" does not find "Suisse"); a number is searched everywhere ("320"). */
  function hit(s) {
    var n = norm(s);
    return norm(q)
      .split(' ')
      .every(function (w) {
        return /^\d/.test(w) ? n.indexOf(w) >= 0 : (' ' + n).indexOf(' ' + w) >= 0;
      });
  }
  /* Liveries available in 3D for a type, and types available for an airline. */
  function airlines(t) {
    var d = MODELS[t];
    if (!d || d.x) return [];
    var o = Object.keys(LIV[d.m] || {});
    if (t === 'B738' || t === 'B38M') o = o.concat(Object.keys(LONG));
    return o
      .concat(Object.keys(FLEET))
      .filter(function (a, i, z) {
        return z.indexOf(a) === i && CIE[a] && (FLEET[a] || []).indexOf(t) >= 0 && model3d(t, a + '1') && a !== 'BCS';
      })
      .sort(function (a, b) {
        return CIE[a][0].localeCompare(CIE[b][0]);
      });
  }
  function typesOf(a) {
    return (FLEET[a] || []).filter(function (t) {
      return MODELS[t] && !MODELS[t].x && model3d(t, a + '1');
    });
  }
  function mark(n) {
    return '<i class="n">' + n + '</i>';
  }
  var VIG =
    'A19N A20N A21N A318 A319 A320 A321 A332 A333 A338 A339 AS50 AT75 B37M B38M B407 B737 B738 B744 B748 B752 B763 B772 B77L B77W B788 B789 B78X C172 C182 C550 DH8D DR40 E170 E190 E195 EC35 EC45 GAZL P28A PC12 PC21 SR22'.split(
      ' ',
    );
  /* Thumbnail of the type, otherwise the one of the type sharing the same model; empty = shown as a photo. */
  function thumbnailFor(t, a) {
    if (!MODELS[t]) return '';
    var sy = MODELS[t] && MODELS[t].x && styleOf(t);
    if (sy && Live.hasThumbnail(t + '_' + sy.k)) return 'vignettes/' + t + '_' + sy.k + '.webp';
    if (Live.hasThumbnail(a ? a + '-' + t : t)) return 'vignettes/' + (a ? a + '-' : '') + t + '.webp';
    if (a && (FLEET[a] || []).indexOf(t) >= 0) return 'vignettes/' + a + '-' + t + '.webp';
    if (a && paintOf(t, a) !== a && !(MODELS[t] && MODELS[t].x)) return thumbnailFor(t, paintOf(t, a));
    if (a && !(MODELS[t] && MODELS[t].x)) return '';
    if (VIG.indexOf(t) >= 0) return 'vignettes/' + t + '.webp';
    var d = MODELS[t],
      k =
        d &&
        d.x &&
        VIG.filter(function (o) {
          return MODELS[o] && MODELS[o].x === d.x;
        })[0];
    return k ? 'vignettes/' + k + '.webp' : '';
  }
  /* Silhouettes seen from above for types without a thumbnail. */
  var SIL = {
    J: 'M50 4c4 0 5 10 5 20v14l38 24v8L55 60v20l12 9v5l-17-4-17 4v-5l12-9V60L7 70v-8l38-24V24c0-10 1-20 5-20z',
    P: 'M48 8h4l3 10h13v3H55l1 9h38v13H56l-3 32h12v9H35v-9h12l-3-32H6V30h38l1-9H32v-3h13z',
    T: 'M50 5c4 0 5 8 5 16v11h10v-8h5v8h25v9l-40 5-2 32 12 5v6l-15-3-15 3v-6l12-5-2-32-40-5v-9h25v-8h5v8h10V21c0-8 1-16 5-16z',
    H: 'M50 26c8 0 11 9 11 18 0 8-5 13-8 16v24h9v5H38v-5h9V60c-3-3-8-8-8-16 0-9 3-18 11-18zM12 10l34 32-3 3L9 13zM88 10l3 3-34 32-3-3zM12 78l28-26 3 3-28 26zM88 78l-3 3-28-26 3-3z',
  };
  SIL.S = 'M4 34h30v32H4zM66 34h30v32H66zM34 46h8v8h-8zM58 46h8v8h-8zM42 30h16v40H42z';
  SIL.D =
    'M50 3c3 0 4 8 5 18l3 14 32 30v9L62 68l2 12 11 9v6l-19-4-2 5h-8l-2-5-19 4v-6l11-9 2-12-28 6v-9l32-30 3-14C46 11 47 3 50 3z';
  SIL.BAL = 'M50 5c21 0 35 14 35 32 0 17-15 28-24 41H39C30 65 15 54 15 37 15 19 29 5 50 5zM41 83h18v12H41z';
  SIL.PLN = 'M50 8c2 0 3 5 3 12v10l45 6v5l-45 4-1 32 12 3v5H36v-5l12-3-1-32-45-4v-5l45-6V20c0-7 1-12 3-12z';
  SIL.DIR = 'M5 46c8-14 26-20 45-20 16 0 28 5 36 13l9-8v30l-9-8c-8 8-20 13-36 13-19 0-37-6-45-20zM40 70h20v8H40z';
  SIL.VOI = 'M7 40C13 18 32 9 50 9s37 9 43 31c-12-8-26-11-43-11S19 32 7 40zM12 42l3-1 35 32 35-32 3 1-34 34v14h-8V76z';
  SIL.DRO =
    'M24 12a13 13 0 1 0 5 25l12 12v4L29 65a13 13 0 1 0 6 6l11-11h8l11 11a13 13 0 1 0 6-6L59 53v-4l12-12a13 13 0 1 0-6-6L54 42h-8L35 31A13 13 0 0 0 24 12z';
  function sil(t) {
    if (FAM[t] && FAM[t].i)
      return '<svg class="sil" viewBox="0 0 100 100" aria-hidden="true"><path d="' + SIL[FAM[t].i] + '"/></svg>';
    var g = GLO[t],
      c = g ? (g.c === 'J' && RARE.t[t] && RARE.t[t].u === 'M' && g.m[0] !== '4' ? 'D' : g.c) : t === '*' ? 'S' : 'J';
    return (
      '<svg class="sil" viewBox="0 0 100 100" aria-hidden="true"><path d="' +
      (SIL[c === 'G' || c === 'V' ? 'H' : c] || SIL.P) +
      '"/></svg>'
    );
  }
  /* A card: lk = not seen yet, so greyed out; img = thumbnail, ph = real photo. */
  function bdg(z) {
    return '<i class="rb r' + z + '">' + Game.NIV[z].n + '</i>';
  }
  /* Small cards: no figure without an explanation; the rarity score is only on the large card, with its label. */
  function mdl(m) {
    return m ? '<i class="md m' + m + '" aria-label="Medal: ' + Game.MED[m].toLowerCase() + '"></i>' : '';
  }
  function edition(k, id) {
    var L = Game.vers(k, id)
      .filter(function (v) {
        return typeof v.c === 'number' && v.c;
      })
      .slice(0, 3);
    return L.length
      ? '<i class="ed">' +
          L.map(function (v) {
            return '<i class="e' + v.c + '" aria-label="Version ' + E(v.n) + '"></i>';
          }).join('') +
          '</i>'
      : '';
  }
  /* Look of a card: displayed (or imposed) version and evolution (1 relief, 2 shine, 3 gold). */
  function look(k, id, c) {
    if (!Col.has(k, id)) return '';
    var m = Game.med(k, id).m,
      u = Card.cls(Game.r(k, id), c == null ? Game.cur(k, id).c : c, m === 3);
    return (u ? ' ' + u : '') + (m ? ' evo' + m : '');
  }
  var EVO = ['', 'aircraft in relief', 'reflections', 'gold trim'];
  function medalOf(k, v) {
    var q = k === 'type' ? ['t', v] : k === 'obj' ? ['s', v.split('|')[0]] : 0;
    return q && Col.has(q[0], q[1]) ? mdl(Game.med(q[0], q[1]).m) + (q[0] === 's' ? '' : edition(q[0], q[1])) : '';
  }
  function row(k, v, n, s, im, lk, sv, ph, li, z) {
    var kc = z && !li;
    var qk = k === 'type' ? ['t', v] : k === 'obj' ? ['s', v.split('|')[0]] : 0;
    return (
      '<button class="hr' +
      (kc ? ' kc' : '') +
      (kc && !lk && qk ? look(qk[0], qk[1]) : '') +
      (lk ? ' lk0' : '') +
      (li ? ' li' : '') +
      (z ? ' z' + z : '') +
      '" data-go="' +
      k +
      '" data-v="' +
      E(v) +
      '"><span class="nw">' +
      (ph && kc
        ? '<span class="ph1"><img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + E(ph) + '"></span>'
        : ph
          ? '<img class="ph0" alt="" loading="lazy" referrerpolicy="no-referrer" src="' + E(ph) + '">'
          : im
            ? '<img alt="" loading="lazy" decoding="async" src="' + im + '">'
            : sv || '') +
      (kc ? bdg(z) + medalOf(k, v) : '') +
      '</span><span class="tx' +
      (n.length > 27 ? ' xl' : n.length > 19 ? ' lg' : '') +
      '"><b>' +
      E(n) +
      '</b><small>' +
      E(s) +
      '</small>' +
      (li && z > 2 ? bdg(z) : '') +
      '</span></button>'
    );
  }
  /* Photo of the last aircraft of this type or airline that passed. */
  function pic(f) {
    var V = Col.all('v'),
      b = null;
    Object.keys(V).forEach(function (i) {
      var v = V[i];
      if (v.pic && f(v) && (!b || v.l > b.l)) b = v;
    });
    return b ? b.pic : '';
  }
  function times(e, f) {
    return (f ? 'seen¦feminine' : 'seen¦masculine') + (e.n > 1 ? ' ' + e.n + ' times' : ' once');
  }
  /* Last airline seen with this type, for the thumbnail. */
  /* Airline seen with this type, even without a 3D livery. */
  function viewWith(t) {
    var P = Col.all('p'),
      b = '',
      l = 0;
    Object.keys(P).forEach(function (k) {
      if (k.slice(4) === t && P[k].l > l && sureAirline(t, k.slice(0, 3))) {
        l = P[k].l;
        b = k.slice(0, 3);
      }
    });
    return b;
  }
  function last(t) {
    var b = '',
      l = 0,
      P = Col.all('p');
    if (MODELS[t] && !MODELS[t].x)
      Object.keys(P).forEach(function (k) {
        var a = k.slice(0, 3);
        if (k.slice(4) === t && P[k].l > l && model3d(t, a + '1')) {
          l = P[k].l;
          b = a;
        }
      });
    return b;
  }
  function day(t) {
    return new Date(t).toLocaleDateString(LOC, { day: 'numeric', month: 'long' });
  }
  /* Log: aircraft and space objects together, most recent first. */
  function seenOnes() {
    var L = Col.all('v'),
      S = Col.all('s');
    return Object.keys(L)
      .map(function (k) {
        return Object.assign({ id: k }, L[k]);
      })
      .concat(
        Object.keys(S).map(function (k) {
          return Object.assign({ id: k, sp: 1 }, S[k]);
        }),
      )
      .sort(function (a, b) {
        return b.l - a.l;
      });
  }
  /* The tab says what is being looked at, the filters only reduce: "seen or not" is never a filter, each setting exists in one place only, and only what makes sense and has at least one result in the tab is offered. */
  var F0 = function () {
      return { tri: '', r: [], f: '', per: '', d3: false };
    },
    F = { col: F0(), todo: F0(), vus: F0(), defi: F0() };
  var ONG = [
    ['col', 'My cards'],
    ['todo', 'To find'],
    ['vus', 'Log'],
    ['defi', 'Challenges'],
  ];
  var TRI = {
    col: [
      ['', 'Last seen'],
      ['rare', 'Rarest'],
      ['n', 'Most often seen'],
      ['pres', 'Closest passes¦feminine'],
      ['nom', 'A to Z'],
    ],
    todo: [
      ['', 'Easiest to see'],
      ['rare', 'Rarest'],
      ['nom', 'A to Z'],
    ],
    vus: [
      ['', 'Newest'],
      ['anc', 'Oldest'],
      ['rare', 'Rarest'],
      ['pres', 'Closest passes¦masculine'],
    ],
  };
  var PER = [
    ['1', 'Today'],
    ['7', 'Last 7 days'],
    ['30', 'Last 30 days'],
  ];
  function filterCount(f) {
    return f.r.length + (f.f ? 1 : 0) + (f.per ? 1 : 0) + (f.d3 ? 1 : 0) + (f.nv ? 1 : 0);
  }
  /* An aircraft is a code ("A320"), a space object is an object {id, n, k}: a single list, filtered by category. */
  var CATS = [
    ['', 'All', 'J'],
    ['L', 'Airliners', 'J'],
    ['M', 'Military¦many', 'D'],
    ['H', 'Helicopters', 'H'],
    ['A', 'Business jets', 'J'],
    ['G', 'Light aircraft', 'P'],
    ['S', 'Space', 'S'],
  ];
  function ko(x) {
    return typeof x === 'string' ? 't' : 's';
  }
  function ido(x) {
    return typeof x === 'string' ? x : x.id;
  }
  function ro(x) {
    return Game.r(ko(x), ido(x), x.k);
  }
  function got(x) {
    return Col.get(ko(x), ido(x));
  }
  function every(c) {
    return (c === 'S' ? [] : ALL).concat(c && c !== 'S' ? [] : objs()).filter(function (x) {
      return (
        Game.cat(x, c) &&
        (typeof x !== 'string'
          ? !(tab === 'todo' && F.todo.nv)
          : Col.has('t', x) || (!Col.eu(x) && !!(tab === 'todo' && F.todo.nv) === !!unfindable(x)))
      );
    });
  }
  function rowo(x) {
    return typeof x === 'string' ? rType(x) : rObj(x);
  }
  /* The content of a tab, for a category, before any filter. */
  function base(t, c) {
    return t === 'vus'
      ? seenOnes().filter(function (v) {
          return !c || (v.sp ? c === 'S' : Game.cat(v.type, c));
        })
      : every(c).filter(function (x) {
          return !!got(x) === (t === 'col');
        });
  }
  function level(x) {
    return x && x.l ? rank(x) : ro(x);
  }
  /* except = ignored setting, to count what each choice would give. */
  function keep(f, except) {
    var J = new Date();
    J.setHours(0, 0, 0, 0);
    var min = f.per === '1' ? +J : f.per ? Date.now() - f.per * 864e5 : 0;
    return function (x) {
      var v = !!x.l;
      return (
        (except === 'r' || !f.r.length || f.r.indexOf(v ? rank(x) : ro(x)) >= 0) &&
        (except === 'per' || !min || !v || x.l >= min) &&
        (except === 'f' || !f.f || (!v && !!GLO[x] && GLO[x].f === f.f)) &&
        (except === 'd3' || !f.d3 || (typeof x === 'string' ? !!MODELS[x] : !v && !cardFamily(x.k).flat))
      );
    };
  }
  function listOf() {
    var t = tab,
      f = F[t],
      L = base(t, category).filter(keep(f)),
      o = [];
    if (t === 'vus') {
      var d0 = new Date().toDateString(),
        d1 = new Date(Date.now() - 864e5).toDateString(),
        jr = '';
      if (f.tri === 'anc') L.reverse();
      if (f.tri === 'rare')
        L.sort(function (a, b) {
          return rank(b) - rank(a) || b.l - a.l;
        });
      if (f.tri === 'pres')
        L.sort(function (a, b) {
          return (a.d == null ? 999 : a.d) - (b.d == null ? 999 : b.d);
        });
      L.forEach(function (v) {
        if (!f.tri || f.tri === 'anc') {
          var j = new Date(v.l).toDateString();
          if (j !== jr) {
            jr = j;
            o.push(j === d0 ? 'Today' : j === d1 ? 'Yesterday' : day(v.l));
          }
        }
        o.push([rVu, v]);
      });
      return o;
    }
    var no = function (x) {
        return typeof x === 'string' ? name(x) : x.n;
      },
      w = function (x) {
        var c = RARE.t[x];
        return c ? c.n : 0;
      },
      Z = {};
    L.forEach(function (x) {
      Z[ido(x)] = ro(x);
    });
    var z = function (x) {
        return Z[ido(x)];
      },
      al = function (x, y) {
        return no(x).localeCompare(no(y), 'fr', { numeric: true });
      };
    if (f.tri === 'rare' || (t === 'todo' && !f.tri)) {
      var rec =
        t === 'col'
          ? function (x, y) {
              return got(y).l - got(x).l;
            }
          : function (x, y) {
              return w(y) - w(x);
            };
      L.sort(function (x, y) {
        return (
          (f.tri === 'rare' ? z(y) - z(x) : z(x) - z(y)) ||
          (f.tri === 'rare' ? (y.k === 'iss') - (x.k === 'iss') : 0) ||
          rec(x, y) ||
          0
        );
      });
      var c0 = 0;
      L.forEach(function (x) {
        if (z(x) !== c0) {
          c0 = z(x);
          o.push(
            Game.NIV[c0].n +
              '<small>' +
              ZENITH.fr(
                L.filter(function (y) {
                  return z(y) === c0;
                }).length,
              ) +
              (t === 'todo' ? ' to find' : '') +
              '</small>',
          );
        }
        o.push([rowo, x]);
      });
      return o;
    }
    if (f.tri === 'nom') L.sort(al);
    else if (f.tri === 'n')
      L.sort(function (x, y) {
        return got(y).n - got(x).n || got(y).l - got(x).l;
      });
    else if (f.tri === 'pres')
      L.sort(function (x, y) {
        var a = got(x).d,
          b = got(y).d;
        return (a == null ? 999 : a) - (b == null ? 999 : b);
      });
    else
      L.sort(function (x, y) {
        return got(y).l - got(x).l;
      });
    return L.map(function (x) {
      return [rowo, x];
    });
  }
  /* The categories, shared by the three tabs; the number is that of the open tab. */
  function cats() {
    return (
      '<div class="chp ca" id="hk" role="group" aria-label="Category">' +
      CATS.map(function (c) {
        var n = base(tab, c[0]).length;
        return (
          '<button data-g="' +
          c[0] +
          '" aria-pressed="' +
          (category === c[0]) +
          '" class="' +
          (category === c[0] ? 'on' : '') +
          (n ? '' : ' nul') +
          '"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="' +
          SIL[c[2]] +
          '"/></svg><span><b>' +
          c[1] +
          '</b><small>' +
          ZENITH.fr(n) +
          '</small></span></button>'
        );
      }).join('') +
      '</div>'
    );
  }
  function word(n) {
    return n > 1
      ? tab === 'vus'
        ? ' passes'
        : tab === 'todo'
          ? ' to find'
          : ' cards'
      : tab === 'vus'
        ? ' pass'
        : tab === 'todo'
          ? ' to find'
          : ' card';
  }
  /* One line: how many, in which order, which filters; each filter is removed with one tap. */
  function bar(n) {
    var f = F[tab],
      b = base(tab, category).length,
      k = filterCount(f),
      A = [];
    f.r
      .slice()
      .sort()
      .forEach(function (z) {
        A.push(['r', z, Game.NIV[z].n]);
      });
    if (f.f) A.push(['f', '', f.f]);
    if (f.per)
      A.push([
        'per',
        '',
        PER.find(function (p) {
          return p[0] === f.per;
        })[1],
      ]);
    if (f.d3) A.push(['d3', '', 'With a 3D model']);
    if (f.nv) A.push(['nv', '', 'Not findable']);
    return (
      '<p class="cb"><b>' +
      (k ? ZENITH.fr(n) + ' of ¦out of' + ZENITH.fr(b) : ZENITH.fr(b)) +
      word(b) +
      '</b>' +
      (tab === 'col' && !k ? ' of ¦out of' + ZENITH.fr(every(category).length) + ' possible' : '') +
      '</p><div class="trf"><button id="htr"><svg viewBox="0 0 24 24"><path d="M8 5v14M4.500 15.500L8 19l3.500-3.500M16 19V5M12.500 8.500L16 5l3.500 3.500"/></svg><span>' +
      TRI[tab].find(function (c) {
        return c[0] === f.tri;
      })[1] +
      '</span></button><button id="hft" class="' +
      (k ? 'on' : '') +
      '"><svg viewBox="0 0 24 24"><path d="M4 7h16M7 12h10M10 17h4"/></svg><span>' +
      (k ? k + (k > 1 ? ' filters' : ' filter') : 'Filter') +
      '</span></button></div>' +
      (A.length
        ? '<div class="af">' +
          A.map(function (a) {
            return (
              '<button data-rx="' +
              a[0] +
              '" data-rv="' +
              a[1] +
              '" aria-label="Remove the filter ' +
              E(a[2]) +
              '">' +
              E(a[2]) +
              X +
              '</button>'
            );
          }).join('') +
          (A.length > 1 ? '<button data-rx="*" class="tt">Clear all</button>' : '') +
          '</div>'
        : '')
    );
  }
  function sheet(what) {
    var t = tab,
      f = F[t],
      o = document.createElement('div');
    closeDialog();
    o.id = 'fs';
    /* Possible choices with their number, taking the other filters into account. */
    function tally(k, fn) {
      var m = {};
      base(t, category)
        .filter(keep(f, k))
        .forEach(function (x) {
          [].concat(fn(x)).forEach(function (c) {
            if (c) m[c] = (m[c] || 0) + 1;
          });
        });
      return m;
    }
    function choice(k, v, n, c, on, z) {
      return (
        '<button data-fk="' +
        k +
        '" data-fv="' +
        E(v) +
        '" aria-pressed="' +
        on +
        '" class="' +
        (on ? 'on' : '') +
        (z ? ' z' + z : '') +
        '"' +
        (c || on ? '' : ' disabled') +
        '>' +
        (z ? '<i class="pt"></i>' : '') +
        E(n) +
        (c == null ? '' : '<small>' + ZENITH.fr(c) + '</small>') +
        '</button>'
      );
    }
    function filters() {
      var R = tally('r', level),
        h =
          '<h3>Rarity</h3><div class="wr">' +
          [1, 2, 3, 4, 5, 6]
            .map(function (z) {
              return choice('r', z, Game.NIV[z].n, R[z] || 0, f.r.indexOf(z) >= 0, z);
            })
            .join('') +
          '</div>';
      if (t === 'vus') {
        h +=
          '<h3>Period</h3><div class="wr">' +
          PER.map(function (p) {
            var g = Object.assign({}, f, { per: p[0] });
            return choice('per', p[0], p[1], base(t, category).filter(keep(g)).length, f.per === p[0]);
          }).join('') +
          '</div>';
        return h;
      }
      if (category !== 'S') {
        var M = tally('f', function (x) {
            return GLO[x] ? GLO[x].f : '';
          }),
          K = Object.keys(M).sort(function (a, b) {
            return a.localeCompare(b, 'fr');
          });
        if (f.f && K.indexOf(f.f) < 0) K.unshift(f.f);
        if (K.length > 1 || f.f)
          h +=
            '<h3>Manufacturer</h3><select data-fs="f" aria-label="Manufacturer"><option value="">All</option>' +
            K.map(function (c) {
              return (
                '<option value="' +
                E(c) +
                '"' +
                (f.f === c ? ' selected' : '') +
                '>' +
                E(c) +
                ' (' +
                (M[c] || 0) +
                ')</option>'
              );
            }).join('') +
            '</select>';
      }
      return (
        h +
        '<h3>Image</h3><div class="wr">' +
        choice(
          'd3',
          '1',
          'With a 3D model',
          base(t, category).filter(keep(Object.assign({}, f, { d3: true }))).length,
          f.d3,
        ) +
        '</div>' +
        (t === 'todo' && category !== 'S'
          ? '<h3>Not findable</h3><p class="nt">Those that no longer fly, or that no tracker has ever picked up. They are left out of what you still have to find.</p><div class="wr">' +
            choice(
              'nv',
              '1',
              'Show only these',
              ALL.filter(function (x) {
                return unfindable(x) && !Col.has('t', x) && Game.cat(x, category);
              }).length,
              f.nv,
            ) +
            '</div>'
          : '')
      );
    }
    function paintOf() {
      var y = o.firstChild ? o.querySelector('.fb').scrollTop : 0,
        n = base(t, category).filter(keep(f)).length;
      o.innerHTML =
        what === 'tri'
          ? '<div class="fc" role="dialog" aria-label="Sort"><div class="fh"><b>Sort by</b></div><div class="fb tl">' +
            TRI[t]
              .map(function (c) {
                return (
                  '<button data-tr="' +
                  c[0] +
                  '" aria-pressed="' +
                  (f.tri === c[0]) +
                  '" class="' +
                  (f.tri === c[0] ? 'on' : '') +
                  '">' +
                  c[1] +
                  '</button>'
                );
              })
              .join('') +
            '</div></div>'
          : '<div class="fc" role="dialog" aria-label="Filter"><div class="fh"><b>Filter</b>' +
            (filterCount(f) ? '<button data-fz>Clear all</button>' : '') +
            '</div><div class="fb">' +
            filters() +
            '</div><button class="btn main" data-fok>' +
            (n ? 'Show ' + (n > 1 ? 'the ' + ZENITH.fr(n) + ' results' : 'the result') : 'No results') +
            '</button></div>';
      o.querySelector('.fb').scrollTop = y;
    }
    o.onclick = function (e) {
      e.stopPropagation();
      var tr = e.target.closest('[data-tr]');
      if (tr) {
        f.tri = tr.dataset.tr;
        closeDialog();
        update();
        return;
      }
      if (e.target === o || e.target.closest('[data-fok]')) {
        closeDialog();
        return;
      }
      if (e.target.closest('[data-fz]')) {
        clearItem();
        f = F[t];
        paintOf();
        update();
        return;
      }
      var b = e.target.closest('[data-fk]');
      if (!b) return;
      var k = b.dataset.fk,
        v = b.dataset.fv;
      if (k === 'r') {
        v = +v;
        var i = f.r.indexOf(v);
        if (i < 0) f.r.push(v);
        else f.r.splice(i, 1);
      } else if (k === 'd3') f.d3 = !f.d3;
      else if (k === 'nv') f.nv = !f.nv;
      else f[k] = f[k] === v ? '' : v;
      paintOf();
      update();
    };
    o.onchange = function (e) {
      if (e.target.dataset.fs) {
        f[e.target.dataset.fs] = e.target.value;
        paintOf();
        update();
      }
    };
    paintOf();
    $('hg').appendChild(o);
  }
  function clearItem() {
    F[tab] = Object.assign(F0(), { tri: F[tab].tri });
  }
  /* Card photo not found: the silhouette, never a broken image. */
  document.addEventListener(
    'error',
    function (e) {
      var i = e.target,
        b = i.tagName === 'IMG' && i.closest && i.closest('#hg .hr[data-v]');
      if (b && b.dataset.go === 'type') {
        var tp = Col.get('t', b.dataset.v);
        if (tp && tp.im === i.getAttribute('src')) Col.photo(b.dataset.v, '');
      }
      if (b)
        (i.closest('.ph1') || i).outerHTML = sil(
          b.dataset.go === 'type' ? b.dataset.v : b.dataset.go === 'obj' ? '*' : '',
        );
    },
    true,
  );
  function closeDialog() {
    var o = $('fs');
    if (!o) return false;
    o.remove();
    return true;
  }
  var update = function () {};
  /* All the types in the world: the most common first, then by manufacturer. */
  var ALL = (function () {
    var a = CANON.filter(function (t) {
        return GLO[t];
      }),
      m = {};
    a.forEach(function (t) {
      m[t] = 1;
    });
    return a.concat(
      Object.keys(GLO)
        .filter(function (t) {
          return !m[t];
        })
        .sort(function (x, y) {
          return name(x).localeCompare(name(y), 'fr', { numeric: true });
        }),
    );
  })();
  var ACI = (function () {
    var n = function (x, y) {
        return AIRLINES[x].localeCompare(AIRLINES[y]);
      },
      a = Object.keys(CIE)
        .filter(function (x) {
          return AIRLINES[x];
        })
        .sort(n);
    return a.concat(
      Object.keys(AIRLINES)
        .filter(function (x) {
          return !CIE[x];
        })
        .sort(n),
    );
  })();
  function country(a) {
    var c = RARE.a[a] && RARE.a[a].c;
    return (CIE[a] && CIE[a][1]) || (c && RARE.p[c]) || '';
  }
  function fullTitle(a) {
    return CIE[a] ? CIE[a][0] : AIRLINES[a] || a;
  }
  /* Last pass of this type, and its airline if known: information about the aircraft, not something to collect. */
  function seenOnce(t) {
    var V = Col.all('v'),
      w = { type: t };
    Object.keys(V).forEach(function (i) {
      if (V[i].type === t && !(w.l > V[i].l)) w = Object.assign({ id: i }, V[i]);
    });
    return w;
  }
  function airlineOf(w) {
    var a = Col.airlineCode(w);
    return a ? fullTitle(a) : '';
  }
  /* Same choice as the details: 3D if the type has its model or the livery seen, otherwise the photo of the aircraft that passed. */
  /* The right livery, otherwise a white aircraft, otherwise nothing (photo). */
  function vig3(t, a) {
    var d = MODELS[t];
    return !d ? '' : d.x ? thumbnailFor(t) : (a && thumbnailFor(t, a)) || (whiteModel(t) ? thumbnailFor(t, 'BLC') : '');
  }
  function rType(t) {
    var e = Col.get('t', t),
      l = e && last(t),
      px =
        e && neutral(t, l)
          ? pic(function (v) {
              return v.type === t;
            })
          : '',
      im = px
        ? ''
        : !e || (MODELS[t] && MODELS[t].x)
          ? thumbnailFor(t)
          : (l && thumbnailFor(t, l)) || (whiteModel(t) ? thumbnailFor(t, 'BLC') : ''),
      /* A card always shows 3D when it exists: the "Photo" choice of the Sky screen does not apply to it. */ ph =
        px ||
        (e && !im
          ? pic(function (v) {
              return v.type === t;
            }) ||
            e.im ||
            ''
          : '');
    return row('type', t, name(t), e ? times(e) : kindOf(t), im, !e, sil(t), ph, 0, Game.r('t', t));
  }
  /* Space: known objects, then everything CelesTrak lists as visible to the naked eye, then what was already seen. */
  function objs() {
    var o = {},
      L = [];
    function put(id, n, k) {
      if (!o[id]) {
        o[id] = 1;
        L.push({ id: id, n: n, k: k });
      }
    }
    ESP.forEach(function (e) {
      if (e.id) put(e.id, e.n, e.k);
    });
    ZENITH.sats().forEach(function (x) {
      put(x.id, x.name, Col.kind(x));
    });
    var S = Col.all('s');
    Object.keys(S).forEach(function (i) {
      put(i, S[i].name, S[i].kind);
    });
    return L;
  }
  function cardFamily(k) {
    return (
      Live.esp().find(function (e) {
        return e.k === k;
      }) ||
      ESP.find(function (e) {
        return e.k === k;
      }) ||
      ESP.find(function (e) {
        return e.k === 'satellite';
      })
    );
  }
  function rObj(o) {
    var e = Col.get('s', o.id),
      f = cardFamily(o.k);
    var rg = e && GEN(f) && Satcat.info(o.id),
      an = rg && rg.C[0] && rg.C[0][1] === 'launch' ? 'launched in ' + rg.C[0][0] + ', ' : '';
    /* Two objects of the same model: the launch year tells them apart. */ return row(
      'obj',
      o.id + '|' + o.k,
      o.n.replace(/-/g, '-\u2060'),
      e
        ? an + times(e)
        : rocketFamily(o.k) || /fus/i.test(f.n)
          ? 'Rocket stage in orbit'
          : o.k === 'satellite'
            ? 'Satellite'
            : f.s,
      f.flat ? '' : 'espace/' + f.k + '-soleil.webp',
      !e,
      sil('*'),
      '',
      0,
      Game.r('s', o.id, o.k),
    );
  }
  function rank(v) {
    return v.sp ? Game.r('s', v.id, v.kind) : v.type ? Game.r('t', v.type) : 1;
  }
  function rVu(v) {
    if (v.sp) {
      var f0 = cardFamily(v.kind),
        b0 = ESP.find(function (e) {
          return e.id === v.id;
        });
      return row(
        'obj',
        v.id + '|' + v.kind,
        b0 ? b0.n : v.name,
        [
          f0.flat || /station/i.test(f0.n)
            ? 'Space station'
            : rocketFamily(v.kind)
              ? 'Rocket stage'
              : v.kind === 'hubble'
                ? 'Space telescope'
                : 'Satellite',
          day(v.l) + ' at ' + new Date(v.l).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }),
          v.n > 1 ? v.n + ' passes' : '',
          v.d != null ? '' + ZENITH.sideText(v.d) + '' : '',
        ]
          .filter(Boolean)
          .join(', '),
        f0.flat ? '' : 'espace/' + f0.k + '-soleil.webp',
        false,
        sil('*'),
        '',
        1,
        rank(v),
      );
    }
    var a = Col.airlineCode(v);
    var im = vig3(v.type, a);
    return row(
      'vu',
      v.id,
      v.type ? name(v.type) : 'Unknown type',
      [
        a ? fullTitle(a) : '',
        day(v.l) + ' at ' + new Date(v.l).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }),
        v.d != null ? '' + ZENITH.sideText(v.d) + '' : '',
        v.n > 1 ? v.n + ' passes' : '',
      ]
        .filter(Boolean)
        .join(', '),
      im,
      false,
      sil(v.type),
      im ? '' : v.pic,
      1,
      rank(v),
    );
  }
  /* Lazy list: [function, argument] or a title; rendered in slices while scrolling. */
  function share(L, k, f, id) {
    var a = L.filter(function (x) {
        return Col.has(k, id(x));
      }).sort(function (x, y) {
        return Col.get(k, id(y)).l - Col.get(k, id(x)).l;
      }),
      b = L.filter(function (x) {
        return !Col.has(k, id(x));
      });
    return {
      a: a.map(function (x) {
        return [f, x];
      }),
      b: b.map(function (x) {
        return [f, x];
      }),
    };
  }
  var me1 = function (x) {
      return x;
    },
    oid = function (o) {
      return o.id;
    };
  function rows() {
    var all = q.trim() !== '',
      o = [],
      p;
    function sec(t, L) {
      if (L.length) o = o.concat([t + '<small>' + ZENITH.fr(L.length) + '</small>'], L);
    }
    if (all) {
      p = share(
        ALL.filter(function (t) {
          return hit(name(t) + ' ' + t + ' ' + (TYPES[t] || [''])[0] + ' ' + kindOf(t));
        }),
        't',
        rType,
        me1,
      );
      sec('In my cards', p.a);
      sec('To find', p.b);
      p = share(
        objs().filter(function (x) {
          return hit(
            x.n +
              ' espace ' +
              (x.k === 'satellite'
                ? 'satellites'
                : x.k === 'fusee'
                  ? 'fusee'
                  : x.k === 'iss'
                    ? 'iss station'
                    : x.k === 'tiangong'
                      ? 'chinese station'
                      : 'nasa telescope'),
          );
        }),
        's',
        rObj,
        oid,
      );
      if (p.a.length + p.b.length && /^(iss|station|fus|esp|sat|hub|tel|tia|nasa)/.test(norm(q))) {
        var o2 = o;
        o = [];
        sec('Space', p.a.concat(p.b));
        o = o.concat(o2);
      } else sec('Space', p.a.concat(p.b));
      sec(
        'Passes',
        seenOnes()
          .filter(function (v) {
            return v.sp
              ? hit(v.name + ' ' + (rocketFamily(v.kind) ? 'fusee' : v.kind))
              : hit(name(v.type) + ' ' + v.type + ' ' + fullTitle(Col.airlineCode(v)) + ' ' + v.reg + ' ' + v.call);
          })
          .slice(0, 200)
          .map(function (v) {
            return [rVu, v];
          }),
      );
      return o;
    }
    return tab === 'defi' ? [] : listOf();
  }
  function prog(n) {
    if (q.trim()) return '';
    if (tab === 'defi') return levelName() + challenges();
    return (
      cats() +
      bar(n) +
      (tab === 'vus' && brandNews().length
        ? '<button class="btn" id="habs" style="margin:12px 0 0">Review my new finds (' +
          brandNews().length +
          ')</button>'
        : '')
    );
  }
  /* Empty list: say why, and offer what comes next. */
  function emptyText() {
    var c = CATS.find(function (c) {
        return c[0] === category;
      })[1].toLowerCase(),
      b = base(tab, category).length;
    if (b)
      return '<p class="none-yet">Nothing matches these filters.</p><button class="btn" data-rx="*">Clear the filters</button>';
    if (tab === 'todo') return '<p class="none-yet">You have found everything here. Well done!</p>';
    return (
      '<p class="none-yet">' +
      (tab === 'vus'
        ? 'No pass recorded' + (category ? ' in “' + c + '”' : '') + ' for now.'
        : category
          ? 'No cards in “' + c + '” for now.'
          : 'No cards yet. The first one arrives as soon as an aircraft passes above you.') +
      '</p>' +
      (tab === 'col' ? '<button class="btn" data-vt="todo">See what there is to find</button>' : '')
    );
  }
  /* Challenges: weekly wanted notices, series to complete, milestones. */
  function gauge(v, m) {
    return '<span class="jg"><i style="width:' + Math.min(100, Math.round((v / m) * 100)) + '%"></i></span>';
  }
  function mini(x) {
    return (
      '<button class="hr kc z' +
      x.z +
      look(x.k, x.id) +
      '" data-ca="' +
      x.k +
      '|' +
      E(x.id) +
      '"><span class="nw">' +
      visu(x) +
      bdg(x.z) +
      '</span><span class="tx' +
      (dn(x).length > 27 ? ' xl' : dn(x).length > 19 ? ' lg' : '') +
      '"><b>' +
      E(dn(x)) +
      '</b></span></button>'
    );
  }
  /* Monthly series. */
  function seriesHeader() {
    var S = Game.series(),
      G = Col.game();
    if (!S) return '';
    var n = S.L.filter(function (t) {
        return S.f[t];
      }).length,
      d = new Date(),
      j = Math.ceil((new Date(d.getFullYear(), d.getMonth() + 1, 1) - d) / 864e5),
      m = Game.monthNumber(S.m);
    return (
      '<h3>Series: ¦by name' +
      (/^[ao]/.test(m) ? '¦of, before a vowel' : '¦of') +
      m +
      '<small>ends in ' +
      j +
      (j > 1 ? ' days' : ' day') +
      '</small></h3><p class="su">See these aircraft ' +
      (new Date(S.t).getDate() > 1 ? 'from ' + day(S.t) : 'this month') +
      ': their card earns this month’s frame, forever.</p>' +
      gauge(n, S.L.length) +
      '<p class="su">' +
      n +
      ' of ¦out of' +
      S.L.length +
      (S.ok ? ', series complete' : ', +' + Game.PSM + ' points if you get them all') +
      '</p><div class="gr">' +
      S.L.map(function (t) {
        var ok = !!S.f[t],
          e = Col.has('t', t),
          h = row(
            'type',
            t,
            name(t),
            ok ? 'Earned' : 'To see',
            vig3(t, last(t)) || thumbnailFor(t),
            !e,
            sil(t),
            '',
            0,
            Game.r('t', t),
          );
        return ok
          ? h
              .replace(/ cv-\S+/, '')
              .replace('class="hr kc', 'class="hr kc ' + Card.cls(Game.r('t', t), S.m, Game.med('t', t).m === 3))
          : h.replace('class="hr kc', 'class="hr kc att');
      }).join('') +
      '</div>' +
      ((G.sh || []).length
        ? '<p class="su">' +
          G.sh
            .slice(-3)
            .reverse()
            .map(function (p) {
              return 'Series: ¦by month' + Game.monthNumber(p.m) + ': ' + p.n + ' of ¦out of' + p.t;
            })
            .join('. ') +
          '.</p>'
        : '')
    );
  }
  function challenges() {
    var w = Game.notices(),
      j = Math.max(1, Math.ceil((w.s + 6048e5 - Date.now()) / 864e5)),
      G = Col.game();
    var B = [];
    ['t', 's'].forEach(function (k) {
      var L = Col.all(k);
      Object.keys(L).forEach(function (i) {
        var z = Game.r(k, i);
        if (z > 2) B.push({ k: k, id: i, z: z, l: L[i].f });
      });
    });
    B.sort(function (a, b) {
      return b.z - a.z || b.l - a.l;
    });
    var nv = Game.level(Game.points()),
      pr = Game.RANKS.find(function (r) {
        return r[0] > nv.n;
      });
    return (
      (pr ? '<p class="su">Next rank: ' + pr[1] + ', at level ' + pr[0] + '</p>' : '') +
      (B.length
        ? '<h3>Your best catches<small>' +
          B.length +
          '</small></h3><div class="vt">' +
          B.slice(0, 12)
            .map(function (x) {
              return mini(x);
            })
            .join('') +
          '</div>'
        : '') +
      seriesHeader() +
      '<h3>Today’s missions<small>+' +
      Game.VAULT +
      ' points if all are done</small></h3>' +
      Game.missions()
        .map(function (m) {
          return (
            '<div class="df tf' +
            (m.ok ? ' ok' : '') +
            '"><i class="ck' +
            (m.ok ? ' on' : '') +
            '"><svg viewBox="0 0 24 24"><path d="M5 12.5l5 5L19 7"/></svg></i><div><div class="dt"><b>' +
            E(m.n) +
            '</b><span>' +
            m.v +
            ' of ¦out of' +
            m.m +
            '</span></div>' +
            gauge(m.v, m.m) +
            '<small>' +
            (m.ok ? 'Done, +' : '+') +
            Game.MPT +
            ' points</small></div></div>'
          );
        })
        .join('') +
      '<div class="gr"><h3>Wanted<small>ends in ' +
      j +
      (j > 1 ? ' days' : ' day') +
      '</small></h3>' +
      w.L.map(function (c) {
        var i = c[1],
          ok = !!c[2];
        return row(
          'type',
          i,
          name(i),
          ok ? 'Found, +' + Game.bonus(c) + ' points' : 'Bounty: ' + Game.bonus(c) + ' points',
          thumbnailFor(i),
          !ok,
          sil(i),
          '',
          1,
          Game.r('t', i),
        );
      }).join('') +
      '</div><h3>Series to complete</h3>' +
      Game.SETS.map(function (s) {
        return {
          s: s,
          h: s.L.filter(function (i) {
            return Col.has(s.k, i);
          }).length,
        };
      })
        .sort(function (a, b) {
          return ((b.h / b.s.L.length) % 1) - ((a.h / a.s.L.length) % 1);
        })
        .map(function (z) {
          var s = z.s,
            n = s.L.length;
          return (
            '<div class="df' +
            (z.h === n ? ' ok' : '') +
            '"><div class="dt"><b>' +
            E(s.n) +
            '</b><span>' +
            z.h +
            ' of ¦out of' +
            n +
            '</span></div>' +
            gauge(z.h, n) +
            '<div class="wr mi">' +
            s.L.map(function (i) {
              return (
                '<button data-go="type" data-v="' +
                i +
                '" class="' +
                (Col.has(s.k, i) ? 'on' : '') +
                '">' +
                E(shorten(i)) +
                '</button>'
              );
            }).join('') +
            '</div><small>' +
            (z.h === n ? 'Series complete, +' + s.x + ' points' : s.x + ' points once complete') +
            '</small></div>'
          );
        })
        .join('') +
      '<h3>Trophies</h3>' +
      Game.CHALLENGES.map(function (d) {
        var v = Game.val(d),
          f = Game.isDone(d),
          n = d.pal.length,
          m = d.pal[Math.min(f, n - 1)];
        return (
          '<div class="df tf' +
          (f === n ? ' ok' : '') +
          '">' +
          trophyRow(f) +
          '<div><div class="dt"><b>' +
          E(d.n) +
          '</b><span>' +
          (f ? Game.PAL[f - 1] : 'To earn') +
          '</span></div>' +
          gauge(v, m) +
          '<small>' +
          ZENITH.fr(v) +
          ' of ¦out of' +
          ZENITH.fr(m) +
          ' ' +
          E(sg(d.d, m)) +
          (f === n ? ', complete' : ', ' + Game.PAL[f].toLowerCase() + ': +' + Game.reward(d, f) + ' points') +
          '</small></div></div>'
        );
      }).join('')
    );
  }
  function shorten(t) {
    return (GLO[t] ? GLO[t].n : name(t))
      .replace(/^(Citation|Falcon|Global|King Air) /, '$1 ')
      .replace(/ (Fighting Falcon|Super Hercules|Hercules|Skyhawk|Skylane|Cherokee)$/, '');
  }
  /* Singular for a milestone of 1. */
  function sg(d, n) {
    return LG !== 'fr' || n > 1
      ? d
      : d.replace('spatiaux', 'spatial').replace(/([a-zéè]{3,})s(?![a-zéè])/g, function (m, b) {
          return /^(pays|affaires)$/.test(m) ? m : b;
        });
  }
  function trophyRow(l) {
    return (
      '<i class="tro p' +
      l +
      '"><svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 4 1 5 3.500 5.500M17 5h3c0 4-1 5-3.500 5.500M12 14v4M8 20h8"/></svg></i>'
    );
  }
  /* my level */
  function levelName() {
    var n = Game.level(Game.points());
    return (
      '<div id="hnb"><span class="nn">' +
      n.n +
      '</span><span class="nt1"><b>' +
      n.rank +
      '</b>' +
      gauge(n.a, n.b) +
      '<small>' +
      ZENITH.fr(n.p) +
      ' points, level ' +
      (n.n + 1) +
      ' in ' +
      ZENITH.fr(n.b - n.a) +
      ' points</small></span></div>'
    );
  }
  /* Card of a profile (Friends): c = {k, id, z, n times, a airline, e versions, m medal, nm name, kd kind}. Drawn like mine, without reading my collection. */
  function shortTitle(c) {
    return c.k === 't'
      ? name(c.id)
      : (
          ESP.find(function (e) {
            return e.id === c.id;
          }) || {}
        ).n ||
          c.nm ||
          'Satellite';
  }
  function silhouetteOf(c) {
    return sil(c.k === 's' ? '*' : c.id);
  }
  function pimg(c) {
    if (c.k === 's') {
      var f = cardFamily(c.kd);
      return f.flat ? '' : 'espace/' + f.k + '-soleil.webp';
    }
    var m = MODELS[c.id];
    return !m
      ? ''
      : m.x
        ? thumbnailFor(c.id)
        : (c.a && thumbnailFor(c.id, c.a)) || (whiteModel(c.id) ? thumbnailFor(c.id, 'BLC') : '');
  }
  function cardPicture(c, below) {
    var n = shortTitle(c),
      im = pimg(c),
      ed = Game.ED.filter(function (d) {
        return (c.e || 0) & d.b;
      }).slice(0, 3),
      u = c.m === 3 ? ' ' + Card.cls(c.z, 0, true) : '';
    return (
      '<button class="hr kc z' +
      c.z +
      u +
      (c.m ? ' evo' + c.m : '') +
      '"' +
      (im || c.k === 's' ? '' : ' data-ph="' + E(c.id) + '"') +
      '><span class="nw">' +
      (im ? '<img alt="" decoding="async" src="' + im + '">' : sil(c.k === 's' ? '*' : c.id)) +
      bdg(c.z) +
      (ed.length
        ? '<i class="ed">' +
          ed
            .map(function (d) {
              return '<i class="e' + d.b + '"></i>';
            })
            .join('') +
          '</i>'
        : '') +
      mdl(c.m) +
      '</span><span class="tx' +
      (n.length > 27 ? ' xl' : n.length > 19 ? ' lg' : '') +
      '"><b>' +
      E(n) +
      '</b>' +
      (below ? '<small>' + E(below) + '</small>' : '') +
      '</span></button>'
    );
  }
  function shortName() {
    var F = Game.file(),
      n = F.length;
    return n
      ? '<button id="hr0" class="bdc z' +
          Math.max.apply(
            null,
            F.map(function (x) {
              return Game.r(x.k, x.id);
            }),
          ) +
          '"><span class="hp" aria-hidden="true">' +
          (n > 1 ? '<i></i>' : '') +
          (n > 2 ? '<i></i>' : '') +
          '<i></i></span><span><b>' +
          (n > 1 ? n + ' cards to discover' : 'One card to discover') +
          '</b><small>' +
          (n > 2 ? 'Open your pack' : 'Tap to ' + (n > 1 ? 'turn¦many' : 'turn¦one') + ' over') +
          '</small></span></button>'
      : '';
  }
  var X = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    B = '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>';
  function list() {
    window.Plane && window.Plane.stop();
    tok++;
    var h = $('hg');
    h.className = 'page';
    h.innerHTML =
      '<div class="hd"><h2><span class="big" id="hh"></span></h2><button id="hn">Level ' +
      Game.level(Game.points()).n +
      '</button></div><div id="hnv"></div><p class="txt0" id="lvp" role="status" style="margin:0 0 12px"' +
      (Live.sentence() ? '' : ' hidden') +
      '>' +
      E(Live.sentence()) +
      '</p><input id="hq" type="search" placeholder="Model, registration, airline" aria-label="Search the hangar" value="' +
      E(q) +
      '"><div class="opt" id="hs">' +
      ONG.map(function (t) {
        return '<button data-t="' + t[0] + '">' + t[1] + '</button>';
      }).join('') +
      '</div><div id="hl"></div>';
    title('hh', 'Hangar');
    var L = [],
      at = 0,
      cs = 0;
    function more(n) {
      var o = '';
      for (var z = Math.min(L.length, at + n); at < z; at++)
        o += typeof L[at] === 'string' ? '<h3>' + L[at] + '</h3>' : L[at][0](L[at][1]);
      if (o) $('hr').insertAdjacentHTML('beforeend', o);
    }
    function up() {
      var k0 = $('hk');
      if (k0) cs = k0.scrollLeft;
      var ch = !!q.trim();
      $('hs').hidden = ch;
      $('hs')
        .querySelectorAll('button')
        .forEach(function (b) {
          b.className = b.dataset.t === tab ? 'on' : '';
        });
      $('hnv').innerHTML = shortName();
      L = rows();
      at = 0;
      var n = L.filter(function (x) {
        return typeof x !== 'string';
      }).length;
      $('hl').innerHTML =
        prog(n) +
        '<div id="hr" class="gr' +
        (tab === 'vus' && !ch ? ' jr1' : '') +
        '"></div>' +
        (n || (tab === 'defi' && !ch)
          ? ''
          : ch
            ? '<p class="none-yet">No results for “' + E(q) + '”. Try a model (A320) or a registration.</p>'
            : emptyText());
      more(60);
      var k = $('hk');
      if (k) {
        k.scrollLeft = cs;
        var b = k.querySelector('.on');
        if (b && (b.offsetLeft < k.scrollLeft || b.offsetLeft + b.offsetWidth + 20 > k.scrollLeft + k.clientWidth))
          k.scrollLeft = b.offsetLeft - (k.clientWidth - b.offsetWidth) / 2;
      }
    }
    function va(t) {
      tab = t;
      q = '';
      $('hq').value = '';
      up();
      h.scrollTop = 0;
    }
    h.onscroll = function () {
      if ($('hr') && h.scrollTop + h.clientHeight > h.scrollHeight - 1200) more(60);
      if ($('hq')) list.y = h.scrollTop;
    };
    update = function () {
      up();
      h.scrollTop = 0;
    };
    up();
    while (at < L.length && h.scrollHeight < (list.y || 0) + h.clientHeight + 200) more(120);
    $('hq').oninput = function () {
      q = this.value;
      up();
    };
    $('hs').onclick = function (e) {
      var b = e.target.closest('button');
      if (b) va(b.dataset.t);
    };
    $('hl').addEventListener('click', function (e) {
      var g = e.target.closest('[data-g]'),
        x = e.target.closest('[data-rx]'),
        v = e.target.closest('[data-vt]');
      /* Changing category removes the previous filters: never an invisible or impossible filter. */
      if (g) {
        category = g.dataset.g;
        ['col', 'todo', 'vus'].forEach(function (t) {
          F[t] = Object.assign(F0(), { tri: F[t].tri });
        });
        up();
      } else if (x) {
        var f = F[tab],
          k = x.dataset.rx;
        if (k === '*') clearItem();
        else if (k === 'r') f.r.splice(f.r.indexOf(+x.dataset.rv), 1);
        else f[k] = k === 'd3' || k === 'nv' ? false : '';
        up();
      } else if (v) va(v.dataset.vt);
      else if (e.target.closest('#htr')) sheet('tri');
      else if (e.target.closest('#hft')) sheet('filtre');
      else if (e.target.closest('#hvt')) push({ k: 'vit' });
      else if (e.target.closest('#habs')) push({ k: 'abs' });
    });
    $('hnv').onclick = function (e) {
      if (e.target.closest('#hr0')) push({ k: 'rev' });
    };
    $('hn').onclick = function () {
      va('defi');
    };
    h.scrollTop = list.y || 0;
  }
  function title(id, t) {
    ZENITH.big1(
      $(id),
      t,
      Object.assign({}, ZENITH.FIT[ZENITH.cfg.theme], { cut: id === 'hh' ? ($('hn') ? 122 : $('hx') ? 60 : 0) : 0 }),
    );
  }
  /* ── detail page ── */
  var LUM = [
    ['now', 'Now'],
    ['matin', 'Morning'],
    ['jour', 'Sun'],
    ['soir', 'Sunset'],
    ['gris', 'Overcast'],
    ['pluie', 'Rain'],
    ['orage', 'Storm'],
    ['nuit', 'Night'],
  ];
  /* Space sceneries: esp = scene, sol = direction of the Sun. */
  var LUE = [
      ['orbite', 'Orbit'],
      ['lever', 'Sunrise'],
      ['aurore', 'Night and aurora'],
      ['voie', 'Milky Way'],
    ],
    lue = 'orbite';
  function spaceItem() {
    return {
      orbite: { el: 40, az: 50, cloud: 0, rain: false, esp: 1 },
      lever: { el: 9, az: -122, cloud: 0, rain: false, esp: 2, sol: [-0.6, -0.205, -0.742] },
      aurore: { el: -14, az: 60, cloud: 0, rain: false, esp: 3, sol: [0.5, -0.55, 0.65] },
      voie: { el: 26, az: 40, cloud: 0, rain: false, esp: 4 },
    }[lue];
  }
  function light(tr) {
    return {
      now: ZENITH.light(tr),
      matin: { el: 6, az: -139, cloud: 0.2, rain: false, am: 1 },
      orage: { el: 10, az: 60, cloud: 1, rain: true, orage: 1 },
      jour: { el: 42, az: 55, cloud: 0.08, rain: false },
      soir: { el: 2.6, az: -124, cloud: 0.15, rain: false },
      gris: { el: 22, az: 60, cloud: 1, rain: false },
      pluie: { el: 16, az: 60, cloud: 1, rain: true },
      nuit: { el: -14, az: 60, cloud: 0.1, rain: false },
    }[lum];
  }
  function bg(L, space) {
    if (space) return 'linear-gradient(#02040a,#0b1c38)';
    var c = Sky.tint(L.el, L.cloud);
    return 'linear-gradient(' + c.a + ',' + c.b + ')';
  }
  /* Object without a record of its own: its figures come from the registry, never from the sample 3D model. */
  function GEN(e) {
    return e.k === 'fusee' || e.k === 'satellite' || !!e.g;
  }
  /* Registry figures, then those of the stage or satellite itself (never those of a sample model). */
  function figures(e, rg) {
    return (rg ? rg.A : []).concat(e.g ? e.spec : []);
  }
  function rocketFamily(k) {
    return /^fus/.test(k || '');
  }
  function explain(e) {
    return e.g ? e.s + '. 3D model rebuilt from its known characteristics.' : e.s + '.';
  }
  function spec(a) {
    return (
      '<div class="sp">' +
      a
        .map(function (s) {
          return '<div><b>' + E(s[0]) + '</b><small>' + E(s[1]) + '</small></div>';
        })
        .join('') +
      '</div>'
    );
  }
  /* Rarity in words: level, points, what is known of the number. */
  function rl(k, id, kind) {
    var z = Game.r(k, id, kind),
      q = k !== 's' && RARE[k][id],
      t = '';
    if (k === 't' && q)
      t =
        z === 6
          ? 'None known to be flying'
          : q.n && q.u !== 'M'
            ? ZENITH.fr(q.n) + (q.n > 1 ? ' aircraft on record¦many' : ' aircraft on record¦one') + ' worldwide'
            : '';
    return '<p class="rl">' + bdg(z) + '<span>' + Game.NIV[z].x + ' points' + (t ? '. ' + t : '') + '</span></p>';
  }
  function memo(k, id, kind) {
    var m = Game.med(k, id, kind),
      d = firstPlace(k, id);
    return (
      '<div class="mm">' +
      (d ? '<p class="nt">Unlocked on ' + E(d) + '.</p>' : '') +
      '<p class="nt">' +
      (m.m
        ? mdl(m.m) + 'Medal: ' + (m.m === 3 ? 'gold¦made of' : m.m === 2 ? 'silver¦made of' : 'bronze¦made of') + '. '
        : '') +
      (m.d != null ? 'At its closest: ' + ZENITH.sideText(m.d) + '. ' : '') +
      (m.next
        ? PHR(
            m.next - m.n > 1 ? '{0} more passes for {1}' : '{0} more pass for {1}',
            m.next - m.n,
            ['bronze¦the metal', 'silver¦the metal', 'gold¦the metal'][m.m],
          ) +
          ': ' +
          EVO[m.m + 1] +
          '.'
        : '') +
      '</p>' +
      (k === 's'
        ? ''
        : '<div class="eds">' +
          Game.ED.map(function (d) {
            var g = Game.editions(k, id).indexOf(d) >= 0;
            return (
              '<span class="' +
              (g ? 'on' : '') +
              '"><i class="e' +
              d.b +
              '"></i><span><b>Version ' +
              d.n +
              '</b><small>' +
              (g ? 'Earned, ' + d.d : 'To earn: ' + d.d) +
              '</small></span></span>'
            );
          }).join('') +
          '</div>') +
      '<button class="bdc vca z' +
      m.z +
      '" data-ca="' +
      k +
      '|' +
      E(id) +
      '"><span class="hp" aria-hidden="true"><i></i><i class="hf' +
      look(k, id) +
      '"><span class="nw">' +
      visu({ k: k, id: id }) +
      '</span></i></span><span><b>Show my card</b><small>' +
      Game.NIV[m.z].n +
      (m.m ? ', ' + Game.MED[m.m].toLowerCase() : '') +
      '</small></span></button></div>'
    );
  }
  /* Not seen yet: greyed preview and nothing else. */
  function closing(o) {
    tok++;
    window.Plane && window.Plane.stop();
    var h = $('hg'),
      t = o.type,
      ttl,
      im,
      sv = '',
      what,
      nx = null,
      e,
      mx = 90;
    if (o.sid) {
      var so = ZENITH.sats().find(function (x) {
        return x.id === o.sid;
      });
      if (so && so.rec && ZENITH.me()) mx = Game.maxEl(so, ZENITH.me().lat);
      e = cardFamily(o.esp);
      ttl = o.nm || e.n;
      im = e.flat ? '' : 'espace/' + e.k + '-soleil.webp';
      sv = sil('*');
      what = 'It unlocks';
      nx = ZENITH.passes().find(function (z) {
        return z.id === o.sid && z.t > Date.now();
      });
    } else {
      ttl = name(t);
      im = (o.cie && thumbnailFor(t, o.cie)) || thumbnailFor(t);
      sv = sil(t);
      what = 'It unlocks';
    }
    h.className = 'page fi closed';
    h.innerHTML =
      '<div id="hv"><button class="ic" id="hb" aria-label="Back¦go back">' +
      B +
      '</button>' +
      (im ? '<img alt="Greyed preview" src="' + im + '">' : sv) +
      '</div><div class="ft"><h2><span class="big" id="hh"></span></h2><p class="su">Not seen yet</p>' +
      rl(o.sid ? 's' : 't', o.sid || t, o.esp) +
      '<p class="nt">' +
      (!o.sid && unfindable(t)
        ? unfindable(t) === 'fini'
          ? 'It no longer flies: every one has been retired. It is left out of what you still have to find.'
          : 'None has been picked up in the worldwide aircraft database: you have almost no chance of coming across it. It is left out of what you still have to find.'
        : what + ' when it passes within ' + ZENITH.cfg.radius + ' km' + (o.sid ? ', day or night.' : '.')) +
      '</p>' +
      (mx < 89
        ? '<p class="nt">Its orbit never passes above your position. You would have to travel closer to the equator.</p>'
        : '') +
      (nx ? '<p class="nt"><b>Next chance ' + ZENITH.when(nx.t) + ', ' + ZENITH.sideText(nx.d) + '.</b></p>' : '') +
      '</div>';
    title('hh', ttl);
    $('hv').style.background = '#1b2226';
    $('hb').onclick = back;
    h.scrollTop = 0;
  }
  /* Family without a known model: what it is, what is known of the aircraft that passed, and what is not. */
  function ofType(o, t) {
    var V = Col.all('v'),
      i =
        (o.plane && o.plane.id) ||
        Object.keys(V)
          .filter(function (k) {
            return V[k].type === t;
          })
          .sort(function (a, b) {
            return V[b].l - V[a].l;
          })[0];
    return i
      ? { id: i, reg: (o.plane && o.plane.reg) || (V[i] || {}).reg || '', desc: (o.plane && o.plane.desc) || '' }
      : null;
  }
  function familyOf(o, t) {
    var f = FAM[t],
      v = ofType(o, t),
      r = (v && v.reg) || '';
    return (
      '<p class="nt">' +
      E(f.t) +
      '</p>' +
      (f.x
        ? '<p class="nt">On the 3D model, the probe is enlarged eight times and the string shortened so you can see them. The parachute colours are an example.</p>'
        : '') +
      (v && !f.x
        ? '<p class="nt" id="fmo">Exact model: unknown. The world database only gives the family' +
          (r ? ' of ¦belonging' + E(r) : '') +
          '.</p>'
        : '') +
      (microlightSign(r)
        ? '<p class="nt">' + E(r) + ' is its radio callsign: in France, microlight callsigns start with F-J.</p>'
        : '')
    );
  }
  function exactModel(o, t, my) {
    var v = ofType(o, t);
    if (!v || FAM[t].x) return;
    function explain(n) {
      if (my === tok && $('fmo')) $('fmo').innerHTML = '<b>Exact model: ' + E(n) + '</b>';
    }
    if (v.desc && !/^(ultra ?light|microlight|glider|balloon|ulac|glid|ball)/i.test(v.desc)) explain(v.desc);
    else
      ZENITH.modelOf(v.id)
        .then(explain)
        .catch(function () {});
  }
  function registry(o, my, empty) {
    if (empty)
      Satcat.un(o.sid, ZENITH.get)
        .then(function () {
          if (my === tok) details(o);
        })
        .catch(function () {
          if (my === tok && $('rgo')) $('rgo').textContent = 'The space object registry is not answering for now.';
        });
    else if (!Satcat.info(o.sid).stage)
      Satcat.operatorOf(o.sid, ZENITH.get)
        .then(function (n) {
          if (n && my === tok && $('rgo')) $('rgo').textContent = 'Operator: ' + n + ' (SatNOGS DB).';
        })
        .catch(function () {});
  }
  /* Paints to choose from for an aircraft without an airline. */
  function windowStyles(t, mode) {
    var L = t && mode === '3d' && Col.has('t', t) && MODELS[t] && MODELS[t].x && STYLES[t];
    if (!L || !L.length) return '';
    var s = styleOf(t);
    return (
      '<h3>Paint</h3><div class="chp" id="hst">' +
      L.concat([{ k: '', n: 'Original' }])
        .map(function (z) {
          return (
            '<button data-st="' +
            E(z.k) +
            '" class="' +
            ((s ? s.k : '') === z.k ? 'on' : '') +
            '">' +
            E(LG === 'fr' ? z.n : z.k ? z.en || z.n : 'Original') +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function details(o) {
    if (o.sid ? !Col.has('s', o.sid) : o.lock || (o.type && !Col.has('t', o.type))) return closing(o);
    tok++;
    var my = tok,
      h = $('hg'),
      t = o.type,
      d,
      file = '',
      e = o.esp && cardFamily(o.esp),
      L,
      sp = '',
      links = '',
      ttl,
      sub = '',
      ch = '',
      ec = '',
      near = false,
      airline = o.cie,
      ex = o.plane;
    if (e) {
      if (!e.flat) d = { x: e.k, rot: e.rot };
      ttl = o.nm || e.n;
      var ce = Col.get('s', o.sid);
      var gx = o.sid && GEN(e);
      sub = [!gx && o.nm && o.nm !== e.n ? e.s : '', ce ? times(ce) : ''].filter(Boolean).join(', ') || e.s;
      if (gx) sub = sub.charAt(0).toUpperCase() + sub.slice(1);
      var rg = o.sid && GEN(e) ? Satcat.info(o.sid) : null;
      sp =
        o.sid && GEN(e)
          ? '<div id="rgs">' +
            (rg || e.g ? spec(figures(e, rg)) : '') +
            '</div><p class="nt" id="rgo"></p><p class="nt">' +
            E(explain(e)) +
            '</p>'
          : spec(e.spec);
      links =
        '<button class="btn" data-w="' +
        E(
          rg && rg.f
            ? 'rocket ' + rg.f.n
            : !e.g && o.sid && GEN(e) && o.nm && !/[Rr]ocket stage|^Centaur/.test(o.nm)
              ? o.nm
              : e.w,
        ) +
        '">' +
        (rg && rg.f
          ? 'Rocket: ' + E(rg.f.n) + ' on Wikipedia'
          : !e.g && o.sid && GEN(e) && o.nm && !/[Rr]ocket stage|^Centaur/.test(o.nm)
            ? 'Search on Wikipedia'
            : 'Read the Wikipedia article') +
        '</button>';
      if (o.sid && GEN(e))
        setTimeout(function () {
          registry(o, my, !rg);
        }, 0);
      var nx = ZENITH.passes().find(function (z) {
        return z.id === o.sid && z.t > Date.now();
      });
      if (nx) sub += '. Next pass ' + ZENITH.when(nx.t);
      if (ce && ce.d != null) ec = 'Passed ' + ZENITH.sideText(ce.d) + ' at its closest';
    } else {
      var L1 = airlines(t),
        L0 = L1.filter(function (a) {
          return Col.has('p', a + '-' + t);
        });
      if (airline === undefined) airline = o.cie = last(t) || L0[0] || viewWith(t);
      airline = sureAirline(t, airline);
      var m = dress(model3d(t, airline ? airline + '1' : '') || whiteModel(t), t),
        bl = m && m.whiteModel;
      if (m) {
        d = m.def;
        file = m.file;
        near = m.near;
      }
      ttl = name(t);
      sub = airline
        ? fullTitle(airline) +
          (operates(t, airline) ? ', ' + PHR('operated by {0}', fullTitle(operates(t, airline))) : '')
        : '';
      var ct = Col.get('t', t);
      sub = [sub, ex ? '' : times(ct)].filter(Boolean).join(', ');
      if (ex) sub = [sub, ex.reg].filter(Boolean).join(', ');
      var vz = ex && Col.get('v', ex.id || o.vid);
      if (vz && vz.d != null) ec = 'Passed ' + ZENITH.sideText(vz.d);
      var s = SPEC[t],
        real = MODELS[t] && MODELS[t].real,
        A = [];
      if (s) {
        A.push(
          [s[0], /\d/.test(s[0]) ? 'seats' : 'use'],
          [ZENITH.fr(s[1]) + ' km/h', 'cruise'],
          [ZENITH.fr(s[2]) + ' km', 'range'],
          [String(s[3]), 'first flight'],
        );
      }
      if (real)
        A.push(
          [ZENITH.fr(real[0], 1) + ' m', 'length'],
          [ZENITH.fr(real[1], 1) + ' m', GLO[t] && GLO[t].c === 'H' ? 'rotor' : 'wingspan'],
        );
      if (!s && kindOf(t)) A.push([kindOf(t), 'engines¦type']);
      if (FAM[t]) A = FAM[t].s;
      sp = A.length ? spec(A) : '';
      if (FAM[t]) sp = familyOf(o, t) + sp;
      if (L0.length > 1)
        ch =
          '<h3>Liveries seen</h3><div class="chp">' +
          L0.map(function (a) {
            return (
              '<button data-c="' +
              a +
              '" class="' +
              (a === airline || paintOf(t, airline) === a ? 'on' : '') +
              '">' +
              E(CIE[a][0]) +
              '</button>'
            );
          }).join('') +
          '</div>';
      if (ex) {
        links +=
          '<button class="btn main" data-u="https://www.flightradar24.com/' +
          encodeURIComponent(ex.call || ex.reg || '') +
          '">Follow this flight on Flightradar24</button>';
        if (ex.reg)
          links +=
            '<button class="btn" data-u="https://www.flightradar24.com/data/aircraft/' +
            encodeURIComponent(ex.reg.toLowerCase()) +
            '">History of ' +
            E(ex.reg) +
            '</button>';
      }
      if (!ex && FAM[t]) {
        var dv = ofType(o, t);
        if (FAM[t].x) {
          if (dv && dv.reg)
            links +=
              '<button class="btn" data-u="https://' +
              (FAM[t].x > 1 ? 'amateur.' : '') +
              'sondehub.org/' +
              encodeURIComponent(dv.reg) +
              '">Its track on SondeHub</button>';
        } else if (dv && dv.reg)
          links +=
            '<button class="btn" data-u="https://www.flightradar24.com/data/aircraft/' +
            encodeURIComponent(dv.reg.toLowerCase()) +
            '">History of ' +
            E(dv.reg) +
            '</button>';
      }
      if (airline && AIRLINES[airline])
        links +=
          '<button class="btn" data-ci="' + airline + '">Show the airline ' + E(fullTitle(airline)) + '</button>';
      if (!TYPES[t]) links += '<button class="btn" data-w="' + E(name(t)) + '">Search on Wikipedia</button>';
      else links += '<button class="btn" data-w="' + E(TYPES[t][1]) + '">Read the Wikipedia article</button>';
    }
    if (ex && !e && d && d.x) {
      var cs = dress({ def: MODELS[t] }, t, ex.call);
      if (cs) d = cs.def;
    }
    L = light(
      ex ? ex.track : 200,
    ); /* sw: the 3D / Photo switch only exists if the 3D is the right one. Without its colours in 3D: the photo alone, and the white model only if no photo is found. */
    var has = !!d,
      nu = has && !e && !!t && neutral(t, airline),
      sw = has && !nu,
      mode = nu ? (o.withoutPhoto ? '3d' : 'photo') : o.mode || (has ? '3d' : 'photo');
    if (!has) mode = 'photo';
    h.className = 'page fi';
    h.innerHTML =
      '<div id="hv"><button class="ic" id="hb" aria-label="Back¦go back">' +
      B +
      '</button><p id="hm"></p>' +
      (sw
        ? '<div class="opt" id="hp"><button data-m="3d" class="' +
          (mode === '3d' ? 'on' : '') +
          '">3D</button><button data-m="photo" class="' +
          (mode === 'photo' ? 'on' : '') +
          '">Photo</button></div>'
        : '') +
      '</div><div class="ft"><h2><span class="big" id="hh"></span></h2><p class="su">' +
      E(sub) +
      '</p>' +
      (e
        ? o.sid
          ? rl('s', o.sid, o.esp) + memo('s', o.sid, o.esp)
          : ''
        : (ec ? '<p class="su">' + E(ec) + '</p>' : '') +
          (t ? rl('t', t) + windowStyles(t, mode) + sp + memo('t', t) : '')) +
      (bl && mode === '3d'
        ? '<p class="nt">' +
          (airline ? 'The colours of ' + E(fullTitle(airline)) + ' do not exist in 3D yet: ' : 'Unknown airline: ') +
          'model shown in white.</p>'
        : near
          ? '<p class="nt">3D model of a similar aircraft. The photo shows the right one.</p>'
          : FAM[t]
            ? ''
            : ((nu && mode === 'photo') || !has) && !e
              ? '<p class="nt">No faithful 3D yet ' +
                (airline ? 'in this airline’s colours' : 'for this aircraft') +
                ': here is a photo.</p>'
              : '') +
      (e || !t ? sp : '') +
      ch +
      (mode === '3d'
        ? '<h3>Scenery</h3><div class="chp" id="hu">' +
          (e ? LUE : LUM)
            .map(function (z) {
              return (
                '<button data-l="' +
                z[0] +
                '" class="' +
                ((e ? lue : lum) === z[0] ? 'on' : '') +
                '">' +
                z[1] +
                (z[0] === 'now' && ZENITH.weather.ok ? ' (' + ZENITH.weather.txt.toLowerCase() + ')' : '') +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      (links ? '<h3>Go further</h3>' + links : '') +
      (!e && t && !(FAM[t] && FAM[t].x)
        ? '<button class="btn report" id="hfx"' +
          (mode === '3d' ? '' : ' hidden') +
          '>' +
          (mode === '3d' ? 'This model is wrong' : 'This photo is wrong') +
          '</button>'
        : '') +
      '</div>';
    if ($('hfx'))
      $('hfx').onclick = function () {
        wrong(o, t, mode, o.failedAt);
      };
    if (FAM[t]) exactModel(o, t, my);
    title('hh', ttl);
    h.querySelectorAll('.chp').forEach(function (z) {
      var b = z.querySelector('.on');
      if (b) z.scrollLeft = b.offsetLeft - z.offsetWidth / 2 + b.offsetWidth / 2;
    });
    var v = $('hv');
    v.style.background = mode === '3d' ? bg(L, !!e) : '#0c1a1f';
    if (mode !== '3d') v.className = 'ph';
    if (mode !== '3d' || e || (L && L.el < -2)) v.dataset.isDark = 1;
    FO = true;
    ZENITH.paint();
    $('hb').onclick = back;
    /* While searching: the picture of the model (white if the livery is missing, never another airline) or the silhouette, sharp at once, without a spinner; the text only comes if it lasts. Never an empty frame. */
    var gx3 = t && MODELS[t] && MODELS[t].x,
      av = e ? '' : nu || bl ? thumbnailFor(t, 'BLC') : thumbnailFor(t, gx3 ? '' : airline),
      at = document.createElement('div');
    at.className = 'hat';
    at.innerHTML = (av ? '<img alt="" src="' + av + '">' : '<span class="fsil">' + sil(e ? '*' : t) + '</span>') + '';
    v.insertBefore(at, v.firstChild);
    $('hm').setAttribute('role', 'status');
    function say(x) {
      setTimeout(function () {
        if (my === tok && at.isConnected && !at.classList.contains('fin') && $('hm') && !$('hm').textContent)
          $('hm').textContent = x;
      }, 2500);
    }
    function ready() {
      at.classList.add('fin');
      setTimeout(function () {
        at.remove();
      }, 470);
    }
    if (mode === '3d') {
      say('Loading the model…');
      window.Plane.live(v, d, file, e ? spaceItem() : L, { space: !!e, decor: 1, pit: e ? 0.14 : 0.045 })
        .then(function (r) {
          if (my !== tok) return;
          ready();
          $('hm').textContent = r ? 'Drag to turn, pinch to zoom' : '';
          setTimeout(function () {
            if (my === tok && $('hm')) $('hm').textContent = '';
          }, 2600);
        })
        .catch(function () {
          if (my !== tok) return;
          o.mode = 'photo';
          o.offline = 1;
          o.withoutPhoto = 0;
          ZENITH.toast('3D model unavailable offline');
          details(o);
        });
    } else {
      window.Plane && window.Plane.stop();
      say('Looking for a photo…');
      var P = e
          ? [
              function () {
                return ZENITH.wiki(e.w, 'Photo');
              },
            ]
          : freePhotos(o, t, airline),
        pi = 0;
      /* Colours missing in 3D: only the photo of this aircraft, or of its airline on this model, is better than the white model. */ if (
        nu &&
        !o.offline
      )
        P = P.slice(0, P.length - 5);
      /* An image that does not load counts as missing. After 3 s without an answer the next source starts too, but none is dropped: the search always goes to the end. After 6 s, a line says the search goes on. Everything failed: the 3D model, otherwise the silhouette and "Try again". */
      var seen = false,
        enc = 0,
        dead = setTimeout(function () {
          if (my !== tok || seen || !av) return;
          $('hm').textContent = 'Still looking for a photo, here is the model meanwhile';
        }, 6000);
      function emptyText() {
        if (my !== tok || seen) return;
        seen = true;
        clearTimeout(dead);
        if (has && !o.offline) {
          if (nu) o.withoutPhoto = 1;
          else {
            o.mode = '3d';
            ZENITH.toast('No photo for now: here is the 3D model');
          }
          details(o);
          return;
        }
        at.classList.add('sans');
        $('hm').innerHTML = 'Photo unavailable for now <button id="hre">Try again</button>';
        $('hre').onclick = function () {
          o.offline = 0;
          o.withoutPhoto = 0;
          details(o);
        };
      }
      (function attempt() {
        if (my !== tok || seen) return;
        if (pi >= P.length) {
          if (!enc) emptyText();
          return;
        }
        var gone = false,
          own = true,
          tm = setTimeout(nextPart, 3000);
        enc++;
        function nextPart() {
          if (gone) return;
          gone = true;
          clearTimeout(tm);
          attempt();
        }
        function rate() {
          if (own) {
            own = false;
            enc--;
          }
          if (gone) {
            if (pi >= P.length && !enc) emptyText();
          } else nextPart();
        }
        P[pi++]()
          .then(function (p) {
            if (my !== tok || seen) return;
            var i = new Image();
            i.alt = ttl;
            i.referrerPolicy = 'no-referrer';
            i.onload = function () {
              if (my !== tok || seen) return;
              seen = true;
              clearTimeout(dead);
              clearTimeout(tm);
              v.insertBefore(i, v.firstChild);
              ready();
              o.failedAt = p.src;
              if ($('hfx')) $('hfx').hidden = false;
              $('hm').textContent = '';
              var b = document.createElement('button');
              b.className = 'hc';
              b.textContent = p.cr || 'Photo';
              b.onclick = function () {
                if (p.link) N.open(p.link);
              };
              v.appendChild(b);
            };
            i.onerror = function () {
              if (p.alt && i.src !== p.alt) {
                i.src = p.alt;
                return;
              }
              rate();
            };
            i.src = p.src;
          })
          .catch(rate);
      })();
    }
    h.scrollTop = o.y || 0;
  }
  function airlinePage(a) {
    tok++;
    window.Plane && window.Plane.stop();
    var c = CIE[a] || [fullTitle(a), country(a), ''],
      T = typesOf(a),
      h = $('hg'),
      V = seenOnes().filter(function (v) {
        return Col.airlineCode(v) === a;
      }),
      L = LIVERY[a];
    h.className = 'page';
    h.innerHTML =
      '<div class="hd" style="padding-left:8px;justify-content:flex-start"><button class="ic" id="hb" aria-label="Back¦go back">' +
      B +
      '</button></div><div><h2><span class="big" id="hh"></span></h2><p class="su">' +
      E([c[1], 'code ' + a].filter(Boolean).join(', ')) +
      '</p>' +
      (c[2]
        ? '<button class="btn main" data-u="https://www.' + E(c[2]) + '">Go to ' + E(c[2]) + '</button>'
        : '<button class="btn main" data-u="https://www.google.com/search?q=' +
          encodeURIComponent(c[0] + ' airline') +
          '">Search ' +
          E(c[0]) +
          '</button>') +
      '</div><div class="gr">' +
      (T.length
        ? '<h3>Its fleet in 3D</h3>' +
          T.map(function (t) {
            var e = Col.get('p', a + '-' + t);
            return row('ct', a + '|' + t, name(t), e ? times(e) : 'Not seen yet', thumbnailFor(t, a), !e, sil(t));
          }).join('')
        : '<p class="none-yet" style="grid-column:1/-1">No 3D livery for this airline yet. Its aircraft are shown in white.</p>') +
      (V.length ? '<h3>Its passes</h3>' + V.slice(0, 40).map(rVu).join('') : '') +
      '</div>';
    title('hh', c[0]);
    $('hb').onclick = back;
    h.scrollTop = 0;
  }
  /* On return: what passed since the last opening. */
  function duration(m) {
    return m < 60
      ? m + '\u00a0min'
      : m < 1440
        ? Math.round(m / 60) + ' h'
        : Math.round(m / 1440) + (m < 2160 ? ' day' : ' days');
  }
  function rAbs(e) {
    var h = new Date(e.t).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }),
      j = new Date(e.t).toDateString() !== new Date().toDateString() ? day(e.t) + ', ' : '';
    if (e.sp) {
      var f = cardFamily(e.kind);
      return row(
        'obj',
        e.id + '|' + e.kind,
        e.name === 'ISS' ? 'International Space Station' : e.name,
        j + h + ', à ' + ZENITH.fr(e.alt / 1000) + ' km up' + (e.d != null ? ', ' + ZENITH.sideText(e.d) + '' : ''),
        f.flat ? '' : 'espace/' + f.k + '-soleil.webp',
        false,
        sil('*'),
        '',
        1,
        Game.r('s', e.id, e.kind),
      );
    }
    var a = Col.airlineCode(e),
      im = vig3(e.type, a),
      v = Col.get('v', e.id) || {};
    return row(
      'vu',
      e.id,
      e.type ? name(e.type) : 'Unknown type',
      [
        a ? fullTitle(a) : '',
        j + h,
        e.alt ? ZENITH.fr(Math.round(e.alt / 10) * 10) + ' m up' : '',
        e.d != null ? '' + ZENITH.sideText(e.d) + '' : '',
      ]
        .filter(Boolean)
        .join(', '),
      im,
      false,
      sil(e.type),
      im ? '' : v.pic,
      1,
      rank(e),
    );
  }
  function brandNews() {
    return ZENITH.abs().l.filter(function (e) {
      return e.nt;
    });
  }
  function cutBanner() {
    var g = ZENITH.abs().i.gap;
    return g >= 15
      ? '<div class="bx" style="margin-top:14px"><p class="txt">The watch was off for ' +
          duration(g) +
          ': some passes may be missing. Set the battery to “Unrestricted” for Zénith.</p><button class="btn" id="habat">Set the battery</button></div>'
      : '';
  }
  /* News of the last absence and nothing else: passes already known are in the Log. */
  function awayBanner() {
    tok++;
    window.Plane && window.Plane.stop();
    var L = brandNews(),
      h = $('hg');
    h.className = 'page';
    h.onscroll = null;
    h.innerHTML =
      '<div class="hd"><h2><span class="big" id="hh"></span></h2><button class="ic" id="hx" aria-label="Close">' +
      X +
      '</button></div><p class="su">' +
      L.length +
      (L.length > 1 ? ' new finds' : ' new find') +
      ' while you were away</p>' +
      cutBanner() +
      shortName() +
      '<div class="gr" style="margin-top:14px">' +
      L.map(rAbs).join('') +
      '</div><button class="btn main" id="hok" style="margin-top:22px">See the sky now</button>';
    title('hh', 'My new finds');
    $('hx').onclick = $('hok').onclick = close;
    if ($('hr0'))
      $('hr0').onclick = function () {
        push({ k: 'rev' });
      };
    if ($('habat'))
      $('habat').onclick = function () {
        N.askBattery();
      };
    h.scrollTop = awayBanner.y || 0;
  }
  /* Reveal: one card to turn per discovery, from the most common to the rarest. */
  function visu(x) {
    var h =
        x.k === 't'
          ? rType(x.id)
          : rObj(
              objs().find(function (o) {
                return o.id === x.id;
              }) || { id: x.id, n: '', k: (Col.get('s', x.id) || {}).kind || 'satellite' },
            ),
      d = document.createElement('div');
    d.innerHTML = h;
    d.querySelectorAll('.nw .rb,.nw .nu,.nw .md,.nw .ed,.nw .ct').forEach(function (i) {
      i.remove();
    });
    return d.querySelector('.nw').innerHTML.replace(/loading="lazy"/g, '');
  }
  /* "This is wrong": the picture disappears everywhere at once and the next one replaces it. */
  function wrong(o, t, mode, u) {
    var V = Col.all('v');
    if (mode === '3d') Live.refuse(t);
    else {
      Rejected.image(u);
      Object.keys(V).forEach(function (i) {
        if (V[i].pic && Rejected.non(V[i].pic)) {
          delete V[i].pic;
          delete V[i].cr;
          delete V[i].link;
          ZENITH.forget(i);
        }
      });
    }
    Object.keys(Col.all('t')).forEach(function (k) {
      var e = Col.get('t', k);
      if (k === t || (e.im && Rejected.non(e.im))) Col.photo(k, '');
    });
    PV = {};
    if (o.plane) ZENITH.forget(o.plane.id || o.vid);
    o.photo = null;
    o.mode = '';
    o.failedAt = '';
    Col.save();
    ZENITH.toast(mode === '3d' ? 'Model removed, here is a photo' : 'Photo removed, looking for the next one');
    o.y = 0;
    details(o);
  }
  /* Photos of the details, from the most faithful to the most general: the same as on the card (the aircraft that passed), then the airline, then the model. Livery chosen by hand: never the photo of another airline without saying so. */
  function freePhotos(o, t, airline) {
    var T = TYPES[t],
      g = GLO[t],
      c = airline && fullTitle(airline),
      id = o.plane && o.plane.id,
      V = Col.all('v'),
      R = [],
      non = function () {
        return Promise.reject();
      },
      mm = c ? 'Same model, another airline' : 'Photo';
    if (o.photo && !o.photo.none && (o.photo.ex || !o.type || !neutral(t, airline)) && !Rejected.non(o.photo.src))
      R.push(function () {
        return Promise.resolve(o.photo);
      });
    var L = Object.keys(V)
      .filter(function (i) {
        return id ? i === id : V[i].type === t && (!o.livree || Col.airlineCode(V[i]) === airline);
      })
      .sort(function (a, b) {
        return (
          (Col.airlineCode(V[b]) === airline) - (Col.airlineCode(V[a]) === airline) ||
          !!V[b].pic - !!V[a].pic ||
          V[b].l - V[a].l
        );
      })
      .slice(0, 3);
    L.forEach(function (i) {
      R.push(function () {
        return V[i].pic ? Promise.resolve({ src: V[i].pic, cr: V[i].cr || 'Planespotters', link: V[i].link }) : spot(i);
      });
    });
    R.push(
      function () {
        return c && T ? ZENITH.commonsPhoto(c, T[0], '', t) : non();
      },
      function () {
        return ZENITH.phototype(t, mm);
      },
      function () {
        return ZENITH.wiki(T && T[1], mm, t);
      },
      function () {
        return ZENITH.exact(t, mm);
      },
      function () {
        return ZENITH.wikiq(t, mm);
      },
      function () {
        return g ? ZENITH.commonsPhoto(g.f, g.n, mm, t) : non();
      },
    );
    return R;
  }
  function spot(id) {
    return /^[0-9a-f]{6}$/.test(id || '')
      ? ZENITH.get('https://api.planespotters.net/pub/photos/hex/' + id).then(function (j) {
          var f = (j.photos || []).find(function (f) {
            return (
              !Rejected.non((f.thumbnail_large || f.thumbnail).src) &&
              Media.photo(f.link, (Col.get('v', id) || {}).type, null, (Col.get('v', id) || {}).reg)
            );
          });
          if (!f) throw 0;
          var u = (f.thumbnail_large || f.thumbnail).src,
            cr = '© ' + f.photographer + ', Planespotters';
          Col.pic(id, u, cr, f.link);
          return { src: u, cr: cr, link: f.link };
        })
      : Promise.reject();
  }
  /* The photo found is kept: the small card shows the same as the large one. */
  function photoOf(x) {
    return rawPhotoOf(x).then(function (p) {
      if (x.k === 't') Col.photo(x.id, p.src, p.cr);
      return p;
    });
  }
  /* Small cards without a picture: the photo is searched when the card comes on screen, one at a time. */
  var PQ = [],
    PV = {},
    pq = 0,
    IO =
      window.IntersectionObserver &&
      new IntersectionObserver(
        function (L) {
          L.forEach(function (e) {
            if (!e.isIntersecting) return;
            IO.unobserve(e.target);
            var t = typeOf(e.target);
            if (t && !PV[t]) {
              PV[t] = 1;
              PQ.push(t);
              nextPhoto();
            }
          });
        },
        { rootMargin: '300px' },
      );
  function typeOf(b) {
    var c = b.dataset.ca;
    return c ? (c[0] === 't' ? c.slice(2) : '') : b.dataset.go === 'type' ? b.dataset.v : '';
  }
  function withoutPicture() {
    if (IO && !$('hg').hidden && !$('hg').classList.contains('rv'))
      $('hg')
        .querySelectorAll('.kc:not(.lk0)')
        .forEach(function (b) {
          var t = typeOf(b);
          if (t && (b.querySelector('.nw>.sil') || bare(b, t))) IO.observe(b);
        });
  }
  /* Card of an airliner without a livery: only the photo of the aircraft that passed can replace the neutral model. */
  function bare(b, t) {
    return b.querySelector('.nw>img') && Col.has('t', t) && neutral(t, last(t));
  }
  function exactType(t) {
    var V = Col.all('v'),
      L = Object.keys(V)
        .filter(function (i) {
          return V[i].type === t && /^[0-9a-f]{6}$/.test(i);
        })
        .sort(function (a, b) {
          return V[b].l - V[a].l;
        })
        .slice(0, 3);
    return (function un() {
      var i = L.shift();
      return i ? spot(i).catch(un) : Promise.reject();
    })();
  }
  function nextPhoto() {
    if (pq || !PQ.length) return;
    pq = 1;
    var t = PQ.shift(),
      finished = function () {
        setTimeout(function () {
          pq = 0;
          if (PQ.length) nextPhoto();
          else Col.flush();
        }, 350);
      };
    (MODELS[t] && neutral(t, last(t)) ? exactType(t) : photoOf({ k: 't', id: t }))
      .then(function (p) {
        var i = new Image();
        i.referrerPolicy = 'no-referrer';
        i.onload = function () {
          $('hg')
            .querySelectorAll('.kc:not(.lk0)')
            .forEach(function (b) {
              var s = typeOf(b) === t && (b.querySelector('.nw>.sil') || (bare(b, t) && b.querySelector('.nw>img')));
              if (s)
                s.outerHTML =
                  '<span class="ph1"><img alt="" referrerpolicy="no-referrer" src="' + E(p.src) + '"></span>';
            });
          finished();
        };
        i.onerror = function () {
          Col.photo(t, '');
          finished();
        };
        i.src = p.src;
      })
      .catch(finished);
  }
  var site = 0;
  new MutationObserver(function () {
    clearTimeout(site);
    site = setTimeout(withoutPicture, 120);
  }).observe($('hg'), { childList: true, subtree: true });
  function rawPhotoOf(x) {
    var w = seenOnce(x.id),
      non = function () {
        return Promise.reject();
      };
    var T = TYPES[w.type],
      g = GLO[w.type],
      c = airlineOf(w);
    if (w.pic) return Promise.resolve({ src: w.pic, cr: w.cr || 'Planespotters' });
    return spot(w.id)
      .catch(function () {
        return c && T ? ZENITH.commonsPhoto(c, T[0], '', w.type) : non();
      })
      .catch(function () {
        return ZENITH.phototype(w.type, 'Same model');
      })
      .catch(function () {
        return T ? ZENITH.wiki(T[1], 'Same model', w.type) : non();
      })
      .catch(function () {
        return ZENITH.exact(w.type, 'Same model');
      })
      .catch(function () {
        return ZENITH.wikiq(w.type, 'Same model');
      })
      .catch(function () {
        return g ? ZENITH.commonsPhoto(g.f, g.n, 'Same model', w.type) : non();
      });
  }
  /* The real 3D model of what just passed; nothing if its livery does not exist, the picture is kept then. */
  function mod(x) {
    if (x.k === 's') {
      var f = cardFamily((Col.get('s', x.id) || {}).kind);
      return f.flat ? null : { d: { x: f.k, rot: f.rot }, f: '', sp: 1 };
    }
    var t = x.id,
      a = last(t) || viewWith(t);
    if (
      neutral(t, a) &&
      pic(function (v) {
        return v.type === t;
      })
    )
      return null;
    var m = dress(model3d(t, a ? a + '1' : '') || whiteModel(t), t);
    return m ? { d: m.def, f: m.file } : null;
  }
  /* The sentence that says why it is common or exceptional: only facts from the database. */
  function done(x) {
    var q = x.k !== 's' && RARE[x.k][x.id];
    if (x.k === 't') {
      if (x.z === 6) return 'No other known to be flying';
      /* The airline written is the one of the picture. */ var la = !(MODELS[x.id] && MODELS[x.id].x) && last(x.id),
        who = la && thumbnailFor(x.id, la) ? fullTitle(la) : airlineOf(seenOnce(x.id));
      if (who) return 'Seen with ' + who;
      if (q && q.n && q.u !== 'M')
        return x.z > 2 && q.n < 1500
          ? 'Only ' + ZENITH.fr(q.n) + ' worldwide'
          : ZENITH.fr(q.n) + ' on record worldwide';
      return kindOf(x.id);
    }
    return 'Passed almost above your head';
  }
  /* Four real values, as on the back of a card; nothing invented when unknown. */
  function stats(x) {
    var o = [];
    if (x.k === 't') {
      var s = SPEC[x.id],
        m = MODELS[x.id] && MODELS[x.id].real;
      if (s)
        o = [
          [ZENITH.fr(s[1]), 'km/h'],
          [ZENITH.fr(s[2]), 'km of range'],
          [String(s[3]), 'first flight'],
        ];
      if (m) o.push([ZENITH.fr(m[1], 1) + ' m', GLO[x.id] && GLO[x.id].c === 'H' ? 'rotor' : 'wingspan']);
      if (FAM[x.id] && FAM[x.id].x)
        o = [
          ['Weather', 'use'],
          ['None', 'engine'],
        ].slice(FAM[x.id].x > 1 ? 1 : 0);
      else if (!o.length && GLO[x.id]) {
        var mt = +GLO[x.id].m[0],
          h0 = ((Col.get('t', x.id) || {}).o || {}).h;
        o = [
          [
            { L: 'Airliner', A: 'Business', G: 'Light', M: 'Military¦one', H: 'Helicopter' }[
              (RARE.t[x.id] || {}).u || 'G'
            ],
            'category',
          ],
        ];
        if (mt) o.push([String(mt), mt > 1 ? 'engines¦parts' : 'engine']);
        if (h0 > 50) o.push([ZENITH.fr(Math.round(h0 / 10) * 10) + ' m', 'altitude when seen']);
      }
    } else {
      var es = cardFamily((Col.get('s', x.id) || {}).kind),
        rg = GEN(es) && Satcat.info(x.id);
      o = (rg && rg.C.length > 1 ? rg.C : GEN(es) ? [] : es.spec).slice(0, 4);
    }
    var ez = x.k !== 's' && Col.get(x.k, x.id);
    if (ez && ez.d != null) o = o.slice(0, 3).concat([[ZENITH.metresText(ez.d), 'from you']]);
    return (
      '<span class="ss">' +
      o
        .slice(0, 4)
        .map(function (c) {
          return '<span><b>' + E(c[0]) + '</b><i>' + E(c[1]) + '</i></span>';
        })
        .join('') +
      '</span>'
    );
  }
  /* The name always fits on one line: reduce the size rather than cut; as a last resort, the model without its manufacturer. */
  function nameFits(b, sec) {
    if (!b) return;
    b.style.whiteSpace = 'nowrap';
    var pc = getComputedStyle(b.parentNode),
      la = b.parentNode.clientWidth - parseFloat(pc.paddingLeft) - parseFloat(pc.paddingRight);
    for (var t = 7.8; t > (sec === undefined ? 3.4 : 4.6); t -= 0.2) {
      b.style.fontSize = t + 'cqw';
      if (b.scrollWidth <= la) return;
    }
    if (sec && b.textContent !== sec) {
      b.textContent = sec;
      return nameFits(b);
    }
    b.style.overflow = 'hidden';
    b.style.textOverflow = 'ellipsis';
  }
  /* Hints before a big card: from the vaguest to the most precise. */
  function clues(x) {
    if (x.k === 's') return ['It comes from space'];
    var g = GLO[x.id] || { f: '' },
      u = (RARE.t[x.id] || {}).u;
    return [
      {
        L: 'An airliner',
        A: 'A business jet',
        G: 'A light aircraft',
        M: 'A military aircraft',
        H: 'A helicopter',
      }[u] || 'An aircraft',
      kindOf(x.id).replace(/^Helicopter, /, ''),
      g.f,
    ].filter(Boolean);
  }
  /* Where and when it was unlocked. */
  /* Military number, not a registration. */
  function num(g) {
    return /^\d{1,4}$/.test(g || '') ? 'n°\u00a0' + g : g;
  }
  function firstPlace(k, id) {
    var e = Col.get(k, id);
    if (!e || !(e.f > 1e12)) return '';
    var o = e.o || {},
      d = new Date(e.f);
    return (
      day(e.f) +
      ' at ' +
      d.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }) +
      [
        o.c && ', flight ' + o.c,
        o.g && ', ' + num(o.g),
        o.h > 50 && ', à ' + ZENITH.fr(Math.round(o.h / 10) * 10) + ' m',
      ]
        .filter(Boolean)
        .join('')
    );
  }
  function dn(x) {
    return x.k === 't'
      ? name(x.id)
      : (
          ESP.find(function (e) {
            return e.id === x.id;
          }) || {}
        ).n || Col.get('s', x.id).name;
  }
  function rev(o) {
    tok++;
    window.Plane && window.Plane.stop();
    var h = $('hg');
    if (!o.L) {
      var A = (o.only || Game.file()).map(Game.card).sort(function (a, b) {
        return a.z - b.z;
      });
      o.all = A;
      o.L = A.slice(-12);
      o.i = 0;
      o.x = A.reduce(function (s, x) {
        return s + Game.pts(x);
      }, 0);
    }
    if (!o.solo && !o.pq && o.L.length > 2) return pack(o);
    var x = o.L[o.i],
      n = o.L.length,
      fx = FX[x ? x.z : 1],
      so = o.solo;
    if (!x) {
      /* Cards earned during the opening (satellites computed again, aircraft identified afterwards): added to the pack, never left in the Hangar. */
      var late = so
        ? []
        : Game.file()
            .filter(function (q) {
              return !o.all.some(function (y) {
                return Game.keyOf(y) === Game.keyOf(q);
              });
            })
            .map(Game.card)
            .sort(function (a, b) {
              return a.z - b.z;
            });
      if (!late.length) return finish(o);
      o.all = o.all.concat(late);
      o.L = o.L.concat(late);
      o.pq = 1;
      late.forEach(function (q) {
        o.x += Game.pts(q);
      });
      if (o.jump) {
        Game.empty(late);
        return finish(o);
      }
      x = o.L[o.i];
      n = o.L.length;
      fx = FX[x.z];
    }
    var my = tok;
    /* Pack (3 cards or more) or struggling phone: light version, without permanent effects or 3D for common cards. */
    var lot = !so && n > 2,
      leg = true,
      vo =
        x.ed &&
        Game.vers(x.k, x.id).find(function (v) {
          return v.c === x.ed;
        }),
      vn = vo ? vo.n : '',
      vd = vo ? vo.d.charAt(0).toUpperCase() + vo.d.slice(1) : '',
      m0 = mod(x),
      VL = so ? Game.vers(x.k, x.id) : [],
      plg = so && m0 && window.Plane && (x.z > 4 || Game.med(x.k, x.id).m === 3);
    h.className = 'page rv z' + x.z + (so ? ' alone' : '') + (leg ? ' leg' : '');
    h.innerHTML =
      '<div class="hd">' +
      (so
        ? '<button class="mtr" id="rsh">' + PAR + '<span>Show off</span></button>'
        : '<p>' + (o.i + 1) + ' of ¦out of' + n + '</p>') +
      (so
        ? '<button class="ic" id="rs" aria-label="Close">' + X + '</button>'
        : n > 1
          ? '<button id="rs">Skip all</button>'
          : '') +
      '</div><div class="rm"><canvas class="ry"></canvas><canvas id="rp"></canvas><p id="rw" class="big' +
      (x.ed || x.ev ? ' lgw' : '') +
      '">' +
      (so
        ? ''
        : x.ed
          ? vn
          : x.ev
            ? ['', 'Bronze', 'Silver', 'Gold'][x.ev] + ' !'
            : x.z > 1
              ? Game.NIV[x.z].n + (x.z > 2 ? ' !' : '')
              : '') +
      '</p><div id="rc" class="' +
      look(x.k, x.id, x.ed) +
      '" role="button" tabindex="0" aria-label="Flip the card"><span class="rf rk"><em>Zénith</em><b>Tap to reveal</b></span><span class="rf rt"><span class="nw">' +
      visu(x) +
      '</span><i class="ct">' +
      Game.ratingOf(x.k, x.id) +
      '<small>rarity</small></i>' +
      bdg(x.z) +
      '<span class="rn' +
      (dn(x).length > 32 ? ' lg xl' : dn(x).length > 19 ? ' lg' : '') +
      '"><b>' +
      E(dn(x)) +
      '</b><small>' +
      E(x.ed ? vd : x.ev ? 'Seen ' + Col.get(x.k, x.id).n + ' times: ' + EVO[x.ev] : done(x)) +
      '</small>' +
      stats(x) +
      '<em>' +
      (so ? E(firstPlace(x.k, x.id).split(', ').slice(0, 2).join(', ')) : Game.pts(x) + ' points') +
      '</em></span>' +
      (x.k === 's' ? '' : edition(x.k, x.id, x.ed)) +
      (Game.med(x.k, x.id).m > 1 ? '<span class="iri"></span>' : '') +
      (so ? '<span class="ho z' + x.z + 'p"></span>' : '') +
      (x.z > 2 ? '<span class="orn"></span>' : '') +
      (x.z > 3 && !leg ? '<span class="fil"><i></i></span>' : '') +
      '</span></div>' +
      glows(x.z, leg) +
      '</div>' +
      (so
        ? '<div class="acr"><button id="vdo">Back¦other side</button>' +
          (VL.length > 1 ? '<button id="vve"></button>' : '') +
          (m0 && window.Plane ? '<button id="v3d">' + (plg ? 'Enter¦go in' : 'In 3D') + '</button>' : '') +
          '</div>'
        : '') +
      '<button class="btn main" id="rn"' +
      (so ? '' : ' disabled') +
      '>' +
      (so ? 'Close' : o.i + 1 < n ? 'Next' : 'Finish') +
      '</button>';
    rays(h, x.z);
    if ($('rsh'))
      $('rsh').onclick = function () {
        Friends.reveal(x.k, x.id);
      };
    nameFits(h.querySelector('.rn>b'), x.k === 't' ? (GLO[x.id] || {}).n || '' : '');
    document.fonts
      .load('800 20px Anybody')
      .then(function () {
        var nb = h.querySelector('.rn>b');
        if (my !== tok || !nb) return;
        nb.textContent = dn(x);
        nb.style.overflow = nb.style.textOverflow = '';
        nameFits(h.querySelector('.rn>b'), x.k === 't' ? (GLO[x.id] || {}).n || '' : '');
      })
      .catch(function () {});
    var c = $('rc'),
      ou = 0,
      gone = false,
      au = document.createElement('i');
    au.className = 'aur';
    au.style.cssText =
      'left:' +
      (c.offsetLeft - c.offsetWidth * 0.3) +
      'px;top:' +
      (c.offsetTop - c.offsetHeight * 0.19149) +
      'px;width:' +
      c.offsetWidth * 1.6 +
      'px;height:' +
      c.offsetHeight * 1.38298 +
      'px';
    c.parentNode.insertBefore(au, c);
    function nextPart() {
      if (so) return back();
      o.i++;
      rev(o);
    }
    /* The card flies off to the side it is pushed to and uncovers the next one, laid on the pile. */
    function flyAway(s) {
      if (gone) return;
      au.classList.add('off');
      if (so || CALM()) return nextPart();
      gone = true;
      c.style.transition = 'translate .24s ease-in,rotate .24s ease-in';
      c.style.translate = s * 115 + 'vw 0';
      c.style.rotate = s * 16 + 'deg';
      setTimeout(function () {
        if (my === tok) nextPart();
      }, 200);
    }
    if (!so) {
      for (var pl = Math.min(3, n - o.i - 1); pl > 0; pl--) {
        var q = document.createElement('i');
        q.className = 'tas p' + pl;
        q.setAttribute('aria-hidden', 'true');
        q.style.cssText =
          'left:' +
          c.offsetLeft +
          'px;top:' +
          c.offsetTop +
          'px;width:' +
          c.offsetWidth +
          'px;height:' +
          c.offsetHeight +
          'px';
        c.parentNode.insertBefore(q, c);
      }
      /* Swiping left or right moves on to the next, even starting from the 3D model (which turns by itself). */
      c.addEventListener('dragstart', function (e) {
        e.preventDefault();
      });
      c.style.touchAction = 'none';
      var g = null;
      c.addEventListener(
        'pointerdown',
        function (e) {
          if (ou !== 2 || gone || g) return;
          e.stopPropagation();
          slide = false;
          g = { i: e.pointerId, x: e.clientX, t: performance.now(), d: 0, on: false };
        },
        true,
      );
      c.addEventListener(
        'pointermove',
        function (e) {
          if (!g || e.pointerId !== g.i) return;
          g.d = e.clientX - g.x;
          if (!g.on) {
            if (Math.abs(g.d) < 9) return;
            g.on = slide = true;
            try {
              c.setPointerCapture(g.i);
            } catch (x) {}
            c.style.transition = 'none';
            c.style.transform = '';
          }
          e.stopPropagation();
          c.style.translate = au.style.translate = g.d + 'px 0';
          c.style.rotate = au.style.rotate = g.d * 0.04 + 'deg';
        },
        true,
      );
      var release = function (e) {
        if (!g || e.pointerId !== g.i) return;
        var h0 = g,
          v = h0.d / Math.max(1, performance.now() - h0.t);
        g = null;
        rest = performance.now() + 340;
        if (!h0.on) return;
        e.stopPropagation();
        if (
          e.type === 'pointerup' &&
          (Math.abs(h0.d) > c.offsetWidth * 0.26 || (Math.abs(v) > 0.45 && Math.abs(h0.d) > 24))
        )
          return flyAway(h0.d < 0 ? -1 : 1);
        c.style.transition = 'translate .3s var(--e),rotate .3s var(--e)';
        c.style.translate = au.style.translate = '';
        c.style.rotate = au.style.rotate = '';
        setTimeout(function () {
          if (!gone && !g) c.style.transition = '';
        }, 320);
      };
      c.addEventListener('pointerup', release, true);
      c.addEventListener('pointercancel', release, true);
    }
    function face(fast) {
      if (my !== tok) return;
      ou = 2;
      setTimeout(
        function () {
          ready = 0;
        },
        fast ? 350 : 950,
      );
      h.classList.remove('chg');
      h.classList.add('opening');
      $('rn').disabled = false;
      c.setAttribute('aria-label', dn(x) + ', ' + Game.NIV[x.z].n);
      if (!fast) {
        vibrate(fx.v);
        sparkles($('rp'), fx.p, x.z);
      }
      /* Never a card without a picture: 3D, otherwise the photo of the aircraft that passed, otherwise a photo of the same airline, otherwise of the same model; always with its credit. */
      if (x.k !== 's' && !mod(x))
        photoOf(x)
          .then(function (p) {
            if (my !== tok) return;
            var z = c.querySelector('.rt .nw'),
              i = new Image(),
              w = document.createElement('span'),
              fl = new Image();
            w.className = 'ph1';
            fl.className = 'fl';
            fl.alt = '';
            fl.referrerPolicy = 'no-referrer';
            w.appendChild(fl);
            w.appendChild(i);
            i.alt = '';
            i.referrerPolicy = 'no-referrer';
            i.onload = function () {
              if (my !== tok) return;
              fl.src = i.src;
              z.innerHTML = '';
              z.appendChild(w);
              var k = document.createElement('i');
              k.className = 'kr';
              k.textContent = 'Photo: ' + p.cr.replace(/^©\s*/, '').replace(/^(S|s)ame model, Wikipedia$/, 'Wikipedia');
              var vk = h.querySelector('.rm>.kr');
              if (vk) vk.remove();
              h.querySelector('.rm').appendChild(k);
            };
            i.onerror = function () {
              if (p.alt && i.src !== p.alt) i.src = p.alt;
            };
            i.src = p.src;
          })
          .catch(function () {});

      /* the first card of a pack waits for the end of the reveal */
      if (mod(x)) liveCard.show('card', cardModel, CALM() ? false : fast || o.i > 0 ? LiveView.CALM_MS : 1000);
    }
    var slide = false;
    var liveCard = LiveView.create({
      box: function () {
        return c.querySelector('.rt .nw');
      },
      isAlive: function () {
        return my === tok && c.isConnected && !gone;
      },
      isReady: function () {
        return !($('imm') || finger || (!so && g) || document.hidden || c.classList.contains('dosv'));
      },
      onLive: function (live) {
        c.classList.toggle('d3', live);
      },
    });
    c.renderInto = liveCard.lost;
    function cardModel() {
      var m = mod(x);
      return (
        m && {
          def: m.d,
          file: m.f,
          light: m.sp ? { el: 40, az: 50, cloud: 0, rain: false } : { el: 38, az: 50, cloud: 0.1, rain: false },
          options: { space: !!m.sp },
        }
      );
    }
    function touched() {
      if (ou === 2 && !gone && !slide && !c.classList.contains('dosv') && liveCard.startNow()) return;
      if (ou) return;
      ou = 1;
      Game.empty([x].concat(so ? [] : o.all.slice(0, -o.L.length)));
      var ms = CALM() ? 0 : lot ? Math.min(fx.ms, 900) : fx.ms;
      if (!ms) return face();
      h.classList.add('chg');
      h.style.setProperty('--ms', ms + 'ms');
      vibrate(fx.c);
      if (x.z > 3) {
        var I = clues(x).slice(0, x.z - 1);
        I.forEach(function (s, i) {
          setTimeout(
            function () {
              if (my !== tok || ou !== 1) return;
              var b = c.querySelector('.rk b');
              b.textContent = s;
              b.className = 'in';
              void b.offsetWidth;
              b.className = 'in go';
            },
            (ms * i) / I.length,
          );
        });
      }
      setTimeout(face, ms);
    }
    c.onclick = touched;
    c.onkeydown = function (e) {
      if (e.key === 'Enter' || e.key === ' ') touched();
    };
    /* The card follows the finger or the tilt of the phone, and its texture slides the opposite way. */
    var ho = h.querySelector('.ho'),
      finger = false,
      BASE = 180,
      nwr = Game.med(x.k, x.id).m ? c.querySelector('.rt .nw') : null;
    function tilt(px, py) {
      c.style.transform = 'rotateX(' + (-py * 16).toFixed(2) + 'deg) rotateY(' + (BASE + px * 22).toFixed(2) + 'deg)';
      if (ho) {
        ho.style.setProperty('--hx', (-px * 46).toFixed(1) + 'px');
        ho.style.setProperty('--hy', (-py * 38).toFixed(1) + 'px');
        ho.style.setProperty('--hs', (px * 56).toFixed(1) + '%');
      }
      /* Evolved card: the aircraft floats in front of the background. */ if (nwr)
        nwr.style.transform = 'translate3d(' + (px * 26).toFixed(1) + 'px,' + (py * 20).toFixed(1) + 'px,0)';
      h.classList.add('gy');
    }
    c.onpointermove = function (e) {
      if (ou !== 2 || gone || (c.classList.contains('d3') && e.target.closest('canvas'))) return;
      if (!so && g) return;
      finger = true;
      var b = c.getBoundingClientRect();
      tilt((e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5);
    };
    c.onpointerup =
      c.onpointercancel =
      c.onpointerleave =
        function () {
          finger = false;
          lx = ly = 0;
          rest = performance.now() + 300;
          c.style.transition = '';
          c.style.transform = '';
          if (nwr) nwr.style.transform = '';
          h.classList.remove('gy');
        };
    /* Gyroscope: same effects as with a finger. The difference from the starting position is read on the sensor matrix, so it is right however the phone is held; the rest position drifts slowly. Nothing is redrawn when the phone does not move. */
    var R0 = null,
      o1 = 0,
      o2 = 0,
      lx = 0,
      ly = 0,
      rest = 0,
      ready = 1e15;
    function incline() {
      if (my !== tok || !c.isConnected) {
        if (GYR === my)
          try {
            N.sensors(document.body.classList.contains('aim'));
          } catch (e) {}
        return;
      }
      requestAnimationFrame(incline);
      var now = performance.now();
      if (ou !== 2 || finger || gone || $('imm') || now < ready || now < rest || (!so && g)) return;
      var r = N.rot();
      if (!r) return;
      r = r.split(',').map(Number);
      if (!R0) {
        R0 = r;
        o1 = o2 = 0;
        return;
      }
      var ry = (R0[0] * r[2] + R0[3] * r[5] + R0[6] * r[8]) * 57.3,
        rx = -(R0[1] * r[2] + R0[4] * r[5] + R0[7] * r[8]) * 57.3;
      if (Math.abs(ry) > 50 || Math.abs(rx) > 50) {
        R0 = null;
        return;
      }
      o1 += (ry - o1) * 0.006;
      o2 += (rx - o2) * 0.006;
      var k = function (v) {
          return Math.max(-0.5, Math.min(0.5, v / 36));
        },
        nx = lx + (k(ry - o1) - lx) * 0.2,
        ny = ly + (k(rx - o2) - ly) * 0.2;
      if (Math.abs(nx - lx) + Math.abs(ny - ly) < 0.0012) return;
      lx = nx;
      ly = ny;
      c.style.transition = 'none';
      tilt(lx, ly);
    }
    if (!CALM() && N.rot && N.sensors) {
      GYR = my;
      try {
        N.sensors(true);
      } catch (e) {}
      requestAnimationFrame(incline);
    }
    /* On the back: the memory of the pass. Version: goes through those earned. Enter: step into the scenery. */
    if (so) {
      var showsBack = false,
        cv = Game.cur(x.k, x.id).c,
        rk = c.querySelector('.rk');
      $('vdo').onclick = function () {
        if (ou !== 2) return;
        showsBack = !showsBack;
        if (showsBack && !rk.classList.contains('sv')) {
          rk.classList.add('sv');
          rk.innerHTML = souvenir(x);
        }
        lx = ly = 0;
        rest = performance.now() + 620;
        c.style.transition = '';
        c.style.transform = '';
        h.classList.remove('gy');
        BASE = showsBack ? 360 : 180;
        c.classList.toggle('dosv', showsBack);
        $('vdo').textContent = showsBack ? 'Front' : 'Back¦other side';
      };
      if ($('vve')) {
        var describeOnce = function () {
          $('vve').textContent = (
            VL.find(function (v) {
              return v.c === cv;
            }) || VL[0]
          ).n;
        };
        describeOnce();
        $('vve').onclick = function () {
          if (showsBack) $('vdo').onclick();
          cv =
            VL[
              (VL.findIndex(function (v) {
                return v.c === cv;
              }) +
                1) %
                VL.length
            ].c;
          Game.chosen(x.k, x.id, cv);
          c.className = c.className.replace(/ ?(cv-\S+|evo\d)/g, '') + look(x.k, x.id);
          var ie = c.querySelector('.rt>.ed');
          if (ie) ie.remove();
          c.querySelector('.rt').insertAdjacentHTML('beforeend', x.k === 's' ? '' : edition(x.k, x.id));
          describeOnce();
          vibrate('0,10');
        };
      }
      if ($('v3d'))
        $('v3d').onclick = function () {
          if (showsBack) $('vdo').onclick();
          if (plg) enter(x, mod(x) || m0, c, $('v3d'), cv);
          else liveCard.startNow();
        };
    }
    $('rn').onclick = function () {
      flyAway(-1);
    };
    if ($('rs'))
      $('rs').onclick = function () {
        if (so) return back();
        Game.empty(o.all);
        o.jump = 1;
        o.i = n;
        rev(o);
      };
    if (so) face(true);
    /* In a pack only the first one is turned: the next ones arrive face up, with the effect of their level. */
    else if (o.i > 0) {
      h.classList.add('dj');
      Game.empty([x]);
      face();
    }
    h.scrollTop = 0;
  }
  /* Pack: three or more discoveries open together; its tint hints at the best card. */
  /* Back of the card: what is really known of the encounter, nothing invented. */
  var WMO = function (c) {
    return c >= 95
      ? 'stormy'
      : c === 85 || c === 86 || (c >= 71 && c <= 77)
        ? 'snowing'
        : c >= 51
          ? 'rainy'
          : c === 45 || c === 48
            ? 'foggy'
            : c === 3
              ? 'overcast'
              : c === 2
                ? 'some clouds'
                : 'clear sky';
  };
  function souvenir(x) {
    var e = Col.get(x.k, x.id),
      o = e.o || {},
      L = [],
      d = new Date(e.f),
      V = Col.all('v'),
      n =
        x.k === 't'
          ? Object.keys(V).filter(function (i) {
              return V[i].type === x.id;
            }).length
          : 0,
      A = {},
      T = '';
    if (x.k === 't') {
      Object.keys(Col.all('p')).forEach(function (q) {
        if (q.slice(4) === x.id) A[fullTitle(q.slice(0, 3))] = 1;
      });
    }
    if (e.f > 1e12)
      L.push([
        'First encounter',
        day(e.f) + ' at ' + d.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }),
      ]);
    if (o.c || o.g) L.push(['Aircraft', [o.c && 'flight ' + o.c, num(o.g)].filter(Boolean).join(', ')]);
    if (e.mt) L.push(['That day', WMO(e.mt[0]) + ', ' + e.mt[1] + '\u00a0°C']);
    if (o.h > 50) L.push(['Altitude', ZENITH.fr(Math.round(o.h / 10) * 10) + ' m']);
    if (e.d != null) L.push(['At its closest', ZENITH.sideText(e.d)]);
    L.push(['Passes', ZENITH.fr(e.n)]);
    if (n > 1 && n < e.n) L.push(['Different aircraft', ZENITH.fr(n)]);
    var a = Object.keys(A);
    if (a.length)
      L.push([
        a.length > 1 ? 'Airlines' : 'Airline',
        a.slice(0, 3).join(', ') +
          (a.length > 3 ? ' and ' + (a.length - 3) + (a.length > 4 ? ' others' : ' other') : ''),
      ]);
    if (e.tr) {
      var R = e.tr.p,
        k = 46 / 32,
        P = R.map(function (p) {
          return (50 + p[0] * k).toFixed(1) + ' ' + (50 - p[1] * k).toFixed(1);
        }),
        z = R[R.length - 1],
        y = R[R.length - 2],
        an = Math.atan2(z[0] - y[0], z[1] - y[1]) * 57.3;
      T =
        '<svg class="svc" viewBox="0 0 100 100" role="img" aria-label="Track above you"><circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="18"/><path d="M' +
        P.join('L') +
        '"/><circle class="toi" cx="50" cy="50" r="2.6"/><path class="avi" transform="translate(' +
        P[P.length - 1] +
        ') rotate(' +
        an.toFixed(0) +
        ') scale(.13) translate(-50 -50)" d="' +
        SIL.J +
        '"/></svg><small>Pass on ' +
        day(e.tr.t) +
        '</small>';
    } else T = '<small>' + (x.k === 's' ? '' : 'The track will appear here on the next tracked pass.') + '</small>';
    return (
      '<span class="svb"><b>' +
      E(dn(x)) +
      '</b>' +
      T +
      '<span class="svl">' +
      L.map(function (q) {
        return '<span><small>' + q[0] + '</small><b>' + E(q[1]) + '</b></span>';
      }).join('') +
      '</span></span>'
    );
  }
  /* Enter the card: the scenery loads while the card is still displayed, then we dive into it. */
  function enter(x, m, c, b, cv) {
    if ($('imm') || b.disabled) return;
    var my = tok,
      h = $('hg'),
      t0 = b.textContent,
      d = document.createElement('div'),
      t = x.k === 't' ? x.id : '',
      dec = m.sp
        ? lue
        : { 1: 'nuit', 32: 'nuit', 8: 'soir', 16: 'orage', 2: 'matin', 4: 'jour', 64: 'gris' }[cv] || lum,
      airline = t && (last(t) || viewWith(t)),
      change = 0;
    b.disabled = true;
    b.textContent = 'Loading…';
    d.id = 'imm';
    d.innerHTML =
      '<div class="imv"></div><button class="ic" aria-label="Leave the card">' +
      X +
      '</button><div class="imc"><p>' +
      E(dn(x)) +
      '</p><div id="imt"></div></div>';
    h.appendChild(d);
    var v = d.firstChild;
    /* Paints of an aircraft without an airline, or liveries seen of an airliner: the same choices as in the details. */
    function choice() {
      var P = (t && MODELS[t] && MODELS[t].x && STYLES[t]) || [],
        S = P.length && styleOf(t),
        A =
          t && !P.length
            ? airlines(t).filter(function (a) {
                return Col.has('p', a + '-' + t);
              })
            : [],
        g = function (n, k, L, on) {
          return L.length < 2
            ? ''
            : '<div class="chp" role="group" aria-label="' +
                n +
                '">' +
                L.map(function (z) {
                  return (
                    '<button data-' +
                    k +
                    '="' +
                    E(z[0]) +
                    '" aria-pressed="' +
                    (z[0] === on) +
                    '" class="' +
                    (z[0] === on ? 'on' : '') +
                    '">' +
                    E(z[1]) +
                    '</button>'
                  );
                }).join('') +
                '</div>';
        };
      $('imt').innerHTML =
        g(
          'Paint',
          'imp',
          P.length
            ? P.map(function (z) {
                return [z.k, LG === 'fr' ? z.n : z.en || z.n];
              }).concat([['', 'Original']])
            : [],
          S ? S.k : '',
        ) +
        g(
          'Livery',
          'ima',
          A.map(function (a) {
            return [a, fullTitle(a)];
          }),
          paintOf(t, airline),
        ) +
        g('Scenery', 'iml', m.sp ? LUE : LUM, dec);
      d.querySelectorAll('.chp').forEach(function (z) {
        var o = z.querySelector('.on');
        if (o) z.scrollLeft = o.offsetLeft - z.offsetWidth / 2 + o.offsetWidth / 2;
      });
    }
    function place(un) {
      var a1 = lum,
        a2 = lue,
        L;
      if (m.sp) lue = dec;
      else lum = dec;
      L = m.sp ? spaceItem() : light(200);
      if (un) {
        lum = a1;
        lue = a2;
      }
      var seen = un ? null : window.Plane.frozen();
      if (seen) {
        v.querySelectorAll('.imf').forEach(function (i) {
          i.remove();
        });
        v.appendChild(seen);
      } else if (!un) seen = v.querySelector('.imf');
      v.style.background = bg(L, !!m.sp);
      return window.Plane.live(
        v,
        m.d,
        m.f,
        L,
        Object.assign({ space: !!m.sp, decor: 1, pit: m.sp ? 0.14 : 0.045 }, un ? { enter: 1 } : place.lastAngle || {}),
      ).then(function (r) {
        if (r && seen) {
          v.appendChild(seen);
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              seen.classList.add('fin1');
            });
          });
          setTimeout(function () {
            seen.remove();
          }, 500);
        }
        return r;
      });
    }
    function rate() {
      d.remove();
      b.disabled = false;
      b.textContent = t0;
    }
    d.onclick = function (e) {
      e.stopPropagation();
      var z = e.target.closest('button');
      if (!z) return;
      if (z.classList.contains('ic')) return leave();
      var q = z.dataset,
        n = m;
      if (q.iml != null) {
        if (q.iml === dec) return;
        dec = q.iml;
      } else if (q.imp != null) {
        var G = Col.game();
        (G.st = G.st || {})[t] = q.imp;
        Col.save();
        n = mod(x);
        change = 1;
      } else if (q.ima) {
        airline = q.ima;
        n = dress(model3d(t, airline + '1'), t);
        n = n && { d: n.def, f: n.file };
      } else return;
      if (n) m = n;
      vibrate('0,10');
      var s = window.Plane.state();
      place.lastAngle = s ? { yaw: s.yaw, pit: s.pit, zoom: s.zoom } : {};
      var g = [].map.call(d.querySelectorAll('.chp'), function (w) {
        return w.scrollLeft;
      });
      choice();
      d.querySelectorAll('.chp').forEach(function (w, i) {
        w.scrollLeft = g[i] || 0;
      });
      place().catch(function () {
        if (my === tok && d.isConnected) ZENITH.toast('3D model unavailable offline');
      });
    };
    /* On return, the card wears the chosen paint. */
    d.leave = function () {
      if (!change || !c.isConnected) return;
      var z = c.querySelector('.rt .nw');
      if (z) z.innerHTML = visu(x);
    };
    choice();
    place(1)
      .then(function (r) {
        if (my !== tok || !d.isConnected) return;
        if (!r) return rate();
        b.disabled = false;
        b.textContent = t0;
        vibrate('0,30,40,60');
        c.classList.add('plo');
        requestAnimationFrame(function () {
          d.classList.add('on');
        });
      })
      .catch(function () {
        if (my !== tok) return;
        rate();
        ZENITH.toast('3D model unavailable offline');
      });
  }
  function leave() {
    var d = $('imm');
    if (!d) return false;
    window.Plane && window.Plane.stop();
    var c = $('rc'),
      b = $('v3d');
    if (b && b.disabled) {
      b.disabled = false;
      b.textContent = 'Enter¦go in';
    }
    if (d.leave) d.leave();
    if (c) {
      c.classList.remove('plo');
      if (c.renderInto) c.renderInto();
    }
    d.id = '';
    d.classList.remove('on');
    d.classList.add('fin');
    setTimeout(function () {
      d.remove();
    }, 320);
    return true;
  }
  function pack(o) {
    var h = $('hg'),
      n = o.all.length,
      z = o.L[o.L.length - 1].z,
      my = tok;
    h.className = 'page rv pk z' + z;
    h.innerHTML =
      '<div class="hd"><p>' +
      n +
      ' discoveries' +
      '</p><button id="rs">Later</button></div><div class="rm"><canvas class="ry"></canvas><canvas id="rp"></canvas><button id="pq" aria-label="Open the pack"><span class="pa"></span><span class="pa pc"></span><span class="pb"><b class="big">Zénith</b><small>' +
      n +
      ' cards</small></span></button><p class="pi">Tear the top with your finger</p></div>';
    rays(h, z);
    Card.prepare(
      o.L.map(function (x) {
        var c = /cv-\S+/.exec(look(x.k, x.id, x.ed));
        return { z: x.z, c: c && c[0] };
      }),
    );
    o.L.forEach(function (x) {
      var d = document.createElement('i');
      d.innerHTML = visu(x);
      var im = d.querySelector('img');
      if (im && im.decode) {
        (o.im = o.im || []).push(im);
        im.decode().catch(function () {});
      }
    });
    $('rs').onclick = back;
    $('pq').onclick = function () {
      if (o.pq || $('pq').dataset.non) return;
      o.pq = 1;
      h.classList.add('opening');
      vibrate('0,20,60,30,40,60');
      sparkles($('rp'), 30 + z * 12, z);
      setTimeout(
        function () {
          if (my === tok) rev(o);
        },
        CALM() ? 0 : 480,
      );
    };
    h.scrollTop = 0;
    /* The strip comes off under the finger, either way; a simple tap opens too. */
    var p = $('pq'),
      D = null,
      cr = 0,
      pa = p.querySelector('.pa'),
      pc = p.querySelector('.pc');
    p.style.touchAction = 'none';
    function place(f, g) {
      var a = (f * 100).toFixed(1) + '%';
      p.style.setProperty('--df', a);
      p.style.setProperty('--rf', ((1 - f) * 100).toFixed(1) + '%');
      pc.style.transformOrigin = (g ? 100 - f * 100 : f * 100).toFixed(1) + '% 100%';
      pc.style.transform =
        'rotate(' + ((g ? 1 : -1) * f * -22).toFixed(1) + 'deg) translateY(' + (-f * 7).toFixed(1) + 'px)';
      p.classList.toggle('gau', !!g);
      p.classList.toggle('dech', f > 0);
    }
    p.addEventListener('pointerdown', function (e) {
      if (o.pq) return;
      D = { id: e.pointerId, x: e.clientX, on: false };
      cr = 0;
    });
    p.addEventListener('pointermove', function (e) {
      if (!D || e.pointerId !== D.id || o.pq) return;
      var dx = e.clientX - D.x;
      if (!D.on) {
        if (Math.abs(dx) < 8) return;
        D.on = true;
        D.g = dx < 0;
        p.style.animation = 'none';
        try {
          p.setPointerCapture(D.id);
        } catch (x) {}
      }
      var f = (D.f = Math.max(0, Math.min(1, (D.g ? -dx : dx) / (p.offsetWidth * 0.78))));
      place(f, D.g);
      var k = Math.floor(f * 9);
      if (k > cr) {
        cr = k;
        vibrate('0,' + (6 + k));
      }
      if (f >= 1) {
        D = null;
        $('pq').onclick();
      }
    });
    function releasePack(e) {
      if (!D || e.pointerId !== D.id) return;
      var d = D;
      D = null;
      if (!d.on) return;
      if (d.f > 0.55 && e.type === 'pointerup') return $('pq').onclick();
      place(0);
      p.style.animation = '';
      p.dataset.non = '1';
      setTimeout(function () {
        delete p.dataset.non;
      }, 60);
    }
    p.addEventListener('pointerup', releasePack);
    p.addEventListener('pointercancel', releasePack);
  }
  /* Staging per level: ms of waiting, sparks, vibration while waiting (c) then at the reveal (v). */
  var FX = [
    null,
    { ms: 0, p: 0, v: '0,18', c: '' },
    { ms: 180, p: 14, v: '0,35', c: '' },
    { ms: 600, p: 40, v: '0,50,70,90', c: '0,15,120,15,120,15' },
    { ms: 1900, p: 80, v: '0,60,60,60,60,160', c: '0,15,150,20,120,25,90,30,60,40' },
    { ms: 2900, p: 150, v: '0,80,50,80,50,80,50,320', c: '0,15,200,20,170,25,140,30,110,40,80,50,50,60' },
    { ms: 3900, p: 240, v: '0,120,40,120,40,120,40,600', c: '0,20,240,25,210,30,180,40,150,50,110,60,80,80,50,100' },
  ];
  /* Rays drawn only once, then simply rotated. */
  function rays(h, z) {
    var c = h.querySelector('.ry');
    if (!c) return;
    var N0 = 560,
      x = c.getContext('2d'),
      R = N0 / 2,
      C = z === 6 ? ['#ff5d8f', '#ffd75e', '#46c8ff'] : [getComputedStyle(h).getPropertyValue('--z').trim() || '#fff'];
    c.width = c.height = N0;
    x.globalAlpha = z === 6 ? 0.5 : 0.45;
    for (var i = 0; i < 18; i++) {
      x.fillStyle = C[i % C.length];
      x.beginPath();
      x.moveTo(R, R);
      x.arc(R, R, R, i * 0.34907, i * 0.34907 + 0.1222);
      x.fill();
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'destination-in';
    var g = x.createRadialGradient(R, R, 0, R, R, R);
    g.addColorStop(0.18, '#000');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, N0, N0);
  }
  /* Shock waves and embers, more numerous with the level. */
  var GYR = 0;
  function ECO() {
    try {
      return localStorage.getItem('eco') === '1';
    } catch (e) {
      return false;
    }
  }
  /* One second of frames measured after the reveal: under 40 per second, the next cards use the light version. */
  function measureFlight(tk) {
    var n = 0,
      t0 = 0;
    requestAnimationFrame(function f(t) {
      if (tk !== tok) return;
      if (!t0) t0 = t;
      if (t - t0 < 1200) {
        n++;
        requestAnimationFrame(f);
      } else if (n / 1.2 < 40)
        try {
          localStorage.setItem('eco', '1');
        } catch (e) {}
    });
  }
  function glows(z, leg) {
    var o = '',
      i,
      n = leg ? 0 : [0, 0, 0, 0, 6, 8, 10][z],
      T = TINT[z];
    for (i = 0; i < Math.min(leg ? 1 : 3, [0, 0, 0, 1, 2, 3, 3][z]); i++) o += '<i class="ond o' + (i + 1) + '"></i>';
    if (n) {
      o += '<span class="brs" aria-hidden="true">';
      for (i = 0; i < n; i++)
        o +=
          '<i style="--c:' +
          T[i % T.length] +
          ';--dx:' +
          (((i * 37) % 60) - 30) +
          'px;left:' +
          (((i * 61 + 7) % 96) + 2) +
          '%;animation-delay:-' +
          ((i * 53) % 36) / 10 +
          's;animation-duration:' +
          (2.8 + ((i * 29) % 20) / 10) +
          's"></i>';
      o += '</span>';
    }
    return o;
  }
  function CALM() {
    return matchMedia('(prefers-reduced-motion:reduce)').matches;
  }
  function vibrate(p) {
    if (!p) return;
    try {
      if (N.vibe) N.vibe(p);
      else if (N.buzz) N.buzz();
    } catch (e) {}
  }
  var TINT = [
    [],
    ['#c9d2da'],
    ['#7fe0a8', '#1c7446', '#fff'],
    ['#8db8ff', '#1d5bd0', '#fff'],
    ['#d7b3ff', '#7b34cf', '#fff'],
    ['#ffe08a', '#f5b521', '#fff3cf', '#ff9d2e'],
    ['#ff6b9a', '#ffd75e', '#6be4ff', '#a07bff', '#7dffb0', '#fff'],
  ];
  function sparkles(cv, n, z) {
    if (!n || CALM()) return;
    var d = Math.min(2, devicePixelRatio || 1),
      W = cv.clientWidth,
      H = cv.clientHeight,
      x = cv.getContext('2d'),
      P = [],
      t0 = performance.now(),
      T = TINT[z],
      my = tok;
    cv.width = W * d;
    cv.height = H * d;
    x.scale(d, d);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283,
        v = (0.25 + Math.random() * 0.75) * (230 + z * 70),
        r = z > 4 && i > n * 0.6 ? 0.38 : 0;
      P.push({
        a: a,
        v: v,
        s: 2 + Math.random() * (2 + z * 0.7),
        c: T[i % T.length],
        r: Math.random() * 6,
        w: (Math.random() - 0.5) * 9,
        d: r,
        l: 1.1 + Math.random() * (z > 4 ? 1.5 : 0.7),
      });
    }
    (function f(now) {
      if (my !== tok || !cv.isConnected) return;
      var t = (now - t0) / 1e3,
        on = 0;
      x.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        var u = t - p.d;
        if (u < 0) {
          on = 1;
          return;
        }
        var k = u / p.l;
        if (k >= 1) return;
        on = 1;
        var e = 1 - Math.pow(1 - k, 3),
          X1 = W / 2 + Math.cos(p.a) * p.v * e,
          Y = H / 2 + Math.sin(p.a) * p.v * e * 0.95 + 90 * u * u;
        x.save();
        x.globalAlpha = 1 - k * k;
        x.translate(X1, Y);
        x.rotate(p.r + p.w * u);
        x.fillStyle = p.c;
        x.fillRect(-p.s, -p.s * 0.45, p.s * 2, p.s * 0.9);
        x.restore();
      });
      if (on) requestAnimationFrame(f);
      else x.clearRect(0, 0, W, H);
    })(t0);
  }
  function finish(o) {
    var h = $('hg'),
      p = Game.points(),
      a = Game.level(p - o.x),
      b = Game.level(p),
      R = o.all.slice().reverse();
    var Q = Game.tropha();
    h.className = 'page';
    h.innerHTML =
      '<canvas id="rp" class="pl"></canvas><div class="hd"><h2><span class="big" id="hh"></span></h2></div>' +
      (b.n > a.n
        ? '<p class="su">You reach level ' + b.n + (b.rank !== a.rank ? ': you are now ' + E(b.rank) : '') + '.</p>'
        : '<p class="su">' +
          (function () {
            var d = R.length;
            return (
              d +
              (d > 1 ? ' discoveries' : ' discovery') +
              ' ' +
              (o.away ? 'while you were away' : 'in your collection')
            );
          })() +
          '</p>') +
      (o.away ? cutBanner() : '') +
      '<div id="hnv">' +
      levelName() +
      '</div>' +
      (Q.length
        ? '<h3>' +
          (Q.length > 1 ? 'Trophies won' : 'Trophy won') +
          '</h3>' +
          Q.map(function (q) {
            var d =
                q.d &&
                Game.CHALLENGES.find(function (z) {
                  return z.id === q.d;
                }),
              z =
                q.s &&
                Game.SETS.find(function (z) {
                  return z.id === q.s;
                });
            return (
              '<div class="tr0">' +
              trophyRow(d ? q.l : 6) +
              '<span><b>' +
              E(d ? d.n : z.n) +
              '</b><small>' +
              (d
                ? Game.PAL[q.l - 1] +
                  ', ' +
                  ZENITH.fr(d.pal[q.l - 1]) +
                  ' ' +
                  sg(d.d, d.pal[q.l - 1]) +
                  ', +' +
                  Game.reward(d, q.l - 1) +
                  ' points'
                : 'Series complete, +' + z.x + ' points') +
              '</small></span></div>'
            );
          }).join('')
        : '') +
      '<div class="gr" style="margin-top:14px">' +
      R.filter(function (x, i) {
        return (
          R.findIndex(function (y) {
            return y.k === x.k && y.id === x.id;
          }) === i
        );
      })
        .slice(0, 60)
        .map(function (x) {
          return x.k === 't'
            ? rType(x.id)
            : rObj(
                objs().find(function (z) {
                  return z.id === x.id;
                }) || { id: x.id, n: dn(x), k: 'satellite' },
              );
        })
        .join('') +
      '</div><button class="btn main" id="rn" style="margin-top:22px">Continue</button>';
    title('hh', ZENITH.fr(o.x) + ' points');
    if ($('habat'))
      $('habat').onclick = function () {
        N.askBattery();
      };
    if (b.n > a.n) {
      vibrate(FX[4].v);
      sparkles($('rp'), 90, 5);
    }
    $('rn').onclick = back;
    $('hnb').onclick = function () {
      st = [];
      tab = 'defi';
      list.y = 0;
      list();
    };
    h.scrollTop = 0;
  }
  /* Showcase: one featured card, large and in 3D, and eight others; cards of your choice, in the order you want. */
  function showcasePage() {
    var G = Col.game(),
      a = G.vt || [],
      o = [];
    for (var i = 0; i < 9; i++) {
      var c = a[i] && a[i].split('|');
      o.push(c && Col.has(c[0], c[1]) ? a[i] : null);
    }
    /* Nothing chosen: the nine finest. */ if (!o.some(Boolean))
      ownWindow()
        .slice(0, 9)
        .forEach(function (x, i) {
          o[i] = x.k + '|' + x.id;
        });
    return o;
  }
  function ownWindow() {
    var B = [];
    ['t', 's'].forEach(function (k) {
      var L = Col.all(k);
      Object.keys(L).forEach(function (i) {
        B.push({ k: k, id: i, z: Game.r(k, i), m: Game.med(k, i).m, l: L[i].l });
      });
    });
    return B.sort(function (a, b) {
      return b.z - a.z || b.m - a.m || b.l - a.l;
    });
  }
  var PAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v8h14v-8"/></svg>';
  /* Empty place: the shape of a card, engraved in the background. */
  var EMPTY_GRID =
    '<svg class="vvi" viewBox="0 0 300 470" aria-hidden="true"><path d="M8 46L150 8l142 38v378l-142 38L8 424z"/><path d="M150 205v60M120 235h60"/></svg>';
  var CORB =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4.500h6V7M7 7l1 13h8l1-13M10.500 11v5.500M13.500 11v5.500"/></svg>';
  function showcase() {
    tok++;
    var my = tok;
    window.Plane && window.Plane.stop();
    var h = $('hg'),
      A = showcasePage(),
      n = A.filter(Boolean).length,
      top = A[0] && A[0].split('|');
    h.className = 'page';
    h.classList.add('vpg', 'z' + (top ? Game.r(top[0], top[1]) : 1));
    h.onscroll = null;
    h.innerHTML =
      '<div class="hd"><button class="ic" id="hb" aria-label="Back¦go back">' +
      B +
      '</button><h2 aria-label="My showcase"><span class="big" id="hh"></span></h2>' +
      (n ? '<button class="ic aic" id="vsh" aria-label="Show off my showcase">' + PAR + '</button>' : '') +
      '</div><div class="vgr vm">' +
      A.map(function (c, i) {
        var q = c && c.split('|');
        return (
          '<div class="vpl" data-i="' +
          i +
          '">' +
          (c
            ? mini(Game.card({ k: q[0], id: q[1] }))
            : '<button class="vvb" aria-label="Choose a card for slot ' + (i + 1) + '">' + EMPTY_GRID + '</button>') +
          '</div>'
        );
      }).join('') +
      '</div><p class="nt vai">' +
      (n ? 'Tap a card to view or change it. Hold it to move it.' : 'Your first cards will go here.') +
      '</p><div class="vpo" aria-hidden="true">' +
      CORB +
      '<b>Remove</b></div>';
    ZENITH.big1($('hh'), 'My showcase', Object.assign({ cut: 112 }, ZENITH.FIT[ZENITH.cfg.theme], { px: 26, top: 28 }));
    h.scrollTop = 0;
    function saveShowcase() {
      Col.game().vt = A;
      Col.save();
      clearTimeout(saveShowcase.t);
      saveShowcase.t = setTimeout(function () {
        Friends.publishProfile();
      }, 3000);
    }
    $('hb').onclick = back;
    if ($('vsh'))
      $('vsh').onclick = function () {
        Friends.revealWindow();
      };
    var g = h.querySelector('.vgr'),
      S9 = [].slice.call(g.querySelectorAll('.vpl')),
      po = h.querySelector('.vpo'),
      D = null,
      skip = false;
    /* The featured card really turns, as soon as the screen is calm. */
    function unE() {
      var c = A[0] && S9[0].querySelector('.kc');
      if (!c || !window.Plane || CALM()) return;
      var q = A[0].split('|'),
        m = mod(Game.card({ k: q[0], id: q[1] })),
        z = c.querySelector('.nw');
      if (!m || !z) return;
      window.Plane.live(
        z,
        m.d,
        m.f,
        m.sp ? { el: 40, az: 50, cloud: 0, rain: false } : { el: 38, az: 50, cloud: 0.1, rain: false },
        { space: !!m.sp, eco: 1, pit: 0.1, zoom: 1.2 },
      ).catch(function () {});
    }
    function frozen() {
      window.Plane && window.Plane.stop();
    }
    setTimeout(function () {
      if (my === tok && !D) unE();
    }, 450);
    g.addEventListener('click', function (e) {
      e.stopPropagation();
      if (skip) {
        skip = false;
        return;
      }
      var p = e.target.closest('.vpl');
      if (!p) return;
      var i = +p.dataset.i;
      if (!A[i]) return push({ k: 'vch', i: i });
      cellMenu(p, i);
    });
    /* A tapped card: three actions, below it. */
    function cellMenu(p, i) {
      var v = h.querySelector('.vme');
      if (v) v.remove();
      S9.forEach(function (x) {
        x.classList.remove('vsl');
      });
      if (cellMenu.i === i && v) {
        cellMenu.i = -1;
        return;
      }
      cellMenu.i = i;
      p.classList.add('vsl');
      var m = document.createElement('div');
      m.className = 'vme';
      m.innerHTML =
        '<button data-v9="voir">See</button><button data-v9="chg">Change</button><button data-v9="remove">Remove</button>';
      g.appendChild(m);
      var a = p.offsetLeft + p.offsetWidth / 2 - m.offsetWidth / 2;
      m.style.left = Math.max(0, Math.min(g.offsetWidth - m.offsetWidth, a)) + 'px';
      m.style.top = p.offsetTop + p.offsetHeight - m.offsetHeight - 10 + 'px';
      m.onclick = function (e) {
        e.stopPropagation();
        var b = e.target.closest('button');
        if (!b) return;
        cellMenu.i = -1;
        var q = A[i].split('|');
        if (b.dataset.v9 === 'voir') push({ k: 'rev', solo: 1, L: [Game.card({ k: q[0], id: q[1] })], i: 0 });
        else if (b.dataset.v9 === 'chg') push({ k: 'vch', i: i });
        else {
          A[i] = null;
          saveShowcase();
          showcase();
        }
      };
    }
    cellMenu.i = -1;
    /* Moving: with a finger, press and hold (otherwise the screen scrolls); the target card slides to the freed place, so the result shows before letting go. */
    g.addEventListener('dragstart', function (e) {
      e.preventDefault();
    });
    g.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });
    function center(p) {
      return { x: p.offsetLeft + p.offsetWidth / 2, y: p.offsetTop + p.offsetHeight / 2, w: p.offsetWidth };
    }
    function towards(p, q) {
      var a = center(p),
        b = center(q);
      return 'translate(' + (b.x - a.x) + 'px,' + (b.y - a.y) + 'px) scale(' + b.w / a.w + ')';
    }
    g.addEventListener('pointerdown', function (e) {
      var p = e.target.closest('.vpl');
      skip = false;
      if (!p || !A[p.dataset.i] || D || e.target.closest('.vme')) return;
      D = {
        p: p,
        k: p.firstElementChild,
        i: +p.dataset.i,
        x: e.clientX,
        y: e.clientY,
        cx: e.clientX,
        cy: e.clientY,
        s0: h.scrollTop,
        id: e.pointerId,
        on: false,
      };
      if (e.pointerType !== 'mouse') D.t = setTimeout(takeCard, 190);
    });
    function takeCard() {
      if (!D || D.on) return;
      D.on = true;
      if (D.i === 0) frozen();
      var me = h.querySelector('.vme');
      if (me) me.remove();
      cellMenu.i = -1;
      S9.forEach(function (x) {
        x.classList.remove('vsl');
      });
      D.p.classList.add('vdr');
      g.classList.add('vbo');
      po.classList.add('on');
      try {
        g.setPointerCapture(D.id);
      } catch (x) {}
      vibrate('0,18');
      /* Taken from the top of the poster, the large card shrinks under the finger. */
      var a = center(D.p),
        w = S9[8].offsetWidth,
        r = g.getBoundingClientRect();
      D.e = D.i === 0 ? (w * 1.12) / a.w : 1.1;
      D.dx = D.i === 0 ? D.x - r.left - a.x : 0;
      D.dy = D.i === 0 ? D.y - r.top - a.y : 0;
      D.k.style.transition = 'transform .16s var(--e)';
      setTimeout(function () {
        if (D && D.on) D.k.style.transition = 'none';
      }, 170);
      followDrag();
      scrollWindow();
    }
    function followDrag() {
      if (!D || !D.on) return;
      D.k.style.transform =
        'translate(' +
        (D.cx - D.x + D.dx) +
        'px,' +
        (D.cy - D.y + D.dy + h.scrollTop - D.s0) +
        'px) scale(' +
        D.e +
        ')';
      var b = po.getBoundingClientRect(),
        bin = D.cy > b.top - 14 && D.cx > b.left - 20 && D.cx < b.right + 20,
        c = bin ? null : below();
      po.classList.toggle('aiming', bin);
      D.bin = bin;
      if (c === D.c) return;
      if (D.c && D.c.firstElementChild) D.c.firstElementChild.style.transform = '';
      D.c = c;
      if (c) {
        vibrate('0,8');
        c.firstElementChild.style.transform = towards(c, D.p);
      }
    }
    function below() {
      var r = g.getBoundingClientRect(),
        x = D.cx - r.left,
        y = D.cy - r.top,
        R = null;
      S9.forEach(function (q) {
        if (
          x > q.offsetLeft - 6 &&
          x < q.offsetLeft + q.offsetWidth + 6 &&
          y > q.offsetTop - 6 &&
          y < q.offsetTop + q.offsetHeight + 6
        )
          R = q;
      });
      return R === D.p ? null : R;
    }
    function scrollWindow() {
      if (!D || !D.on) return;
      var r = h.getBoundingClientRect(),
        v = D.cy < r.top + 90 ? -(r.top + 90 - D.cy) / 9 : D.cy > r.bottom - 70 ? (D.cy - r.bottom + 70) / 9 : 0;
      if (v && !D.bin) {
        h.scrollTop += Math.max(-9, Math.min(9, v));
        followDrag();
      }
      requestAnimationFrame(scrollWindow);
    }
    g.addEventListener('pointermove', function (e) {
      if (!D || e.pointerId !== D.id) return;
      D.cx = e.clientX;
      D.cy = e.clientY;
      if (!D.on) {
        if (Math.hypot(D.cx - D.x, D.cy - D.y) < 9) return;
        if (e.pointerType === 'mouse') takeCard();
        else {
          clearTimeout(D.t);
          D = null;
        }
        return;
      }
      followDrag();
    });
    g.addEventListener(
      'touchmove',
      function (e) {
        if (D && D.on) e.preventDefault();
      },
      { passive: false },
    );
    function releaseCell(e) {
      if (!D || e.pointerId !== D.id) return;
      var d = D;
      clearTimeout(d.t);
      D = null;
      if (!d.on) return;
      skip = true;
      setTimeout(function () {
        skip = false;
      }, 60);
      po.classList.remove('on', 'aiming');
      var ok = e.type === 'pointerup',
        c = ok && d.c,
        removed = ok && d.bin;
      d.k.style.transition = 'transform .24s var(--e),opacity .2s';
      if (removed) {
        d.k.style.opacity = 0;
        A[d.i] = null;
      } else if (c) {
        d.k.style.transform = towards(d.p, c);
        var j = +c.dataset.i,
          t = A[j];
        A[j] = A[d.i];
        A[d.i] = t;
      } else d.k.style.transform = '';
      if (removed || c) {
        saveShowcase();
        vibrate('0,14');
      }
      /* Once the animation is over the cards really swap places, without redrawing the screen. */
      setTimeout(
        function () {
          if (my !== tok) return;
          if (removed) return showcase();
          g.classList.remove('vbo');
          d.p.classList.remove('vdr');
          if (c) {
            var k = c.firstElementChild;
            c.appendChild(d.k);
            d.p.appendChild(k);
            k.style.transition = d.k.style.transition = 'none';
            k.style.transform = d.k.style.transform = '';
            void g.offsetWidth;
            k.style.transition = '';
          }
          d.k.style.transition = '';
          if (A[0]) {
            var q = A[0].split('|');
            h.className = h.className.replace(/ z\d/, ' z' + Game.r(q[0], q[1]));
          }
          if (d.i === 0 || (c && c.dataset.i === '0')) unE();
        },
        ok ? 250 : 0,
      );
    }
    g.addEventListener('pointerup', releaseCell);
    g.addEventListener('pointercancel', releaseCell);
  }
  function pickDialog(s) {
    tok++;
    var h = $('hg'),
      A = showcasePage(),
      L = ownWindow().filter(function (x) {
        return A.indexOf(x.k + '|' + x.id) < 0;
      }),
      at = 0;
    h.className = 'page';
    h.innerHTML =
      '<div class="hd" style="padding-left:8px;justify-content:flex-start"><button class="ic" id="hb" aria-label="Back¦go back">' +
      B +
      '</button></div><h2><span class="big" id="hh"></span></h2><p class="su">' +
      (L.length ? 'Rarest first.' : 'All your cards are already in the showcase.') +
      '</p><div class="gr" id="vli"></div>';
    title('hh', 'Choose a card');
    $('hb').onclick = back;
    function more() {
      $('vli').insertAdjacentHTML(
        'beforeend',
        L.slice(at, at + 30)
          .map(mini)
          .join(''),
      );
      at += 30;
    }
    more();
    h.onscroll = function () {
      if ($('vli') && at < L.length && h.scrollTop + h.clientHeight > h.scrollHeight - 900) more();
    };
    h.scrollTop = 0;
    $('vli').addEventListener('click', function (e) {
      e.stopPropagation();
      var b = e.target.closest('[data-ca]');
      if (!b) return;
      A[s.i] = b.dataset.ca;
      Col.game().vt = A;
      Col.save();
      vibrate('0,14');
      setTimeout(function () {
        Friends.publishProfile();
      }, 3000);
      back();
    });
  }
  function show() {
    closeDialog();
    setTimeout(ZENITH.paint, 0);
    var s = st[st.length - 1];
    if (!s) return list();
    if (s.k === 'abs') awayBanner();
    else if (s.k === 'vit') showcase();
    else if (s.k === 'vch') pickDialog(s);
    else if (s.k === 'rev') rev(s);
    else if (s.k === 'cie') airlinePage(s.a);
    else details(s);
  }
  function push(o) {
    var h = $('hg');
    if (st.length && st[st.length - 1].k === 'abs') awayBanner.y = h.scrollTop;
    if (!st.length) list.y = h.scrollTop;
    else st[st.length - 1].y = 0;
    st.push(o);
    show();
  }
  function back() {
    if ($('hg').hidden) return false;
    if (closeDialog() || leave()) return true;
    if (!st.length) {
      close();
      return true;
    }
    var s = st.pop();
    if (!st.length && s.direct) {
      close();
      if (s.k === 'vit') Friends.open();
      return true;
    }
    show();
    return true;
  }
  function close() {
    window.Plane && window.Plane.stop();
    tok++;
    st = [];
    $('hg').hidden = true;
    $('hg').innerHTML = '';
    ZENITH.paint();
    setTimeout(ZENITH.present, 250);
  }
  function open(o) {
    if (o.tab) tab = o.tab;
    $('toast').classList.remove('show');
    $('hg').hidden = false;
    ZENITH.paint();
    st = [];
    awayBanner.y = 0;
    if (o.abs) {
      ZENITH.absSeen();
      push({ k: 'rev', away: 1, direct: 1 });
    } else if (o.card) push({ k: 'rev', solo: 1, direct: 1, i: 0, L: [Game.card({ k: o.card[0], id: o.card[1] })] });
    else if (o.rev) push({ k: 'rev', direct: 1, only: o.only });
    else if (o.sat) {
      push({ esp: Col.kind(o.sat), sid: o.sat.id, nm: o.sat.name === 'ISS' ? '' : o.sat.name, direct: 1 });
    } else if (o.obj) push({ esp: o.obj.kind, sid: o.obj.id, nm: o.obj.name, direct: 1 });
    else if (o.vu) {
      var w = Col.get('v', o.vu),
        ab = Game.file().length > 0;
      if (ab) st.push({ k: 'rev', away: 1, direct: 1 });
      push({
        type: w.type,
        cie: Col.airlineCode(w),
        plane: { id: o.vu, call: w.call, reg: w.reg, track: 200 },
        photo: w.pic ? { src: w.pic, cr: w.cr || '', link: w.link || '' } : null,
        direct: ab ? 0 : 1,
      });
    } else if (o.vit) push({ k: 'vit', direct: 1 });
    else if (o.cie) push({ k: 'cie', a: o.cie, direct: 1 });
    else if (o.plane) {
      var p = o.plane,
        a = Col.airlineCode(p);
      push({
        type: p.type,
        cie: a,
        plane: { id: p.id, call: p.call, reg: p.reg, track: p.track },
        photo: o.photo,
        direct: 1,
      });
    } else list();
  }
  $('hg').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var d = b.dataset,
      s = st[st.length - 1];
    if (d.ca) {
      var ca = d.ca.split('|'),
        cz = { k: ca[0], id: ca[1], z: Game.r(ca[0], ca[1]) };
      push({ k: 'rev', solo: 1, L: [cz], i: 0 });
      return;
    }
    if (d.go === 'type') push({ type: d.v });
    else if (d.go === 'cie') push({ k: 'cie', a: d.v });
    else if (d.go === 'obj') {
      var y = d.v.split('|'),
        ob = objs().find(function (z) {
          return z.id === y[0];
        });
      push({ esp: y[1], sid: y[0], nm: ob && ob.n });
    } else if (d.go === 'ct') {
      var z = d.v.split('|');
      push(Col.has('p', z[0] + '-' + z[1]) ? { type: z[1], cie: z[0] } : { type: z[1], cie: z[0], lock: 1 });
    } else if (d.go === 'vu') {
      var v = Col.get('v', d.v);
      push({
        type: v.type,
        cie: Col.airlineCode(v),
        plane: { id: d.v, call: v.call, reg: v.reg, track: 200 },
        photo: v.pic ? { src: v.pic, cr: v.cr || '', link: v.link || '' } : null,
      });
    } else if (d.u) N.open(d.u);
    else if (d.w)
      N.open('https://' + LG + '.wikipedia.org/w/index.php?search=' + encodeURIComponent(d.w.replace(/_/g, ' ')));
    else if (d.ci) push({ k: 'cie', a: d.ci });
    else if (d.c && s) {
      s.cie = d.c;
      s.plane = null;
      s.photo = null;
      s.livree = 1;
      s.y = $('hg').scrollTop;
      details(s);
    } else if (d.l && s) {
      if (
        LUE.some(function (z) {
          return z[0] === d.l;
        })
      )
        lue = d.l;
      else lum = d.l;
      s.y = $('hg').scrollTop;
      details(s);
    } else if (d.st != null && s && s.type) {
      var G = Col.game();
      (G.st = G.st || {})[s.type] = d.st;
      Col.save();
      vibrate('0,10');
      s.y = $('hg').scrollTop;
      details(s);
    } else if (d.m && s) {
      s.mode = d.m;
      s.y = $('hg').scrollTop;
      details(s);
    }
  });
  /* Back to top as soon as the page is scrolled. */
  var HT = $('top');
  function ht() {
    var h = $('hg');
    HT.hidden = h.hidden || h.scrollTop < 700 || !!$('fs') || / fi| rv/.test(' ' + h.className);
  }
  /* Dark picture under the clock and battery: they turn white, then get their colour back when scrolling down. */
  var FO = false;
  function isDark() {
    var h = $('hg'),
      v = $('hv');
    return !h.hidden && !!v && !!v.dataset.isDark && h.scrollTop < v.offsetHeight - 40;
  }
  $('hg').addEventListener(
    'scroll',
    function () {
      var f = isDark();
      if (f !== FO) {
        FO = f;
        ZENITH.paint();
      }
    },
    { passive: true },
  );
  $('hg').addEventListener('scroll', ht, { passive: true });
  new MutationObserver(ht).observe($('hg'), { attributes: true, childList: true });
  HT.onclick = function () {
    var h = $('hg');
    h.scrollTo({
      top: 0,
      behavior: h.scrollTop < 9000 && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto',
    });
  };
  return {
    thumbnailFor: thumbnailFor,
    isDark: isDark,
    cardFamily: cardFamily,
    vit: function () {
      return !!st[0] && st[0].k === 'vit';
    },
    empty: EMPTY_GRID,
    SIL: SIL,
    cardPicture: cardPicture,
    shortTitle: shortTitle,
    pimg: pimg,
    silhouetteOf: silhouetteOf,
    showcasePage: showcasePage,
    ownWindow: ownWindow,
    last: last,
    refresh: function () {
      var s = st[st.length - 1];
      if (!$('hg').hidden && s && s.k === 'abs') {
        awayBanner.y = $('hg').scrollTop;
        awayBanner();
      } else if (
        !$('hg').hidden &&
        !st.length &&
        !$('hg').classList.contains('rv') &&
        document.activeElement !== $('hq')
      ) {
        var y0 = $('hg').scrollTop;
        list();
        $('hg').scrollTop = y0;
      }
    },
    open: open,
    back: back,
    close: close,
    types: CANON,
    all: ALL,
    airlines: ACI,
    objs: objs,
    nameOf: name,
    cies: airlines,
    typesOf: typesOf,
    ESP: ESP,
  };
})();
