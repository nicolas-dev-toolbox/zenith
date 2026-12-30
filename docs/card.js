/* The Zénith card: a crest whose tip is the zenith. The rarer, the higher: ground mist, morning, altitude, dusk, full sun, space.
   The sun climbs with the level; the circles around it are those of the app's map. Everything is drawn here, in SVG, once and for all. */
var Card = (function () {
  var OUTLINE =
    'M16 34Q16 27 23 25.5L143 5.2Q150 4 157 5.2L277 25.5Q284 27 284 34V436Q284 443 277 444.5L157 464.8Q150 466 143 464.8L23 444.5Q16 443 16 436Z';
  /* sky (top, middle, bottom), sun [y, radius, colour], relief, frame [light, dark], panel */
  var LEVELS = [
    null,
    {
      c: ['#6f828e', '#a9b8c0', '#dfe6e8'],
      s: [236, 34, '#f4f3ea'],
      r: ['#8b9aa2', '#6d7c85', '#51606a'],
      f: ['#dfe6ea', '#7c8a93', '#aeb9c0'],
      p: ['#33414a', '#232e36'],
    },
    {
      c: ['#0f6d64', '#5cbd8d', '#e9f3b4'],
      s: [206, 36, '#fff7c2'],
      r: ['#3f9a72', '#237657', '#12543f'],
      f: ['#d9ffe6', '#2a9465', '#8fe0b3'],
      p: ['#0f4a38', '#082f25'],
    },
    {
      c: ['#0a2f8f', '#2b7de0', '#b5e4ff'],
      s: [172, 38, '#ffffff'],
      n: ['#ffffff', '#e3f2ff', '#b9dbfa'],
      f: ['#e2f2ff', '#2f6fe0', '#9ccbff'],
      p: ['#0b3384', '#061f57'],
    },
    {
      c: ['#1b0b4a', '#8a35c4', '#ff9d86'],
      s: [140, 42, '#ffe0b8'],
      n: ['#ffd0de', '#e39ad8', '#a562cc'],
      e: 22,
      f: ['#f6dcff', '#8b3fe0', '#d59cff'],
      p: ['#3b1376', '#220a49'],
    },
    {
      c: ['#8a3d00', '#f0a51c', '#fff1b0'],
      s: [106, 50, '#fffbe6'],
      n: ['#fffbe4', '#ffe69a', '#f7c453'],
      y: 1,
      f: ['#fffbe0', '#d18a0a', '#ffe07a'],
      p: ['#5e3200', '#3a1d00'],
    },
    {
      c: ['#02010a', '#1b0a45', '#5a1f8f'],
      s: [72, 30, '#ffffff'],
      e: 90,
      t: 1,
      f: ['#ffd1ec', '#6b3cff', '#7ff3ff'],
      p: ['#170a3a', '#090318'],
    },
  ];
  function rnd(s) {
    return function () {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
  }
  function clouds(y, a, col, r) {
    var shape = '<g fill="' + col + '"><rect y="' + (y + 4) + '" width="300" height="230"/>';
    for (var x = -10; x <= 310;) {
      var q = a * (0.5 + r() * 0.75);
      shape +=
        '<ellipse cx="' +
        x.toFixed(0) +
        '" cy="' +
        (y + 6).toFixed(0) +
        '" rx="' +
        (q * 1.35).toFixed(1) +
        '" ry="' +
        q.toFixed(1) +
        '"/>';
      x += q * 1.5;
    }
    return shape + '</g>';
  }
  function relief(y, a, col, r) {
    var d = 'M0 ' + (y + r() * a);
    for (var x = 0; x <= 300; x += 50)
      d += 'L' + (x + 22) + ' ' + (y - a * r()) + 'L' + (x + 50) + ' ' + (y + a * 0.6 * r());
    return '<path d="' + d + 'V470H0Z" fill="' + col + '"/>';
  }
  /* Versions: the sky, the frame and the panel stay those of the level (different backgrounds hid the rarity). Only the star changes, plus one light detail. v = night veil, d = star in place of the sun, x = in front. */
  function stars(r, n, h) {
    var o = '';
    for (var i = 0; i < n; i++)
      o +=
        '<circle cx="' +
        (r() * 300).toFixed(1) +
        '" cy="' +
        (r() * h).toFixed(1) +
        '" r="' +
        (0.6 + r() * 1.2).toFixed(2) +
        '" fill="#fff" opacity="' +
        (0.4 + r() * 0.6).toFixed(2) +
        '"/>';
    return o;
  }
  var BACKGROUNDS = {
    1: {
      v: 0.34,
      d: function (y, q, r) {
        return (
          stars(r, 44, 250) +
          '<path transform="translate(150 ' +
          y +
          ') scale(' +
          (q / 40).toFixed(2) +
          ')" d="M14-46A48 48 0 1 0 46 20A40 40 0 0 1 14-46Z" fill="#fff3c9"/>'
        );
      },
    },
    2: {
      x: function (r) {
        var o = '';
        for (var i = 0; i < 8; i++)
          o +=
            '<path d="M' +
            (r() * 190).toFixed(0) +
            ' ' +
            (96 + i * 20) +
            'h' +
            (50 + r() * 70).toFixed(0) +
            '" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>';
        return o;
      },
    },
    4: {
      x: function (r, s) {
        var horizon = s[0],
          thickness = s[1] * 1.45,
          base = thickness + 18;
        return (
          '<path d="M150 ' +
          (horizon - base) +
          'V' +
          (horizon - thickness) +
          'M150 ' +
          (horizon + thickness) +
          'V' +
          (horizon + base) +
          'M' +
          (150 - base) +
          ' ' +
          horizon +
          'H' +
          (150 - thickness) +
          'M' +
          (150 + thickness) +
          ' ' +
          horizon +
          'H' +
          (150 + base) +
          '" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
        );
      },
    },
    8: {
      d: function (y, thickness) {
        var shape =
          '<clipPath id="so"><rect width="300" height="' +
          (y + thickness * 0.35) +
          '"/></clipPath><circle cx="150" cy="' +
          y +
          '" r="' +
          thickness * 1.35 +
          '" fill="#ffd98a" clip-path="url(#so)"/>';
        for (var i = 0; i < 4; i++)
          shape +=
            '<path d="M' +
            (150 - thickness * (1.15 - i * 0.24)) +
            ' ' +
            (y + thickness * 0.35 + 9 + i * 9) +
            'h' +
            thickness * (2.3 - i * 0.48) +
            '" stroke="#ffd98a" stroke-width="4" stroke-linecap="round" opacity="' +
            (0.95 - i * 0.17) +
            '"/>';
        return shape;
      },
    },
    16: {
      v: 0.3,
      x: function (r, s) {
        var o = '',
          i;
        for (i = 0; i < 22; i++)
          o +=
            '<path d="M' +
            (r() * 320).toFixed(0) +
            ' ' +
            (40 + r() * 220).toFixed(0) +
            'l-7 21" stroke="#fff" stroke-width="1.4" opacity=".45"/>';
        return (
          o +
          '<path transform="translate(30 -4)" d="M206 58L176 118H196L170 186L232 102H208L228 58Z" fill="#fff2a0" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'
        );
      },
    },
    32: {
      v: 0.3,
      d: function (y, q, r) {
        var k = ((q * 1.5) / 82).toFixed(2);
        return (
          stars(r, 26, 250) +
          '<g transform="translate(150 ' +
          y +
          ') scale(' +
          k +
          ')"><circle r="82" fill="#fbf6df"/><g fill="#ddd5b2"><circle cx="-28" cy="-22" r="16"/><circle cx="22" cy="-34" r="10"/><circle cx="18" cy="24" r="20"/><circle cx="-32" cy="32" r="9"/><circle cx="48" cy="0" r="8"/></g></g>'
        );
      },
    },
    64: {
      x: function (r) {
        var o = '';
        for (var i = 0; i < 46; i++)
          o +=
            '<circle cx="' +
            (r() * 300).toFixed(1) +
            '" cy="' +
            (r() * 280).toFixed(1) +
            '" r="' +
            (1.4 + r() * 3).toFixed(1) +
            '" fill="#fff" opacity=".9"/>';
        return o;
      },
    },
    /* Eyewitness: the corners of the viewfinder around the star. */
    128: {
      x: function (r, star) {
        var o = '',
          half = 62;
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].forEach(function (c) {
          var x = 150 + c[0] * half,
            y = Math.max(96, star[0]) + c[1] * half;
          o += 'M' + (x - c[0] * 24) + ' ' + y + 'H' + x + 'V' + (y - c[1] * 24);
        });
        return (
          '<path d="' +
          o +
          '" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        );
      },
    },
    /* Relay: two places joined by the same flight. */
    256: {
      x: function () {
        return '<path d="M44 236Q150 40 256 236" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 11"/><g fill="#ffd75e" stroke="#fff" stroke-width="3"><circle cx="44" cy="240" r="10"/><circle cx="256" cy="240" r="10"/></g>';
      },
    },
    /* Forecast: the curve of the days, and the point that was right. */
    512: {
      x: function () {
        return '<path d="M40 232L92 196L136 214L184 150L222 172L262 108" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="262" cy="108" r="13" fill="none" stroke="#ffd75e" stroke-width="5"/><circle cx="262" cy="108" r="4" fill="#ffd75e"/>';
      },
    },
  };
  /* Monthly series: a palette and a pattern per month. */
  var PATTERNS = [
    [['#0d3b66', '#5fb0dc', '#eafaff'], 'flake'],
    [['#5a1846', '#d9487d', '#ffd9e4'], 'heart'],
    [['#1f5c3a', '#79c267', '#f3ffd0'], 'leaf'],
    [['#2b6fa8', '#8fd3ee', '#ffe9f2'], 'flower'],
    [['#0f6b57', '#5fd0a0', '#fff6bd'], 'flower'],
    [['#0a6fb5', '#35c2e0', '#fff2a6'], 'sunburst'],
    [['#c2410c', '#ffab2e', '#fff3b8'], 'sunburst'],
    [['#00578a', '#12b5c9', '#ffe7a8'], 'wave'],
    [['#6b2f0a', '#d98324', '#ffe8b8'], 'leaf'],
    [['#331047', '#c2491d', '#ffc15a'], 'leaf'],
    [['#27324a', '#7488a6', '#e8d8c8'], 'drop'],
    [['#0b2f2a', '#b3202e', '#ffe2a0'], 'star'],
  ];
  var EMBLEMS = {
    flake: 'M0-9V9M-8-4.500L8 4.500M-8 4.500L8-4.500',
    heart: 'M0 8C-14-2-7-11 0-4C7-11 14-2 0 8Z',
    leaf: 'M0 9C-10 2-7-8 0-10C7-8 10 2 0 9ZM0 9V-4',
    flower: 'M0-9A4 4 0 0 1 4-3A4 4 0 0 1 8 3A4 4 0 0 1 2 6A4 4 0 0 1-5 6A4 4 0 0 1-8 0A4 4 0 0 1-4-4A4 4 0 0 1 0-9Z',
    sunburst: 'M0-5A5 5 0 1 1 0 5A5 5 0 1 1 0-5ZM0-10V-7M0 7V10M-10 0H-7M7 0H10',
    wave: 'M-10 2Q-5-7 0 2T10 2',
    drop: 'M0-10C6-2 7 2 5 5A6 6 0 0 1-5 5C-7 2-6-2 0-10Z',
    star: 'M0-10L2.700-3.200L10-3L4.200 1.500L6.200 8.500L0 4.400L-6.200 8.500L-4.200 1.500L-10-3L-2.700-3.200Z',
  };
  function month(m) {
    var q = PATTERNS[m],
      isWide = /flake|wave/.test(q[1]);
    function motif(x, y, k, a) {
      return (
        '<path d="' +
        EMBLEMS[q[1]] +
        '" transform="translate(' +
        x.toFixed(0) +
        ' ' +
        y.toFixed(0) +
        ') rotate(' +
        a.toFixed(0) +
        ') scale(' +
        k +
        ')" fill="' +
        (isWide ? 'none' : '#fff') +
        '" stroke="#fff" stroke-width="' +
        (isWide ? 2 : 0.8) +
        '" stroke-linecap="round" stroke-linejoin="round"/>'
      );
    }
    return {
      x: function (r, s0) {
        var o = '<g opacity=".9">';
        for (var i = 0; i < 12; i++) {
          var a = (i / 12) * 6.2832;
          o += motif(150 + Math.cos(a) * 112, 150 + Math.sin(a) * 100, 1.1, a * 57.3 + 90);
        }
        return o + '</g>';
      },
      b: function () {
        var o = '';
        for (var i = 0; i < 4; i++) {
          o += motif(29, 356 + i * 21, 0.55, 0) + motif(271, 356 + i * 21, 0.55, 0);
        }
        return o;
      },
    };
  }
  /* Gold card (last evolution): a gold line inside the frame; the colour of the level stays everywhere. */
  function aspect(z, v, or) {
    var n = Object.assign({}, LEVELS[z]),
      w = !v ? null : typeof v === 'string' ? month(+v.slice(5) - 1) : BACKGROUNDS[v];
    if (w) {
      n.vo = w.v;
      n.d = w.d;
      n.x = w.x;
      n.b = w.b;
    }
    n.or = or;
    return n;
  }
  function scene(z, level) {
    level = level || LEVELS[z];
    var random = rnd(77 * z + 5),
      shape = '',
      horizon = level.s,
      i;
    if (level.vo) shape += '<rect width="300" height="310" fill="#03061a" opacity="' + level.vo + '"/>';
    if (level.e)
      for (i = 0; i < level.e; i++)
        shape +=
          '<circle cx="' +
          (random() * 300).toFixed(1) +
          '" cy="' +
          (random() * (level.t ? 300 : 150)).toFixed(1) +
          '" r="' +
          (0.5 + random() * 1.1).toFixed(2) +
          '" fill="#fff" opacity="' +
          (0.35 + random() * 0.6).toFixed(2) +
          '"/>';
    if (level.y)
      for (i = 0; i < 24; i++) {
        var a = (i * 15 * Math.PI) / 180,
          b = a + 0.075;
        shape +=
          '<path d="M150 ' +
          horizon[0] +
          'L' +
          (150 + 420 * Math.cos(a)).toFixed(0) +
          ' ' +
          (horizon[0] + 420 * Math.sin(a)).toFixed(0) +
          'L' +
          (150 + 420 * Math.cos(b)).toFixed(0) +
          ' ' +
          (horizon[0] + 420 * Math.sin(b)).toFixed(0) +
          'Z" fill="#fff6c9" opacity=".34"/>';
      }
    shape += '<circle cx="150" cy="' + horizon[0] + '" r="' + horizon[1] * 3.4 + '" fill="url(#h)"/>';
    [1.9, 2.9, 4.1].forEach(function (k) {
      shape +=
        '<circle cx="150" cy="' +
        horizon[0] +
        '" r="' +
        (horizon[1] * k).toFixed(0) +
        '" fill="none" stroke="#fff" stroke-width="1.2" opacity="' +
        (0.62 - k * 0.1).toFixed(2) +
        '"/>';
    });
    if (level.d) shape += level.d(horizon[0], horizon[1], random);
    else shape += '<circle cx="150" cy="' + horizon[0] + '" r="' + horizon[1] + '" fill="' + horizon[2] + '"/>';
    if (level.r)
      shape +=
        relief(250, 26, level.r[0], random) + relief(268, 22, level.r[1], random) + relief(286, 14, level.r[2], random);
    if (level.n)
      shape +=
        clouds(246, 30, level.n[2], random) + clouds(264, 26, level.n[1], random) + clouds(284, 20, level.n[0], random);
    if (level.t)
      shape +=
        '<path d="M-20 214Q70 150 130 196T320 150V200Q220 236 150 222T-20 262Z" fill="url(#au)" opacity=".75"/><circle cx="150" cy="560" r="300" fill="#0b2f7a"/><circle cx="150" cy="560" r="300" fill="none" stroke="#7ff3ff" stroke-width="5" opacity=".9"/><circle cx="150" cy="560" r="306" fill="none" stroke="#7ff3ff" stroke-width="12" opacity=".25"/>';
    if (level.x) shape += level.x(random, horizon);
    return shape;
  }
  /* Frame: each level gains a part. Gem at the top (rare), fins (epic), crown of rays (legendary), gems at the shoulders and foot (mythic).
     At the bottom, six diamonds: as many lit as the level, to read the rarity without knowing the colours. */
  var GLOWS = [null, '#dfe8ee', '#5df0a6', '#5aa6ff', '#c070ff', '#ffc23d', '#ff6fd8'];
  function gemShape(x, y, w, h, c) {
    return (
      '<path d="M' +
      x +
      ' ' +
      (y - h) +
      'L' +
      (x + w) +
      ' ' +
      y +
      'L' +
      x +
      ' ' +
      (y + h) +
      'L' +
      (x - w) +
      ' ' +
      y +
      'Z" fill="' +
      c +
      '" stroke="#fff" stroke-width="1.4"/><path d="M' +
      x +
      ' ' +
      (y - h) +
      'L' +
      (x + w * 0.45) +
      ' ' +
      y +
      'L' +
      x +
      ' ' +
      (y + h) +
      'L' +
      (x - w) +
      ' ' +
      y +
      'Z" fill="#fff" opacity=".38"/>'
    );
  }
  function ornament(level, look) {
    look = look || LEVELS[level];
    var shape = '',
      i;
    if (level > 4)
      [
        [42, 23],
        [70, 18.4],
        [98, 13.8],
        [124, 9.5],
      ].forEach(function (point, i) {
        var height = [7, 9, 10, 8][i];
        shape +=
          '<path d="M' +
          (point[0] - 6) +
          ' ' +
          (point[1] + 1) +
          'L' +
          point[0] +
          ' ' +
          (point[1] - height) +
          'L' +
          (point[0] + 6) +
          ' ' +
          (point[1] - 1) +
          'ZM' +
          (300 - point[0] + 6) +
          ' ' +
          (point[1] + 1) +
          'L' +
          (300 - point[0]) +
          ' ' +
          (point[1] - height) +
          'L' +
          (300 - point[0] - 6) +
          ' ' +
          (point[1] - 1) +
          'Z" fill="url(#f)"/>';
      });
    if (level > 3)
      shape += '<path d="M15 176L3 214V262L15 300L10 238ZM285 176L297 214V262L285 300L290 238Z" fill="url(#f)"/>';
    if (level > 1)
      for (i = 0; i < 2; i++)
        shape +=
          '<path d="M' +
          (i ? 272 : 28) +
          ' ' +
          (level > 2 ? 64 : 52) +
          'V38L' +
          (i ? 246 : 54) +
          ' 33" fill="none" stroke="' +
          look.f[0] +
          '" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>';
    if (level > 2) shape += gemShape(150, 21, level > 4 ? 15 : 12, level > 4 ? 19 : 16, GLOWS[level]);
    if (level > 5)
      shape +=
        gemShape(17, 30, 8, 11, '#7ff3ff') +
        gemShape(283, 30, 8, 11, '#7ff3ff') +
        gemShape(17, 440, 7, 10, '#ffd75e') +
        gemShape(283, 440, 7, 10, '#ffd75e');
    shape +=
      '<path d="M106 441H194V456L150 462L106 456Z" fill="' +
      look.p[1] +
      '" stroke="url(#f)" stroke-width="2" stroke-linejoin="round"/>';
    for (i = 0; i < 6; i++)
      shape +=
        '<path d="M' +
        (117.5 + i * 13) +
        ' 443.500l4.600 5.500-4.600 5.500-4.600-5.500z" ' +
        (i < level
          ? 'fill="' + GLOWS[level] + '" stroke="#fff" stroke-width=".8"'
          : 'fill="#000" fill-opacity=".3" stroke="#fff" stroke-opacity=".35" stroke-width=".8"') +
        '/>';
    return shape;
  }
  function aura(level) {
    var g =
        level === 6
          ? '<linearGradient id="q" x2="1" y2="1"><stop stop-color="#ff4d8d"/><stop offset=".25" stop-color="#ffcf4d"/><stop offset=".5" stop-color="#4dffb0"/><stop offset=".75" stop-color="#39b8ff"/><stop offset="1" stop-color="#a35bff"/></linearGradient>'
          : '',
      stroke = level === 6 ? 'url(#q)' : GLOWS[level];
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-90 -90 480 650"><defs>' +
      g +
      '<filter id="b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="30"/></filter><filter id="d" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter></defs><path d="' +
      OUTLINE +
      '" fill="' +
      stroke +
      '" stroke="' +
      stroke +
      '" stroke-width="' +
      (14 + level * 6) +
      '" filter="url(#b)" opacity=".85"/><path d="' +
      OUTLINE +
      '" fill="none" stroke="' +
      stroke +
      '" stroke-width="' +
      (8 + level * 2) +
      '" filter="url(#d)"/></svg>'
    );
  }
  function ring() {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><path d="' +
      OUTLINE +
      '" fill="none" stroke="#000" stroke-width="8"/></svg>'
    );
  }
  function svg(level, m) {
    var look = m || LEVELS[level];
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><defs><clipPath id="c"><path d="' +
      OUTLINE +
      '"/></clipPath><linearGradient id="g" x2="0" y2="1"><stop stop-color="' +
      look.c[0] +
      '"/><stop offset=".34" stop-color="' +
      look.c[1] +
      '"/><stop offset=".62" stop-color="' +
      look.c[2] +
      '"/></linearGradient><radialGradient id="h"><stop stop-color="' +
      look.s[2] +
      '" stop-opacity=".85"/><stop offset="1" stop-color="' +
      look.s[2] +
      '" stop-opacity="0"/></radialGradient><linearGradient id="au"><stop stop-color="#17f0b5"/><stop offset=".5" stop-color="#5b8cff"/><stop offset="1" stop-color="#ff5fb8"/></linearGradient><linearGradient id="f" x2="1" y2="1"><stop stop-color="' +
      look.f[0] +
      '"/><stop offset=".3" stop-color="' +
      look.f[1] +
      '"/><stop offset=".5" stop-color="' +
      look.f[0] +
      '"/><stop offset=".72" stop-color="' +
      look.f[1] +
      '"/><stop offset="1" stop-color="' +
      look.f[2] +
      '"/></linearGradient><linearGradient id="p" x2="0" y2="1"><stop stop-color="' +
      look.p[0] +
      '"/><stop offset="1" stop-color="' +
      look.p[1] +
      '"/></linearGradient><filter id="lu" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs>' +
      (level > 2
        ? '<path d="' +
          OUTLINE +
          '" fill="none" stroke="' +
          (level === 6 ? 'url(#au)' : GLOWS[level]) +
          '" stroke-width="9" filter="url(#lu)"/>'
        : '') +
      '<g clip-path="url(#c)"><rect width="300" height="470" fill="url(#g)"/>' +
      scene(level, look) +
      '<path d="M0 300L150 276L300 300V470H0Z" fill="url(#p)"/>' +
      (look.b ? look.b() : '') +
      '<path d="M0 300L150 276L300 300" fill="none" stroke="url(#f)" stroke-width="3"/></g><path d="' +
      OUTLINE +
      '" fill="none" stroke="url(#f)" stroke-width="' +
      (level > 3 ? 9 : 7) +
      '"/><path d="' +
      OUTLINE +
      '" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1" transform="translate(150 235) scale(.955 .972) translate(-150 -235)"/>' +
      (level > 2
        ? '<path d="' +
          OUTLINE +
          '" fill="none" stroke="' +
          look.f[0] +
          '" stroke-opacity=".75" stroke-width="1.3" transform="translate(150 235) scale(.925 .953) translate(-150 -235)"/>'
        : '') +
      (look.or
        ? '<path d="' +
          OUTLINE +
          '" fill="none" stroke="#4a2c00" stroke-opacity=".5" stroke-width="6" transform="translate(150 235) scale(.93 .957) translate(-150 -235)"/><path d="' +
          OUTLINE +
          '" fill="none" stroke="#ffd970" stroke-width="3.6" transform="translate(150 235) scale(.93 .957) translate(-150 -235)"/>'
        : '') +
      ornament(level, look) +
      '</svg>'
    );
  }
  /* Not seen yet: the same crest, empty. */
  function hollow() {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><path d="' +
      OUTLINE +
      '" fill="#7f8b96" fill-opacity=".16" stroke="#8b97a2" stroke-opacity=".75" stroke-width="2.5" stroke-dasharray="7 7"/><circle cx="150" cy="150" r="46" fill="none" stroke="#8b97a2" stroke-opacity=".4"/><circle cx="150" cy="150" r="88" fill="none" stroke="#8b97a2" stroke-opacity=".25"/></svg>'
    );
  }
  /* Back of the cards and front of the pack: the logo, an aircraft before the sun, in the centre of the circles. */
  var PLANE_OUTLINE =
    'M50 4c4 0 5 10 5 20v14l38 24v8L55 60v20l12 9v5l-17-4-17 4v-5l12-9V60L7 70v-8l38-24V24c0-10 1-20 5-20z';
  /* The back tells the climb: the six layers of sky, from the ground to space, engraved around the sun; the aircraft climbs to the tip. */
  function cardBack() {
    var view = {};

    view.C = [
      [430, '#2c3943', '#45545f'],
      [362, '#0c4a3c', '#1c7a5c'],
      [298, '#0c3591', '#2768d8'],
      [236, '#3a1482', '#7a35c9'],
      [176, '#8a4a00', '#e79b1c'],
      [118, '#0b0626', '#2a1160'],
    ];

    view.shape = '';
    view.centerX = 150;
    view.centerY = 66;
    view.defs = '';
    engraveRings(view);
    engraveRays(view);
    view.shape += '<circle cx="150" cy="66" r="34" fill="#ff8a3c"/><circle cx="150" cy="66" r="26" fill="#ffcf6b"/>';
    /* Trail then aircraft, climbing. */
    view.shape +=
      '<path d="M143 470C141 392 141 330 146 262H154C159 330 159 392 157 470Z" fill="url(#tr)"/><g transform="translate(150 212) scale(1.34) translate(-50 -50)"><path d="' +
      PLANE_OUTLINE +
      '" fill="#04102b" opacity=".4" transform="translate(3 6)"/><path d="' +
      PLANE_OUTLINE +
      '" fill="#fff6e0"/><path d="M50 4c4 0 5 10 5 20v14l38 24v8L55 60v20l12 9v5l-17-4z" fill="#f0c67c"/></g>';
    /* Name plate. */
    view.shape +=
      '<path d="M0 334L150 312L300 334V470H0Z" fill="#081b45"/><path d="M0 334L150 312L300 334" fill="none" stroke="url(#f)" stroke-width="3"/><path d="M0 341L150 319L300 341" fill="none" stroke="#ffd98a" stroke-width=".9" opacity=".6"/>';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><defs><clipPath id="c"><path d="' +
      OUTLINE +
      '"/></clipPath>' +
      view.defs +
      '<linearGradient id="tr" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="f" x2="1" y2="1"><stop stop-color="#fff0c0"/><stop offset=".3" stop-color="#d8902f"/><stop offset=".5" stop-color="#fff4d2"/><stop offset=".72" stop-color="#c9782a"/><stop offset="1" stop-color="#ffe2a0"/></linearGradient></defs><g clip-path="url(#c)"><rect width="300" height="470" fill="#1c262e"/>' +
      view.shape +
      '</g><path d="' +
      OUTLINE +
      '" fill="none" stroke="url(#f)" stroke-width="8"/><path d="' +
      OUTLINE +
      '" fill="none" stroke="#ffe9bd" stroke-opacity=".5" stroke-width="1" transform="translate(150 235) scale(.945 .966) translate(-150 -235)"/></svg>'
    );
  }

  function engraveRings(view) {
    view.C.forEach(function (layer, n) {
      view.shape +=
        '<circle cx="150" cy="66" r="' +
        layer[0] +
        '" fill="url(#k' +
        n +
        ')"/><circle cx="150" cy="66" r="' +
        layer[0] +
        '" fill="none" stroke="#ffd98a" stroke-width="1.6" opacity=".85"/>';
      view.defs +=
        '<radialGradient id="k' +
        n +
        '" gradientUnits="userSpaceOnUse" cx="150" cy="66" r="' +
        layer[0] +
        '"><stop offset="' +
        ((layer[0] - 64) / layer[0]).toFixed(2) +
        '" stop-color="' +
        layer[2] +
        '"/><stop offset="1" stop-color="' +
        layer[1] +
        '"/></radialGradient>';
      /* Altimeter marks, fine engraving. */
      var m = Math.round(layer[0] / 2.6);
      for (view.angle = 0; view.angle < m; view.angle++) {
        var a = (Math.PI * view.angle) / (m - 1),
          l = view.angle % 5 ? 4 : 9,
          x = Math.cos(a),
          y = Math.sin(a);
        view.shape +=
          '<path d="M' +
          (view.centerX + x * (layer[0] - 2)).toFixed(1) +
          ' ' +
          (view.centerY + y * (layer[0] - 2)).toFixed(1) +
          'L' +
          (view.centerX + x * (layer[0] - 2 - l)).toFixed(1) +
          ' ' +
          (view.centerY + y * (layer[0] - 2 - l)).toFixed(1) +
          '" stroke="#ffd98a" stroke-width=".9" opacity=".55"/>';
      }
    });
  }

  function engraveRays(view) {
    for (view.i = 0; view.i < 36; view.i++) {
      var a2 = (view.i * 10 * Math.PI) / 180,
        l2 = view.i % 2 ? 66 : 94;
      view.shape +=
        '<path d="M' +
        (view.centerX + Math.cos(a2) * 40).toFixed(1) +
        ' ' +
        (view.centerY + Math.sin(a2) * 40).toFixed(1) +
        'L' +
        (view.centerX + Math.cos(a2) * l2).toFixed(1) +
        ' ' +
        (view.centerY + Math.sin(a2) * l2).toFixed(1) +
        '" stroke="#ffcf6b" stroke-width="' +
        (view.i % 2 ? 1.2 : 2.2) +
        '" stroke-linecap="round" opacity="' +
        (view.i % 2 ? 0.5 : 0.85) +
        '"/>';
    }
  }
  function uri(s) {
    return 'url("data:image/svg+xml,' + encodeURIComponent(s.replace(/(\d\.\d*?)0+(?=["\s])/g, '$1')) + '")';
  }
  /* Class of a card for a level, a version and gold; drawn on first request, only once. */
  var CACHE = {};
  function ornamentSpace(z, n) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><defs><linearGradient id="f" x2="1" y2="1"><stop stop-color="' +
      n.f[0] +
      '"/><stop offset=".5" stop-color="' +
      n.f[1] +
      '"/><stop offset="1" stop-color="' +
      n.f[2] +
      '"/></linearGradient></defs>' +
      ornament(z, n) +
      '</svg>'
    );
  }
  function cls(z, v, or) {
    if (!v && !or) return '';
    var c = 'cv-' + z + '-' + v + (or ? '-or' : '');
    if (!CACHE[c]) {
      CACHE[c] = 1;
      var n = aspect(z, v, or),
        e = document.createElement('style');
      e.textContent = '.' + c + '.' + c + '{--orn:' + uri(ornamentSpace(z, n)) + ';--face:' + uri(svg(z, n)) + '}';
      document.head.appendChild(e);
    }
    return c;
  }
  var style = document.createElement('style'),
    css = '';
  for (var level = 1; level < 7; level++)
    css +=
      '.z' +
      level +
      '{--orn:' +
      uri(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><defs><linearGradient id="f" x2="1" y2="1"><stop stop-color="' +
          LEVELS[level].f[0] +
          '"/><stop offset=".5" stop-color="' +
          LEVELS[level].f[1] +
          '"/><stop offset="1" stop-color="' +
          LEVELS[level].f[2] +
          '"/></linearGradient></defs>' +
          ornament(level) +
          '</svg>',
      ) +
      ';--face:' +
      uri(svg(level)) +
      ';--aura:' +
      uri(aura(level)) +
      '}';
  css += '.lk0{--face:' + uri(hollow()) + '}:root{--dos:' + uri(cardBack()) + ';--ring:' + uri(ring()) + '}';
  style.textContent = css;
  document.head.appendChild(style);
  /* Pack: card drawings painted once as images, before the opening. Otherwise the phone repaints heavy SVG for each card, and it stutters. */
  var PAINTS = {},
    ST2 = null;
  function paintOf(sel, variable) {
    var k = sel + variable;
    if (PAINTS[k]) return PAINTS[k];
    return (PAINTS[k] = new Promise(function (resolve) {
      var source = (
          variable === '--dos'
            ? getComputedStyle(document.documentElement)
            : (function () {
                var e = document.createElement('i');
                e.className = sel.replace(/\./g, ' ');
                document.body.appendChild(e);
                var s = getComputedStyle(e),
                  o = {
                    getPropertyValue: function () {
                      return x;
                    },
                  },
                  x = s.getPropertyValue(variable);
                e.remove();
                return o;
              })()
        )
          .getPropertyValue(variable)
          .trim(),
        address = /^url\((["']?)([\s\S]*)\1\)$/.exec(source);
      if (!address) return resolve();
      var image = new Image();
      image.onerror = resolve;
      image.onload = function () {
        var view = { sel: sel, variable: variable, resolve: resolve };

        var width = Math.round(
          Math.min(330, innerWidth * 0.82) *
            Math.min(3, window.devicePixelRatio || 1) *
            (variable === '--aura' ? 0.6 : 1),
        );

        var height = Math.round(
          ((width * (variable === '--aura' ? 1.6 : 1)) / (variable === '--aura' ? 1.6 : 1)) *
            (image.naturalHeight / image.naturalWidth || 470 / 300),
        );

        var shades = variable === '--dos' ? [0, 0.28, 0.45, 0.58] : [0];

        view.results = [];
        shades.forEach(function (n, j) {
          var c = document.createElement('canvas');
          c.width = width;
          c.height = height;
          var x = c.getContext('2d');
          x.drawImage(image, 0, 0, width, height);
          if (n) {
            x.globalCompositeOperation = 'source-atop';
            x.fillStyle = 'rgba(3,6,16,' + n + ')';
            x.fillRect(0, 0, width, height);
          }
          c.toBlob(
            function (b) {
              if (b) view.results[j] = URL.createObjectURL(b);
              if (++view.results.n === shades.length) installPictures(view);
            },
            'image/webp',
            0.92,
          );
        });
        view.results.n = 0;
      };
      image.src = address[2].replace(/\\(["'])/g, '$1');
    }));
  }

  function installPictures(view) {
    if (!ST2) {
      ST2 = document.createElement('style');
      document.head.appendChild(ST2);
    }
    ST2.appendChild(
      document.createTextNode(
        view.variable === '--dos'
          ? view.results
              .map(function (u, j) {
                return u
                  ? j
                    ? '.rv .tas.p' + j + '{background-image:url(' + u + ');filter:none}'
                    : '.rv{--dos:url(' + u + ')}'
                  : '';
              })
              .join('')
          : view.results[0]
            ? (/cv-/.test(view.sel) ? '.rv ' + view.sel + view.sel : '.rv.' + view.sel.slice(1) + ',.rv ' + view.sel) +
              '{' +
              view.variable +
              ':url(' +
              view.results[0] +
              ')}'
            : '',
      ),
    );
    view.resolve();
  }
  function prepare(L) {
    var P = [['.x', '--dos']];
    L.forEach(function (q) {
      P.push(['.z' + q.z, '--face'], ['.z' + q.z, '--aura'], ['.z' + q.z, '--orn']);
      if (q.c) P.push(['.' + q.c, '--face'], ['.' + q.c, '--orn']);
    });
    return P.reduce(function (p, q) {
      return p.then(function () {
        return paintOf(q[0], q[1]);
      });
    }, Promise.resolve());
  }
  return { N: LEVELS, svg: svg, cls: cls, prepare: prepare };
})();
