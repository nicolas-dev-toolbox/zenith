/* Sky geometry: azimuths, camera projection, Sun, satellites. No dependency on the DOM. */
var Sky = (function () {
  var R = Math.PI / 180,
    RE = 6371;
  function norm(a) {
    return ((a % 360) + 360) % 360;
  }
  function en(o, lat, lon) {
    return [(lon - o.lon) * 111.32 * Math.cos(o.lat * R), (lat - o.lat) * 110.57];
  }
  function look(o, lat, lon, altM) {
    var q = en(o, lat, lon),
      d = Math.hypot(q[0], q[1]),
      h = (altM - (o.alt || 0)) / 1000 - (d * d) / ((2 * RE * 7) / 6);
    return {
      az: norm(Math.atan2(q[0], q[1]) / R),
      el: Math.atan2(h, d) / R,
      d: d,
      range: Math.hypot(d, h),
      e: q[0],
      n: q[1],
    };
  }
  function move(lat, lon, gsKt, track, sec) {
    var k = ((gsKt * 1.852) / 3600) * sec;
    return [lat + (k * Math.cos(track * R)) / 110.57, lon + (k * Math.sin(track * R)) / (111.32 * Math.cos(lat * R))];
  }
  function km(a, b, c, d) {
    var s =
      Math.pow(Math.sin(((c - a) * R) / 2), 2) +
      Math.cos(a * R) * Math.cos(c * R) * Math.pow(Math.sin(((d - b) * R) / 2), 2);
    return 2 * RE * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  /* m = Android matrix device->world (East, magnetic North, Up); returns the direction in the device frame. */
  function toDev(m, azMag, el) {
    var c = Math.cos(el * R),
      w = [Math.sin(azMag * R) * c, Math.cos(azMag * R) * c, Math.sin(el * R)];
    return [0, 1, 2].map(function (j) {
      return m[j] * w[0] + m[3 + j] * w[1] + m[6 + j] * w[2];
    });
  }
  function aim(m) {
    var x = -m[2],
      y = -m[5],
      z = -m[8];
    return { az: norm(Math.atan2(x, y) / R), el: Math.asin(Math.max(-1, Math.min(1, z))) / R };
  }
  function project(m, azMag, el, f, W, H) {
    var d = toDev(m, azMag, el),
      z = -d[2],
      off = Math.acos(Math.max(-1, Math.min(1, z))) / R;
    return z > 0.05
      ? { x: W / 2 + (d[0] / z) * f, y: H / 2 - (d[1] / z) * f, front: true, off: off, dx: d[0], dy: -d[1] }
      : { front: false, off: off, dx: d[0], dy: -d[1] };
  }
  function sun(date) {
    var n = date / 864e5 + 2440587.5 - 2451545,
      L = (280.46 + 0.9856474 * n) * R,
      g = (357.528 + 0.9856003 * n) * R,
      l = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R,
      e = (23.439 - 4e-7 * n) * R;
    return [Math.cos(l), Math.cos(e) * Math.sin(l), Math.sin(e) * Math.sin(l)];
  }
  function sunAlt(o, date) {
    var s = sun(date),
      t = satellite.gstime(new Date(date)) + o.lon * R,
      c = Math.cos(o.lat * R);
    return Math.asin(c * Math.cos(t) * s[0] + c * Math.sin(t) * s[1] + Math.sin(o.lat * R) * s[2]) / R;
  }
  function sunPos(o, date) {
    var s = sun(date),
      t = satellite.gstime(new Date(date)) + o.lon * R,
      la = o.lat * R,
      X = Math.cos(t) * s[0] + Math.sin(t) * s[1],
      Y = -Math.sin(t) * s[0] + Math.cos(t) * s[1],
      Z = s[2];
    return {
      alt: Math.asin(Math.cos(la) * X + Math.sin(la) * Z) / R,
      az: norm(Math.atan2(Y, -Math.sin(la) * X + Math.cos(la) * Z) / R),
    };
  }
  /* Moon: direction (same frame as sun), within about half a degree; enough to know whether it is full and up. */
  function moon(date) {
    var T = (date / 864e5 + 2440587.5 - 2451545) / 36525,
      s = function (a, b) {
        return Math.sin((a + b * T) * R);
      },
      l =
        (218.32 +
          481267.881 * T +
          6.29 * s(135, 477198.87) -
          1.27 * s(259.3, -413335.36) +
          0.66 * s(235.7, 890534.22) +
          0.21 * s(269.9, 954397.74) -
          0.19 * s(357.5, 35999.05) -
          0.11 * s(186.5, 966404.03)) *
        R,
      b =
        (5.13 * s(93.3, 483202.02) +
          0.28 * s(228.2, 960400.89) -
          0.28 * s(318.3, 6003.15) -
          0.17 * s(217.6, -407332.21)) *
        R,
      e = 23.439 * R,
      x = Math.cos(b) * Math.cos(l),
      y = Math.cos(b) * Math.sin(l),
      z = Math.sin(b);
    return [x, y * Math.cos(e) - z * Math.sin(e), y * Math.sin(e) + z * Math.cos(e)];
  }
  /* Height of the Moon and distance to the Sun: 180° = full. */
  function moonPhase(o, date) {
    var s = moon(date),
      u = sun(date),
      t = satellite.gstime(new Date(date)) + o.lon * R,
      la = o.lat * R,
      X = Math.cos(t) * s[0] + Math.sin(t) * s[1];
    return {
      alt: Math.asin(Math.cos(la) * X + Math.sin(la) * s[2]) / R,
      gapTo: Math.acos(Math.max(-1, Math.min(1, s[0] * u[0] + s[1] * u[1] + s[2] * u[2]))) / R,
    };
  }
  function bearing(a, b, c, d) {
    var y = Math.sin((d - b) * R) * Math.cos(c * R),
      x = Math.cos(a * R) * Math.sin(c * R) - Math.sin(a * R) * Math.cos(c * R) * Math.cos((d - b) * R);
    return norm(Math.atan2(y, x) / R);
  }
  function turn(a, b) {
    return Math.abs(((a - b + 540) % 360) - 180);
  }
  /* Does the announced route fit what the aircraft does? Position, heading, altitude, climb. Returns a score (smaller = better) or null. */
  function fits(r, p) {
    var a = km(r.o.lat, r.o.lon, p.lat, p.lon),
      b = km(p.lat, p.lon, r.d.lat, r.d.lon),
      dd = km(r.o.lat, r.o.lon, r.d.lat, r.d.lon),
      near = Math.min(a, b),
      det = a + b - dd;
    if (dd < 40) return null;
    var limit = near < 90 ? Math.min(110, 2 * near + 15) : 30 + dd * 0.03;
    if (det > limit) return null;
    var h = turn(p.track, bearing(p.lat, p.lon, r.d.lat, r.d.lon));
    if (p.gs > 120) {
      if (near > 110 && h > 34) return null;
      if (b > 70 && a > 45 && h > 95) return null;
    }
    if (p.alt > 900 + a * 170 || p.alt > 1500 + b * 110)
      return null; /* Too high to have just taken off or be on approach. */
    if (b > 250 && a > 60 && p.alt < 2200 && dd > 400) return null; /* too low in the middle of a route */
    if (b < 70 && a > 150 && p.vs > 6) return null;
    if (a < 80 && b > 200 && p.vs < -6) return null;
    return det / limit + (h / 90) * (near > 60 ? 1 : 0.3);
  }
  function lit(r, s) {
    var d = r.x * s[0] + r.y * s[1] + r.z * s[2];
    return d > 0 || Math.hypot(r.x - d * s[0], r.y - d * s[1], r.z - d * s[2]) > RE;
  }
  function parse(txt, big) {
    var L = txt.split(/\r?\n/).filter(function (x) {
        return x.trim();
      }),
      out = [];
    for (var i = 0; i + 2 < L.length; i++)
      if (L[i + 1][0] === '1' && L[i + 2][0] === '2' && L[i][1] !== ' ') {
        try {
          var rec = satellite.twoline2satrec(L[i + 1], L[i + 2]);
          out.push({
            id: 'sat:' + parseInt(L[i + 1].slice(2, 7), 10),
            raw: L[i].trim(),
            name: nice(L[i].trim()),
            rec: rec,
            big: !!big,
          });
        } catch (e) {}
        i += 2;
      }
    return out;
  }
  function nice(n) {
    if (/^ISS \(ZARYA\)/.test(n)) return 'ISS';
    if (/^CSS \(TIANHE/.test(n)) return 'Tiangong station';
    if (/HST/.test(n)) return 'Hubble telescope';
    if (/R\/B/.test(n)) {
      /* The real name of the rocket rather than the American code (SL-14 = Tsyklon-3). */ var f =
        typeof Satcat !== 'undefined' && Satcat.rocket(n);
      return 'Rocket stage ' + (f ? f.n : n.replace(/\s*R\/B.*$/, ''));
    }
    var b = /^SPACEMOBILE-0*(\d+)/.exec(n);
    if (b) return 'BlueBird ' + b[1];
    return n.replace(/^COSMOS /, 'Cosmos ');
  }
  function sat(s, o, date, sunv) {
    var D = new Date(date),
      pv;
    try {
      pv = satellite.propagate(s.rec, D);
    } catch (e) {
      return null;
    }
    if (!pv || !pv.position) return null;
    var g = satellite.gstime(D),
      l = satellite.ecfToLookAngles(
        { latitude: o.lat * R, longitude: o.lon * R, height: (o.alt || 0) / 1000 },
        satellite.eciToEcf(pv.position, g),
      ),
      geo = satellite.eciToGeodetic(pv.position, g);
    return {
      az: norm(l.azimuth / R),
      el: l.elevation / R,
      range: l.rangeSat,
      lat: geo.latitude / R,
      lon: Math.atan2(Math.sin(geo.longitude), Math.cos(geo.longitude)) / R,
      h: geo.height,
      v: pv.velocity ? Math.hypot(pv.velocity.x, pv.velocity.y, pv.velocity.z) * 3600 : 0,
      lit: lit(pv.position, sunv || sun(date)),
    };
  }
  /* Passes visible to the naked eye: lit satellite, dark sky, more than 10° high. */
  function passes(s, o, from, hours) {
    var out = [],
      p = null,
      st = 20000;
    for (var t = from; t < from + hours * 36e5; t += st) {
      var q = sat(s, o, t),
        v = q && q.el > 10 && q.lit && sunAlt(o, t) < -6;
      if (v) {
        if (!p) p = { t: t, az: q.az, max: q.el, tm: t, azm: q.az, end: t, azEnd: q.az };
        if (q.el > p.max) {
          p.max = q.el;
          p.tm = t;
          p.azm = q.az;
        }
        p.end = t;
        p.azEnd = q.az;
      } else if (p) {
        if (p.end - p.t >= 60000) out.push(p);
        p = null;
      }
    }
    return out;
  }
  /* Overflights: moments when the ground point under the object passes within R0 km. One reading a minute, then narrowed to a tenth of a second. No light, time or weather involved. */
  function overflights(s, o, a, b, R0) {
    var out = [],
      st = 6e4;
    function f(t) {
      var q = Sky.sat(s, o, t);
      return q ? km(o.lat, o.lon, q.lat, q.lon) : 1e9;
    }
    var x = f(a - st),
      y = f(a);
    for (var t = a; t <= b + st; t += st) {
      var z = f(t + st);
      if (y < 700 && y <= x && y < z) {
        var l = t - st,
          h = t + st;
        while (h - l > 100) {
          var m = l + (h - l) / 3,
            n = h - (h - l) / 3;
          if (f(m) < f(n)) h = n;
          else l = m;
        }
        var c = (l + h) / 2,
          d = f(c);
        if (d <= R0 && c >= a && c < b) out.push({ t: c, d: d });
      }
      x = y;
      y = z;
    }
    return out;
  }
  function wx(lon) {
    return (lon + 180) / 360;
  }
  function wy(lat) {
    var a = Math.max(-85, Math.min(85, lat)) * R;
    return (1 - Math.log(Math.tan(a) + 1 / Math.cos(a)) / Math.PI) / 2;
  }
  function unx(x) {
    return x * 360 - 180;
  }
  function uny(y) {
    return Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / R;
  }
  function arc(a, b, c, d, n) {
    function v(la, lo) {
      return [Math.cos(la * R) * Math.cos(lo * R), Math.cos(la * R) * Math.sin(lo * R), Math.sin(la * R)];
    }
    var p = v(a, b),
      q = v(c, d),
      w = km(a, b, c, d) / RE,
      o = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n,
        k = w < 1e-6 ? 1 - t : Math.sin((1 - t) * w) / Math.sin(w),
        l = w < 1e-6 ? t : Math.sin(t * w) / Math.sin(w),
        x = k * p[0] + l * q[0],
        y = k * p[1] + l * q[1],
        z = k * p[2] + l * q[2];
      o.push([Math.atan2(z, Math.hypot(x, y)) / R, Math.atan2(y, x) / R]);
    }
    return o;
  }
  /* Smooth line from one point to another on the globe: leaves on heading ca and/or arrives on heading cb (null = shortest path). Never a kink at the aircraft. */
  function linkTo(a, b, c, d, ca, cb, n) {
    var w = km(a, b, c, d) / RE;
    if (w < 2e-4)
      return [
        [a, b],
        [c, d],
      ];
    function v(la, lo) {
      return [Math.cos(la * R) * Math.cos(lo * R), Math.cos(la * R) * Math.sin(lo * R), Math.sin(la * R)];
    }
    function tg(la, lo, az) {
      var N0 = [-Math.sin(la * R) * Math.cos(lo * R), -Math.sin(la * R) * Math.sin(lo * R), Math.cos(la * R)],
        E0 = [-Math.sin(lo * R), Math.cos(lo * R), 0],
        C = Math.cos(az * R),
        D = Math.sin(az * R);
      return [0, 1, 2].map(function (i) {
        return N0[i] * C + E0[i] * D;
      });
    }
    var dA = bearing(a, b, c, d),
      dB = norm(bearing(c, d, a, b) + 180),
      A = arc(a, b, c, d, n);
    /* Offset added to the shortest path, zero at both ends: the heading is respected near the aircraft, then the line joins the arc. */
    function ec(c0, dir) {
      return c0 == null ? 0 : Math.tan(Math.max(-70, Math.min(70, ((c0 - dir + 540) % 360) - 180)) * R);
    }
    var ea = ec(ca, dA),
      eb = ec(cb, dB),
      L = Math.min(w, 0.09);
    return A.map(function (q, i) {
      var t = i / n,
        s = t * w,
        z = w - s,
        k = ea * s * Math.pow(1 - t, 2) * Math.exp(-s / L) - eb * z * Math.pow(t, 2) * Math.exp(-z / L);
      if (!k) return q;
      var u = v(q[0], q[1]),
        az = t < 0.5 ? bearing(q[0], q[1], c, d) : norm(bearing(q[0], q[1], a, b) + 180),
        e = tg(q[0], q[1], az + 90),
        X = [0, 1, 2].map(function (j) {
          return u[j] + e[j] * k;
        });
      return [Math.atan2(X[2], Math.hypot(X[0], X[1])) / R, Math.atan2(X[1], X[0]) / R];
    });
  }
  /* Sky colour by height of the sun: [height, top, horizon]. Two families (dark ink by day, white by night), without fading between them so that the text stays readable. */
  var DAY = [
      [-2, '#9fb0d0', '#ffbf8c'],
      [3, '#8fb6da', '#ffd9a6'],
      [12, '#6fb0e6', '#cfe6ee'],
      [30, '#4f9fe8', '#a5d3f5'],
    ],
    NIGHT = [
      [-18, '#070d24', '#111d45'],
      [-12, '#0c1738', '#22336a'],
      [-6, '#1b2b5c', '#54488a'],
      [-2, '#2a3b70', '#7d4f7f'],
    ];
  function mix(a, b, t) {
    return (
      '#' +
      [1, 3, 5]
        .map(function (i) {
          var u = parseInt(a.substr(i, 2), 16),
            v = parseInt(b.substr(i, 2), 16);
          return ('0' + Math.round(u + (v - u) * t).toString(16)).slice(-2);
        })
        .join('')
    );
  }
  function tint(h, cloud) {
    var c = tint0(h),
      k = Math.max(0, Math.min(1, cloud || 0)) * 0.8;
    return k
      ? { a: mix(c.a, c.day ? '#8fa1b0' : '#232b3a', k), b: mix(c.b, c.day ? '#ccd3d8' : '#3a4150', k), day: c.day }
      : c;
  }
  function tint0(h) {
    var d = h >= -2,
      L = d ? DAY : NIGHT,
      n = L.length;
    if (h <= L[0][0]) return { a: L[0][1], b: L[0][2], day: d };
    for (var i = 1; i < n; i++)
      if (h < L[i][0]) {
        var t = (h - L[i - 1][0]) / (L[i][0] - L[i - 1][0]);
        return { a: mix(L[i - 1][1], L[i][1], t), b: mix(L[i - 1][2], L[i][2], t), day: d };
      }
    return { a: L[n - 1][1], b: L[n - 1][2], day: d };
  }
  var D8 = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  function dir(a) {
    return D8[Math.round(norm(a) / 45) % 8];
  }
  return {
    moonPhase: moonPhase,
    nice: nice,
    sunPos: sunPos,
    fits: fits,
    bearing: bearing,
    turn: turn,
    tint: tint,
    wx: wx,
    wy: wy,
    unx: unx,
    uny: uny,
    arc: arc,
    linkTo: linkTo,
    look: look,
    move: move,
    km: km,
    toDev: toDev,
    aim: aim,
    project: project,
    sun: sun,
    sunAlt: sunAlt,
    parse: parse,
    sat: sat,
    passes: passes,
    overflights: overflights,
    dir: dir,
    norm: norm,
    en: en,
  };
})();
