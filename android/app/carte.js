/* La carte Zénith : un écusson dont la pointe est le zénith. Plus c'est rare, plus on monte : brume au sol, matin, altitude, crépuscule, plein soleil, espace.
   Le soleil grimpe avec le niveau ; les cercles autour de lui sont ceux de la carte de l'appli. Tout est dessiné ici, en SVG, une fois pour toutes. */
var Carte = (function () {
  var P =
    'M16 34Q16 27 23 25.5L143 5.2Q150 4 157 5.2L277 25.5Q284 27 284 34V436Q284 443 277 444.5L157 464.8Q150 466 143 464.8L23 444.5Q16 443 16 436Z';
  /* ciel (haut, milieu, bas), soleil [y, rayon, couleur], relief, cadre [clair, sombre], panneau */
  var N = [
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
  function nuages(y, a, col, r) {
    var o = '<g fill="' + col + '"><rect y="' + (y + 4) + '" width="300" height="230"/>';
    for (var x = -10; x <= 310;) {
      var q = a * (0.5 + r() * 0.75);
      o +=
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
    return o + '</g>';
  }
  function relief(y, a, col, r) {
    var d = 'M0 ' + (y + r() * a);
    for (var x = 0; x <= 300; x += 50)
      d += 'L' + (x + 22) + ' ' + (y - a * r()) + 'L' + (x + 50) + ' ' + (y + a * 0.6 * r());
    return '<path d="' + d + 'V470H0Z" fill="' + col + '"/>';
  }
  /* versions : le ciel, le cadre et le panneau restent ceux du niveau (des fonds différents cachaient la rareté). Seul l'astre change, plus un détail clair. v = voile de nuit, d = astre à la place du soleil, x = devant */
  function etoiles(r, n, h) {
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
  var V = {
    1: {
      v: 0.34,
      d: function (y, q, r) {
        return (
          etoiles(r, 44, 250) +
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
        var y = s[0],
          q = s[1] * 1.45,
          p = q + 18;
        return (
          '<path d="M150 ' +
          (y - p) +
          'V' +
          (y - q) +
          'M150 ' +
          (y + q) +
          'V' +
          (y + p) +
          'M' +
          (150 - p) +
          ' ' +
          y +
          'H' +
          (150 - q) +
          'M' +
          (150 + q) +
          ' ' +
          y +
          'H' +
          (150 + p) +
          '" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
        );
      },
    },
    8: {
      d: function (y, q) {
        var o =
          '<clipPath id="so"><rect width="300" height="' +
          (y + q * 0.35) +
          '"/></clipPath><circle cx="150" cy="' +
          y +
          '" r="' +
          q * 1.35 +
          '" fill="#ffd98a" clip-path="url(#so)"/>';
        for (var i = 0; i < 4; i++)
          o +=
            '<path d="M' +
            (150 - q * (1.15 - i * 0.24)) +
            ' ' +
            (y + q * 0.35 + 9 + i * 9) +
            'h' +
            q * (2.3 - i * 0.48) +
            '" stroke="#ffd98a" stroke-width="4" stroke-linecap="round" opacity="' +
            (0.95 - i * 0.17) +
            '"/>';
        return o;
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
          etoiles(r, 26, 250) +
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
  };
  /* séries du mois : une palette et un motif par mois */
  var MO = [
    [['#0d3b66', '#5fb0dc', '#eafaff'], 'flocon'],
    [['#5a1846', '#d9487d', '#ffd9e4'], 'coeur'],
    [['#1f5c3a', '#79c267', '#f3ffd0'], 'feuille'],
    [['#2b6fa8', '#8fd3ee', '#ffe9f2'], 'fleur'],
    [['#0f6b57', '#5fd0a0', '#fff6bd'], 'fleur'],
    [['#0a6fb5', '#35c2e0', '#fff2a6'], 'soleil'],
    [['#c2410c', '#ffab2e', '#fff3b8'], 'soleil'],
    [['#00578a', '#12b5c9', '#ffe7a8'], 'vague'],
    [['#6b2f0a', '#d98324', '#ffe8b8'], 'feuille'],
    [['#331047', '#c2491d', '#ffc15a'], 'feuille'],
    [['#27324a', '#7488a6', '#e8d8c8'], 'goutte'],
    [['#0b2f2a', '#b3202e', '#ffe2a0'], 'etoile'],
  ];
  var MOT = {
    flocon: 'M0-9V9M-8-4.500L8 4.500M-8 4.500L8-4.500',
    coeur: 'M0 8C-14-2-7-11 0-4C7-11 14-2 0 8Z',
    feuille: 'M0 9C-10 2-7-8 0-10C7-8 10 2 0 9ZM0 9V-4',
    fleur: 'M0-9A4 4 0 0 1 4-3A4 4 0 0 1 8 3A4 4 0 0 1 2 6A4 4 0 0 1-5 6A4 4 0 0 1-8 0A4 4 0 0 1-4-4A4 4 0 0 1 0-9Z',
    soleil: 'M0-5A5 5 0 1 1 0 5A5 5 0 1 1 0-5ZM0-10V-7M0 7V10M-10 0H-7M7 0H10',
    vague: 'M-10 2Q-5-7 0 2T10 2',
    goutte: 'M0-10C6-2 7 2 5 5A6 6 0 0 1-5 5C-7 2-6-2 0-10Z',
    etoile: 'M0-10L2.700-3.200L10-3L4.200 1.500L6.200 8.500L0 4.400L-6.200 8.500L-4.200 1.500L-10-3L-2.700-3.200Z',
  };
  function mois(m) {
    var q = MO[m],
      t = /flocon|vague/.test(q[1]);
    function p(x, y, k, a) {
      return (
        '<path d="' +
        MOT[q[1]] +
        '" transform="translate(' +
        x.toFixed(0) +
        ' ' +
        y.toFixed(0) +
        ') rotate(' +
        a.toFixed(0) +
        ') scale(' +
        k +
        ')" fill="' +
        (t ? 'none' : '#fff') +
        '" stroke="#fff" stroke-width="' +
        (t ? 2 : 0.8) +
        '" stroke-linecap="round" stroke-linejoin="round"/>'
      );
    }
    return {
      x: function (r, s0) {
        var o = '<g opacity=".9">';
        for (var i = 0; i < 12; i++) {
          var a = (i / 12) * 6.2832;
          o += p(150 + Math.cos(a) * 112, 150 + Math.sin(a) * 100, 1.1, a * 57.3 + 90);
        }
        return o + '</g>';
      },
      b: function () {
        var o = '';
        for (var i = 0; i < 4; i++) {
          o += p(29, 356 + i * 21, 0.55, 0) + p(271, 356 + i * 21, 0.55, 0);
        }
        return o;
      },
    };
  }
  /* carte en or (dernière évolution) : un filet d'or à l'intérieur du cadre ; la couleur du niveau reste partout */
  function aspect(z, v, or) {
    var n = Object.assign({}, N[z]),
      w = !v ? null : typeof v === 'string' ? mois(+v.slice(5) - 1) : V[v];
    if (w) {
      n.vo = w.v;
      n.d = w.d;
      n.x = w.x;
      n.b = w.b;
    }
    n.or = or;
    return n;
  }
  function scene(z, n) {
    n = n || N[z];
    var r = rnd(77 * z + 5),
      o = '',
      s = n.s,
      i;
    if (n.vo) o += '<rect width="300" height="310" fill="#03061a" opacity="' + n.vo + '"/>';
    if (n.e)
      for (i = 0; i < n.e; i++)
        o +=
          '<circle cx="' +
          (r() * 300).toFixed(1) +
          '" cy="' +
          (r() * (n.t ? 300 : 150)).toFixed(1) +
          '" r="' +
          (0.5 + r() * 1.1).toFixed(2) +
          '" fill="#fff" opacity="' +
          (0.35 + r() * 0.6).toFixed(2) +
          '"/>';
    if (n.y)
      for (i = 0; i < 24; i++) {
        var a = (i * 15 * Math.PI) / 180,
          b = a + 0.075;
        o +=
          '<path d="M150 ' +
          s[0] +
          'L' +
          (150 + 420 * Math.cos(a)).toFixed(0) +
          ' ' +
          (s[0] + 420 * Math.sin(a)).toFixed(0) +
          'L' +
          (150 + 420 * Math.cos(b)).toFixed(0) +
          ' ' +
          (s[0] + 420 * Math.sin(b)).toFixed(0) +
          'Z" fill="#fff6c9" opacity=".34"/>';
      }
    o += '<circle cx="150" cy="' + s[0] + '" r="' + s[1] * 3.4 + '" fill="url(#h)"/>';
    [1.9, 2.9, 4.1].forEach(function (k) {
      o +=
        '<circle cx="150" cy="' +
        s[0] +
        '" r="' +
        (s[1] * k).toFixed(0) +
        '" fill="none" stroke="#fff" stroke-width="1.2" opacity="' +
        (0.62 - k * 0.1).toFixed(2) +
        '"/>';
    });
    if (n.d) o += n.d(s[0], s[1], r);
    else o += '<circle cx="150" cy="' + s[0] + '" r="' + s[1] + '" fill="' + s[2] + '"/>';
    if (n.r) o += relief(250, 26, n.r[0], r) + relief(268, 22, n.r[1], r) + relief(286, 14, n.r[2], r);
    if (n.n) o += nuages(246, 30, n.n[2], r) + nuages(264, 26, n.n[1], r) + nuages(284, 20, n.n[0], r);
    if (n.t)
      o +=
        '<path d="M-20 214Q70 150 130 196T320 150V200Q220 236 150 222T-20 262Z" fill="url(#au)" opacity=".75"/><circle cx="150" cy="560" r="300" fill="#0b2f7a"/><circle cx="150" cy="560" r="300" fill="none" stroke="#7ff3ff" stroke-width="5" opacity=".9"/><circle cx="150" cy="560" r="306" fill="none" stroke="#7ff3ff" stroke-width="12" opacity=".25"/>';
    if (n.x) o += n.x(r, s);
    return o;
  }
  /* cadre : chaque niveau gagne une pièce. Gemme au zénith (rare), ailettes (épique), couronne de rayons (légendaire), gemmes aux épaules et au pied (mythique).
   En bas, six losanges : autant d'allumés que le niveau, pour lire la rareté sans connaître les couleurs */
  var LU = [null, '#dfe8ee', '#5df0a6', '#5aa6ff', '#c070ff', '#ffc23d', '#ff6fd8'];
  function gem(x, y, w, h, c) {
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
  function orne(z, n) {
    n = n || N[z];
    var o = '',
      i;
    if (z > 4)
      [
        [42, 23],
        [70, 18.4],
        [98, 13.8],
        [124, 9.5],
      ].forEach(function (p, i) {
        var h = [7, 9, 10, 8][i];
        o +=
          '<path d="M' +
          (p[0] - 6) +
          ' ' +
          (p[1] + 1) +
          'L' +
          p[0] +
          ' ' +
          (p[1] - h) +
          'L' +
          (p[0] + 6) +
          ' ' +
          (p[1] - 1) +
          'ZM' +
          (300 - p[0] + 6) +
          ' ' +
          (p[1] + 1) +
          'L' +
          (300 - p[0]) +
          ' ' +
          (p[1] - h) +
          'L' +
          (300 - p[0] - 6) +
          ' ' +
          (p[1] - 1) +
          'Z" fill="url(#f)"/>';
      });
    if (z > 3) o += '<path d="M15 176L3 214V262L15 300L10 238ZM285 176L297 214V262L285 300L290 238Z" fill="url(#f)"/>';
    if (z > 1)
      for (i = 0; i < 2; i++)
        o +=
          '<path d="M' +
          (i ? 272 : 28) +
          ' ' +
          (z > 2 ? 64 : 52) +
          'V38L' +
          (i ? 246 : 54) +
          ' 33" fill="none" stroke="' +
          n.f[0] +
          '" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>';
    if (z > 2) o += gem(150, 21, z > 4 ? 15 : 12, z > 4 ? 19 : 16, LU[z]);
    if (z > 5)
      o +=
        gem(17, 30, 8, 11, '#7ff3ff') +
        gem(283, 30, 8, 11, '#7ff3ff') +
        gem(17, 440, 7, 10, '#ffd75e') +
        gem(283, 440, 7, 10, '#ffd75e');
    o +=
      '<path d="M106 441H194V456L150 462L106 456Z" fill="' +
      n.p[1] +
      '" stroke="url(#f)" stroke-width="2" stroke-linejoin="round"/>';
    for (i = 0; i < 6; i++)
      o +=
        '<path d="M' +
        (117.5 + i * 13) +
        ' 443.500l4.600 5.500-4.600 5.500-4.600-5.500z" ' +
        (i < z
          ? 'fill="' + LU[z] + '" stroke="#fff" stroke-width=".8"'
          : 'fill="#000" fill-opacity=".3" stroke="#fff" stroke-opacity=".35" stroke-width=".8"') +
        '/>';
    return o;
  }
  function aura(z) {
    var g =
        z === 6
          ? '<linearGradient id="q" x2="1" y2="1"><stop stop-color="#ff4d8d"/><stop offset=".25" stop-color="#ffcf4d"/><stop offset=".5" stop-color="#4dffb0"/><stop offset=".75" stop-color="#39b8ff"/><stop offset="1" stop-color="#a35bff"/></linearGradient>'
          : '',
      s = z === 6 ? 'url(#q)' : LU[z];
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-90 -90 480 650"><defs>' +
      g +
      '<filter id="b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="30"/></filter><filter id="d" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter></defs><path d="' +
      P +
      '" fill="' +
      s +
      '" stroke="' +
      s +
      '" stroke-width="' +
      (14 + z * 6) +
      '" filter="url(#b)" opacity=".85"/><path d="' +
      P +
      '" fill="none" stroke="' +
      s +
      '" stroke-width="' +
      (8 + z * 2) +
      '" filter="url(#d)"/></svg>'
    );
  }
  function anneau() {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><path d="' +
      P +
      '" fill="none" stroke="#000" stroke-width="8"/></svg>'
    );
  }
  function svg(z, m) {
    var n = m || N[z];
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><defs><clipPath id="c"><path d="' +
      P +
      '"/></clipPath><linearGradient id="g" x2="0" y2="1"><stop stop-color="' +
      n.c[0] +
      '"/><stop offset=".34" stop-color="' +
      n.c[1] +
      '"/><stop offset=".62" stop-color="' +
      n.c[2] +
      '"/></linearGradient><radialGradient id="h"><stop stop-color="' +
      n.s[2] +
      '" stop-opacity=".85"/><stop offset="1" stop-color="' +
      n.s[2] +
      '" stop-opacity="0"/></radialGradient><linearGradient id="au"><stop stop-color="#17f0b5"/><stop offset=".5" stop-color="#5b8cff"/><stop offset="1" stop-color="#ff5fb8"/></linearGradient><linearGradient id="f" x2="1" y2="1"><stop stop-color="' +
      n.f[0] +
      '"/><stop offset=".3" stop-color="' +
      n.f[1] +
      '"/><stop offset=".5" stop-color="' +
      n.f[0] +
      '"/><stop offset=".72" stop-color="' +
      n.f[1] +
      '"/><stop offset="1" stop-color="' +
      n.f[2] +
      '"/></linearGradient><linearGradient id="p" x2="0" y2="1"><stop stop-color="' +
      n.p[0] +
      '"/><stop offset="1" stop-color="' +
      n.p[1] +
      '"/></linearGradient><filter id="lu" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs>' +
      (z > 2
        ? '<path d="' +
          P +
          '" fill="none" stroke="' +
          (z === 6 ? 'url(#au)' : LU[z]) +
          '" stroke-width="9" filter="url(#lu)"/>'
        : '') +
      '<g clip-path="url(#c)"><rect width="300" height="470" fill="url(#g)"/>' +
      scene(z, n) +
      '<path d="M0 300L150 276L300 300V470H0Z" fill="url(#p)"/>' +
      (n.b ? n.b() : '') +
      '<path d="M0 300L150 276L300 300" fill="none" stroke="url(#f)" stroke-width="3"/></g><path d="' +
      P +
      '" fill="none" stroke="url(#f)" stroke-width="' +
      (z > 3 ? 9 : 7) +
      '"/><path d="' +
      P +
      '" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1" transform="translate(150 235) scale(.955 .972) translate(-150 -235)"/>' +
      (z > 2
        ? '<path d="' +
          P +
          '" fill="none" stroke="' +
          n.f[0] +
          '" stroke-opacity=".75" stroke-width="1.3" transform="translate(150 235) scale(.925 .953) translate(-150 -235)"/>'
        : '') +
      (n.or
        ? '<path d="' +
          P +
          '" fill="none" stroke="#4a2c00" stroke-opacity=".5" stroke-width="6" transform="translate(150 235) scale(.93 .957) translate(-150 -235)"/><path d="' +
          P +
          '" fill="none" stroke="#ffd970" stroke-width="3.6" transform="translate(150 235) scale(.93 .957) translate(-150 -235)"/>'
        : '') +
      orne(z, n) +
      '</svg>'
    );
  }
  /* pas encore croisé : le même écusson, vide */
  function creux() {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><path d="' +
      P +
      '" fill="#7f8b96" fill-opacity=".16" stroke="#8b97a2" stroke-opacity=".75" stroke-width="2.5" stroke-dasharray="7 7"/><circle cx="150" cy="150" r="46" fill="none" stroke="#8b97a2" stroke-opacity=".4"/><circle cx="150" cy="150" r="88" fill="none" stroke="#8b97a2" stroke-opacity=".25"/></svg>'
    );
  }
  /* dos des cartes et face du paquet : le logo, avion devant le soleil, au centre des cercles */
  var AV = 'M50 4c4 0 5 10 5 20v14l38 24v8L55 60v20l12 9v5l-17-4-17 4v-5l12-9V60L7 70v-8l38-24V24c0-10 1-20 5-20z';
  /* le dos raconte l'ascension : les six couches de ciel, du sol à l'espace, gravées autour du soleil ; l'avion y monte vers la pointe */
  function dos() {
    var C = [
        [430, '#2c3943', '#45545f'],
        [362, '#0c4a3c', '#1c7a5c'],
        [298, '#0c3591', '#2768d8'],
        [236, '#3a1482', '#7a35c9'],
        [176, '#8a4a00', '#e79b1c'],
        [118, '#0b0626', '#2a1160'],
      ],
      o = '',
      i,
      k,
      cx = 150,
      cy = 66,
      D = '';
    C.forEach(function (c, n) {
      o +=
        '<circle cx="150" cy="66" r="' +
        c[0] +
        '" fill="url(#k' +
        n +
        ')"/><circle cx="150" cy="66" r="' +
        c[0] +
        '" fill="none" stroke="#ffd98a" stroke-width="1.6" opacity=".85"/>';
      D +=
        '<radialGradient id="k' +
        n +
        '" gradientUnits="userSpaceOnUse" cx="150" cy="66" r="' +
        c[0] +
        '"><stop offset="' +
        ((c[0] - 64) / c[0]).toFixed(2) +
        '" stop-color="' +
        c[2] +
        '"/><stop offset="1" stop-color="' +
        c[1] +
        '"/></radialGradient>';
      /* graduations d'altimètre, gravure fine */
      var m = Math.round(c[0] / 2.6);
      for (k = 0; k < m; k++) {
        var a = (Math.PI * k) / (m - 1),
          l = k % 5 ? 4 : 9,
          x = Math.cos(a),
          y = Math.sin(a);
        o +=
          '<path d="M' +
          (cx + x * (c[0] - 2)).toFixed(1) +
          ' ' +
          (cy + y * (c[0] - 2)).toFixed(1) +
          'L' +
          (cx + x * (c[0] - 2 - l)).toFixed(1) +
          ' ' +
          (cy + y * (c[0] - 2 - l)).toFixed(1) +
          '" stroke="#ffd98a" stroke-width=".9" opacity=".55"/>';
      }
    });
    for (i = 0; i < 36; i++) {
      var a2 = (i * 10 * Math.PI) / 180,
        l2 = i % 2 ? 66 : 94;
      o +=
        '<path d="M' +
        (cx + Math.cos(a2) * 40).toFixed(1) +
        ' ' +
        (cy + Math.sin(a2) * 40).toFixed(1) +
        'L' +
        (cx + Math.cos(a2) * l2).toFixed(1) +
        ' ' +
        (cy + Math.sin(a2) * l2).toFixed(1) +
        '" stroke="#ffcf6b" stroke-width="' +
        (i % 2 ? 1.2 : 2.2) +
        '" stroke-linecap="round" opacity="' +
        (i % 2 ? 0.5 : 0.85) +
        '"/>';
    }
    o += '<circle cx="150" cy="66" r="34" fill="#ff8a3c"/><circle cx="150" cy="66" r="26" fill="#ffcf6b"/>';
    /* traînée puis avion, en pleine montée */
    o +=
      '<path d="M143 470C141 392 141 330 146 262H154C159 330 159 392 157 470Z" fill="url(#tr)"/><g transform="translate(150 212) scale(1.34) translate(-50 -50)"><path d="' +
      AV +
      '" fill="#04102b" opacity=".4" transform="translate(3 6)"/><path d="' +
      AV +
      '" fill="#fff6e0"/><path d="M50 4c4 0 5 10 5 20v14l38 24v8L55 60v20l12 9v5l-17-4z" fill="#f0c67c"/></g>';
    /* cartouche du nom */
    o +=
      '<path d="M0 334L150 312L300 334V470H0Z" fill="#081b45"/><path d="M0 334L150 312L300 334" fill="none" stroke="url(#f)" stroke-width="3"/><path d="M0 341L150 319L300 341" fill="none" stroke="#ffd98a" stroke-width=".9" opacity=".6"/>';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><defs><clipPath id="c"><path d="' +
      P +
      '"/></clipPath>' +
      D +
      '<linearGradient id="tr" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="f" x2="1" y2="1"><stop stop-color="#fff0c0"/><stop offset=".3" stop-color="#d8902f"/><stop offset=".5" stop-color="#fff4d2"/><stop offset=".72" stop-color="#c9782a"/><stop offset="1" stop-color="#ffe2a0"/></linearGradient></defs><g clip-path="url(#c)"><rect width="300" height="470" fill="#1c262e"/>' +
      o +
      '</g><path d="' +
      P +
      '" fill="none" stroke="url(#f)" stroke-width="8"/><path d="' +
      P +
      '" fill="none" stroke="#ffe9bd" stroke-opacity=".5" stroke-width="1" transform="translate(150 235) scale(.945 .966) translate(-150 -235)"/></svg>'
    );
  }
  function uri(s) {
    return 'url("data:image/svg+xml,' + encodeURIComponent(s.replace(/(\d\.\d*?)0+(?=["\s])/g, '$1')) + '")';
  }
  /* classe d'une carte pour un niveau, une version et l'or ; dessinée à la première demande, une seule fois */
  var FAITES = {};
  function ornS(z, n) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><defs><linearGradient id="f" x2="1" y2="1"><stop stop-color="' +
      n.f[0] +
      '"/><stop offset=".5" stop-color="' +
      n.f[1] +
      '"/><stop offset="1" stop-color="' +
      n.f[2] +
      '"/></linearGradient></defs>' +
      orne(z, n) +
      '</svg>'
    );
  }
  function cls(z, v, or) {
    if (!v && !or) return '';
    var c = 'cv-' + z + '-' + v + (or ? '-or' : '');
    if (!FAITES[c]) {
      FAITES[c] = 1;
      var n = aspect(z, v, or),
        e = document.createElement('style');
      e.textContent = '.' + c + '.' + c + '{--orn:' + uri(ornS(z, n)) + ';--face:' + uri(svg(z, n)) + '}';
      document.head.appendChild(e);
    }
    return c;
  }
  var st = document.createElement('style'),
    css = '';
  for (var z = 1; z < 7; z++)
    css +=
      '.z' +
      z +
      '{--orn:' +
      uri(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 470"><defs><linearGradient id="f" x2="1" y2="1"><stop stop-color="' +
          N[z].f[0] +
          '"/><stop offset=".5" stop-color="' +
          N[z].f[1] +
          '"/><stop offset="1" stop-color="' +
          N[z].f[2] +
          '"/></linearGradient></defs>' +
          orne(z) +
          '</svg>',
      ) +
      ';--face:' +
      uri(svg(z)) +
      ';--aura:' +
      uri(aura(z)) +
      '}';
  css += '.lk0{--face:' + uri(creux()) + '}:root{--dos:' + uri(dos()) + ';--ring:' + uri(anneau()) + '}';
  st.textContent = css;
  document.head.appendChild(st);
  /* paquet : dessins des cartes peints une fois en images, avant l'ouverture. Sinon le téléphone repeint des SVG chargés à chaque carte, et ça saccade */
  var PEINT = {},
    ST2 = null;
  function peint(sel, v) {
    var k = sel + v;
    if (PEINT[k]) return PEINT[k];
    return (PEINT[k] = new Promise(function (ok) {
      var u = (
          v === '--dos'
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
                  x = s.getPropertyValue(v);
                e.remove();
                return o;
              })()
        )
          .getPropertyValue(v)
          .trim(),
        m = /^url\((["']?)([\s\S]*)\1\)$/.exec(u);
      if (!m) return ok();
      var i = new Image();
      i.onerror = ok;
      i.onload = function () {
        var w = Math.round(
            Math.min(330, innerWidth * 0.82) * Math.min(3, window.devicePixelRatio || 1) * (v === '--aura' ? 0.6 : 1),
          ),
          h = Math.round(
            ((w * (v === '--aura' ? 1.6 : 1)) / (v === '--aura' ? 1.6 : 1)) *
              (i.naturalHeight / i.naturalWidth || 470 / 300),
          ),
          L = v === '--dos' ? [0, 0.28, 0.45, 0.58] : [0],
          R = [];
        L.forEach(function (n, j) {
          var c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          var x = c.getContext('2d');
          x.drawImage(i, 0, 0, w, h);
          if (n) {
            x.globalCompositeOperation = 'source-atop';
            x.fillStyle = 'rgba(3,6,16,' + n + ')';
            x.fillRect(0, 0, w, h);
          }
          c.toBlob(
            function (b) {
              if (b) R[j] = URL.createObjectURL(b);
              if (++R.n === L.length) fin();
            },
            'image/webp',
            0.92,
          );
        });
        R.n = 0;
        function fin() {
          if (!ST2) {
            ST2 = document.createElement('style');
            document.head.appendChild(ST2);
          }
          ST2.appendChild(
            document.createTextNode(
              v === '--dos'
                ? R.map(function (u, j) {
                    return u
                      ? j
                        ? '.rv .tas.p' + j + '{background-image:url(' + u + ');filter:none}'
                        : '.rv{--dos:url(' + u + ')}'
                      : '';
                  }).join('')
                : R[0]
                  ? (/cv-/.test(sel) ? '.rv ' + sel + sel : '.rv.' + sel.slice(1) + ',.rv ' + sel) +
                    '{' +
                    v +
                    ':url(' +
                    R[0] +
                    ')}'
                  : '',
            ),
          );
          ok();
        }
      };
      i.src = m[2].replace(/\\(["'])/g, '$1');
    }));
  }
  function prepare(L) {
    var P = [['.x', '--dos']];
    L.forEach(function (q) {
      P.push(['.z' + q.z, '--face'], ['.z' + q.z, '--aura'], ['.z' + q.z, '--orn']);
      if (q.c) P.push(['.' + q.c, '--face'], ['.' + q.c, '--orn']);
    });
    return P.reduce(function (p, q) {
      return p.then(function () {
        return peint(q[0], q[1]);
      });
    }, Promise.resolve());
  }
  return { N: N, svg: svg, cls: cls, prepare: prepare };
})();
