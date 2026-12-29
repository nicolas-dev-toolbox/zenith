(function () {
  var $ = function (i) {
      return document.getElementById(i);
    },
    cv = $('cv'),
    x = cv.getContext('2d'),
    N = window.N;
  function esc(s) {
    return clean(String(s == null ? '' : s)).replace(/[&<>"']/g, function (c) {
      return '&#' + c.charCodeAt(0) + ';';
    });
  }
  function fr(n, d) {
    return Number(n).toLocaleString(LOC, { maximumFractionDigits: d || 0 });
  }
  var tt;
  window.__toast = toast;
  function toast(s, f) {
    if (!$('hg').hidden && / rv/.test($('hg').className)) return;
    var t = $('toast');
    t.onclick = function () {
      t.classList.remove('show');
      if (f && $('hg').hidden && $('set').hidden) f();
    };
    t.textContent = s;
    t.classList.add('show');
    clearTimeout(tt);
    tt = setTimeout(
      function () {
        t.classList.remove('show');
      },
      s.length > 70 ? 5200 : 3200,
    );
  }
  /* ── pont natif ── */
  var cbs = {},
    callId = 0;
  window.__cb = function (i, c, t) {
    var f = cbs[i];
    delete cbs[i];
    if (c > 0) lastNet = Date.now();
    if (f) f(c, t);
  };
  var lastNet = 0;
  function get(url) {
    return new Promise(function (ok, ko) {
      var i = ++callId;
      cbs[i] = function (c, t) {
        c === 200 ? ok(t) : ko(c);
      };
      N.get(i, url);
    });
  }
  function getJ(u) {
    return get(u).then(function (t) {
      return /[\u00c2-\u00c5]|&[a-z#]|\\u00c[2-5]/.test(t)
        ? JSON.parse(t, function (k, v) {
            return clean(v);
          })
        : JSON.parse(t);
    });
  }
  var cfg = {
    radius: 25,
    gap: 0,
    onlyNew: false,
    collect: false,
    alerts: false,
    issAlerts: false,
    quiet: true,
    azOff: 0,
    elOff: 0,
    theme: 'ciel',
    img: '3d',
    lang: '',
    majAuto: true,
    majNotif: true,
  };
  try {
    Object.assign(cfg, JSON.parse(N.getCfg() || '{}'));
  } catch (e) {}
  /* Fixed 25 km circle, not adjustable. Same value in the background watch. */
  cfg.radius = window.__rayon || 25;
  /* Before 4.3 an accidental swipe could shift the viewfinder: start again from zero, once. */
  Notif.get(cfg);
  Notif.sync(cfg);
  cfg.elOff = 0;
  if (!cfg.vis43) {
    cfg.vis43 = 1;
    cfg.azOff = 0;
  }
  /* Everything flying inside the circle counts, even low (aircraft on approach). Same rule in the background watch. */
  function reach() {
    return cfg.radius;
  }
  function save(restart) {
    N.setCfg(JSON.stringify(cfg), !!restart);
  }
  /* A rejected picture must not come back from the cache either. */
  function photoGet(k, ms) {
    var c = cacheGet(k, ms);
    return c && c.src && Refus.non(c.src) ? null : c;
  }
  function isGood(o) {
    if (Refus.non(o.src)) throw 0;
    return o;
  }
  function cacheGet(k, ms) {
    try {
      var o = JSON.parse(localStorage.getItem(k));
      return o && Date.now() - o.t < ms ? o.v : null;
    } catch (e) {
      return null;
    }
  }
  function cachePut(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify({ t: Date.now(), v: v }));
    } catch (e) {
      if (/quota/i.test(e.name)) {
        Object.keys(localStorage).forEach(function (q) {
          if (/^(c3|c4|cm|w3|ac|acx|md):/.test(q)) localStorage.removeItem(q);
        });
        try {
          localStorage.setItem(k, JSON.stringify({ t: Date.now(), v: v }));
        } catch (f) {}
      }
    }
  }
  /* State */
  var view = 'map',
    big = true,
    planes = {},
    sats = [],
    visibleOnes = [],
    sel = null,
    manual = false,
    active = true,
    me = null,
    locErr = '',
    demo = false,
    netErr = 0,
    lastOk = 0,
    W = 1,
    H = 1,
    rot = null,
    accuracy = 3,
    camOn = false,
    camErr = '',
    focal = 0,
    passes = [],
    locked = false,
    satState = '';
  function home() {
    return me;
  }
  function obs() {
    return me;
  }
  function nowPos(p) {
    var dt = Math.min(p.sonde ? 330 : crowded() ? 120 : 45, (Date.now() - p.t) / 1000),
      q = Sky.move(p.lat, p.lon, p.gs, p.track, dt);
    var c = p.fix ? Math.exp(-(Date.now() - p.fix[2]) / 900) : 0;
    return {
      lat: q[0] + (c > 0.01 ? p.fix[0] * c : 0),
      lon: q[1] + (c > 0.01 ? p.fix[1] * c : 0),
      alt: p.alt + p.vs * dt,
    };
  }
  /* ── avions ── */
  /* Speed (knots) and heading worked out from successive positions when the service does not give them. */
  function measurePass(p) {
    var T = p.tr,
      b = T[T.length - 1],
      i = T.length - 2;
    while (i > 0 && b[3] - T[i][3] < 12e3) i--;
    var a = T[i];
    if (!a || b[3] - a[3] < 5e3 || b[3] - a[3] > 18e4) return null;
    var n = (b[0] - a[0]) * 110.57,
      e = (b[1] - a[1]) * 111.32 * Math.cos(b[0] / 57.2958),
      v = ((Math.hypot(n, e) / (b[3] - a[3])) * 36e5) / 1.852;
    return v > 900 ? null : { v: v, c: Sky.norm(Math.atan2(e, n) * 57.2958) };
  }
  /* Empty record: the service sometimes sends zeros for what it does not know. */
  function withoutSpeed(a) {
    return !a.gs && !(a.track != null ? a.track : a.true_heading);
  }
  /* A reading where half of the flying aircraft have neither speed nor type: another source takes over at once. */
  function thin(L) {
    var V = L.filter(function (a) {
      return a.lat != null && a.alt_baro !== 'ground';
    });
    return (
      V.length > 1 &&
      V.filter(function (a) {
        return withoutSpeed(a) || (!a.t && !a.os);
      }).length *
        2 >
        V.length
    );
  }
  /* Completes the records of A with those of B, aircraft by aircraft; the position of A is kept. */
  function merge(A, B) {
    var M = {};
    B.forEach(function (b) {
      M[b.hex] = b;
    });
    A.forEach(function (a) {
      var b = M[a.hex];
      if (!b) return;
      ['t', 'flight', 'r', 'desc'].forEach(function (k) {
        if (!String(a[k] || '').trim() && b[k]) a[k] = b[k];
      });
      if (withoutSpeed(a) && !withoutSpeed(b)) {
        a.gs = b.gs;
        a.track = b.track;
      }
    });
    return A;
  }
  /* Type and registration from the aircraft address: adsbdb, kept for 60 days. */
  var IDF = {};
  function identify(hex) {
    if (!/^[0-9a-f]{6}$/.test(hex)) return Promise.reject();
    var c = cacheGet('ac:' + hex, 60 * 864e5);
    if (c) return Promise.resolve(c);
    var o = IDF[hex];
    if (o && (o.p || Date.now() - o.t < 3e5)) return o.p || Promise.reject();
    o = IDF[hex] = { t: Date.now() };
    return (o.p = getJ('https://api.adsbdb.com/v0/aircraft/' + hex)
      .then(function (j) {
        if (!j.response.aircraft.icao_type) throw 404;
        return j;
      })
      .catch(function (e) {
        return getJ('https://hexdb.io/api/v2/aircraft/' + hex).then(
          function (h) {
            if (!h.icao_type_code) throw e;
            return {
              response: {
                aircraft: {
                  icao_type: h.icao_type_code,
                  registration: h.registration,
                  registered_owner_operator_flag_code: h.operator_flag_code,
                },
              },
            };
          },
          function () {
            throw e;
          },
        );
      })
      .then(function (j) {
        var a = j.response.aircraft,
          t = (a.icao_type || '').toUpperCase();
        if (!GLO[t] && !TYPES[t]) throw 0;
        var r = { t: t, r: a.registration || '', o: a.registered_owner_operator_flag_code || '' };
        o.p = null;
        cachePut('ac:' + hex, r);
        return r;
      })
      .catch(function (e) {
        o.p = null;
        if (e === 404) cachePut('acx:' + hex, 1);
        throw e;
      }));
  }
  /* Exact model of an aircraft known only by its family (microlight, glider…), when a database has it. */
  function model(hex) {
    if (!/^[0-9a-f]{6}$/.test(hex)) return Promise.reject();
    var k = 'md:' + hex,
      c = cacheGet(k, 30 * 864e5);
    if (c) return Promise.resolve(c);
    return getJ('https://api.adsbdb.com/v0/aircraft/' + hex).then(function (j) {
      var a = j.response.aircraft,
        n = String(a.type || '').trim();
      if (!n || GLO[n.toUpperCase()] || /ultra ?light|microlight|glider|balloon|unknown/i.test(n)) throw 0;
      var m = String(a.manufacturer || '').trim();
      n = m && n.toLowerCase().indexOf(m.toLowerCase()) < 0 ? m + ' ' + n : n;
      cachePut(k, n);
      return n;
    });
  }
  function complete(p) {
    if (p.type) return;
    identify(p.id)
      .then(function (r) {
        p.type = p.type || (r.t !== p.wrong ? r.t : '');
        p.reg = p.reg || r.r;
        p.op = AIRLINES[r.o] ? r.o : '';
        render();
      })
      .catch(function () {});
  }
  /* Passes counted without a type: identified afterwards, and the missing card is added. */
  function repair() {
    var got = 0,
      V = Col.all('v'),
      L = Object.keys(V)
        .filter(function (k) {
          return !V[k].type && /^[0-9a-f]{6}$/.test(k) && !cacheGet('acx:' + k, 2 * 864e5);
        })
        .sort(function (a, b) {
          return V[b].l - V[a].l;
        })
        .slice(0, 60);
    (function go() {
      var k = L.shift();
      if (!k) {
        if (got) tellNews();
        return;
      }
      identify(k)
        .then(function (r) {
          if (Col.type(k, r.t, r.r)) got = 1;
        })
        .catch(function () {})
        .then(function () {
          setTimeout(go, 400);
        });
    })();
  }
  function ingest(list) {
    var now = Date.now(),
      h = home();
    list.forEach(function (a) {
      if (a.lat == null || a.lon == null || a.alt_baro === 'ground' || /^(GND|TWR|SERV|EMER)$/.test(a.t))
        return; /* Airport vehicles and beacons. */
      var ft = a.alt_geom != null ? a.alt_geom : a.alt_baro;
      if (typeof ft !== 'number') return;
      var p = planes[a.hex] || (planes[a.hex] = { id: a.hex, tr: [] });
      var was = p.live ? nowPos(p) : null;
      p.fix = null;
      p.live = 1;
      p.lat = a.lat;
      p.lon = a.lon;
      p.alt = ft * 0.3048;
      p.vs = ((a.baro_rate != null ? a.baro_rate : a.geom_rate || 0) * 0.3048) / 60;
      p.t = now - 1000 * Math.min(60, a.seen_pos || 0);
      /* An incomplete record never erases what was already known. */ p.reg = a.r || p.reg || '';
      p.call = realFlight((a.flight || '').trim(), p.reg) || p.call || '';
      p.type = a.t || p.type || '';
      p.desc = a.desc || p.desc || '';
      p.seen = now;
      var l = p.tr[p.tr.length - 1];
      if (!l || l[0] !== p.lat || l[1] !== p.lon) {
        p.tr.push([p.lat, p.lon, p.alt, p.t]);
        if (p.tr.length > 400) p.tr.shift();
      }
      if (withoutSpeed(a)) a.gs = a.track = a.true_heading = null;
      var cap = a.track != null ? a.track : a.true_heading,
        z = a.gs && cap != null ? null : measurePass(p),
        v = a.gs || (z ? z.v : a.gs != null && cap != null ? 0 : null);
      if (cap == null && z && z.v > 25) cap = z.c;
      if (v != null && cap != null) {
        p.gs = v;
        p.track = cap;
        p.sur = 1;
      } else if (!p.sur) {
        p.gs = 0;
        p.track = 0;
      }
      p.blur = !p.sur;
      if (p.type && !typePossible(p.type, p.gs, p.alt)) p.wrong = p.type;
      if (p.type && p.wrong === p.type) {
        p.type = '';
        p.desc = '';
      }
      if (was) {
        var is = nowPos(p);
        if (Sky.km(was.lat, was.lon, is.lat, is.lon) < 4) p.fix = [was.lat - is.lat, was.lon - is.lon, now];
      }
    });
    Object.keys(planes).forEach(function (k) {
      if (now - planes[k].seen > (planes[k].sonde ? 36e4 : crowded() ? 15e4 : 7e4)) delete planes[k];
    });
  }
  /* One reading at a time; after a failure the attempts are spaced out and go through the other source, so as not to be refused. */
  /* Aircraft services, by order of preference (same list in the background watch). No key, except FlyItalyADSB (free key, in the settings). Budgets and pauses are handled natively; code -1 = request held back, nothing was sent.
     Removed: airplanes.live (closed to the public since August 2026) and ADSB One (refuses everybody with a 403, checked on 2026-12-29). */
  function dialog(q, km, f) {
    var a = km / 111,
      o = a / Math.cos(q[0] / 57.2958);
    return f((+q[0] - a).toFixed(2), (+q[1] - o).toFixed(2), (+q[0] + a).toFixed(2), (+q[1] + o).toFixed(2));
  }
  function urlOgn(q) {
    return dialog(q, 45, function (a, b, c, d) {
      return 'https://live.glidernet.org/lxml.php?a=0&c=' + a + '&e=' + b + '&b=' + c + '&d=' + d;
    });
  }
  var RADAR = [
      function (q) {
        return 'https://opendata.adsb.fi/api/v3/lat/' + q[0] + '/lon/' + q[1] + '/dist/60';
      },
      function (q) {
        return 'https://api.flyitalyadsb.com/v2/lat/' + q[0] + '/lon/' + q[1] + '/dist/111';
      },
      function (q) {
        return 'https://api.adsb.lol/v2/point/' + q[0] + '/' + q[1] + '/60';
      },
      function (q) {
        return dialog(q, 111, function (a, b, c, d) {
          return (
            'https://opensky-network.org/api/states/all?lamin=' + a + '&lomin=' + b + '&lamax=' + c + '&lomax=' + d
          );
        });
      },
      function (q) {
        return 'https://avioadsb.org/v1/point/' + q[0] + '/' + q[1] + '/60';
      },
    ],
    SRV = [
      ['opendata.adsb.fi', 'adsb.fi'],
      ['api.flyitalyadsb.com', 'FlyItalyADSB'],
      ['api.adsb.lol', 'adsb.lol'],
      ['opensky-network.org', 'OpenSky'],
      ['avioadsb.org', 'AvioADSB'],
      ['live.glidernet.org', 'Open Glider Network'],
      ['api.v2.sondehub.org', 'SondeHub, ballons-sondes'],
    ],
    iRad = 0,
    srcAt = 0,
    thinAt = 0,
    running = 0,
    notBefore = 0,
    turnAround = 0,
    ognAt = 0,
    polAt = 0;
  try {
    var s0 = JSON.parse(localStorage.getItem('src2')) || [0, 0];
    iRad = RADAR[s0[0]] ? s0[0] : 0;
    srcAt = s0[1];
  } catch (e) {}
  function crowded() {
    return iRad > 1 && iRad < 5;
  }
  /* Delay before the next reading (ms): aircraft move by themselves on screen in between, so ask only when it brings something. */
  function rate() {
    if (!lastOk || demo) return 0;
    var h = home(),
      m = crowded() ? 2e4 : 1e4,
      L = sorted();
    if (L.length || (sel && planes[sel])) return m;
    var s = soon();
    return s != null ? Math.max(m, Math.min(3e4, s * 500)) : 3e4;
  }
  /* Aircraft list of a response, in the common format. */
  function parse(j) {
    if ('states' in j) return opensky(j.states, Date.now() / 1e3);
    var L = j.ac || j.aircraft;
    if (!Array.isArray(L)) throw 0;
    return L;
  }
  /* OpenSky: arrays in metric units, without the aircraft model (found later from the aircraft address). */
  function opensky(S, now) {
    return (S || [])
      .filter(function (s) {
        return s[6] != null && s[5] != null && (s[8] || s[7] != null || s[13] != null);
      })
      .map(function (s) {
        var a = {
          hex: s[0],
          flight: s[1] || '',
          lat: s[6],
          lon: s[5],
          os: 1,
          seen_pos: s[3] ? Math.max(0, now - s[3]) : 60,
          alt_baro: s[8] ? 'ground' : (s[7] != null ? s[7] : s[13]) / 0.3048,
        };
        if (s[13] != null) a.alt_geom = s[13] / 0.3048;
        if (s[9] != null) a.gs = s[9] * 1.943844;
        if (s[10] != null) a.track = s[10];
        if (s[11] != null) a.baro_rate = s[11] * 196.85;
        return a;
      });
  }
  /* Open Glider Network: gliders, balloons and small aircraft missing from the other services (daytime only). Same rule in the background watch. */
  function ogn(x) {
    var L = [],
      m,
      r = /<m a="([^"]*)"/g;
    while ((m = r.exec(x))) {
      var f = m[1].split(','),
        g = +f[10],
        v = +f[8],
        id = (f[12] || '').toLowerCase(),
        hx = /^[0-9a-f]{6}$/.test(id),
        ball = g === 11 || g === 12;
      if (
        f.length < 14 ||
        !(g === 1 || ball || ([2, 3, 5, 8, 9].indexOf(g) >= 0 && hx && /^[A-Z0-9]{1,2}-[A-Z0-9]{3,5}$/.test(f[3]))) ||
        (!ball && !(v >= 30)) ||
        !(+f[6] <= 60) ||
        isNaN(+f[4])
      )
        continue;
      L.push({
        hex: hx ? id : 'ogn' + f[13],
        lat: +f[0],
        lon: +f[1],
        t: g === 1 ? 'GLID' : g === 11 ? 'BALL' : g === 12 ? 'SHIP' : '',
        r: f[3].indexOf('-') > 0 ? f[3] : '',
        alt_geom: f[4] / 0.3048,
        track: +f[7],
        gs: v / 1.852,
        baro_rate: f[9] * 196.85,
        seen_pos: +f[6],
        os: 1,
      });
    }
    return L;
  }
  /* Aircraft without model or registration: often a leisure pilot tracked by an app (SafeSky) that keeps it anonymous. Open Glider Network at least says what it is; matched by position, altitude, speed and heading. Never worth a card. */
  var KIND_OF = {
    2: 'Avion remorqueur',
    3: 'Hélicoptère léger',
    5: 'Avion de parachutistes',
    6: 'Deltaplane',
    7: 'Parapente',
    8: 'Petit avion à hélice',
  };
  function anonymous(x) {
    var U = Object.values(planes).filter(function (p) {
      return p.live && !p.type && !p.reg && !p.blur;
    });
    if (!U.length) return;
    (x.match(/<m a="[^"]*"/g) || []).forEach(function (m) {
      var f = m.slice(6, -1).split(','),
        n = KIND_OF[+f[10]],
        v = +f[8] / 1.852,
        g = +f[6];
      if (!n || f.length < 14 || !(g <= 180)) return;
      var z = Sky.move(+f[0], +f[1], v, +f[7], g);
      var p = U.find(function (p) {
        var q = nowPos(p);
        return (
          Sky.km(z[0], z[1], q.lat, q.lon) < 4 &&
          Math.abs(+f[4] - p.alt) < 200 &&
          Math.abs(v - p.gs) < 20 &&
          Math.abs(((p.track - +f[7] + 540) % 360) - 180) < 40
        );
      });
      if (p) p.sortKey = n;
    });
  }
  function planeurs(q) {
    var h = new Date().getHours();
    if (h < 8 || h > 20 || Date.now() - ognAt < 28e3) return;
    ognAt = Date.now();
    get(urlOgn(q))
      .then(function (t) {
        if (!demo) anonymous(t);
        var L = ogn(t).filter(function (a) {
          var p = planes[a.hex];
          return !p || p.ogn;
        });
        if (!L.length || demo) return;
        ingest(L);
        L.forEach(function (a) {
          if (planes[a.hex]) planes[a.hex].ogn = 1;
        });
        collect();
        pick();
        render();
      })
      .catch(function () {});
  }
  /* SondeHub: weather balloons and amateur balloons. The service asks not to be polled: every 30 min, or 5 min when a balloon is within 150 km. A probe on the ground is ignored. Same rule in the background watch. */
  var TSO = [
      [/RS41/, 'RS41'],
      [/M10/, 'MM10'],
      [/M20/, 'MM20'],
      [/DFM/, 'GDFM'],
      [/IMET/, 'IMET'],
    ],
    soundAt = 0;
  try {
    soundAt = +localStorage.getItem('sonT') + 3e5 || 0;
  } catch (e) {}
  function urlSondes(q, amateur) {
    return (
      'https://api.v2.sondehub.org/' +
      (amateur ? 'amateur' : 'sondes') +
      '?lat=' +
      q[0] +
      '&lon=' +
      q[1] +
      '&distance=150000&last=900'
    );
  }
  function balloonsondes(j, now, amateur) {
    return Object.keys(j || {})
      .map(function (k) {
        var v = j[k];
        if (v && v.lat == null) {
          var z = Object.keys(v).sort();
          v = v[z[z.length - 1]];
        }
        if (!v || v.lat == null || v.lon == null || v.alt == null) return null;
        var g = (now - Date.parse(v.datetime)) / 1e3,
          vv = +v.vel_v || 0,
          vh = +v.vel_h || 0,
          h = +v.heading || 0;
        if (!(g > -120 && g < 900)) return null;
        g = Math.max(0, g);
        var alt = v.alt + vv * g;
        if (alt < 300 || (Math.abs(vv) < 1 && v.alt < 2500)) return null;
        var ty = amateur
            ? 'HAMB'
            : (TSO.find(function (t) {
                return t[0].test(String(v.type).toUpperCase());
              }) || [0, 'SOND'])[1],
          p = Sky.move(v.lat, v.lon, vh * 1.943844, h, g);
        return {
          hex: 'so-' + k,
          lat: p[0],
          lon: p[1],
          t: ty,
          r: k,
          alt_geom: alt / 0.3048,
          gs: vh * 1.943844,
          track: h,
          baro_rate: vv * 196.85,
          seen_pos: 0,
          os: 1,
        };
      })
      .filter(Boolean);
  }
  function balloons(q) {
    var n = Date.now();
    if (n < soundAt) return;
    soundAt = n + 18e5;
    try {
      localStorage.setItem('sonT', n);
    } catch (e) {}
    [0, 1].forEach(function (amateur) {
      setTimeout(function () {
        getJ(urlSondes(q, amateur))
          .then(function (j) {
            if (demo) return;
            var L = balloonsondes(j, Date.now(), amateur);
            if (!L.length) return;
            soundAt = Math.min(soundAt, n + 3e5);
            ingest(L);
            L.forEach(function (a) {
              if (planes[a.hex]) planes[a.hex].sonde = 1;
            });
            collect();
            pick();
            render();
          })
          .catch(function () {});
      }, amateur * 1800);
    });
  }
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
  function airborne(L) {
    return L.filter(function (a) {
      return a.lat != null && a.alt_baro !== 'ground';
    }).length;
  }
  var ETAT = { n: 0, rep: 0 },
    ctrlAt = Date.now() - 24e4,
    emptyAt = 0;
  function readSky(q) {
    return new Promise(function (ok, ko) {
      if (iRad && Date.now() - srcAt > 9e5) iRad = 0;
      var n = RADAR.length,
        i0 = iRad,
        k = 0,
        att = 0,
        finished = false,
        better = null,
        isGood = null,
        blanks = 0,
        rep = 0,
        err,
        whole = Date.now() - thinAt > 6e4,
        ctrl = Date.now() - ctrlAt > 3e5,
        dec = ctrl ? turnAround++ % (n - 1) : 0,
        T;
      function keep(i) {
        if (i === iRad) return;
        iRad = i;
        srcAt = Date.now();
        try {
          localStorage.setItem('src2', JSON.stringify([i, srcAt]));
        } catch (e) {}
      }
      function finish() {
        if (finished) return;
        finished = true;
        clearTimeout(T);
        clearTimeout(limit);
        if (isGood) {
          keep(isGood.i);
          thinAt = 0;
          ETAT = { n: isGood.n, rep: rep };
          return ok(isGood.L);
        }
        if (better) {
          thinAt = Date.now();
          ETAT = { n: airborne(better), rep: rep };
          return ok(better);
        }
        if (blanks) {
          if (blanks > 1) {
            emptyAt = Date.now();
            ETAT = { n: 0, rep: blanks };
          } else if (Date.now() - emptyAt > 3e5 || !ETAT.rep || ETAT.n) ETAT = { n: 0, rep: blanks };
          return ok([]);
        }
        ko(err);
      }
      var limit = setTimeout(finish, 13e3);
      function va() {
        clearTimeout(T);
        if (finished) return;
        if (k >= n) {
          if (!att) finish();
          return;
        }
        var i = k ? (i0 + 1 + ((k - 1 + dec) % (n - 1))) % n : i0;
        k++;
        att++;
        T = setTimeout(va, 2500);
        getJ(RADAR[i](q))
          .then(function (j) {
            if (finished) return;
            var L = parse(j),
              v;
            att--;
            rep++;
            v = airborne(L);
            if (!v) {
              blanks++;
              return isGood || blanks > 2 || Date.now() - emptyAt < 18e4 ? finish() : va();
            }
            if (thin(L)) {
              better = better ? merge(better, L) : L;
              return isGood || !whole ? finish() : va();
            }
            if (!isGood) {
              isGood = { L: L, n: v, i: i };
              if (!ctrl || rep > 1) return finish();
              ctrlAt = Date.now();
              return va();
            }
            if (v > isGood.n * 1.3 + 2) isGood = { L: union(L, isGood.L), n: v, i: i };
            else isGood.L = union(isGood.L, L);
            finish();
          })
          .catch(function (e) {
            att--;
            if (err == null || e !== -1) err = e;
            if (finished) return;
            if (better && !whole) finish();
            else va();
          });
      }
      va();
    });
  }
  /* No service sees everything: while the app is open, a second one, in turn among those with a large budget, is read every 20 s. */
  var DUO = [0, 1],
    pairAt = 0,
    pairIndex = 0,
    pairOff = {};
  function supplement(q) {
    var n = Date.now();
    if (n - pairAt < 2e4) return;
    var L = DUO.filter(function (i) {
      return i !== iRad && !(pairOff[i] > n);
    });
    if (!L.length) return;
    pairAt = n;
    var i = L[pairIndex++ % L.length];
    getJ(RADAR[i](q))
      .then(function (j) {
        if (demo || !active) return;
        var A = parse(j),
          t = Date.now();
        if (thin(A)) return;
        A = A.filter(function (a) {
          var p = planes[a.hex],
            s = a.seen_pos || 0;
          return a.lat != null && s <= 45 && (!p || t - 1000 * s > p.t + 5e3);
        });
        if (!A.length) return;
        ingest(A);
        collect();
        pick();
        render();
      })
      .catch(function () {
        pairOff[i] = Date.now() + 12e4;
      });
  }
  function poll(force) {
    var h = home(),
      now = Date.now();
    if (!h || !active) return;
    if (demo) {
      demoTick();
      return;
    }
    if ((running && now - running < 15e3) || (!force && (now < notBefore || now - polAt < rate()))) return;
    running = polAt = now;
    var q = [h.lat.toFixed(2), h.lon.toFixed(2)];
    readSky(q).then(
      function (ac) {
        running = 0;
        netErr = 0;
        notBefore = 0;
        lastOk = Date.now();
        if (demo) return;
        planeurs(q);
        balloons(q);
        supplement(q);
        try {
          ingest(ac);
          collect();
        } catch (e) {
          console.error('releve', e && e.message);
        }
        pick();
        render();
      },
      function () {
        running = 0;
        netErr++;
        notBefore = Date.now() + Math.min(30, 6 * netErr) * 1e3;
        /* Is the internet working? Ask another service. */ if (Date.now() - lastNet > 1e4)
          get('https://api.open-meteo.com/v1/forecast?latitude=0&longitude=0&current=cloud_cover')
            .catch(function () {})
            .then(render);
        render();
      },
    );
  }
  /* '' while the last reading is less than 90 s old; otherwise what is really missing: the internet, or only the service that tracks aircraft. */
  function outage() {
    if (!netErr || (lastOk && Date.now() - lastOk < 9e4) || (!lastOk && netErr < 2)) return '';
    return Date.now() - lastNet < 45e3 ? 'service' : 'internet';
  }
  function all() {
    var h = home();
    return h
      ? Object.values(planes)
          .map(function (p) {
            var q = nowPos(p);
            p.lk = Sky.look(h, q.lat, q.lon, q.alt);
            return p;
          })
          .sort(function (a, b) {
            return a.lk.d - b.lk.d;
          })
      : [];
  }
  function sorted() {
    return all().filter(inside);
  }
  /* Aircraft visible to the eye but outside the circle (more than 8° above the horizon, up to 50 km): shown discreetly on the map and in the viewfinder, never counted. */
  /* No nearby aircraft is hidden on the map: outside the circle, it is drawn discreetly with its distance. */
  function nearest() {
    return all()
      .filter(function (p) {
        return !inside(p) && p.lk.d < 50 && (p.lk.d <= 35 || p.lk.el > 8) && (p.gs > 30 || p.blur);
      })
      .sort(function (x, y) {
        return x.lk.d - y.lk.d;
      })
      .slice(0, 14);
  }
  function around() {
    return all()
      .filter(function (p) {
        return !inside(p) && p.lk.el > 8 && p.lk.d < 50 && (p.gs > 30 || p.blur);
      })
      .slice(0, 10);
  }
  function find(id) {
    return (
      (id &&
        (id.indexOf('sat:') === 0
          ? sats.find(function (s) {
              return s.id === id;
            })
          : planes[id])) ||
      null
    );
  }
  /* A single list: the ISS and stations when they pass, then aircraft, then other visible satellites. */
  function items() {
    return visibleOnes.concat(sorted().slice(0, 14));
  }
  function live(id) {
    return (
      (id &&
        (id.indexOf('sat:') === 0
          ? visibleOnes.find(function (v) {
              return v.id === id;
            })
          : sorted().find(function (p) {
              return p.id === id;
            }))) ||
      null
    );
  }
  function pick() {
    if (manual && live(sel)) return;
    manual = false;
    if (mode === 'route') {
      mode = 'circle';
      goal = null;
    }
    var s = sorted()[0] || visibleOnes[0];
    loin = true;
    sel = s ? s.id : null;
  }
  /* Details: route and photo */
  var meta = {};
  /* A small aircraft often sends its registration as its flight number: OMM218 is OM-M218, not flight 218 of an airline called OMM. */
  function realFlight(c, r) {
    return /^[A-Z]{3}\d/.test(c) && r && r.indexOf('-') > 0 && r.replace(/-/g, '') === c ? r : c;
  }
  function route0(j) {
    var f = j && j.response && j.response.flightroute;
    if (!f) return null;
    function ap(a) {
      return { c: a.iata_code, n: city(a.municipality || a.name, a.iata_code), lat: a.latitude, lon: a.longitude };
    }
    return {
      legs: [{ o: ap(f.origin), d: ap(f.destination) }].concat(
        f.midpoint
          ? [
              { o: ap(f.origin), d: ap(f.midpoint) },
              { o: ap(f.midpoint), d: ap(f.destination) },
            ]
          : [],
      ),
      air: f.airline && f.airline.name,
      iata: f.callsign_iata,
    };
  }
  function route1(j) {
    var L = ((j && j._airports) || [])
        .filter(function (a) {
          return a && a.lat != null;
        })
        .map(function (a) {
          return { c: a.iata || a.icao, n: city(a.location || a.name, a.iata), lat: +a.lat, lon: +a.lon };
        }),
      o = [];
    for (var i = 1; i < L.length; i++) o.push({ o: L[i - 1], d: L[i] });
    return o.length ? { legs: o } : null;
  }
  /* Two free databases, often wrong: keep only what fits the observed flight. */
  function lookup(p, m) {
    var k = 'c4:' + p.call,
      c = cacheGet(k, 6 * 36e5);
    if (c) {
      m.cands = c.cands;
      m.iata = c.iata;
      m.air = c.air;
      m.done = 2;
      return;
    }
    function end(ok) {
      m.done++;
      if (m.done === 2) {
        if (m.ok) cachePut(k, { cands: m.cands, iata: m.iata, air: m.air });
        render();
      }
    }
    function src(u, f, n) {
      getJ(u)
        .then(function (j) {
          var r = f(j);
          m.ok = 1;
          if (r) {
            if (r.air) m.air = r.air;
            if (r.iata) m.iata = r.iata;
            r.legs.forEach(function (l) {
              l.src = n;
              m.cands.push(l);
            });
          }
          end();
        })
        .catch(function (e) {
          if (e === 404) m.ok = 1;
          end();
        });
    }
    src('https://api.adsbdb.com/v0/callsign/' + encodeURIComponent(p.call), route0, 'adsbdb');
    src(
      'https://vrs-standing-data.adsb.lol/routes/' + p.call.slice(0, 2) + '/' + encodeURIComponent(p.call) + '.json',
      route1,
      'vrs',
    );
  }
  /* Route really flown since take-off: public history of the day at adsb.lol, asked only for the selected aircraft, at most once every 3 min. */
  function flightOf(j, now) {
    var T = (j && j.trace) || [],
      t0 = ((j && j.timestamp) || 0) * 1e3,
      L = [],
      av = 0;
    T.forEach(function (q) {
      var t = t0 + q[0] * 1e3;
      if (q[1] == null || q[2] == null || t > now) return;
      if (q[6] & 2 || q[3] === 'ground' || (av && t - av > 27e5)) L = [];
      av = t;
      if (q[3] === 'ground') L = [[q[1], q[2], 0, t]];
      else L.push([q[1], q[2], 0, t]);
    });
    var stepSize = Math.ceil(L.length / 300);
    return L.filter(function (q, i) {
      return i % stepSize === 0 || i === L.length - 1;
    });
  }
  var flightRefused = 0;
  function flight0(p, m) {
    var now = Date.now();
    if (demo || (m.volT && now - m.volT < 18e4) || flightRefused > 3 || !/^[0-9a-f]{6}$/.test(p.id)) return;
    m.volT = now;
    getJ('https://adsb.lol/data/traces/' + p.id.slice(-2) + '/trace_full_' + p.id + '.json')
      .then(function (j) {
        flightRefused = 0;
        var L = flightOf(j, Date.now()),
          z = L[L.length - 1];
        if (L.length > 1 && Date.now() - z[3] < 27e5) m.vol = L;
      })
      .catch(function (e) {
        if (e !== 404) flightRefused++;
      });
  }
  /* Full itinerary: [observed positions (pieces), assumed part before, assumed part after]. */
  function itinerary(s, q) {
    var m = meta[s.id] || {},
      r = m.route,
      tr = s.tr,
      t0 = tr[0] ? tr[0][3] : Date.now(),
      V = (m.vol || []).filter(function (k) {
        return k[3] < t0 - 2e3;
      }),
      K = V.concat(tr).concat([[q.lat, q.lon, 0, Date.now()]]),
      flown = [[K[0]]],
      av = [],
      ap = [];
    for (var i = 1; i < K.length; i++) {
      var a = K[i - 1],
        b = K[i];
      if (b[3] - a[3] > 4e5 && Sky.km(a[0], a[1], b[0], b[1]) > 60) {
        av.push(Sky.linkTo(a[0], a[1], b[0], b[1], null, null, 20));
        flown.push([b]);
      } else flown[flown.length - 1].push(b);
    }
    if (r) {
      var k0 = K[0],
        k1 = K.find(function (z) {
          return Sky.km(k0[0], k0[1], z[0], z[1]) > 2;
        }),
        c0 = k1 ? Sky.bearing(k0[0], k0[1], k1[0], k1[1]) : s.blur ? null : s.track;
      if (Sky.km(r.o.lat, r.o.lon, k0[0], k0[1]) > 4) av.push(Sky.linkTo(r.o.lat, r.o.lon, k0[0], k0[1], null, c0, 60));
      if (Sky.km(r.d.lat, r.d.lon, q.lat, q.lon) > 2)
        ap = Sky.linkTo(q.lat, q.lon, r.d.lat, r.d.lon, s.blur ? null : s.track, null, 60);
    } else if (s.gs > 5 && !s.blur) ap = [[q.lat, q.lon], Sky.move(q.lat, q.lon, s.gs, s.track, 90)];
    return { flown: flown, av: av, ap: ap };
  }
  /* undefined = in progress, null = unknown or inconsistent. */
  function routeOf(p, m) {
    if (m.route0) return m.route0;
    if (!m.cands.length) return m.done < 2 ? undefined : null;
    var q = nowPos(p),
      P0 = { lat: q.lat, lon: q.lon, track: p.track, gs: p.gs, alt: q.alt, vs: p.vs },
      b = null,
      bs = 9;
    m.cands.forEach(function (r) {
      var s = Sky.fits(r, P0);
      if (s == null) return;
      if (
        m.cands.some(function (z) {
          return z !== r && z.src !== r.src && z.o.c === r.o.c && z.d.c === r.d.c;
        })
      )
        s -= 1;
      if (s < bs) {
        bs = s;
        b = r;
      }
    });
    if (
      !b &&
      m.kept &&
      Sky.km(m.kept.o.lat, m.kept.o.lon, q.lat, q.lon) + Sky.km(q.lat, q.lon, m.kept.d.lat, m.kept.d.lon) <
        Sky.km(m.kept.o.lat, m.kept.o.lon, m.kept.d.lat, m.kept.d.lon) * 1.2 + 160 &&
      ++m.miss < 20
    )
      return m.kept;
    if (b) {
      m.kept = b;
      m.miss = 0;
    }
    return b || (m.done < 2 ? undefined : null);
  }
  function enrich(p) {
    var m = meta[p.id];
    if (m && m.call === p.call) return m;
    m = meta[p.id] = { call: p.call, cands: [], done: 0, photo: m && m.photo };
    if (demo) {
      m.route0 = {
        o: { c: 'NTE', n: 'Nantes', lat: 47.153, lon: -1.61 },
        d: { c: 'MRS', n: 'Marseille', lat: 43.437, lon: 5.215 },
      };
      m.done = 2;
    } else if (/^[A-Z]{3}\d/.test(p.call)) lookup(p, m);
    else m.done = 2;
    if (!m.photo) photo(p, m);
    return m;
  }
  /* Real photo: that very aircraft, otherwise same airline and model, otherwise same model. */
  function photo(p, m) {
    function done(o) {
      m.photo = o;
      if (o.ex) Col.pic(p.id, o.src, o.cr, o.link);
      render();
    }
    function ps(u, r) {
      return getJ(u).then(function (j) {
        var f = (j.photos || []).find(function (f) {
          return !Refus.non((f.thumbnail_large || f.thumbnail).src) && Media.photo(f.link, p.type, r, p.reg);
        });
        if (!f) throw 0;
        return {
          ex: 1,
          src: (f.thumbnail_large || f.thumbnail).src,
          cr: '© ' + f.photographer + ', Planespotters',
          link: f.link,
        };
      });
    }
    var T = TYPES[p.type],
      airline = Col.al(p.call) && !Col.airlineCode(p) ? '' : airlineName(p.call);
    (demo || /^so-/.test(p.id) ? Promise.reject() : ps('https://api.planespotters.net/pub/photos/hex/' + p.id))
      .catch(function () {
        return Media.civilian(p.reg) && !demo && !/^so-/.test(p.id)
          ? ps('https://api.planespotters.net/pub/photos/reg/' + encodeURIComponent(p.reg), p.reg)
          : Promise.reject();
      })
      .catch(function () {
        return airline && T ? commonsPhoto(airline, T[0], '', p.type) : Promise.reject();
      })
      .catch(function () {
        return phototype(p.type, airline ? 'Même modèle, autre compagnie' : 'Même modèle');
      })
      .catch(function () {
        return wiki(T && T[1], airline ? 'Même modèle, autre compagnie' : 'Même modèle', p.type);
      })
      .catch(function () {
        return exact(p.type, 'Même modèle');
      })
      .catch(function () {
        return wikiq(p.type, 'Même modèle');
      })
      .catch(function () {
        var g = GLO[p.type];
        return g ? commonsPhoto(g.f, g.n, 'Même modèle', p.type) : Promise.reject();
      })
      .then(done)
      .catch(function () {
        done({ none: 1 });
      });
  }
  function commonsPhoto(airline, type, tag, code) {
    if (!airline) return Promise.reject();
    var k = 'cm4:' + airline + type,
      c = photoGet(k, 30 * 864e5);
    if (c) return Promise.resolve(c);
    var short = airline.replace(/ (Airlines|Airways|Air Lines|France|Europe|Malta|UK)$/, '');
    return getJ(
      'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=' +
        encodeURIComponent(airline + ' ' + type + ' filetype:bitmap') +
        '&prop=imageinfo&iiprop=url%7Cextmetadata%7Csize&iiurlwidth=960',
    ).then(function (j) {
      var L = Object.values((j.query && j.query.pages) || {})
        .sort(function (a, b) {
          return a.index - b.index;
        })
        .filter(function (q) {
          var i = q.imageinfo && q.imageinfo[0];
          return (
            i &&
            !Refus.non(i.thumburl || i.url) &&
            i.width > i.height * 1.25 &&
            i.width > 800 &&
            q.title.toLowerCase().indexOf(short.toLowerCase()) >= 0 &&
            Media.captionView(q.title, ((i.extmetadata && i.extmetadata.Categories) || {}).value, code)
          );
        });
      if (!L.length) throw 0;
      var i = L[0].imageinfo[0],
        e = i.extmetadata || {},
        a = String((e.Artist && e.Artist.value) || '')
          .replace(/<[^>]*>/g, '')
          .trim()
          .slice(0, 40),
        o = {
          src: i.thumburl || i.url,
          cr:
            (tag || 'Même compagnie et modèle') +
            '. © ' +
            (a || 'Wikimedia Commons') +
            ', ' +
            ((e.LicenseShortName && e.LicenseShortName.value) || ''),
          link: i.descriptionurl,
        };
      cachePut(k, isGood(o));
      return o;
    });
  }
  /* The checked photo of this model (photos.js). */
  function phototype(t, tag) {
    var n = PHOTOS[t];
    if (!n) return Promise.reject();
    var k = 'ph:' + n,
      c = photoGet(k, 90 * 864e5);
    if (c) return Promise.resolve(Object.assign(c, { cr: tag + '. ' + c.a }));
    return getJ(
      'https://commons.wikimedia.org/w/api.php?action=query&format=json&redirects=1&titles=' +
        'File%3A' +
        encodeURIComponent(n) +
        '&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=960',
    ).then(function (j) {
      var q = Object.values((j.query && j.query.pages) || {})[0],
        i = q && q.imageinfo && q.imageinfo[0];
      if (!i) throw 0;
      var e = i.extmetadata || {},
        a = String((e.Artist && e.Artist.value) || '')
          .replace(/<[^>]*>/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 40),
        o = {
          src: i.thumburl || i.url,
          a: '© ' + (a || 'Wikimedia Commons') + ', ' + ((e.LicenseShortName && e.LicenseShortName.value) || ''),
          link: i.descriptionurl,
        };
      cachePut(k, isGood(o));
      return Object.assign({}, o, { cr: tag + '. ' + o.a });
    });
  }
  /* Rare model: the exact name must be in the title of the image, and the rule of Media must accept it. */
  function exact(t, tag) {
    var g = GLO[t];
    if (!g || (FAM[t] && FAM[t].x)) return Promise.reject();
    var k = 'ex2:' + t,
      c = photoGet(k, 30 * 864e5);
    if (c) return c.none ? Promise.reject() : Promise.resolve(c);
    var w =
      g.n
        .split(' ')
        .filter(function (x) {
          return /\d/.test(x);
        })
        .slice(0, 1)[0] || g.n;
    return getJ(
      'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=' +
        encodeURIComponent('intitle:"' + w + '" ' + g.f.replace(/ \(.*/, '') + ' filetype:bitmap') +
        '&prop=imageinfo&iiprop=url%7Cextmetadata%7Csize&iiurlwidth=960',
    ).then(function (j) {
      var L = Object.values((j.query && j.query.pages) || {})
        .sort(function (a, b) {
          return a.index - b.index;
        })
        .filter(function (q) {
          var i = q.imageinfo && q.imageinfo[0];
          return (
            i &&
            !Refus.non(i.thumburl || i.url) &&
            i.width > i.height * 1.1 &&
            i.width > 600 &&
            Media.captionView(q.title, ((i.extmetadata && i.extmetadata.Categories) || {}).value, t)
          );
        });
      if (!L.length) {
        cachePut(k, { none: 1 });
        throw 0;
      }
      var i = L[0].imageinfo[0],
        e = i.extmetadata || {},
        a = String((e.Artist && e.Artist.value) || '')
          .replace(/<[^>]*>/g, '')
          .trim()
          .slice(0, 40),
        o = {
          src: i.thumburl || i.url,
          cr:
            tag + '. © ' + (a || 'Wikimedia Commons') + ', ' + ((e.LicenseShortName && e.LicenseShortName.value) || ''),
          link: i.descriptionurl,
        };
      cachePut(k, isGood(o));
      return o;
    });
  }
  /* code = expected type: the article of a family ("Boeing 737 Next Generation") often shows another model; the article or the image name has to name this one. Weather balloons: never a photo, they have their 3D model. */
  function wiki(title, tag, code) {
    if (!title || (code && FAM[code] && FAM[code].x)) return Promise.reject();
    tag = FAMW[title] || tag;
    var k = 'w4:' + (code || '') + tag + title,
      c = photoGet(k, 30 * 864e5);
    if (c) return Promise.resolve(c);
    return getJ('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title)).then(function (j) {
      if (
        !j.thumbnail ||
        (code &&
          !FAM[code] &&
          !Media.titleMatches(decodeURIComponent(title), code) &&
          !Media.titleMatches(decodeURIComponent((j.originalimage || j.thumbnail).source.split('/').pop()), code))
      )
        throw 0;
      var small = j.thumbnail.source,
        w = j.originalimage ? j.originalimage.width : 0,
        o = {
          src: w > 960 && /\/\d+px-/.test(small) ? small.replace(/\/\d+px-/, '/960px-') : small,
          alt: small,
          cr: tag + ', Wikipédia',
          link: j.content_urls.mobile.page,
        };
      cachePut(k, isGood(o));
      return o;
    });
  }
  /* Model with no article known in advance: first Wikipedia result, kept only if its title carries the name of the model. */
  function wikiq(t, tag) {
    var g = GLO[t];
    if (!g) return Promise.reject();
    if (FAM[t]) return FAM[t].x ? Promise.reject() : commonsPhoto(FAM[t].q[0], FAM[t].q[1], FAM[t].ex, t);
    var k = 'w5:q' + t,
      c = photoGet(k, 30 * 864e5);
    if (c) return Promise.resolve(c);
    return getJ(
      'https://en.wikipedia.org/w/api.php?action=query&format=json&generator=search&gsrlimit=3&gsrsearch=' +
        encodeURIComponent(g.f.replace(/ \(.*/, '') + ' ' + g.n + ' aircraft') +
        '&prop=pageimages%7Cinfo&inprop=url&piprop=thumbnail&pithumbsize=960',
    ).then(function (j) {
      var L = Object.values((j.query && j.query.pages) || {})
        .sort(function (a, b) {
          return a.index - b.index;
        })
        .filter(function (p) {
          return p.thumbnail && !Refus.non(p.thumbnail.source) && Media.titleMatches(p.title, t);
        });
      if (!L.length) throw 0;
      var o = { src: L[0].thumbnail.source, cr: tag + ', Wikipédia', link: L[0].fullurl };
      cachePut(k, isGood(o));
      return o;
    });
  }
  /* Collection: everything that passes over, app open or closed (reading of the background watch). */
  /* Distance on the ground between its path and the user, ignoring altitude. t = seconds until the closest point (negative: already passed). */
  function gapTo(p) {
    var q = nowPos(p),
      n = (q.lat - me.lat) * 111.2,
      e = (q.lon - me.lon) * 111.32 * Math.cos(me.lat / 57.2958),
      a = p.track / 57.2958,
      v = (p.gs * 1.852) / 3600,
      ve = v * Math.sin(a),
      vn = v * Math.cos(a),
      t = v ? -(e * ve + n * vn) / (v * v) : 0;
    return { t: t, d: t > 0 ? Math.hypot(e + ve * t, n + vn * t) : Math.hypot(e, n) };
  }
  /* Distance on the ground between its path and you: "850 m to your side". Never a word that reads as a height. */
  function sideText(d) {
    return d < 0.15 ? 'pile au-dessus de toi' : metresText(d) + ' à côté de toi';
  }
  function Cote(d) {
    var s = sideText(d);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function metresText(km) {
    var m = km * 1000;
    return fr(m < 1000 ? Math.round(m / 10) * 10 : Math.round(m / 50) * 50) + '\u00a0m';
  }
  /* Shortest distance on the ground between two readings, in a straight line. */
  function near(p) {
    var q = nowPos(p),
      n = (q.lat - me.lat) * 111.2,
      e = (q.lon - me.lon) * 111.32 * Math.cos(me.lat / 57.2958),
      a = p.track / 57.2958,
      v = (p.gs * 1.852) / 3600,
      ve = v * Math.sin(a),
      vn = v * Math.cos(a),
      t = v ? Math.max(-6, Math.min(6, -(e * ve + n * vn) / (v * v))) : 0;
    return Math.hypot(e + ve * t, n + vn * t);
  }
  /* A space object counts the second it passes, even if the aircraft reading is down. */
  function countSatellites() {
    if (demo || !me) return;
    var n = 0,
      now = Date.now();
    visibleOnes.forEach(function (v) {
      if (now >= v.cp.t && Col.space(v, v.cp.t, v.cp.d)) n = 1;
    });
    if (n) {
      Col.flush();
      unseen();
      tellNews();
    }
  }
  function collect() {
    if (demo || !me) return;
    var now = Date.now();
    all().forEach(function (p) {
      if (!p.type && p.lk.d < 50) complete(p);
      if (now - p.seen < 15000 && Col.over(p.lk.d, reach(p.alt)))
        Col.plane({ id: p.id, type: p.type, call: p.call, reg: p.reg, alt: p.alt, d: near(p) }, now);
      else if (p.dans && p.type) Col.trace(p.type, p.tr, me, p.dans, p.call);
      p.dans = now - p.seen < 15000 && Col.over(p.lk.d, reach(p.alt)) ? now : 0;
    });
    Jeu.zone(all());
    visibleOnes.forEach(function (v) {
      if (now >= v.cp.t) Col.space(v, v.cp.t, v.cp.d);
    });
    Col.flush();
    tellNews();
  }
  function tellNews() {
    var f = Col.news(),
      B = Jeu.bilan(),
      x = 0;
    badgeDot();
    if (!f.length) {
      if (B.length) toast(B.slice(0, 2).join('. '));
      return;
    }
    if (present()) return;
    f.forEach(function (e) {
      x += Jeu.NIV[Jeu.r(e.k, e.id)].x;
    });
    var L = f.map(function (x) {
      return x.k === 't' ? typeName(x.id) : Col.get('s', x.id).name;
    });
    toast(
      'Nouveau dans ta collection : ' +
        (L.length < 4 ? L.join(', ') : L.slice(0, 2).join(', ') + ' et ' + (L.length - 2) + ' autres') +
        ', +' +
        x +
        ' points' +
        (B.length ? '. ' + B[0] : ''),
      function () {
        if (Jeu.file().length) Hangar.open({ rev: 1 });
        else Hangar.open({ tab: 'col' });
      },
    );
  }
  /* A card to discover opens by itself as soon as the Sky screen is free, whatever its level. Put off: offered again at the next opening, and counted on the Hangar tab. */
  var OFF = {};
  function propose() {
    Jeu.file().forEach(function (x) {
      OFF[Jeu.keyOf(x)] = 1;
    });
  }
  function present() {
    var F = Jeu.file(),
      ab =
        shown !== ABSI.n &&
        ABS.some(function (e) {
          return e.nt;
        });
    if (
      !window.Hangar ||
      view !== 'map' ||
      !$('po').hidden ||
      !$('hg').hidden ||
      !$('set').hidden ||
      !$('welcome').hidden ||
      pending.indexOf('sat:') === 0 ||
      (EPI && sel === EPI.id) ||
      !F.some(function (x) {
        return !OFF[Jeu.keyOf(x)];
      })
    )
      return false;
    if (window.__sansCartes && !ab) return false;
    propose();
    Hangar.open(ab ? { abs: 1 } : { rev: 1 });
    return true;
  }
  function badgeDot() {
    var n = Jeu.file().length,
      b = $('hangar');
    if (n) b.dataset.n = n > 99 ? '99' : n;
    else delete b.dataset.n;
    b.setAttribute('aria-label', 'Hangar' + (n ? ', ' + n + (n > 1 ? ' cartes' : ' carte') + ' à découvrir' : ''));
  }
  /* Back in the app: everything that passed since the last opening, aircraft (read by the background watch) and satellites (computed again). */
  var ABS = [],
    ABSI = { from: 0, gap: 0, n: 0 },
    lastUp = +(cacheRaw('ouvert') || 0);
  var PAGEM = ['ouvert', 'zn.non', 'satVu', 'eco', 'potes_d'];
  function cacheRaw(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }
  /* Catch-up: real passes of past days (public history of adsb.lol) the app had not counted; published in the catalogue, applied only once. */
  function catchUp() {
    if (demo || !me || !Live.hist()) return;
    var r = Col.histo(Live.hist(), me);
    if (!r.n) return;
    Col.news();
    toast(
      'Rattrapage : ' +
        fr(r.n) +
        (r.n > 1 ? ' passages retrouvés' : ' passage retrouvé') +
        (r.k ? ', ' + r.k + (r.k > 1 ? ' nouveaux modèles' : ' nouveau modèle') : ''),
    );
    render();
    setTimeout(present, 2500);
  }
  function here() {
    lastUp = Date.now();
    try {
      localStorage.setItem('ouvert', lastUp);
    } catch (e) {}
  }
  function away() {
    setTimeout(repair, 9000);
    var now = Date.now(),
      from = lastUp,
      L = [],
      gap = 0;
    if (N.takeCaught) {
      try {
        JSON.parse(N.takeCaught() || '[]')
          .sort(function (a, b) {
            return a.t - b.t;
          })
          .forEach(function (v) {
            if (v.d > cfg.radius) return;
            var a = Col.airlineCode(v),
              nt = !!v.type && !Col.eu(v.type),
              na = !!a && !Col.has('a', a);
            Col.plane({ id: v.id, type: v.type, call: v.call, reg: v.reg, alt: v.alt, d: v.d }, v.t);
            if (v.t > from)
              L.push({ id: v.id, type: v.type, call: v.call, reg: v.reg, alt: v.alt, d: v.d, t: v.t, nt: nt, na: na });
          });
      } catch (e) {}
    }
    if (N.takeGap)
      try {
        gap = N.takeGap();
      } catch (e) {}
    if (!from || now - from > 12e4) {
      OFF = {};
      ABS = L.reverse();
      ABSI = { from: from || (L.length ? L[L.length - 1].t : now), gap: from ? gap : 0, n: ABSI.n + 1 };
      if (ABS.length) Col.news();
      scanFrom = +(cacheRaw('satVu') || 0) || now - 1728e5;
    }
    here();
    tellNews();
    setTimeout(present, 90);
  }
  var scanFrom = 0,
    shown = 0;
  /* Passes computed in a Worker: the screen must never wait for them. Fallback if the Worker is refused: one day of one object at a time, and nothing while the Hangar is open. */
  var FIL = null,
    queueLength = 0,
    queue = {};
  function thread() {
    if (!FIL)
      FIL = Promise.all(
        ['satellite.min.js', 'sky.js'].map(function (f) {
          return fetch(f).then(function (r) {
            if (!r.ok) throw 0;
            return r.text();
          });
        }),
      ).then(function (T) {
        var w = new Worker(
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
        w.onmessage = function (e) {
          var f = queue[e.data.n];
          delete queue[e.data.n];
          if (f) f.ok(e.data.R);
        };
        w.onerror = function () {
          var Q = queue;
          queue = {};
          FIL = Promise.reject();
          FIL.catch(function () {});
          Object.keys(Q).forEach(function (n) {
            Q[n].ko();
          });
        };
        return w;
      });
    return FIL;
  }
  function overfly(a, b, un, finished) {
    var o = { lat: me.lat, lon: me.lon, alt: me.alt },
      S = sats.slice(),
      I = {};
    S.forEach(function (s) {
      I[s.id] = s;
    });
    function slow() {
      var Q = [];
      S.forEach(function (s) {
        for (var t = a; t < b; t += 864e5) Q.push([s, t, Math.min(b, t + 864e5)]);
      });
      (function go() {
        if ($('hg').hidden) {
          var t1 = performance.now();
          while (Q.length && performance.now() - t1 < 5) {
            var q = Q.shift();
            Sky.overflights(q[0], o, q[1], q[2], cfg.radius).forEach(function (c) {
              un(q[0], c);
            });
          }
        }
        if (Q.length) setTimeout(go, 30);
        else finished();
      })();
    }
    if (window.__sansFil) return slow();
    thread()
      .then(function (w) {
        var n = ++queueLength;
        queue[n] = {
          ok: function (R) {
            R.forEach(function (r) {
              un(I[r[0]], r[1]);
            });
            finished();
          },
          ko: slow,
        };
        w.postMessage({
          n: n,
          s: S.map(function (s) {
            return { id: s.id, rec: s.rec };
          }),
          o: o,
          a: a,
          b: b,
          r: cfg.radius,
        });
      })
      .catch(slow);
  }
  /* Space objects that passed while away: same rule as aircraft, the ground point under the object entered the circle, day or night, lit or not. "satVu" = how far they were really counted: it only moves once the computation ended with every orbit, so nothing is lost if the app closes or orbits are missing (3 days at most). */
  function scanSats() {
    if (!scanFrom || !me || !satAll || demo) return;
    var a = Math.max(scanFrom, Date.now() - 2592e5),
      b = Date.now(),
      n = ABSI.n,
      got = 0,
      V = [];
    scanFrom = 0;
    if (b - a < 3e4) return;
    overfly(
      a,
      b,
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
            q = Sky.sat(s, me, c.t);
          if (Col.space(s, c.t, c.d) && ABSI.n === n) {
            ABS.push({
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
          localStorage.setItem('satVu', b);
        } catch (e) {}
        unseen();
        if (got && ABSI.n === n) {
          Col.news();
          ABS.sort(function (x, y) {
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
  function unseen() {
    var seen = {};
    passes.forEach(function (p) {
      p.nu = !Col.has('s', p.id) && !seen[p.id];
      seen[p.id] = 1;
    });
    cfg.passes = passes;
    save(false);
  }
  function nextOnes() {
    if (!me || !sats.length) return;
    var t = Date.now(),
      L = [];
    overfly(
      t,
      t + 432e6,
      function (s, c) {
        var q = Sky.sat(s, me, c.t);
        L.push({
          id: s.id,
          name: s.name,
          t: c.t,
          d: c.d,
          text:
            Cote(c.d) +
            ', à ' +
            hm(c.t) +
            (q && q.lit && Sky.sunAlt(me, c.t) < -6 ? '. Visible à l\u2019œil nu, lève les yeux' : ''),
        });
      },
      function () {
        passes = L.sort(function (a, b) {
          return a.t - b.t;
        });
        unseen();
        if (!$('set').hidden) settings();
      },
    );
  }
  /* Local weather (Open-Meteo), for the light on the models and the colour of the sky. */
  var WEATHER = { cloud: 0.15, rain: false, t: 0, txt: '' };
  var HOURS = null;
  /* Versions given by the real sky (sunset, full moon, storm, snow): checked after each weather reading. */
  function skies() {
    if (demo || !me) return;
    try {
      Object.keys(planes).forEach(function (i) {
        var p = planes[i],
          v = Col.get('v', i);
        if (v && p.type && !p.dans && v.l > Date.now() - 36e5 && !(Col.get('t', p.type) || {}).tr)
          Col.trace(p.type, p.tr, me, v.l, p.call);
      });
      if (Jeu.skies(me, HOURS, Live.hist())) tellNews();
    } catch (e) {
      console.error('ciels', e && e.message);
    }
  }
  function weather() {
    if (!me || demo || Date.now() - WEATHER.t < 9e5) return;
    WEATHER.t = Date.now();
    getJ(
      'https://api.open-meteo.com/v1/forecast?latitude=' +
        me.lat.toFixed(2) +
        '&longitude=' +
        me.lon.toFixed(2) +
        '&current=cloud_cover,precipitation,weather_code&hourly=weather_code,temperature_2m&past_days=5&forecast_days=1&timeformat=unixtime',
    )
      .then(function (j) {
        if (j.hourly) {
          HOURS = {};
          j.hourly.time.forEach(function (t, i) {
            if (t * 1e3 < Date.now() + 36e5 && j.hourly.weather_code[i] != null)
              HOURS[Math.floor(t / 3600)] = [j.hourly.weather_code[i], Math.round(j.hourly.temperature_2m[i])];
          });
        }
        setTimeout(skies, window.__vite ? 0 : 15e3);
        var c = j.current,
          w = c.weather_code,
          n = (c.cloud_cover || 0) / 100;
        if (w === 45 || w === 48) n = 1;
        WEATHER.cloud = n;
        WEATHER.rain = c.precipitation > 0.05 || (w >= 51 && w <= 67) || (w >= 80 && w <= 82) || w >= 95;
        if (WEATHER.rain) WEATHER.cloud = Math.max(0.75, n);
        WEATHER.txt = WEATHER.rain ? 'Pluie' : n > 0.8 ? 'Couvert' : n > 0.4 ? 'Nuageux' : 'Dégagé';
        WEATHER.orage = w >= 95;
        if (WEATHER.orage) WEATHER.txt = 'Orage';
        WEATHER.ok = 1;
        render();
      })
      .catch(function () {
        WEATHER.t = Date.now() - 78e4;
      });
  }
  function sunNow() {
    var s = Sky.sunPos(me, Date.now());
    if (window.__sun != null) s.alt = window.__sun;
    return s;
  }
  function lightFor(t) {
    var s = sunNow();
    return {
      el: s.alt,
      az: Sky.norm(s.az - (t.track || 0)),
      cloud: WEATHER.cloud,
      rain: WEATHER.rain,
      orage: WEATHER.orage,
      am: new Date().getHours() < 12,
    };
  }
  function name(p) {
    var T = TYPES[p.type],
      g = GLO[p.type] && typeName(p.type);
    return g && g.length < 25
      ? g
      : T
        ? T[0]
        : GLO[p.type]
          ? typeName(p.type)
          : p.desc
            ? p.desc.toLowerCase().replace(/(^|[\s-])\S/g, function (c) {
                return c.toUpperCase();
              })
            : p.type || (p.sortKey ? p.sortKey : p.live || p.sp ? 'Appareil non identifié' : 'Relevé en cours');
  }
  /* ── satellites ── */
  var satAll = false,
    satTry = 0;
  function loadSats() {
    var h = home();
    if (!h) return;
    if (!demo)
      Satcat.loading(getJ).then(function () {
        Col.regroup(Satcat.rawText);
      });
    clearTimeout(satTry);
    satState = 'load';
    satFor = h;
    function grp(g) {
      var k = 'tle:' + g,
        c = cacheGet(k, 12 * 36e5);
      if (c) return Promise.resolve(c);
      return get('https://celestrak.org/NORAD/elements/gp.php?GROUP=' + g + '&FORMAT=tle')
        .then(function (t) {
          if (!/^1 /m.test(t)) throw 0;
          cachePut(k, t);
          return t;
        })
        .catch(function (e) {
          var o = cacheGet(k, 21 * 864e5);
          if (o) return o;
          throw e;
        });
    }
    Promise.all([
      grp('stations').catch(function () {
        return '';
      }),
      grp('visual').catch(function () {
        return '';
      }),
    ]).then(function (r) {
      var a = Sky.parse(r[0], 1).filter(function (s) {
          return s.name === 'ISS' || s.name === 'Station Tiangong';
        }),
        ids = {};
      a.forEach(function (s) {
        ids[s.id] = 1;
      });
      Sky.parse(r[1]).forEach(function (s) {
        if (!ids[s.id]) {
          ids[s.id] = 1;
          s.big = s.name === 'ISS' || s.name === 'Station Tiangong';
          a.push(s);
        }
      });
      sats = a;
      satState = a.length ? 'ok' : 'err';
      satAll = !!r[1];
      /* Both lists, otherwise try again: the ISS alone is not enough. */ if (!r[0] || !r[1])
        satTry = setTimeout(loadSats, 12e4);
      nextOnes();
      updSats();
      apply();
      updSats();
      scanSats();
      pick();
      render();
    });
  }
  /* Followed space object: the one of a notification or message that was tapped. A satellite crosses the circle in a few seconds: without this nobody arrives in time. Shown on the map from 15 min before to 15 min after its pass; beyond that, its details. */
  var EPI = null;
  function followLink(id) {
    var s = sats.find(function (q) {
      return q.id === id;
    });
    if (!s || !me) return false;
    var n = Date.now(),
      L = Sky.overflights(s, me, n - 216e5, n + 9e5, cfg.radius).sort(function (a, b) {
        return Math.abs(a.t - n) - Math.abs(b.t - n);
      }),
      c = L[0];
    if (window.Hangar && !$('hg').hidden) Hangar.close();
    $('set').hidden = true;
    if (c && Math.abs(c.t - n) < 9e5) {
      EPI = { id: id, t: c.t, d: c.d };
      if (view === 'aim' && c.t < n - 3e4) setView('map');
      updSats();
      choose(id);
      return true;
    }
    var e = Col.get('s', id) || {};
    Hangar.open({ sat: s });
    var t = c ? c.t : e.l;
    toast(
      s.name +
        (t
          ? ' est passé ' + when(t).replace('à ', 'à ') + (c ? ', ' + sideText(c.d) + '' : '') + '. Il est déjà loin.'
          : ' est déjà loin.'),
    );
    return true;
  }
  function updSats() {
    var o = obs();
    if (!o || !sats.length) return;
    var t = Date.now(),
      s = Sky.sun(t),
      dark = Sky.sunAlt(o, t) < -6;
    sats.forEach(function (a) {
      a.p = Sky.sat(a, o, t, s);
      a.dark = dark;
      a.eye = !!(a.p && dark && a.p.lit && a.p.el > 10);
    });
    /* Only those whose path crosses the circle, a minute and a half before and after the pass. */
    if (EPI && t > EPI.t + 9e5) EPI = null;
    visibleOnes = sats
      .filter(function (a) {
        if (!a.p) return false;
        if (EPI && a.id === EPI.id) {
          a.cp = { t: EPI.t, d: EPI.d };
          a.cv = 0;
          return true;
        }
        if (a.p.el < 20) return false;
        if (!a.cp || t - a.cv > 2e4 || t < a.cv) {
          a.cv = t;
          a.cp = Sky.overflights(a, o, t - 12e4, t + 12e4, cfg.radius)[0] || { t: 0, d: 1e9 };
        }
        return a.cp.d <= cfg.radius && t - a.cp.t > -9e4 && t - a.cp.t < 45e3;
      })
      .sort(function (a, b) {
        return b.big - a.big || a.cp.d - b.cp.d;
      });
  }
  function le(a) {
    var d = Sky.dir(a);
    return (/^[eo]/.test(d) ? 'l\u2019' : 'le ') + d;
  }
  function hm(t) {
    return new Date(t).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
  }
  function when(t) {
    var d = new Date(t),
      n = new Date(),
      k = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(n).setHours(0, 0, 0, 0)) / 864e5);
    return (
      (k <= 0
        ? d.getHours() >= 18
          ? 'ce soir'
          : 'aujourd\u2019hui'
        : k === 1
          ? 'demain'
          : d.toLocaleDateString(LOC, { weekday: 'long' })) +
      ' à ' +
      hm(t)
    );
  }
  /* Circle: only what passes inside is shown and counted */
  function inside(p) {
    return p.lk && p.lk.d <= reach(p.alt) + (p.id === sel ? 0.4 : 0);
  }
  /* Next closest pass inside the circle, in seconds. */
  function soon() {
    var b = null,
      h = home();
    Object.values(planes).forEach(function (p) {
      if (!p.seen || p.gs < 30) return;
      var q = nowPos(p),
        e = Sky.en(h, q.lat, q.lon),
        v = (p.gs * 1.852) / 3600,
        vx = v * Math.sin(p.track / 57.2958),
        vy = v * Math.cos(p.track / 57.2958),
        A = vx * vx + vy * vy,
        B = e[0] * vx + e[1] * vy,
        R0 = reach(p.alt),
        C = e[0] * e[0] + e[1] * e[1] - R0 * R0,
        D = B * B - A * C;
      if (C <= 0 || D < 0 || B >= 0) return;
      var t = (-B - Math.sqrt(D)) / A;
      if (t < 300 && (b == null || t < b)) {
        b = t;
        soon.p = p;
        soon.az = Sky.norm(Math.atan2(e[0] + vx * t, e[1] + vy * t) * 57.2958);
      }
    });
    soon.t = b == null ? 0 : Date.now() + b * 1e3;
    return b;
  }
  /* Empty sky: the last one that passed stays in front, with the figures of the day (never an empty screen). */
  var GH = {},
    GHR = false,
    JO = { t: 0 };
  function ghost(z) {
    if (!z) return null;
    if (z.sp) return find(z.id);
    if (!GH.p || GH.p.id !== z.id || GH.p.call !== (z.call || ''))
      GH = {
        p: { id: z.id, type: z.type, call: z.call || '', reg: z.reg || '', track: 0 },
        m: { photo: z.pic ? { ex: 1, src: z.pic, cr: z.cr || 'Planespotters', link: z.link } : null },
      };
    if (!GH.m.photo && !GH.d) {
      GH.d = 1;
      photo(GH.p, GH.m);
    }
    return GH.p;
  }
  function dayName() {
    if (Date.now() - JO.t < 4e3) return JO;
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    var n = 0,
      w = 0;
    ['v', 's'].forEach(function (k) {
      var L = Col.all(k);
      Object.keys(L).forEach(function (i) {
        if (L[i].l >= +d) n++;
      });
    });
    ['t', 's'].forEach(function (k) {
      var L = Col.all(k);
      Object.keys(L).forEach(function (i) {
        if (L[i].f >= +d) w++;
      });
    });
    JO = {
      t: Date.now(),
      n: n,
      w: w,
      m: Jeu.missions().filter(function (m) {
        return m.ok;
      }).length,
    };
    return JO;
  }
  function ago(t) {
    var m = Math.round((Date.now() - t) / 6e4);
    return m < 1
      ? 'à l\u2019instant'
      : m < 60
        ? PHR('il y a {0}\u00a0min', m)
        : m < 1440
          ? PHR('il y a {0}\u00a0h', Math.round(m / 60))
          : PHR('le {0}', new Date(t).toLocaleDateString(LOC, { day: 'numeric', month: 'long' }));
  }
  /* ── rendu ── */
  /* The real sky gives the app its colours. */
  function languageName(l) {
    var x = LANGS.filter(function (v) {
      return v[0] === l;
    })[0];
    return x ? x[1] : 'English';
  }
  var LANGS = [
    ['fr', 'Français'],
    ['en', 'English'],
    ['es', 'Español'],
    ['de', 'Deutsch'],
    ['it', 'Italiano'],
    ['pt', 'Português'],
    ['nl', 'Nederlands'],
  ];
  var TH = [
    ['ciel', 'Ciel'],
    ['affiche', 'Affiche'],
    ['format', 'Radar'],
    ['livree', 'Billet'],
    ['hublot', 'Hublot'],
  ];
  var OR = '#ff5a1f',
    CASE = 'rgba(4,12,18,.45)',
    HALO = 'rgba(4,12,18,.7)',
    FONT = 'B612',
    skyKey = '';
  function livery(t) {
    return (t && !t.rec && LIVERY[(t.call || '').slice(0, 3)]) || null;
  }
  /* Poster theme: the flat colour under the landscape takes the colour of the sun or the moon. */
  var SOL = { jour: '#ffd25e', or: '#ffc284', nuit: '#f6d873', gris: '#cbd7da', espace: '#b9c8ff' };
  function paint() {
    badgeDot();
    if (!me) return;
    var c = Sky.tint(sunNow().alt, WEATHER.cloud),
      T = cfg.theme,
      ink = c.day ? '#061b33' : '#ffffff',
      L = livery(live(sel)),
      v,
      open = !$('set').hidden || !$('welcome').hidden || !$('hg').hidden || !$('po').hidden,
      night = !$('hg').hidden && /\b(vpg|rv)\b/.test($('hg').className);
    var r0 = null,
      sc = { el: sunNow().alt, cloud: WEATHER.cloud, rain: WEATHER.rain, esp: !!(live(sel) ? live(sel).rec : GHR) };
    if (T === 'affiche') {
      var so = SOL[Scene.pal(sc)],
        sb = Scene.base(sc);
      v = open ? [sb, sb, '#ffffff'] : [so, so, sb];
      r0 = [so, sb];
      L = 's' + Scene.pal(sc) + Math.round(sc.el) + (sc.cloud > 0.35) + sc.rain;
    } else if (T === 'format') v = ['#020805', '#020805', '#b9f7cd'];
    else if (T === 'hublot') v = ['#e6e9e7', '#d9dddb', '#22302e'];
    else if (T === 'livree' && L) v = [L[0], L[0], L[1]];
    else if (T === 'livree') v = [c.a, c.a, ink];
    else v = [c.a, c.b, ink];
    if (T === 'livree') {
      r0 = [v[0], v[2]];
      if (open) v = ['#e6eaee', '#e6eaee', '#10161d'];
    }
    var isDark = !!window.Hangar && !!Hangar.isDark && Hangar.isDark();
    var k = T + v + open + night + isDark + view + big + (L || '') + (T === 'hublot' ? c.a + sc.esp : '');
    if (k === skyKey) return;
    skyKey = k;
    var r = document.documentElement.style;
    r.setProperty('--a', v[0]);
    r.setProperty('--b', v[1]);
    r.setProperty('--i', v[2]);
    if (r0) {
      r.setProperty('--ac', r0[0]);
      r.setProperty('--aci', r0[1]);
    }
    if (T === 'hublot') {
      r.setProperty('--wa', sc.esp ? '#02040a' : c.a);
      r.setProperty('--wb', sc.esp ? '#0b1c38' : c.b);
    }
    if (T === 'affiche') r.setProperty('--sc', Scene.url(sc));
    else {
      r.setProperty('--l1', L ? L[2] : c.b);
      r.setProperty('--l2', L ? L[3] : ink);
      r.setProperty('--l3', L ? L[0] : c.a);
    }
    OR = T === 'affiche' ? '#ffb52e' : T === 'format' ? '#5dff9b' : '#ff7a3d';
    FONT = { ciel: 'Mona', showPoster: 'Schibsted', format: 'B612', livree: 'Archivo', hublot: 'Hanken' }[T];
    var dark = v[2] !== '#ffffff' && T !== 'format';
    if (N.bars)
      N.bars(
        night && $('hg').classList.contains('rv') ? '#070b16' : v[1],
        dark,
        night || isDark
          ? false
          : open && r0
            ? r0[1] !== '#ffffff'
            : T === 'livree' && big && view === 'map'
              ? dark
              : dark && (open || T === 'hublot'),
      );
  }
  function room() {
    $('tog').className = '';
    ['c1', 'c2'].forEach(function (i) {
      $(i).dataset.t = '';
    });
  }
  function morph(f) {
    if (document.startViewTransition && !still) document.startViewTransition(f);
    else f();
  }
  function setTheme(t) {
    big = true;
    if (t === cfg.theme) return;
    cfg.theme = t;
    save(false);
    morph(function () {
      room();
      render();
      settings();
    });
  }
  /* Size and width per theme: name alone (px at top), cities of a route (v). */
  var FIT = {
    ciel: { px: 34, top: 38, a: 50, b: 120, v: 26 },
    showPoster: { px: 36, top: 40, a: 100, b: 100, v: 27, col: 54 },
    format: { px: 28, top: 32, a: 100, b: 100, v: 22 },
    livree: { px: 36, top: 40, a: 62, b: 110, v: 27, bi: 17, pad: 36 },
    hublot: { px: 32, top: 34, a: 100, b: 100, v: 25, pad: 22 },
  };
  /* A name always fits on its line: adjust the font width first, then its size. */
  var fits = {},
    probe = document.createElement('span');
  probe.className = 'big';
  probe.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;height:auto;line-height:1;transition:none';
  document.body.appendChild(probe);
  function measure(t, px, w) {
    probe.style.fontSize = px + 'px';
    probe.style.fontStretch = w + '%';
    probe.textContent = t;
    return probe.getBoundingClientRect().width;
  }
  function fit1(t, max, F) {
    var k = cfg.theme + t + '|' + max + '|' + F.px + F.b;
    if (fits[k]) return fits[k];
    var w = F.b,
      s = F.px;
    if (measure(t, s, F.b) > max) {
      if (measure(t, s, F.a) > max) {
        w = F.a;
        s = Math.floor((s * max) / measure(t, s, F.a));
      } else {
        var lo = F.a,
          hi = F.b;
        for (var i = 0; i < 8; i++) {
          var m = (lo + hi) / 2;
          measure(t, s, m) > max ? (hi = m) : (lo = m);
        }
        w = Math.floor(lo);
      }
    } else s = Math.min(F.top, Math.floor((s * max) / Math.max(1, measure(t, s, F.b))));
    return ready ? (fits[k] = { s: s, w: w }) : { s: s, w: w };
  }
  var ready = false;
  function big1(el, t, F) {
    if (!t) {
      el.textContent = '';
      el.dataset.t = '';
      return;
    }
    var max = F.max || innerWidth - 42 - (F.cut || 0),
      f = fit1(t, max, F),
      k = t + f.s + f.w;
    if (el.dataset.t === k) return;
    el.dataset.t = k;
    el.textContent = t;
    el.style.fontSize = f.s + 'px';
    el.style.fontStretch = f.w + '%';
  }
  function put(i, t) {
    var e = $(i);
    if (e.textContent !== t) e.textContent = t;
  }
  /* The right livery if there is one, otherwise the aircraft in white; the photo only if no model exists. */
  function mod3(t) {
    return dress(model3d(t.type, t.call) || whiteModel(t.type), t.type, t.call);
  }
  function can3d(t) {
    return !!(window.Plane && t && !t.rec && mod3(t));
  }
  var GOOD = {};
  function img3d(t, v) {
    var q = mod3(t),
      k = v + (t.id || '') + q.file;
    if (GOOD[k] && Plane.ciel()) return GOOD[k];
    /* The published thumbnail first: ready at once, same angle as the live model that follows. Nothing is drawn for nothing. */ var vg =
      v !== 'top' && thumbnailOf(t);
    if (vg) return vg;
    if (steppedAt + LiveView.CALM_MS > Date.now()) return GOOD[k] || null;
    /* Browsing from one to the next: nothing heavy. */ var u = Plane.get(v, q.def, q.file, lightFor(t));
    if (u) GOOD[k] = u;
    return u === null ? GOOD[k] || null : u;
  }
  function thumbnailOf(t) {
    if (!t || t.rec || !t.type) return '';
    var a = Col.airlineCode(t);
    return Hangar.thumbnailFor(
      t.type,
      neutral(t.type, a) && !MODELS[t.type].x ? 'BLC' : MODELS[t.type] && MODELS[t.type].x ? '' : a,
    );
  }
  function satImg(s) {
    var k = Col.kind(s);
    if (
      k === 'tiangong' &&
      !Live.esp().some(function (e) {
        return e.k === k;
      })
    )
      k = '';
    return k ? 'espace/' + k + '-' + (s.p && s.p.lit ? 'soleil' : 'ombre') + '.webp' : '';
  }
  /* {src, d3, ph, both}: what to show for this target. */
  function visual(t, ph, v) {
    var sp = t && t.rec ? satImg(t) : '',
      c = !!sp || can3d(t),
      has = ph && !ph.none,
      nx = c && !t.rec && has && ph.ex && neutral(t.type, Col.airlineCode(t)),
      d = c && !nx && (cfg.img !== 'photo' || !ph || ph.none),
      s = d ? sp || img3d(t, v) : null;
    if (d && s === '') d = false;
    return {
      d3: d,
      src: d ? s : has ? ph.src : '',
      alt: !d && has ? ph.alt : '',
      ph: has ? ph : null,
      both: c && has && !nx,
      none: !d && ph && ph.none,
    };
  }
  var SILH = {};
  function silh(ty) {
    var g = GLO[ty],
      c = FAM[ty] && FAM[ty].i ? FAM[ty].i : g ? (/[HGV]/.test(g.c) ? 'H' : g.c) : 'J';
    return (
      SILH[c] ||
      (SILH[c] =
        'data:image/svg+xml,' +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -14 240 128"><g transform="rotate(58 50 50)" fill="#fff"><path d="' +
            (Hangar.SIL[c] || Hangar.SIL.J) +
            '"/></g></svg>',
        ))
    );
  }
  function setPhoto(t, ph) {
    var f = $('ph'),
      im = $('im'),
      V = visual(t, ph, cfg.theme === 'livree' ? 'side' : 'q');
    if (V.none && t && !t.rec && /affiche|livree|hublot/.test(cfg.theme)) {
      /* Neither 3D nor photo: the silhouette rather than an empty landscape. */ V = { d3: 1, src: silh(t.type), none: false };
    }
    f.className = V.none || !t ? 'none' : (V.d3 ? 'd3' : 'photo') + (V.both ? ' has' : '');
    put('cr', V.ph && !V.d3 ? V.ph.cr : '');
    $('cr').dataset.link = (V.ph && V.ph.link) || '';
    $('tog').setAttribute('aria-label', V.d3 ? 'Voir la photo' : 'Voir en 3D');
    showSkyModel(t, V.d3 && !(cfg.img === 'photo' && !ph));
    /* Photo chosen but not there yet: the still 3D picture waits. */ var u = V.src || '';
    if (im.dataset.u === u) return;
    im.dataset.u = u;
    im.className = '';
    im.dataset.alt = V.alt || '';
    if (u) im.src = u;
    else im.removeAttribute('src');
  }
  /* Sky screen: the model really turns. Still pictures (map, other aircraft) go first; stopped as soon as another page opens. */
  var steppedAt = 0; // last move from one aircraft to another
  var skyModel = LiveView.create({
    box: function () {
      return $('viv');
    },
    isAlive: function () {
      return true;
    },
    isReady: function () {
      return Plane.free();
    },
  });
  /** Live model of the Sky screen: only while the screen is in front and the map is not enlarged. */
  function showSkyModel(t, wanted) {
    if (!window.Plane) return;
    var family = t && t.rec && Hangar.cardFamily(Col.kind(t)),
      inFront = $('hg').hidden && $('set').hidden && $('po').hidden && !document.body.classList.contains('aim'),
      model =
        wanted &&
        t &&
        big &&
        inFront &&
        (t.rec ? family && !family.flat && { def: { x: family.k, rot: family.rot }, file: '' } : mod3(t));
    if (!model) return skyModel.hide();
    skyModel.show((t.id || '') + (model.def.x || model.def.m) + model.file, function () {
      return {
        def: model.def,
        file: model.file,
        light: family ? { el: t.p && t.p.lit ? 40 : 8, az: 50, cloud: 0, rain: false } : lightFor(t),
        options: {
          eco: 1,
          space: !!family,
          yaw: 0.77,
          pit: 0.1,
          zoom: 1.25,
          tap: function () {
            $('im').onclick();
          },
        },
      };
    });
  }
  function flip() {
    cfg.img = cfg.img === 'photo' ? '3d' : 'photo';
    save(false);
    render();
  }
  $('tog').setAttribute('aria-label', 'Passer de la 3D à la photo');
  $('tog').onclick = function (e) {
    e.stopPropagation();
    flip();
  };
  window.__plane3d = function () {
    if (me) render();
  };
  var satPh = {},
    satFor = null;
  function satPhoto(s) {
    var k =
      s.name === 'ISS'
        ? 'International_Space_Station'
        : s.name === 'Station Tiangong'
          ? 'Tiangong_space_station'
          : /Hubble/.test(s.name)
            ? 'Hubble_Space_Telescope'
            : /STARLINK/.test(s.raw)
              ? 'Starlink'
              : /R\/B/.test(s.raw)
                ? 'Upper_stage'
                : null;
    if (!k) return { none: 1 };
    if (!(k in satPh)) {
      satPh[k] = null;
      wiki(k, s.big ? 'Photo' : 'Illustration')
        .then(function (o) {
          satPh[k] = o;
          render();
        })
        .catch(function () {
          satPh[k] = { none: 1 };
          render();
        });
    }
    return satPh[k];
  }
  function nums(a) {
    a.forEach(function (n, i) {
      put('n' + (i + 1), n[0]);
      put('u' + (i + 1), n[1]);
    });
  }
  function lastSeen() {
    var V = Col.all('v'),
      b = null;
    Object.keys(V).forEach(function (k) {
      if (!b || V[k].l > b.l) b = Object.assign({ id: k }, V[k]);
    });
    var S = Col.all('s');
    Object.keys(S).forEach(function (k) {
      if (!b || S[k].l > b.l) b = Object.assign({ id: k, sp: 1 }, S[k]);
    });
    return b;
  }
  /* Photo of the unlocked aircraft that do not have one yet. */
  function fillPics() {
    var V = Col.all('v'),
      L = Object.keys(V)
        .filter(function (k) {
          return !V[k].pic && !V[k].nopic && /^[0-9a-f]{6}$/.test(k);
        })
        .slice(0, 40);
    (function go() {
      var k = L.shift();
      if (!k) return;
      getJ('https://api.planespotters.net/pub/photos/hex/' + k)
        .then(function (j) {
          var f = (j.photos || []).find(function (f) {
            return Media.photo(f.link, V[k].type, null, V[k].reg);
          });
          if (f) Col.pic(k, (f.thumbnail_large || f.thumbnail).src, '© ' + f.photographer + ', Planespotters', f.link);
        })
        .catch(function () {})
        .then(function () {
          setTimeout(go, 900);
        });
    })();
  }
  var LINK = null;
  function render() {
    if (!home()) return;
    paint();
    var L = items(),
      t = live(sel),
      aim = view === 'aim',
      F = FIT[cfg.theme],
      c1 = '',
      c2 = '',
      a1 = '',
      a2 = '',
      sub = '',
      note = '',
      count = '',
      eye = '',
      gh = null,
      ph = { none: 1 },
      i = L.findIndex(function (p) {
        return p.id === sel;
      }),
      NB = '\u00a0';
    $('vis').querySelector('span').textContent = view === 'aim' ? 'Carte' : 'Viseur';
    if (t && t.rec) {
      var p = t.p,
        qd = Math.round((t.cp && t.cp.t ? t.cp.t - Date.now() : 0) / 1e3),
        aq = function (n) {
          return n >= 120
            ? Math.round(n / 60) + NB + 'min'
            : n < 60
              ? n + NB + 's'
              : '1' + NB + 'min' + (n > 60 ? NB + (n - 60) : '');
        };
      c1 = t.name;
      /* One message: when it passes, then whether it can be seen. No slant distance (844 km) next to the altitude: nobody knows which one to read. */
      count =
        qd > 4
          ? 'Passe au-dessus de toi dans ' + aq(qd)
          : qd < -4
            ? PHR('Vient de passer, il y a {0}', aq(-qd))
            : 'Au-dessus de toi, maintenant';
      var loin = p.el <= 10,
        pq = loin && qd > 4 ? Sky.sat(t, me, t.cp.t) : null;
      sub = loin
        ? qd <= 4
          ? 'Il est déjà derrière l\u2019horizon.'
          : pq && pq.lit && Sky.sunAlt(me, t.cp.t) < -6
            ? 'Tu pourras le voir à l\u2019œil nu.'
            : 'Il passera sans être visible à l\u2019œil nu.'
        : t.eye
          ? 'Visible à l\u2019œil nu, regarde vers ' + le(p.az) + '.'
          : t.dark
            ? 'Invisible : il est dans l\u2019ombre de la Terre.'
            : 'Trop haut pour être vu en plein jour.';
      ph = satPhoto(t);
      nums([
        [fr(p.h) + NB + 'km', 'altitude'],
        [fr(Math.round(p.v / 100) * 100) + NB + 'km/h', 'vitesse'],
        [fr((t.rec.no * 1440) / 6.2831853), 'tours par jour'],
      ]);
      var rgt = Satcat.info(t.id);
      if (rgt && rgt.sentence) note = rgt.sentence;
    } else if (t) {
      var m = enrich(t),
        q = nowPos(t),
        l = Sky.look(home(), q.lat, q.lon, q.alt),
        r = routeOf(t, m),
        nm = !t.type && !t.desc && IDF[t.id] && IDF[t.id].p ? 'Identification en cours' : name(t),
        cn = Col.al(t.call) && !Col.airlineCode(t) ? '' : airlineName(t.call) || m.air || (t.op ? airlineName(t.op + '1') : ''),
        flight = m.iata || t.call;
      m.route = r;
      flight0(t, m);
      ph = m.photo;
      if (r) {
        var a = Sky.km(r.o.lat, r.o.lon, q.lat, q.lon),
          b = Sky.km(q.lat, q.lon, r.d.lat, r.d.lon),
          pc = Math.max(4, Math.min(96, (100 * a) / (a + b || 1))).toFixed(1) + '%';
        c1 = r.o.n;
        c2 = r.d.n;
        a1 = r.o.c;
        a2 = r.d.c;
        $('done').style.width = pc;
        $('pl').style.left = pc;
        sub =
          (cn ? cn + ', ' : '') +
          (t.type && operates(t.type, Col.airlineCode(t))
            ? PHR('vol assuré par {0}', AIRLINES[operates(t.type, Col.airlineCode(t))]) + ', '
            : '') +
          nm;
      } else {
        c1 = cn || nm;
        sub = cn ? nm + (flight ? ', vol ' + flight : '') : t.reg ? (t.sonde ? 'Numéro ' : 'Immatriculé ') + t.reg : t.call;
        note = t.sonde
          ? t.vs > 1
            ? 'Il monte, emporté par le vent.'
            : t.vs < -1
              ? 'Le ballon a éclaté, la sonde retombe.'
              : 'Il dérive avec le vent.'
          : r === null
            ? (!t.type && !t.reg && !t.call ? 'Il vole sans donner son immatriculation.' : 'Trajet inconnu.') +
              (t.blur ? '' : ' Il va vers ' + le(t.track) + '.')
            : 'Recherche du trajet';
      }
      nums([
        [
          fr(Math.round(q.alt / 10) * 10) + NB + 'm',
          t.vs > 1.5 ? 'en montée' : t.vs < -1.5 ? 'en descente' : 'altitude',
        ],
        [t.blur ? '…' : fr(t.gs * 1.852) + NB + 'km/h', t.blur ? 'mesure en cours' : 'vitesse'],
        r ? [fr(Sky.km(q.lat, q.lon, r.d.lat, r.d.lon)) + NB + 'km', 'restants'] : [fr(l.d, 1) + NB + 'km', 'de toi'],
      ]);
      eye =
        'Regarde ' +
        (/^[eo]/.test(Sky.dir(l.az)) ? 'à l\u2019' : 'au ') +
        Sky.dir(l.az) +
        ', ' +
        (l.el > 70
          ? 'presque au-dessus de ta tête'
          : l.el > 45
            ? 'bien haut'
            : l.el > 25
              ? 'à mi-hauteur'
              : 'assez bas');
    } else {
      var PR,
        pn = outage(),
        off = !!pn,
        es = Math.max(0, Math.ceil((notBefore - Date.now()) / 1e3)),
        s = soon(),
        z = lastSeen(),
        nxs = passes.find(function (q) {
          return q.t > Date.now();
        });
      c1 =
        pn === 'internet' ? 'Pas d\u2019internet' : off ? 'Relevé en attente' : lastOk ? 'Ciel dégagé' : 'Un instant';
      count = 'Ton cercle : ' + cfg.radius + NB + 'km';
      var g0 = !off && lastOk ? ghost(z) : null;
      if (g0) gh = g0;
      sub =
        pn === 'internet'
          ? 'Zénith reprendra dès que la connexion sera revenue.'
          : off
            ? 'Le service qui suit les avions ne répond pas. ' +
              (es ? 'Nouvel essai dans ' + es + ' s.' : 'Nouvel essai en cours.')
            : !lastOk
              ? 'Recherche des avions.'
              : s != null
                ? name(soon.p) + ' approche par ' + le(soon.az) + '. Lève les yeux.'
                : (PR = nearest()).length
                  ? (PR.length > 1 ? PR.length + ' avions passent' : 'Un avion passe') +
                    ' juste en dehors de ton cercle : ' +
                    (PR.length > 1 ? 'ils sont' : 'il est') +
                    ' sur la carte.'
                  : nxs
                    ? 'Prochain objet spatial : ' + nxs.name + ', ' + when(nxs.t) + '.'
                    : 'Rien ne passe au-dessus de toi.';
      /* Say what an empty sky is based on. */ if (!off && lastOk && s == null && !PR.length)
        sub =
          (ETAT.n
            ? ETAT.n + (ETAT.n > 1 ? ' avions' : ' avion') + ' dans la région, aucun près de toi. '
            : ETAT.rep > 1
              ? 'Aucun avion à 110 km à la ronde, vérifié sur ' + ETAT.rep + ' services. '
              : 'Aucun avion signalé, mais un seul service répond : il peut en manquer. ') + (nxs ? sub : '');
      if (!off && lastOk && s != null)
        c1 =
          'Dans ' +
          (s < 60
            ? Math.max(1, Math.round(s)) + NB + 's'
            : Math.floor(s / 60) + NB + 'min' + (Math.round(s % 60) > 4 ? NB + Math.min(59, Math.round(s % 60)) : ''));
      if (!off && lastOk) {
        var J = dayName();
        nums([
          [fr(J.n), J.n > 1 ? 'passés aujourd\u2019hui' : 'passé aujourd\u2019hui'],
          [fr(J.w), J.w > 1 ? 'nouveautés' : 'nouveauté'],
          [J.m + NB + 'sur' + NB + '3', 'missions'],
        ]);
      }
      if (z && !off) {
        count = '';
        note =
          'Dernier passage, ' +
          ago(z.l) +
          ' : ' +
          (z.sp
            ? z.name
            : (z.type ? typeName(z.type) : 'Type inconnu') + (Col.airlineCode(z) ? ', ' + AIRLINES[Col.airlineCode(z)] : '')) +
          (z.d != null ? ', passé ' + sideText(z.d) + '' : '') +
          '.';
      }
    }
    var zt = '';
    if (t && !t.rec && t.gs > 5) {
      var ec = gapTo(t),
        V0 = Col.get('v', t.id),
        dv = V0 && V0.d != null && Date.now() - V0.l < 12e5 ? V0.d : null;
      if (ec.t > 4)
        zt =
          'Passera ' +
          sideText(ec.d) +
          ' dans ' +
          (ec.t < 60 ? Math.round(ec.t) + NB + 's' : Math.round(ec.t / 60) + NB + 'min');
      else {
        var dm = Math.min(ec.d, dv == null ? 1e9 : dv);
        zt = 'Passé ' + sideText(dm);
      }
    }
    if (t && t.rec && t.cp && t.cp.t)
      zt =
        (Date.now() < t.cp.t ? 'Passera ' : 'Passé ') +
        sideText(t.cp.d); /* The most useful first: where to look; tapping the line opens the viewfinder. */
    put('znt', eye || zt);
    put('zns', eye ? zt : '');
    if (t && !t.rec)
      count =
        L.length > 1
          ? i + 1 + ' sur ' + L.length + ' dans ton cercle' + (lastOk ? '' : ', mise à jour\u2026')
          : lastOk
            ? ''
            : 'Mise à jour\u2026';
    else if (t && L.length > 1) count = i + 1 + ' sur ' + L.length + '. ' + count;
    document.body.className =
      't-' +
      cfg.theme +
      ' ' +
      view +
      (big ? '' : ' compact') +
      (c2 ? '' : ' solo') +
      (t ? '' : ' empty') +
      (!t && !outage() && lastOk ? ' calme' : '');
    if (!!(gh && gh.rec) !== GHR) {
      GHR = !!(gh && gh.rec);
      paint();
    }
    if (gh) ph = gh.rec ? satPhoto(gh) : GH.m.photo || { none: 1 };
    setPhoto(t || gh, ph);
    $('pager').className = L.length > 1 ? '' : 'one';
    put('count', count);
    var rz = t ? (t.rec ? Jeu.r('s', t.id, Col.kind(t)) : t.type ? Jeu.r('t', t.type) : 1) : 0;
    $('rz').hidden = rz < 2;
    if (rz > 1) {
      put('rz', Jeu.NIV[rz].n);
      $('rz').className = 'rb r' + rz;
    }
    put('a1', a1);
    put('a2', a2);
    put('sub', sub);
    put('note', note);
    LINK = t;
    weather();
    if (c2) {
      var G = { px: F.v, top: F.v, a: F.a, b: F.b, max: (innerWidth - 62) / 2 },
        gd = big && !aim;
      if (gd && F.pad) G.max -= F.pad / 2;
      if (gd && F.bi) G.px = G.top = F.bi;
      if (gd && F.col) {
        G.px = G.top = F.col;
        G.max = innerWidth - 44;
      }
      big1($('c1'), c1, G);
      big1($('c2'), c2, G);
    } else {
      big1($('c1'), c1, big && !aim && F.pad ? Object.assign({}, F, { cut: F.pad }) : F);
      big1($('c2'), '', F);
    }
    $('title').setAttribute('aria-label', c2 ? PHR('De {0} à {1}', c1, c2) : c1);
    if (!t && mode === 'route') {
      mode = 'circle';
      goal = null;
    }
    var mt = t && (meta[t.id] || {}),
      bt =
        mode !== 'circle' && (mode !== 'route' || t.rec || mt.route || mt.vol)
          ? 'Recentrer'
          : t && (t.rec || mt.route || mt.vol)
            ? 'Voir le trajet'
            : '';
    put('full', bt);
    size();
  }
  $('im').onload = function () {
    this.className = 'in';
  };
  $('im').onerror = function () {
    var i = this;
    if (!i.getAttribute('src')) return;
    if (i.dataset.alt && i.src !== i.dataset.alt) i.src = i.dataset.alt;
    else if (!i.src.startsWith('data:')) $('ph').className = 'none';
  };
  function details() {
    if (LINK) window.Hangar.open(LINK.rec ? { sat: LINK } : { plane: LINK, photo: (meta[LINK.id] || {}).photo });
  }
  function latestPass() {
    var z = lastSeen();
    if (z) window.Hangar.open(z.sp ? { obj: z } : { vu: z.id });
  }
  /* Tapping the picture or the text opens the details; no dedicated buttons. */
  $('im').onclick = $('card').onclick = function () {
    if (document.body.classList.contains('aim') || Date.now() - slide < 400) return;
    if (LINK) details();
    else latestPass();
  };
  $('cr').onclick = function (e) {
    e.stopPropagation();
    var l = this.dataset.link;
    if (l) N.open(l);
  };
  /* Move from one aircraft to the next: arrows, or a swipe on the information. */
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    sw0 = null,
    slide = 0;
  function step(d) {
    var L = items(),
      i = L.findIndex(function (p) {
        return p.id === sel;
      }),
      n = L.length;
    if (n < 2) return;
    steppedAt = Date.now();
    choose(L[(i + d + n) % n].id);
    /* Both neighbours are ready before the next tap. */ [1, -1].forEach(function (k) {
      var u = thumbnailOf(L[(i + d + k + 2 * n) % n]);
      if (u) new Image().src = u;
    });
    if (!still)
      $('card').animate(
        [
          { transform: 'translateX(' + d * 46 + 'px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' },
      );
  }
  $('prev').onclick = function () {
    step(-1);
  };
  $('next').onclick = function () {
    step(1);
  };
  $('info').addEventListener('pointerdown', function (e) {
    sw0 = { x: e.clientX, y: e.clientY };
  });
  $('info').addEventListener('pointerup', function (e) {
    if (!sw0) return;
    var dx = e.clientX - sw0.x,
      dy = e.clientY - sw0.y;
    sw0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      slide = Date.now();
      step(dx < 0 ? 1 : -1);
    }
  });
  $('info').addEventListener('pointercancel', function () {
    sw0 = null;
  });
  function toggle(b) {
    if (b !== big)
      morph(function () {
        big = b;
        render();
      });
  }
  /* Selected aircraft: the map steps back to show its whole itinerary, from departure to arrival. */
  /* Selecting an aircraft does not change the scale: its route is already drawn on the map as it is. The whole route only comes with "Show the route". Off screen: back to the circle, and for a satellite, it and me. */
  var loin = true;
  function choose(id) {
    sel = id;
    manual = true;
    var s = live(id),
      g = s && (s.rec ? satNow(s) : nowPos(s)),
      a = g && P(g.lat, g.lon),
      seen = !!a && a[0] > 0 && a[0] < W && a[1] > topIn && a[1] < H;
    loin = !seen;
    if (mode !== 'free' || !seen) {
      mode = 'circle';
      goal = null;
    }
    render();
  }
  /* The bottom menu stays visible in the Hangar and the Settings; the viewfinder is a button of the map. */
  $('amis').onclick = function () {
    if (!$('hg').hidden) Hangar.close();
    if (!$('set').hidden) closeSet();
    Amis.open();
  };
  $('ciel').onclick = function () {
    if (!$('po').hidden) {
      Amis.close();
      return;
    }
    if (!$('hg').hidden || !$('set').hidden) {
      if (!$('hg').hidden) Hangar.close();
      if (!$('set').hidden) closeSet();
    } else if (view === 'aim') setView('map');
    else {
      mode = 'circle';
      toggle(true);
    }
  };
  $('zn').onclick = function () {
    if (LINK) setView('aim');
  };
  $('vis').onclick = function () {
    setView(view === 'aim' ? 'map' : 'aim');
  };
  function onglet() {
    var o = !$('po').hidden
      ? 'amis'
      : !$('hg').hidden
        ? Hangar.vit()
          ? 'amis'
          : 'hangar'
        : !$('set').hidden
          ? 'gear'
          : 'ciel';
    if (o !== 'ciel') skyModel.hide();
    ['ciel', 'hangar', 'amis', 'gear'].forEach(function (i) {
      $(i).className = i === o ? 'on' : '';
      $(i).setAttribute('aria-current', i === o ? 'page' : 'false');
    });
  }
  ['hg', 'set', 'po'].forEach(function (i) {
    new MutationObserver(onglet).observe($(i), { attributes: true, attributeFilter: ['hidden'] });
  });
  onglet();
  $('gear').onclick = function () {
    if (!$('po').hidden) Amis.close();
    if (!$('hg').hidden) Hangar.close();
    PG = '';
    PY = 0;
    settings();
    $('set').scrollTop = 0;
    Maj.check(false, 6e4);
  };
  $('hangar').onclick = function () {
    if (!$('po').hidden) Amis.close();
    if (!$('set').hidden) closeSet();
    Hangar.open({});
  };
  $('grow').onclick = function () {
    toggle(!big);
  };
  $('full').onclick = function () {
    if (mode !== 'circle') {
      mode = 'circle';
      goal = null;
    } else {
      if (big) toggle(false);
      mode = 'route';
      setTimeout(function () {
        size();
        whole();
      }, 60);
    }
    render();
  };
  /* View from above */
  /* circle = my circle, full frame; route = whole route; free = moved by hand. */
  var tiles = {},
    dpr = Math.min(3, window.devicePixelRatio || 1),
    cam = { x: 0.5, y: 0.36, z: 11 },
    goal = null,
    mode = 'circle',
    bad = 0,
    good = 0,
    topIn = 0;
  function CY() {
    return topIn + (H - topIn) / 2;
  }
  function S() {
    return 256 * Math.pow(2, cam.z);
  }
  function clampZ(z) {
    return Math.max(1.5, Math.min(18.5, z));
  }
  function P(lat, lon) {
    var k = S(),
      d = Sky.wx(lon) - cam.x;
    d -= Math.round(d);
    return [W / 2 + d * k, CY() + (Sky.wy(lat) - cam.y) * k];
  }
  /* Frames a series of points [lat, lon]. */
  function frameOf(pts) {
    var x0 = 9,
      x1 = -9,
      y0 = 9,
      y1 = -9,
      r = Sky.wx(pts[0][1]);
    pts.forEach(function (p) {
      var X = Sky.wx(p[1]),
        Y = Sky.wy(p[0]);
      X -= Math.round(X - r);
      x0 = Math.min(x0, X);
      x1 = Math.max(x1, X);
      y0 = Math.min(y0, Y);
      y1 = Math.max(y1, Y);
    });
    return {
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      z: clampZ(
        Math.min(
          13,
          Math.log2(
            Math.min(
              (W - 90) / (x1 - x0 || 1e-9),
              Math.max(60, H - topIn - Math.min(130, (H - topIn) * 0.48)) / (y1 - y0 || 1e-9),
            ) / 256,
          ),
        ),
      ),
    };
  }
  function fit(pts) {
    goal = frameOf(pts);
    /* Slightly higher: the buttons are at the bottom of the map. */ goal.y +=
      (SMALL ? 0 : Math.min(30, H * 0.1)) / (256 * Math.pow(2, goal.z));
  }
  /* Position of a satellite right now, and its track in real time. */
  function satNow(s) {
    var q = Sky.sat(s, me, Date.now());
    return q || s.p;
  }
  function whole() {
    var s = live(sel),
      m = s && meta[s.id];
    if (!s) {
      mode = 'circle';
      return;
    }
    if (s.rec) {
      fit(
        satTrack(s)
          .map(function (q) {
            return [q[0], q[1]];
          })
          .concat([[me.lat, me.lon]]),
      );
      return;
    }
    var q = nowPos(s),
      r = m && m.route,
      L = [
        [q.lat, q.lon],
        [me.lat, me.lon],
      ];
    if (r) L.push([r.o.lat, r.o.lon], [r.d.lat, r.d.lon]);
    if (m && m.vol) L = L.concat(m.vol);
    if (!r && !(m && m.vol)) {
      var g = cfg.radius / 111.2,
        e = g / Math.cos(me.lat / 57.2958);
      L = [
        [me.lat - g, me.lon - e],
        [me.lat + g, me.lon + e],
      ];
    }
    fit(L);
  }
  function satTrack(s) {
    if (!s.gt || Date.now() - s.gt.t > 60000) {
      var L = [],
        t0 = Date.now();
      for (var k = -600; k <= 960; k += 20) {
        var q = Sky.sat(s, me, t0 + k * 1000);
        if (q) L.push([q.lat, q.lon, t0 + k * 1000]);
      }
      s.gt = { t: t0, l: L };
    }
    return s.gt.l;
  }
  var SMALL = false;
  function size() {
    var r = $('stage').getBoundingClientRect();
    topIn = r.top < 8 ? insetTop : 0;
    SMALL = r.width < 180;
    if (Math.abs(r.width - W) > 0.5 || Math.abs(r.height - H) > 0.5) {
      W = r.width;
      H = r.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
  }
  /* Esri imagery, IGN as a fallback; Esri place names on top. */
  var SRC = {
    sat: [
      function (z, X, Y) {
        return (
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + z + '/' + Y + '/' + X
        );
      },
      function (z, X, Y) {
        return (
          'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/jpeg&TILEMATRIX=' +
          z +
          '&TILEROW=' +
          Y +
          '&TILECOL=' +
          X
        );
      },
    ],
    lab: [
      function (z, X, Y) {
        return (
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/' +
          z +
          '/' +
          Y +
          '/' +
          X
        );
      },
    ],
  };
  function tile(l, z, X, Y, load) {
    var k = l + z + '/' + X + '/' + Y,
      t = tiles[k];
    if (!t) {
      if (!load) return null;
      t = tiles[k] = new Image();
      t.n = 0;
      t.onload = function () {
        t.ok = 1;
        if (l === 'sat') {
          good++;
          bad = 0;
        }
      };
      t.onerror = function () {
        if (++t.n < SRC[l].length) t.src = SRC[l][t.n](z, X, Y);
        else {
          if (l === 'sat') bad++;
          setTimeout(function () {
            delete tiles[k];
          }, 15000);
        }
      };
      t.src = SRC[l][0](z, X, Y);
      var ks = Object.keys(tiles);
      if (ks.length > 420)
        ks.sort(function (a, b) {
          return tiles[a].u - tiles[b].u;
        })
          .slice(0, 140)
          .forEach(function (q) {
            if (q !== k) delete tiles[q];
          });
    }
    t.u = Date.now();
    return t.ok ? t : null;
  }
  function layerTiles(l) {
    var z = Math.max(1, Math.min(18, Math.round(cam.z + (l === 'sat' ? Math.min(1, dpr - 1) * 0.5 : 0)))),
      n = Math.pow(2, z),
      ts = S() / n,
      x0 = cam.x * n - W / 2 / ts,
      y0 = cam.y * n - CY() / ts;
    for (var X = Math.floor(x0); X < x0 + W / ts; X++)
      for (var Y = Math.max(0, Math.floor(y0)); Y < Math.min(n, y0 + H / ts); Y++) {
        var xx = ((X % n) + n) % n,
          dx = (X - x0) * ts,
          dy = (Y - y0) * ts,
          t = tile(l, z, xx, Y, 1);
        if (t) {
          x.drawImage(t, dx, dy, ts + 0.6, ts + 0.6);
          continue;
        }
        if (l !== 'sat') continue;
        for (var u = 1; u <= 8 && z - u >= 1; u++) {
          var f = Math.pow(2, u),
            q = tile(l, z - u, Math.floor(xx / f), Math.floor(Y / f), u === 3 || z - u === 3);
          if (q) {
            var w = q.naturalWidth / f;
            x.drawImage(q, (xx % f) * w, (Y % f) * w, w, w, dx, dy, ts + 0.6, ts + 0.6);
            break;
          }
        }
        /* Otherwise the finer images already loaded. */
        if (u > 8 || z - u < 1)
          for (var d = 1; d <= 2; d++) {
            var F = Math.pow(2, d),
              hs = ts / F;
            for (var i = 0; i < F; i++)
              for (var k = 0; k < F; k++) {
                var c = tile(l, z + d, xx * F + i, Y * F + k, 0);
                if (c) x.drawImage(c, dx + i * hs, dy + k * hs, hs + 0.6, hs + 0.6);
              }
          }
      }
  }
  /* Wide images around me, loaded ahead. */
  function base() {
    [4, 6, 8].forEach(function (z) {
      var n = Math.pow(2, z),
        X = Math.floor(Sky.wx(me.lon) * n),
        Y = Math.floor(Sky.wy(me.lat) * n);
      for (var i = -1; i < 2; i++) for (var k = -1; k < 2; k++) tile('sat', z, (X + i + n) % n, Y + k, 1);
    });
  }
  var PL = new Path2D(
    'M0-15C1.800-15 2.600-11 2.600-7.500L2.600-4 15 4.500 15 7.500 2.600 4 2 10 6 13 6 15 0 13.500-6 15-6 13-2 10-2.600 4-15 7.500-15 4.500-2.600-4-2.600-7.500C-2.600-11-1.800-15 0-15Z',
  );
  function plane(X, Y, a, s, c) {
    x.save();
    x.translate(X, Y);
    x.rotate(a);
    x.scale(s, s);
    x.lineWidth = 3 / s;
    x.strokeStyle = HALO;
    x.lineJoin = 'round';
    x.stroke(PL);
    x.fillStyle = c;
    x.fill(PL);
    x.restore();
  }
  /* Heading still unknown: a dot, never an aircraft turned at random. */
  function circleAt(X, Y, r, c) {
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.lineWidth = 4;
    x.strokeStyle = HALO;
    x.stroke();
    x.fillStyle = c;
    x.fill();
    return r;
  }
  var BA = new Path2D(
    'M0-15C6.500-15 10-10.500 10-5.500 10 0 4 4.500 1 6.500L1 10 3.500 10 3.500 15-3.500 15-3.500 10-1 10-1 6.500C-4 4.500-10 0-10-5.500-10-10.500-6.500-15 0-15Z',
  );
  /* A balloon points nowhere: never rotated. */
  function isBalloon(p) {
    return p && FAM[p.type] && FAM[p.type].i === 'BAL';
  }
  function balloon(X, Y, s, c) {
    x.save();
    x.translate(X, Y);
    x.scale(s, s);
    x.lineWidth = 3 / s;
    x.strokeStyle = HALO;
    x.lineJoin = 'round';
    x.stroke(BA);
    x.fillStyle = c;
    x.fill(BA);
    x.restore();
  }
  function aircraft(p, X, Y, s) {
    if (isBalloon(p)) balloon(X, Y, s, '#fff');
    else if (p.blur) circleAt(X, Y, 7 * s, '#fff');
    else plane(X, Y, (p.track * Math.PI) / 180, s, '#fff');
  }
  function label(s, X, Y, o) {
    if (SMALL) return;
    o = o || {};
    x.font = (o.b ? '700 ' : '400 ') + (o.s || 12) + 'px ' + FONT + ',sans-serif';
    var w = x.measureText(s).width;
    X = Math.max(8, Math.min(W - w - 8, X - w / 2));
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = 4;
    x.strokeStyle = HALO;
    x.strokeText(s, X, Y);
    x.fillStyle = o.c || '#fff';
    x.fillText(s, X, Y);
  }
  function meAt(X, Y) {
    x.lineWidth = 5;
    x.strokeStyle = HALO;
    x.beginPath();
    x.arc(X, Y, 6, 0, 7);
    x.stroke();
    x.fillStyle = '#fff';
    x.fill();
    x.fillStyle = OR;
    x.beginPath();
    x.arc(X, Y, 3, 0, 7);
    x.fill();
  }
  function satAt2(X, Y, s, c) {
    x.save();
    x.translate(X, Y);
    x.rotate(-0.6);
    x.scale(s, s);
    [
      [-16, -5, 10, 10],
      [6, -5, 10, 10],
      [-4, -2, 8, 4],
      [-3, -7, 6, 14],
    ].forEach(function (r) {
      x.lineWidth = 3;
      x.strokeStyle = HALO;
      x.strokeRect(r[0], r[1], r[2], r[3]);
    });
    x.fillStyle = c;
    [
      [-16, -5, 10, 10],
      [6, -5, 10, 10],
      [-4, -2, 8, 4],
      [-3, -7, 6, 14],
    ].forEach(function (r) {
      x.fillRect(r[0], r[1], r[2], r[3]);
    });
    x.restore();
  }
  var hits = [];
  function path(pts) {
    x.beginPath();
    var o = null;
    pts.forEach(function (p) {
      var a = P(p[0], p[1]);
      if (o && Math.abs(a[0] - o[0]) < S() * 0.4) x.lineTo(a[0], a[1]);
      else x.moveTo(a[0], a[1]);
      o = a;
    });
  }
  function stroke(pts, c, w, d) {
    x.lineCap = x.lineJoin = 'round';
    x.setLineDash([]);
    path(pts);
    x.strokeStyle = CASE;
    x.lineWidth = w + 3;
    if (d) x.setLineDash(d);
    x.stroke();
    x.strokeStyle = c;
    x.lineWidth = w;
    x.stroke();
    x.setLineDash([]);
  }
  function airport(a) {
    var q = P(a.lat, a.lon);
    x.fillStyle = HALO;
    x.fillRect(q[0] - 7, q[1] - 7, 14, 14);
    x.fillStyle = '#fff';
    x.fillRect(q[0] - 5, q[1] - 5, 10, 10);
    label(a.c || a.n, q[0], q[1] - 18, { s: 13, b: 1 });
  }
  /* Treatment of the satellite image per theme. */
  function wash() {
    var T = cfg.theme;
    if (T !== 'format') return;
    x.globalCompositeOperation = 'saturation';
    x.fillStyle = '#808080';
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'overlay';
    x.fillStyle = '#6e6e6e';
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = '#4f9068';
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over';
  }
  var jump = 1,
    TOPS = {},
    TSIZE = { ciel: 78, showPoster: 62, format: 66, livree: 62, hublot: 68 };
  /* The selected aircraft: 3D model seen from above, otherwise a silhouette. */
  function hero(X, Y, a, t) {
    var z = (SMALL ? 46 : TSIZE[cfg.theme]) * (mode === 'route' ? 0.66 : 1),
      u = can3d(t) ? img3d(t, 'top') : null,
      im = null;
    if (u) {
      im = TOPS[u.length + u.slice(-40)];
      if (!im) {
        im = TOPS[u.length + u.slice(-40)] = new Image();
        im.src = u;
      }
    }
    if (isBalloon(t)) {
      balloon(X, Y, Math.max(1.4, z / 44), OR);
      return z / 2;
    }
    if (!im || !im.complete || !im.naturalWidth) {
      plane(X, Y, a, Math.max(1.4, z / 44), OR);
      return z / 2;
    }
    x.save();
    x.translate(X - z * 0.1, Y + z * 0.17);
    x.rotate(a);
    x.scale(z / 33, z / 33);
    x.fillStyle = 'rgba(0,0,0,.32)';
    x.fill(PL);
    x.restore();
    x.save();
    x.translate(X, Y);
    x.rotate(a);
    x.drawImage(im, -z / 2, -z / 2, z, z);
    x.restore();
    return z / 2;
  }
  function drawMap() {
    hits = [];
    var s = live(sel),
      sq = s && s.rec ? satNow(s) : null;
    /* Default view: my circle; for a satellite, it and me, following it. */
    /* The sheet of the Sky theme covers the bottom of the map. */ var AU = nearest(),
      low =
        cfg.theme === 'ciel' &&
        !SMALL &&
        document.body.classList.contains('compact') === false &&
        !document.body.classList.contains('aim')
          ? 26
          : 0;
    if (mode === 'circle') {
      goal = null;
      var rk = cfg.radius,
        rp = Math.max(40, Math.min(W / 2 - 22, (H - topIn - low) / 2 - 14)),
        v0 =
          sq && loin
            ? frameOf([
                [me.lat, me.lon],
                [sq.lat, sq.lon],
              ])
            : {
                x: Sky.wx(me.lon),
                y: Sky.wy(me.lat),
                z: clampZ(Math.log2(rp / ((rk * 1000) / (40075016.7 * Math.cos((me.lat * Math.PI) / 180))) / 256)),
              },
        e0 = jump || still ? 1 : 0.18;
      if (sq && loin) v0.y += (SMALL ? 0 : Math.min(34, H * 0.12)) / (256 * Math.pow(2, v0.z));
      v0.y += low / 2 / (256 * Math.pow(2, v0.z));
      ['x', 'y', 'z'].forEach(function (k) {
        cam[k] += (v0[k] - cam[k]) * e0;
      });
      jump = 0;
    }
    /* Computed again on every frame: follows the aircraft, the incoming route and the size of the map. */ if (
      mode === 'route' &&
      s
    )
      whole();
    if (goal) {
      ['x', 'y', 'z'].forEach(function (k) {
        cam[k] += (goal[k] - cam[k]) * 0.2;
      });
      if (Math.abs(goal.z - cam.z) < 0.004 && Math.hypot(goal.x - cam.x, goal.y - cam.y) * S() < 0.6) {
        cam = goal;
        goal = null;
      }
    }
    x.fillStyle = '#0c1a1f';
    x.fillRect(0, 0, W, H);
    layerTiles('sat');
    if (!SMALL) layerTiles('lab');
    wash();
    var m = P(me.lat, me.lon),
      rr = ((cfg.radius * 1000) / (40075016.7 * Math.cos((me.lat * Math.PI) / 180))) * S();
    if (rr > 14 && rr < 3 * W) {
      x.beginPath();
      x.arc(m[0], m[1], rr, 0, 7);
      x.strokeStyle = 'rgba(255,255,255,.8)';
      x.lineWidth = 1.5;
      x.stroke();
      if (rr > 50) label(cfg.radius + '\u00a0km', m[0] - rr * 0.72, m[1] - rr * 0.72, { s: 12, b: 1 });
    }
    if (s && !s.rec) {
      var q = nowPos(s),
        r = (meta[s.id] || {}).route,
        I = itinerary(s, q);
      /* The whole itinerary, always: solid orange = observed route, dotted orange = assumed start, dotted white = what is left. The dots follow the heading at the aircraft: never a false turn. */
      I.av.forEach(function (l) {
        stroke(l, OR, 3, [2, 7]);
      });
      if (I.ap.length) stroke(I.ap, '#fff', 3, [2, 7]);
      I.flown.forEach(function (l) {
        stroke(l, OR, 4);
      });
      if (r) {
        airport(r.o);
        airport(r.d);
      }
    }
    if (sq) {
      var T = satTrack(s),
        tn = Date.now(),
        here = [[sq.lat, sq.lon]];
      stroke(
        T.filter(function (k) {
          return k[2] < tn;
        }).concat(here),
        OR,
        4,
      );
      stroke(
        here.concat(
          T.filter(function (k) {
            return k[2] > tn;
          }),
        ),
        '#fff',
        2.5,
        [2, 7],
      );
    }
    meAt(m[0], m[1]);
    /* Empty sky: radar sweep in the circle, and a mark that beats where the next one will enter. */
    if (!s && rr > 14 && rr < 3 * W && x.createConicGradient) {
      var tt = Date.now() / 1e3;
      if (!still) {
        var A = (tt * 0.9) % 6.2832,
          g = x.createConicGradient(A, m[0], m[1]);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.78, 'rgba(255,255,255,0)');
        g.addColorStop(1, 'rgba(255,255,255,.34)');
        x.fillStyle = g;
        x.beginPath();
        x.arc(m[0], m[1], rr, 0, 7);
        x.fill();
        x.beginPath();
        x.moveTo(m[0], m[1]);
        x.lineTo(m[0] + Math.cos(A) * rr, m[1] + Math.sin(A) * rr);
        x.strokeStyle = 'rgba(255,255,255,.7)';
        x.lineWidth = 1.5;
        x.stroke();
      }
      if (soon.t > Date.now()) {
        var az = (soon.az - 90) / 57.2958,
          bt = still ? 0.5 : (tt % 1.2) / 1.2,
          ex = m[0] + Math.cos(az) * rr,
          ey = m[1] + Math.sin(az) * rr;
        x.fillStyle = OR;
        x.beginPath();
        x.arc(ex, ey, 6, 0, 7);
        x.fill();
        x.strokeStyle = OR;
        x.lineWidth = 2.5;
        x.globalAlpha = 1 - bt;
        x.beginPath();
        x.arc(ex, ey, 6 + bt * 20, 0, 7);
        x.stroke();
        x.globalAlpha = 1;
      }
    }
    AU.forEach(function (p) {
      var q = nowPos(p),
        a = P(q.lat, q.lon);
      if (a[0] < -20 || a[1] < -20 || a[0] > W + 20 || a[1] > H + 20) return;
      x.globalAlpha = 0.72;
      aircraft(p, a[0], a[1], 0.72);
      x.globalAlpha = 1;
      label(name(p) + ', ' + fr(p.lk.d) + '\u00a0km', a[0], a[1] + 20, { s: 11 });
    });
    sorted().forEach(function (p) {
      if (p === s) return;
      var q = nowPos(p),
        a = P(q.lat, q.lon);
      if (a[0] < -20 || a[1] < -20 || a[0] > W + 20 || a[1] > H + 20) return;
      aircraft(p, a[0], a[1], 0.9);
      hits.push([a[0], a[1], p.id]);
    });
    /* Always at its real place: off screen, it is not drawn. */
    visibleOnes.forEach(function (v) {
      var S0 = v === s,
        g = S0 ? sq : v.p,
        a = P(g.lat, g.lon);
      if (a[0] < -30 || a[1] < -30 || a[0] > W + 30 || a[1] > H + 30) return;
      satAt2(a[0], a[1], S0 ? 1.2 : 0.9, S0 ? OR : '#fff');
      label(v.name, a[0], a[1] + 26, { b: S0, s: 12 });
      hits.push([a[0], a[1], v.id]);
    });
    if (s && !s.rec) {
      var c = P(q.lat, q.lon);
      var hz = s.blur ? circleAt(c[0], c[1], 9, OR) : hero(c[0], c[1], (s.track * Math.PI) / 180, s);
      hits.push([c[0], c[1], s.id]);
    }
    var h = bad > 3 && !good ? 'Images satellite indisponibles, nouvel essai en cours' : locErr;
    if ($('hint').textContent !== h) $('hint').textContent = h;
  }
  /* ── viseur ── */
  var declination = 0,
    drag = null,
    aligned = false;
  function f0() {
    var v = $('cam'),
      L = v.videoWidth
        ? Math.max(W / Math.min(v.videoWidth, v.videoHeight), H / Math.max(v.videoWidth, v.videoHeight)) *
          Math.max(v.videoWidth, v.videoHeight)
        : H;
    return (focal || 0.72) * L;
  }
  function box(X, Y, r, c, w) {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.lineJoin = 'miter';
    x.beginPath();
    x.moveTo(X, Y - r);
    x.lineTo(X + r, Y);
    x.lineTo(X, Y + r);
    x.lineTo(X - r, Y);
    x.closePath();
    x.stroke();
  }
  var insetTop = 0;
  /* One instrument: the ring closes when getting near, the tip shows where to turn. */
  function scope(T, good) {
    var X = W / 2,
      Y = H / 2,
      R = 44,
      OC = OR,
      p = T ? Math.max(0, 1 - Math.max(0, T.off - 6) / 84) : 0,
      an = T ? Math.atan2(T.dy, T.dx) : 0;
    x.lineCap = 'butt';
    [
      [HALO, 6],
      ['rgba(255,255,255,.55)', 1.5],
    ].forEach(function (w) {
      x.strokeStyle = w[0];
      x.lineWidth = w[1];
      x.beginPath();
      x.arc(X, Y, R, 0, 7);
      x.stroke();
    });
    if (!T) return;
    x.strokeStyle = good ? OC : '#fff';
    x.lineWidth = 5;
    x.beginPath();
    x.arc(X, Y, R, an - Math.PI * p, an + Math.PI * p);
    x.stroke();
    if (good) return;
    if (T.front && T.x > 24 && T.x < W - 24 && T.y > 70 && T.y < H - 24) {
      return;
    }
    x.save();
    x.translate(X, Y);
    x.rotate(an);
    x.fillStyle = OC;
    x.strokeStyle = HALO;
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(R + 34, 0);
    x.lineTo(R + 12, -15);
    x.lineTo(R + 12, 15);
    x.closePath();
    x.stroke();
    x.fill();
    x.restore();
  }
  /* Instruction in words: the largest gap first. */
  function cue(T, good) {
    var w = '';
    if (T)
      w = good
        ? 'Droit devant toi'
        : Math.round(T.off) +
          '° ' +
          (Math.abs(T.dx) > Math.abs(T.dy)
            ? T.dx > 0
              ? 'à droite'
              : 'à gauche'
            : T.dy < 0
              ? 'plus haut'
              : 'plus bas');
    put('cue', w);
  }
  function drawAim() {
    hits = [];
    x.clearRect(0, 0, W, H);
    if (!camOn) {
      x.fillStyle = '#0c1a1f';
      x.fillRect(0, 0, W, H);
    }
    var o = obs(),
      r = N.rot(),
      hint = '';
    if (r) {
      var a = r.split(',').map(Number);
      rot = a.slice(0, 9);
      accuracy = a[9];
    } else rot = null;
    if (!rot) {
      $('hint').textContent = camErr || 'Démarrage des capteurs…';
      return;
    }
    var f = f0();
    function P(az, el) {
      return Sky.project(rot, az - declination + cfg.azOff, el + cfg.elOff, f, W, H);
    }
    var on = 0;
    [
      [HALO, 4],
      ['rgba(255,255,255,.9)', 1.5],
    ].forEach(function (w) {
      x.strokeStyle = w[0];
      x.lineWidth = w[1];
      x.beginPath();
      on = 0;
      for (var i = 0; i <= 360; i += 5) {
        var h = P(i, 0);
        if (!h.front || Math.abs(h.x) > 4 * W) {
          on = 0;
          continue;
        }
        on ? x.lineTo(h.x, h.y) : x.moveTo(h.x, h.y);
        on = 1;
      }
      x.stroke();
    });
    var s = live(sel),
      T = null;
    function mark(id, az, el, txt, sub, col) {
      var p = P(az, el),
        S = id === sel;
      if (S) T = p;
      if (!p.front || p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30) return;
      box(p.x, p.y, S ? 17 : 6, HALO, S ? 6 : 5);
      box(p.x, p.y, S ? 17 : 6, col, S ? 3 : 2);
      label(txt, p.x, p.y + (S ? 36 : 20), { b: S, s: S ? 15 : 12 });
      if (S) label(sub, p.x, p.y + 56, { s: 12 });
      hits.push([p.x, p.y, id]);
    }
    if (s) {
      x.strokeStyle = OR;
      x.lineWidth = 3;
      x.lineCap = 'round';
      x.beginPath();
      on = 0;
      var pts = s.rec
        ? []
        : s.tr.map(function (t) {
            var l = Sky.look(o, t[0], t[1], t[2]);
            return [l.az, l.el];
          });
      if (s.rec && s.p) {
        if (!s.pt || Date.now() - s.pt.t > 5000) {
          var L = [];
          for (var k = -300; k <= 0; k += 15) {
            var q = Sky.sat(s, o, Date.now() + k * 1000);
            if (q && q.el > 0) L.push([q.az, q.el]);
          }
          s.pt = { t: Date.now(), l: L };
        }
        pts = s.pt.l;
      }
      pts.forEach(function (t) {
        var p = P(t[0], t[1]);
        if (!p.front || Math.abs(p.x) > 3 * W || Math.abs(p.y) > 3 * H) {
          on = 0;
          return;
        }
        on ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y);
        on = 1;
      });
      x.stroke();
    }
    sorted().forEach(function (p) {
      var q = nowPos(p),
        l = Sky.look(o, q.lat, q.lon, q.alt);
      if (l.el > 1 || p.id === sel)
        mark(
          p.id,
          l.az,
          l.el,
          p.id === sel ? name(p) : p.call || name(p),
          fr(l.range, 1) + '\u00a0km de toi',
          p.id === sel ? OR : '#fff',
        );
    });
    visibleOnes.forEach(function (v) {
      mark(v.id, v.p.az, v.p.el, v.name, fr(v.p.range) + '\u00a0km', v.id === sel ? OR : '#fff');
    });
    /* The horizon is at eye level, often hidden by trees or walls: write it. */
    var ce = Sky.aim(rot),
      hz = P(ce.az + declination - cfg.azOff, 0);
    if (hz.front && hz.y > 90 && hz.y < H - 14) label('Horizon', 34, hz.y - 14, { s: 12 });
    /* The Sun is a check: if it is not in its place, the compass is off. */
    var su = sunNow();
    if (su.alt > 1) {
      var sp = P(su.az, su.alt);
      if (sp.front && sp.x > -20 && sp.x < W + 20 && sp.y > -20 && sp.y < H + 20) {
        [
          [HALO, 6],
          ['#ffd75e', 2.5],
        ].forEach(function (w) {
          x.strokeStyle = w[0];
          x.lineWidth = w[1];
          x.beginPath();
          x.arc(sp.x, sp.y, 15, 0, 7);
          x.stroke();
        });
        label('Soleil', sp.x, sp.y + 28, { s: 12 });
      }
    }
    /* Outside the circle: still help to find it, without counting it. */
    var AU = around(),
      A0 = null;
    AU.forEach(function (p) {
      var q = nowPos(p),
        l = Sky.look(o, q.lat, q.lon, q.alt),
        g = P(l.az, l.el);
      if (!A0 || g.off < A0.g.off) A0 = { p: p, g: g, l: l };
      if (!g.front || g.x < -30 || g.x > W + 30 || g.y < -30 || g.y > H + 30) return;
      x.globalAlpha = 0.8;
      box(g.x, g.y, 9, HALO, 5);
      box(g.x, g.y, 9, '#fff', 2);
      x.globalAlpha = 1;
      label(name(p), g.x, g.y + 24, { b: 1, s: 13 });
      label('à ' + fr(l.d) + '\u00a0km, hors de ton cercle', g.x, g.y + 42, { s: 12 });
    });
    if (!s && A0) T = A0.g;
    if (s && s.rec && !T && s.p) T = P(s.p.az, s.p.el);
    var good = T && T.off < 6;
    scope(T, good);
    cue(T, good);
    if (good && !locked) {
      locked = true;
      N.buzz();
    }
    if (T && T.off > 9) locked = false;
    if (camErr) hint = camErr;
    else if (aligned)
      hint = 'Glisse vers la gauche ou la droite pour poser le repère sur l\u2019avion, ou le rond jaune sur le Soleil';
    else if (accuracy < 2) hint = 'Boussole imprécise : dessine des 8 avec le téléphone';
    else if (!s)
      hint = A0
        ? name(A0.p) + ' en vue, à ' + fr(A0.l.d) + '\u00a0km. Il comptera s\u2019il entre dans ton cercle.'
        : 'Rien en vue pour l\u2019instant';
    if ($('hint').textContent !== hint) $('hint').textContent = hint;
  }
  function camStart() {
    camErr = '';
    var v = $('cam');
    if (!navigator.mediaDevices) {
      camErr = 'Caméra indisponible';
      return;
    }
    var base = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    navigator.mediaDevices
      .getUserMedia({ video: Object.assign({ facingMode: { ideal: 'environment' } }, base) })
      .then(function (st) {
        return navigator.mediaDevices.enumerateDevices().then(function (d) {
          var m = d.find(function (q) {
              return q.kind === 'videoinput' && /camera2? 0,.*back/i.test(q.label);
            }),
            cur = st.getVideoTracks()[0];
          if (!m || m.label === cur.label) return st;
          cur.stop();
          return navigator.mediaDevices.getUserMedia({
            video: Object.assign({ deviceId: { exact: m.deviceId } }, base),
          });
        });
      })
      .then(function (st) {
        if (view !== 'aim' || !active) {
          st.getTracks().forEach(function (t) {
            t.stop();
          });
          return;
        }
        camStop();
        v.srcObject = st;
        camOn = true;
        v.play().catch(function () {});
      })
      .catch(function () {
        camErr = 'Caméra bloquée : autorise-la dans les réglages du téléphone';
      });
  }
  function camStop() {
    var v = $('cam');
    if (v.srcObject) {
      v.srcObject.getTracks().forEach(function (t) {
        t.stop();
      });
      v.srcObject = null;
    }
    camOn = false;
  }
  window.__cam = function (ok) {
    if (ok) camStart();
    else camErr = 'Sans caméra, suis les repères et la flèche';
  };
  $('cal').onclick = function () {
    aligned = !aligned;
    this.textContent = aligned ? 'C\u2019est calé' : 'Décalé ?';
    if (!aligned) toast('Viseur recalé');
  };
  function setView(v) {
    if (v === view) return;
    view = v;
    aligned = false;
    $('cal').textContent = 'Décalé ?';
    $('hint').textContent = '';
    if (v === 'aim') {
      focal = N.focal();
      var o = home();
      declination = N.declination(o.lat, o.lon, o.alt);
      N.sensors(true);
      N.askCamera();
    } else {
      N.sensors(false);
      camStop();
    }
    updSats();
    render();
  }
  /* Tap: choose a target; drag in the viewfinder: realign the compass. */
  var pts = {},
    tap0 = 0;
  function mid() {
    var k = Object.keys(pts),
      a = pts[k[0]],
      b = pts[k[1]] || a;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), n: k.length };
  }
  function zoomAt(X, Y, d) {
    var k = S(),
      wx = cam.x + (X - W / 2) / k,
      wy = cam.y + (Y - CY()) / k;
    cam.z = clampZ(cam.z + d);
    k = S();
    cam.x = wx - (X - W / 2) / k;
    cam.y = wy - (Y - CY()) / k;
  }
  cv.addEventListener('pointerdown', function (e) {
    var r = cv.getBoundingClientRect();
    pts[e.pointerId] = { x: e.clientX - r.left, y: e.clientY - r.top };
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (_) {}
    if (!drag) drag = { x: e.clientX, y: e.clientY, mv: 0, a: cfg.azOff, e: cfg.elOff };
    drag.m = mid();
    if (drag.m.n > 1) drag.mv = 1;
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag || !pts[e.pointerId]) return;
    var r = cv.getBoundingClientRect(),
      dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    pts[e.pointerId] = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (!drag.mv && Math.hypot(dx, dy) > 10) {
      drag.mv = 1;
      drag.m = mid();
      if (view === 'map') {
        mode = 'free';
        render();
      }
    }
    if (!drag.mv) return;
    if (view === 'map') {
      var m = mid(),
        o = drag.m;
      goal = null;
      cam.x -= (m.x - o.x) / S();
      cam.y -= (m.y - o.y) / S();
      if (m.n > 1 && o.n > 1 && o.d > 10 && m.d > 10) zoomAt(m.x, m.y, Math.log2(m.d / o.d));
      cam.x -= Math.floor(cam.x);
      cam.y = Math.max(0.02, Math.min(0.98, cam.y));
      drag.m = m;
      return;
    }
    /* Only during a requested realignment, and only left and right: the height comes from gravity, which is never wrong. */ if (
      rot &&
      aligned
    ) {
      var k = 57.3 / f0(),
        el = Math.min(60, Math.abs(Sky.aim(rot).el));
      cfg.azOff = ((drag.a + (dx * k) / Math.cos(el / 57.3) + 540) % 360) - 180;
    }
  });
  function up(e) {
    delete pts[e.pointerId];
    if (!drag) return;
    if (Object.keys(pts).length) {
      drag.m = mid();
      return;
    }
    var d = drag;
    drag = null;
    if (d.mv) {
      if (view === 'aim' && aligned) save(false);
      return;
    }
    if (e.type !== 'pointerup') return;
    var r = cv.getBoundingClientRect(),
      X = e.clientX - r.left,
      Y = e.clientY - r.top,
      b = null,
      bd = 34;
    hits.forEach(function (h) {
      var q = Math.hypot(h[0] - X, h[1] - Y);
      if (q < bd) {
        bd = q;
        b = h[2];
      }
    });
    if (b) choose(b);
    if (!b && view === 'map' && Date.now() - tap0 < 320) {
      tap0 = 0;
      var k = S(),
        nz = clampZ(cam.z + 1.5),
        k2 = 256 * Math.pow(2, nz);
      goal = { x: cam.x + (X - W / 2) * (1 / k - 1 / k2), y: cam.y + (Y - CY()) * (1 / k - 1 / k2), z: nz };
      mode = 'free';
      render();
    } else tap0 = Date.now();
  }
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  function frame() {
    if (active && home() && $('set').hidden && $('hg').hidden && $('po').hidden) {
      size();
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (view === 'aim') drawAim();
      else drawMap();
    }
    requestAnimationFrame(frame);
  }
  /* ── position ── */
  window.__loc = function (l, err) {
    if (l) {
      var o = me;
      me = { lat: l.lat, lon: l.lon, alt: l.alt || 50 };
      locErr = '';
      $('welcome').hidden = true;
      if (!started) start();
      else {
        if (o && Sky.km(o.lat, o.lon, me.lat, me.lon) > 5) poll();
        if (satFor && Sky.km(satFor.lat, satFor.lon, me.lat, me.lon) > 50) loadSats();
      }
      return;
    }
    if (me)
      locErr =
        err === 'denied'
          ? 'Position refusée : dernière position connue'
          : 'Localisation coupée : dernière position connue';
    else ask(err);
  };
  /* ── pages ── */
  function ask(err) {
    $('welcome').hidden = false;
    $('welcome').innerHTML =
      '<img src="logo.png" alt="Zénith" width="72" height="72" style="margin-bottom:auto"><h2 aria-label="Lève la tête"><span class="big" id="wa"></span><span class="big" id="wb"></span></h2><p>' +
      (err === 'off'
        ? 'La localisation du téléphone est coupée. Active-la, puis réessaie.'
        : err === 'denied'
          ? 'Sans ta position, impossible de savoir ce qui passe au-dessus de toi. Autorise-la dans les réglages de l\u2019appli.'
          : 'Recherche de ta position.') +
      '</p>' +
      (err
        ? '<button class="btn main" id="w1">Réessayer</button><button class="btn" id="w2">Ouvrir les réglages de l\u2019appli</button>'
        : '');
    document.fonts
      .load('800 40px Anybody')
      .catch(function () {})
      .then(function () {
        if ($('wa')) {
          var WF = { px: 48, top: 60, a: FIT[cfg.theme].a, b: FIT[cfg.theme].b };
          big1($('wa'), 'Lève', WF);
          big1($('wb'), 'la tête', WF);
        }
      });
    if (err) {
      $('w1').onclick = function () {
        N.follow();
      };
      $('w2').onclick = function () {
        N.details();
      };
    }
  }
  function sw(k, t, d) {
    return (
      '<button class="row" role="switch" aria-checked="' +
      !!cfg[k] +
      '" data-sw="' +
      k +
      '"><span><b>' +
      t +
      '</b>' +
      (d || '') +
      '</span><span class="sw"></span></button>'
    );
  }
  function chips(k, a) {
    return (
      '<div class="opt">' +
      a
        .map(function (v) {
          return (
            '<button data-k="' +
            k +
            '" data-n="' +
            v[0] +
            '" class="' +
            (cfg[k] === v[0] ? 'on' : '') +
            '">' +
            v[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  /* Settings: a short home page (appearance, then one line per subject with its state), and one page per subject.
     What needs an action is said at the top; nothing is repeated from one page to another. */
  var thX = null,
    PG = '',
    PY = 0,
    PAGES = {
      updates: ['Mises à jour', ''],
      notif: ['Notifications', ''],
      custom: ['Personnaliser', 'notif'],
      watch: ['Appli fermée', ''],
      models: ['Modèles 3D', ''],
      help: ['Dépannage', ''],
      sources: ['Crédits et licences', ''],
      licence: ['Licence', 'sources'],
      life: ['Conditions et vie privée', ''],
      language: ['Langue', ''],
      services: ['Services d\u2019avions', ''],
      copyInfo: ['Copie de sécurité', ''],
    };
  var IC = {
    services:
      'M12 12.500V21M8.500 21h7M12 12.500a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200M8.100 14.800a5.500 5.500 0 0 1 0-7.800M15.900 7a5.500 5.500 0 0 1 0 7.800M5.300 17.600a9.500 9.500 0 0 1 0-13.400M18.700 4.200a9.500 9.500 0 0 1 0 13.400',
    updates: 'M12 3v11M8 10.500l4 4 4-4M5 19h14',
    copyInfo: 'M4 7h16v13H4zM8 7V4h8v3M12 11v5M9.500 13.500h5',
    language:
      'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 2.500 4 5.500 4 9s-1 6.500-4 9M12 3c-3 2.500-4 5.500-4 9s1 6.500 4 9',
    life: 'M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6zM9 12l2.200 2.200L15 10',
    notif: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21.500h4',
    custom: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4',
    watch: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z',
    models: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',
    help: 'M14.500 6.500a4 4 0 0 0-5.300 5L4 16.700 7.300 20l5.200-5.200a4 4 0 0 0 5-5.300L15 12l-3-3z',
    sources: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5.500M12 7.500v.1',
    ok: 'M5 12.500l5 5L19 7',
    ko: 'M12 4L2.500 20h19zM12 10v4.500M12 17.300v.1',
  };
  function ico(k) {
    return '<svg class="li0" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[k] + '"/></svg>';
  }
  var CHV = '<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  function row(k, v, w) {
    return (
      '<button class="ln" data-pg="' +
      k +
      '">' +
      ico(k) +
      '<span><b>' +
      PAGES[k][0] +
      '</b><small' +
      (w ? ' class="al"' : '') +
      '>' +
      v +
      '</small></span>' +
      CHV +
      '</button>'
    );
  }
  function act(id, t, d) {
    return (
      '<button class="ln" id="' +
      id +
      '"><span><b>' +
      t +
      '</b>' +
      (d ? '<small>' + d + '</small>' : '') +
      '</span>' +
      CHV +
      '</button>'
    );
  }
  function permissionRow(ok, id, t, d, v) {
    return ok
      ? '<div class="ln">' + ico('ok') + '<span><b>' + t + '</b><small>' + v + '</small></span></div>'
      : '<button class="ln" id="' +
          id +
          '">' +
          ico('ko') +
          '<span><b>' +
          t +
          '</b><small class="al">' +
          d +
          '</small></span><em>Autoriser</em></button>';
  }
  /* "Aircraft services" page: who answers, how many requests today, test them all. */
  var TST = {};
  function serv() {
    try {
      return JSON.parse(N.services());
    } catch (e) {
      return {};
    }
  }
  function serviceCount() {
    var E = serv(),
      n = SRV.filter(function (s) {
        var e = E[s[0]];
        return e && e.ok && Date.now() - e.ok < 864e5;
      }).length;
    return n ? n + ' sur ' + SRV.length + ' ont répondu depuis 24\u00a0h' : 'Voir qui répond';
  }
  function servicesPage() {
    var E = serv(),
      fi = N.hasFi && N.hasFi(),
      now = Date.now();
    return (
      '<p class="txt0">Zénith interroge le premier, vérifie avec les autres et passe au suivant dès qu\u2019un service ne répond plus.</p><div class="bx grl">' +
      SRV.map(function (s, i) {
        var e = E[s[0]] || {},
          t = TST[s[0]],
          d;
        if (i === 1 && !fi) return info2(s[1], 'Demande une clé gratuite, voir plus bas', '\u2013');
        d =
          e.max && e.n >= e.max
            ? 'Budget du jour utilisé, reprend cette nuit'
            : e.pause > now
              ? (e.code === 429
                  ? 'Limite atteinte, reprend à '
                  : e.code < 500
                    ? 'Accès refusé, nouvel essai à '
                    : 'En panne, nouvel essai à ') + hms(e.pause)
              : e.ok
                ? 'A répondu ' + (now - e.ok < 6e4 ? 'à l\u2019instant' : 'à ' + hms(e.ok))
                : 'Pas encore de réponse';
        if (e.n)
          d +=
            ', ' +
            e.n +
            (e.n > 1 ? ' demandes' : ' demande') +
            (e.max ? ' sur ' + fr(e.max) : '') +
            ' aujourd\u2019hui';
        return info2(s[1], d, t == null ? (e.ok && now - e.ok < 36e5 && !(e.pause > now) ? 'OK' : '\u2013') : t);
      }).join('') +
      '</div><button class="btn main" id="svt">Tester tous les services</button>' +
      '<h3>Clé FlyItalyADSB</h3>' +
      (fi
        ? '<div class="bx grl">' + act('svx', 'Retirer la clé') + '</div>'
        : '<p class="txt0">Facultative et gratuite : un service de plus, avec 300\u00a0000 demandes par mois.</p><div class="bx grl">' +
          act('svo', '1. Créer la clé', 'Avec ton e-mail, sur flyitalyadsb.com') +
          '</div><input id="svi" class="cle" type="password" autocomplete="off" placeholder="2. Coller la clé ici" aria-label="Clé FlyItalyADSB"><button class="btn main" id="svk">3. Enregistrer la clé</button><p class="txt0">Elle reste sur ce téléphone.</p>')
    );
  }
  function hms(t) {
    var d = new Date(t);
    return d.getHours() + '\u00a0h\u00a0' + ('0' + d.getMinutes()).slice(-2);
  }
  function testServ() {
    var h = home();
    if (!h) {
      toast('Position inconnue');
      return;
    }
    if (N.retryServices) N.retryServices();
    var q = [h.lat.toFixed(2), h.lon.toFixed(2)];
    TST = {};
    function finished(k, v) {
      TST[k] = v;
      if (PG === 'services' && !$('set').hidden) {
        var y = $('set').scrollTop,
          z = $('svi') && $('svi').value;
        settings();
        if (z) $('svi').value = z;
        $('set').scrollTop = y;
      }
    }
    SRV.forEach(function (s, i) {
      if (i === 1 && !(N.hasFi && N.hasFi())) return;
      TST[s[0]] = '…';
      get(RADAR[i] ? RADAR[i](q) : /sondehub/.test(s[0]) ? urlSondes(q) : urlOgn(q))
        .then(function (t) {
          var n = RADAR[i]
            ? airborne(parse(JSON.parse(t)))
            : /sondehub/.test(s[0])
              ? balloonsondes(JSON.parse(t), Date.now()).length
              : ogn(t).length;
          finished(s[0], n + (n > 1 ? ' vus' : ' vu'));
        })
        .catch(function (e) {
          finished(s[0], e === -1 ? 'Pause' : e === 429 ? 'Limite' : e >= 500 ? 'En panne' : e >= 400 ? 'Refusé' : 'Muet');
        });
    });
    settings();
  }
  function info2(t, d, v) {
    return '<div class="ln"><span><b>' + t + '</b><small>' + d + '</small></span><em class="v">' + v + '</em></div>';
  }
  function missing(h) {
    return !cfg.alerts && !cfg.issAlerts && !cfg.collect
      ? 0
      : (h.notif ? 0 : 1) + (h.battery ? 0 : 1) + (h.always ? 0 : 1);
  }
  function va(p) {
    var s = $('set');
    if (!PG) PY = s.scrollTop;
    PG = p;
    settings();
    s.scrollTop = p ? 0 : PY;
    if (p === 'updates') Maj.check(false, 6e4);
  }
  function settings() {
    var h = JSON.parse(N.health()),
      p = $('set'),
      any = cfg.alerts || cfg.issAlerts || cfg.collect,
      mq = missing(h),
      o = '';
    p.hidden = false;
    if (!PG)
      o =
        (N.updateState ? Maj.notices(ico('updates'), CHV) : '') +
        (mq
          ? '<button class="avis" data-pg="watch">' +
            ico('ko') +
            '<span><b>Zénith peut rater des passages</b><small>' +
            (mq > 1 ? mq + ' autorisations manquent' : 'Une autorisation manque') +
            ' pour travailler appli fermée.</small></span>' +
            CHV +
            '</button>'
          : '') +
        '<h3>Apparence</h3><div id="ths">' +
        TH.map(function (t, i) {
          return (
            '<button data-th="' +
            t[0] +
            '" class="' +
            (cfg.theme === t[0] ? 'on' : '') +
            '" aria-pressed="' +
            (cfg.theme === t[0]) +
            '"><img alt="" src="th' +
            (i + 1) +
            '.webp">' +
            t[1] +
            '</button>'
          );
        }).join('') +
        '</div>' +
        '<div class="bx grl"><div class="ln du"><span><b>Image des appareils</b></span>' +
        chips('img', [
          ['3d', '3D'],
          ['photo', 'Photo'],
        ]) +
        '</div>' +
        row('language', cfg.lang ? languageName(cfg.lang) : PHR('Automatique, {0}', languageName(LG))) +
        '</div>' +
        '<h3>Passages</h3><div class="bx grl">' +
        row('notif', Notif.resume()) +
        row(
          'watch',
          !any
            ? 'Zénith s\u2019arrête quand tu la fermes'
            : mq
              ? mq > 1
                ? mq + ' autorisations manquent'
                : 'Une autorisation manque'
              : 'Zénith veille, tout est autorisé',
          mq,
        ) +
        '</div>' +
        '<h3>Appli</h3><div class="bx grl">' +
        (N.updateState ? row('updates', Maj.resume(), Maj.isNew()) : '') +
        row('models', 'Mis à jour tout seuls') +
        row('help', 'Viseur et avions simulés') +
        row('services', N.services ? serviceCount() : '') +
        row('copyInfo', 'Pour changer de téléphone') +
        row('sources', 'Sources, auteurs et logiciels') +
        row('life', 'Gratuite, non commerciale, sans compte') +
        '</div>';
    else if (PG === 'notif')
      o =
        Notif.page() +
        (any && N.hideOngoing
          ? '<h3>Notification permanente</h3><p class="txt0">Android oblige Zénith à afficher « Zénith veille » quand l\u2019appli est fermée. Pour la cacher, touche le bouton puis coupe « Surveillance en cours ». Les annonces continuent.</p><div class="bx grl">' +
            act('s5', 'Masquer « Zénith veille »') +
            '</div>'
          : '');
    else if (PG === 'custom') o = Notif.custom();
    else if (PG === 'watch')
      o =
        '<div class="bx grl">' +
        sw('collect', 'Compléter ma collection', 'Zénith compte tout ce qui passe, en silence, jour et nuit') +
        '</div>' +
        (any
          ? '<h3>Autorisations</h3><div class="bx grl">' +
            permissionRow(h.notif, 's1', 'Notifications', 'Sans elles, aucune annonce', 'Autorisées') +
            (N.ios ? '' : permissionRow(h.battery, 's2', 'Batterie', 'Samsung peut arrêter la veille', 'Sans restriction')) +
            permissionRow(h.always, 's4', 'Position', 'Choisis « Toujours autoriser »', 'Toujours autorisée') +
            '</div>' +
            (N.ios
              ? '<p class="txt0">Laisse Zénith en arrière-plan. Si tu la fermes en la balayant vers le haut, iOS arrête la veille.</p>'
              : '') +
            (cfg.alerts || cfg.collect
              ? '<h3>Batterie</h3><p class="txt0">' +
                power() +
                '</p>' +
                (N.ios
                  ? ''
                  : '<div class="bx grl">' + act('s6', 'Consommation exacte', 'Dans les réglages Android') + '</div>')
              : '')
          : '');
    else if (PG === 'updates') o = Maj.page(act, sw, permissionRow);
    else if (PG === 'models')
      o =
        '<p class="txt0" id="lvst">' +
        esc(Live.text()) +
        '</p>' +
        '<div class="bx grl">' +
        act('lvc', 'Vérifier maintenant') +
        (Refus.n() ? act('lvr', PHR('Remettre les images retirées ({0})', Refus.n())) : '') +
        '</div>';
    else if (PG === 'services') o = servicesPage();
    else if (PG === 'help')
      o =
        '<div class="bx grl">' +
        act('s7', 'Remettre le viseur à zéro', 'Annule tes recalages') +
        act(
          's8',
          demo ? 'Revenir aux vrais avions' : 'Voir des avions simulés',
          demo ? '' : 'Pour essayer quand le ciel est vide',
        ) +
        '</div>';
    else if (PG === 'copyInfo')
      o =
        '<p class="txt0">Ta collection, tes réglages et ton profil d\u2019ami dans un fichier. Garde-le pour toi : il contient aussi ta dernière position.</p><div class="bx grl">' +
        act('cpe', 'Enregistrer une copie') +
        act('cpr', 'Reprendre une copie', 'Remplace ce qui est dans l\u2019appli') +
        '</div>';
    else if (PG === 'language')
      o =
        '<div class="bx grl lgs">' +
        [['', 'Automatique', languageName(N.phoneLanguage ? N.phoneLanguage() : 'fr')]]
          .concat(
            LANGS.map(function (l) {
              return [l[0], l[1], ''];
            }),
          )
          .map(function (l) {
            var a = (cfg.lang || '') === l[0];
            return (
              '<button class="ln" role="radio" aria-checked="' +
              a +
              '" data-k="lang" data-n="' +
              l[0] +
              '"><span><b lang="' +
              l[0] +
              '">' +
              l[1] +
              '</b>' +
              (l[2] ? '<small>' + PHR('Celle du téléphone : {0}', l[2]) + '</small>' : '') +
              '</span>' +
              (a ? ico('ok') : '') +
              '</button>'
            );
          })
          .join('') +
        '</div>';
    else if (PG === 'life') o = Credits.life();
    else if (PG === 'licence') o = '<p class="txt0 lict" id="lict"></p>';
    else o = Credits.page();
    p.innerHTML =
      '<div class="hd">' +
      (PG
        ? '<button class="ic" id="sb" aria-label="Retour"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button>'
        : '') +
      '<h2 aria-label="' +
      (PG ? PAGES[PG][0] : 'Réglages') +
      '"><span class="big" id="st"></span></h2></div><div class="rg' +
      (PG ? ' sp0' : '') +
      '">' +
      o +
      '</div>';
    var F0 = FIT[cfg.theme];
    big1(
      $('st'),
      PG ? PAGES[PG][0] : 'Réglages',
      Object.assign({ cut: PG ? 56 : 0 }, F0, PG ? { px: 26, top: 28 } : {}),
    );
    if ($('ths')) {
      var tx = thX;
      if (tx == null) {
        var on1 = $('ths').querySelector('.on');
        tx = on1 ? on1.offsetLeft - innerWidth / 2 + 52 : 0;
      }
      $('ths').scrollLeft = tx;
      $('ths').onscroll = function () {
        thX = this.scrollLeft;
      };
      $('ths').onclick = function (e) {
        var b = e.target.closest('[data-th]');
        if (b) {
          var y = p.scrollTop;
          setTheme(b.dataset.th);
          p.scrollTop = y;
        }
      };
    }
    paint();
    function on(i, f) {
      if ($(i)) $(i).onclick = f;
    }
    on('sb', function () {
      va(PAGES[PG][1]);
    });
    on('cpe', function () {
      Col.save && Col.save();
      var o = {};
      PAGEM.forEach(function (k) {
        var v = cacheRaw(k);
        if (v) o[k] = v;
      });
      N.saveBackup(JSON.stringify(o));
    });
    on('cpr', function () {
      N.openBackup();
    });
    on('svt', testServ);
    on('lvr', function () {
      Refus.empty();
      toast('Images remises');
      setTimeout(function () {
        location.reload();
      }, 900);
    });
    on('svo', function () {
      N.open('https://flyitalyadsb.com/data/api/');
    });
    on('svk', function () {
      var v = $('svi').value.trim();
      if (!/^\S{12,200}$/.test(v)) {
        toast('Ça ne ressemble pas à une clé');
        return;
      }
      if (N.setFi(v) === false) {
        toast('Clé non enregistrée');
        return;
      }
      $('svi').value = '';
      settings();
      testServ();
    });
    on('svx', function () {
      N.setFi('');
      settings();
      toast('Clé retirée');
    });
    on('lvc', function () {
      Live.check(true);
    });
    Maj.clicks(on);
    on('s1', function () {
      N.askNotif ? N.askNotif() : N.appSettings();
    });
    on('s2', function () {
      N.askBattery();
    });
    on('s5', function () {
      N.hideOngoing();
    });
    on('s6', function () {
      toast('Touche « Batterie »');
      N.appSettings();
    });
    on('s4', function () {
      N.askAlways();
    });
    on('s7', function () {
      cfg.azOff = cfg.elOff = 0;
      save(false);
      toast('Recalage annulé');
    });
    on('s8', function () {
      demo = !demo;
      planes = {};
      meta = {};
      sel = null;
      lastOk = 0;
      closeSet();
      poll();
      pick();
      render();
    });
  }
  $('set').addEventListener('change', function (e) {
    if (Notif.choice(e)) {
      save(true);
      var y = $('set').scrollTop;
      settings();
      $('set').scrollTop = y;
    }
  });
  $('set').addEventListener('click', function (e) {
    if (PG === 'sources' && Credits.handleClick(e, va)) return;
    var pb = e.target.closest('[data-pg]');
    if (pb) {
      va(pb.dataset.pg);
      return;
    }
    var nf = Notif.handleClick(e);
    if (nf) {
      if (nf === 3) toast('Garde au moins un choix');
      if (nf === 4) save(true);
      if (nf === 1 && e.target.id === 'ntest') toast('Exemple envoyé');
      if (nf > 1 && nf !== 3) {
        var yn = $('set').scrollTop;
        settings();
        $('set').scrollTop = yn;
      }
      return;
    }
    var b = e.target.closest('[data-sw],[data-k]');
    if (!b) return;
    var y = $('set').scrollTop;
    if (b.dataset.sw) cfg[b.dataset.sw] = !cfg[b.dataset.sw];
    else cfg[b.dataset.k] = b.dataset.k === 'img' || b.dataset.k === 'lang' ? b.dataset.n : +b.dataset.n;
    save(true);
    if (b.dataset.k === 'lang') {
      try {
        sessionStorage.setItem('regl', '1');
      } catch (x) {}
      location.reload();
      return;
    }
    settings();
    $('set').scrollTop = y;
  });
  /* What the background watch really did in 24 h; the battery percentage itself is only known by Android. */
  function power() {
    var n = 0,
      ms = 0,
      h0 = 1e12,
      o = {};
    try {
      o = JSON.parse(N.watchStats ? N.watchStats() : '{}');
    } catch (e) {}
    Object.keys(o).forEach(function (k) {
      n += o[k][0];
      ms += o[k][1];
      h0 = Math.min(h0, +k);
    });
    if (n < 2) return 'La veille vient de démarrer : reviens dans quelques heures.';
    var h = Math.max(1, Math.min(24, Math.round(Date.now() / 36e5 - h0)));
    return (
      'Ces ' +
      (h > 1 ? h + ' dernières heures' : 'dernières 60 minutes') +
      ' : ' +
      fr(n) +
      ' relevés, ' +
      (ms < 6e4 ? Math.round(ms / 1e3) + ' s' : fr(ms / 6e4) + '\u00a0min') +
      ' d\u2019activité. Le reste du temps, Zénith laisse le téléphone dormir.'
    );
  }
  function closeSet() {
    thX = null;
    $('set').hidden = true;
    render();
    setTimeout(present, 250);
  }
  window.__back = function () {
    if (window.Hangar && Hangar.back()) return true;
    if (window.Amis && Amis.back()) return true;
    if (!$('set').hidden) {
      if (PG) va(PAGES[PG][1]);
      else closeSet();
      return true;
    }
    if (view === 'aim') {
      setView('map');
      return true;
    }
    return false;
  };
  window.__resume = function (a) {
    var was = active;
    active = a;
    if (a) {
      if (!home()) {
        N.follow();
        return;
      }
      if (!was) {
        if (Date.now() - lastUp > 12e4) big = true;
        away();
        if (sats.length) scanSats();
      }
      Live.check();
      Maj.check();
      seed();
      poll(true);
      if (!$('set').hidden) settings();
      if (view === 'aim') N.askCamera();
      if (!passes.length || Date.now() - satAt > 36e5) {
        satAt = Date.now();
        loadSats();
      }
    } else {
      Col.save();
      here();
      camStop();
    }
  };
  var pending = '',
    satAt = 0;
  window.__target = function () {
    var t = N.takeTarget();
    if (!t) return;
    $('set').hidden = true;
    if (t.indexOf('lien:') === 0) {
      if (!$('hg').hidden) Hangar.close();
      Amis.linkTo(t.slice(5));
      return;
    }
    if (!$('po').hidden) Amis.close();
    if (t === 'maj') {
      if (!$('hg').hidden) Hangar.close();
      va('updates');
      Maj.check(true);
      return;
    }
    if (t.indexOf('vu:') === 0) {
      away();
      t = t.slice(3);
      if (Col.has('v', t) && window.Hangar) {
        shown = ABSI.n;
        propose();
        Hangar.open({ vu: t });
        return;
      }
    }
    pending = t;
    apply();
  };
  function apply() {
    if (!pending) return;
    if (pending.indexOf('sat:') === 0) {
      if (!sats.length) return;
      var ps = pending;
      pending = '';
      if (!followLink(ps)) toast('Cet objet n\u2019est plus suivi : ses coordonnées manquent.');
      return;
    }
    if (live(pending)) {
      var pd = pending;
      pending = '';
      if (window.Hangar && !$('hg').hidden) Hangar.close();
      choose(pd);
    }
  }
  var told = 0;
  function seed() {
    /* Left over from an opening more than a minute ago: these aircraft are far away. */ var nw = Date.now();
    Object.keys(planes).forEach(function (k) {
      if (nw - planes[k].seen > 6e4) delete planes[k];
    });
    if (nw - lastOk > 6e4) lastOk = 0;
    try {
      var t = JSON.parse(N.tracks()),
        C = N.knownTypes ? JSON.parse(N.knownTypes() || '{}') : {};
      Object.keys(t).forEach(function (k) {
        var p =
            planes[k] ||
            (planes[k] = {
              id: k,
              tr: [],
              seen: 0,
              t: 0,
              lat: 0,
              lon: 0,
              alt: 0,
              gs: 0,
              track: 0,
              vs: 0,
              call: '',
              reg: '',
              type: '',
              desc: '',
            }),
          f = p.tr.length ? p.tr[p.tr.length - 1][3] : 0;
        t[k].forEach(function (q) {
          if (q[3] > f) p.tr.push(q);
        });
        if (!p.seen) {
          var z = p.tr[p.tr.length - 1];
          p.lat = z[0];
          p.lon = z[1];
          p.alt = z[2];
          p.t = z[3];
          p.seen = z[3];
          var c = C[k] || [],
            v = Col.get('v', k) || {},
            m = measurePass(p);
          p.type = c[0] || v.type || '';
          p.call = c[1] || '';
          p.reg = c[2] || v.reg || '';
          /* Heading and speed from its track; without a track, a dot, never an aircraft at 0 km/h facing north. */ if (
            m &&
            m.v > 25
          ) {
            p.gs = m.v;
            p.track = m.c;
            p.sur = 1;
          }
          p.blur = !p.sur;
        }
      });
    } catch (e) {}
  }
  /* Demo */
  var d0 = 0;
  function demoTick() {
    var h = home(),
      t = Date.now() / 1000;
    d0 = d0 || t;
    ingest(
      [
        [0, -9, 4, 95, 250, 9800, 'A20N', 'DEMO1', 'F-DEMO'],
        [1, 6, 9, 200, 410, 33000, 'B77W', 'DEMO2', 'F-GDEM'],
        [2, -3, -7, 40, 120, 2600, 'EC45', 'DEMO3', 'F-ZDEM'],
      ].map(function (a) {
        var q = Sky.move(
          h.lat + a[2] / 110.57,
          h.lon + a[1] / (111.32 * Math.cos(h.lat / 57.3)),
          a[4],
          a[3],
          (t - d0) % 240,
        );
        return {
          hex: 'demo' + a[0],
          lat: q[0],
          lon: q[1],
          track: a[3],
          gs: a[4],
          alt_geom: a[5],
          baro_rate: a[0] ? 0 : -900,
          t: a[6],
          flight: a[7],
          r: a[8],
        };
      }),
    );
    lastOk = Date.now();
    pick();
    render();
  }
  var started = false;
  function start() {
    if (N.inset) {
      insetTop = N.inset() / (window.devicePixelRatio || 1);
      document.documentElement.style.setProperty('--top', insetTop + 'px');
    }
    Promise.all(
      [
        '800 40px Anybody',
        '400 12px B612',
        '700 12px B612',
        '800 20px Schibsted',
        '600 20px Mona',
        'italic 900 40px Archivo',
        '800 15px Archivo',
        '300 40px Hanken',
      ].map(function (f) {
        return document.fonts.load(f, 'aéłş');
      }),
    ).then(function () {
      ready = true;
      fits = {};
      $('c1').dataset.t = $('c2').dataset.t = '';
      render();
    });
    size();
    render();
    seed();
    poll();
    satAt = Date.now();
    loadSats();
    if (started) return;
    started = true;
    base();
    setTimeout(fillPics, 12000);
    if (cfg.ver !== 33 && !demo) {
      /* Notified for each pass in the circle, collection kept while the app is closed. */ cfg.quiet = true;
      if (cfg.ver === 32) {
        cfg.ver = 33;
        save(true);
      } else {
        cfg.ver = 33;
        cfg.collect = true;
        Notif.get(cfg).on = true;
        Notif.sync(cfg);
        save(true);
      }
    }
    setInterval(function () {
      poll();
      apply();
    }, 6000);
    setInterval(function () {
      if (!active) return;
      if (Date.now() - lastUp > 9000) here();
      updSats();
      countSatellites();
      if ($('set').hidden) render();
    }, 1000);
    requestAnimationFrame(frame);
  }
  window.ZENITH = {
    present: present,
    badgeDot: badgeDot,
    sideText: sideText,
    metresText: metresText,
    me: home,
    get: getJ,
    esc: esc,
    fr: fr,
    name: name,
    wiki: wiki,
    wikiq: wikiq,
    modele: model,
    commonsPhoto: commonsPhoto,
    phototype: phototype,
    exact: exact,
    forget: function (id) {
      if (meta[id]) meta[id].photo = null;
    },
    sats: function () {
      return sats;
    },
    satAll: function () {
      return satAll;
    },
    around: around,
    catchUp: catchUp,
    nearest: nearest,
    abs: function () {
      return { l: ABS, i: ABSI };
    },
    absSeen: function () {
      shown = ABSI.n;
    },
    planes: function () {
      return sorted();
    },
    light: function (tr) {
      return lightFor({ track: tr || 0 });
    },
    weather: WEATHER,
    toast: toast,
    paint: function () {
      skyKey = '';
      paint();
    },
    redraw: function () {
      if (me) render();
    },
    big1: big1,
    FIT: FIT,
    cfg: cfg,
    passes: function () {
      return passes;
    },
    visibleOnes: function () {
      return visibleOnes;
    },
    when: when,
    le: le,
    select: choose,
  };
  window.__maj = function () {
    Maj.badge();
    if (!$('set').hidden && (PG === 'updates' || !PG)) {
      var y = $('set').scrollTop;
      settings();
      $('set').scrollTop = y;
    }
  };
  window.__collect = collect;
  window.__here = function (t) {
    lastUp = t;
  };
  window.__away = away;
  window.__dbg = {
    unseen: function (L) {
      passes = L;
      unseen();
      return cfg.passes;
    },
    skies: skies,
    flightOf: flightOf,
    itinerary: itinerary,
    ingest: ingest,
    collect: collect,
    repair: repair,
    planes: planes,
    get mode() {
      return mode;
    },
    nowPos: nowPos,
    ingest: ingest,
    size: function () {
      return [W, H];
    },
    items: items,
    meta: function () {
      return meta;
    },
    routeOf: routeOf,
    WEATHER: WEATHER,
    P: P,
    setTheme: setTheme,
    get s() {
      return {
        me: me,
        cam: cam,
        goal: goal,
        tiles: tiles,
        sel: sel,
        view: view,
        planes: planes,
        sats: sats,
        visibleOnes: visibleOnes,
        passes: passes,
        cfg: cfg,
        hits: hits,
      };
    },
  };
  if (cfg.theme === 'altitude') cfg.theme = 'affiche';
  if (
    !TH.some(function (t) {
      return t[0] === cfg.theme;
    })
  )
    cfg.theme = 'ciel';
  document.body.className = 't-' + cfg.theme + ' map';
  room();
  ask();
  try {
    if (sessionStorage.getItem('regl')) {
      sessionStorage.removeItem('regl');
      settings();
    }
  } catch (e) {}
  try {
    var lp = JSON.parse(N.lastPos());
    if (lp) window.__loc(lp);
  } catch (e) {}
  away();
  N.follow();
  window.__target();
  Maj.badge();
  Live.check();
  setTimeout(catchUp, 1500);
  setTimeout(Maj.check, 4000);
  setInterval(function () {
    if (active) Maj.check();
  }, 18e4);
})();
