/* Poster theme: flat coastal landscape, painted with the real sun and weather. S = {el, cloud, rain} */
var Scene = (function () {
  var P = {
    space: [
      '#0a1230',
      '#0a1230',
      '#0a1230',
      '#0a1230',
      '#ffffff',
      '#0a1230',
      '#0a1230',
      '#0a1230',
      '#0a1230',
      '#0a1230',
      '#0a1230',
    ],
    day: [
      '#0c5580',
      '#1b6f98',
      '#2f85a1',
      '#b4d9d1',
      '#fff3c9',
      '#7fa3a5',
      '#f1e3c8',
      '#c79f78',
      '#0c6a80',
      '#3f9aa6',
      '#08384a',
    ],
    golden: [
      '#4d1a40',
      '#943047',
      '#c4502f',
      '#f8b45c',
      '#ffe7a6',
      '#7a3150',
      '#e08a52',
      '#85303f',
      '#572650',
      '#e58a4f',
      '#34112f',
    ],
    night: [
      '#0a1130',
      '#121c47',
      '#1f2f66',
      '#38497f',
      '#f3eed3',
      '#1a2752',
      '#44527f',
      '#27345f',
      '#0e173b',
      '#5a6896',
      '#080d27',
    ],
    cloudy: [
      '#34495a',
      '#4d6472',
      '#6c808b',
      '#b2bdbf',
      '#d9dedc',
      '#76878d',
      '#cdd0c9',
      '#929b99',
      '#44606c',
      '#8fa1a7',
      '#20313b',
    ],
  };
  function palette(S) {
    return S.esp ? 'space' : S.el < -5 ? 'night' : S.cloud > 0.75 ? 'cloudy' : S.el < 9 ? 'golden' : 'day';
  }
  /* A space object has no place over the cliffs: black sky, stars and the Earth below. */
  function orbit() {
    var o = '',
      i,
      h = 7;
    function r() {
      return (h = (h * 16807) % 2147483647) / 2147483647;
    }
    for (i = 0; i < 90; i++)
      o +=
        '<circle cx="' +
        (r() * 384).toFixed(0) +
        '" cy="' +
        (r() * 330).toFixed(0) +
        '" r="' +
        (0.4 + r() * r() * 1.3).toFixed(1) +
        '" opacity="' +
        (0.35 + r() * 0.65).toFixed(2) +
        '"/>';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 420" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="e" x2="0" y2="1"><stop stop-color="#02040c"/><stop offset="1" stop-color="#0a1230"/></linearGradient><radialGradient id="t" gradientUnits="userSpaceOnUse" cx="192" cy="980" r="640"><stop offset=".965" stop-color="#0a1230"/><stop offset=".995" stop-color="#2f78d6"/><stop offset="1" stop-color="#bfe4ff"/></radialGradient></defs><rect width="384" height="420" fill="url(#e)"/><g fill="#fff">' +
      o +
      '</g><circle cx="192" cy="980" r="656" fill="#3f8cf0" opacity=".12"/><circle cx="192" cy="980" r="648" fill="#3f8cf0" opacity=".22"/><circle cx="192" cy="980" r="640" fill="url(#t)"/></svg>'
    );
  }
  function svg(S) {
    var view = {};

    if (S.esp) return orbit();
    var k = palette(S);

    view.c = P[k];
    view.y = k === 'night' ? 242 : k === 'cloudy' ? 250 : Math.round(300 - Math.max(-4, Math.min(45, S.el)) * 1.1);
    view.x = 278;

    var o = '';

    var i;
    function ci(r, f) {
      return '<circle cx="' + view.x + '" cy="' + view.y + '" r="' + r + '" fill="' + f + '"/>';
    }
    o =
      '<rect width="384" height="460" y="-40" fill="' +
      view.c[0] +
      '"/>' +
      ci(236, view.c[1]) +
      ci(158, view.c[2]) +
      ci(94, view.c[3]) +
      (k === 'cloudy' ? '' : ci(42, view.c[4]));
    if (k === 'night') o += nightStarsHtml(view);
    if (S.cloud > 0.35)
      o +=
        '<g fill="' +
        (k === 'night' ? view.c[2] : k === 'cloudy' ? '#c6cecf' : '#fff') +
        '" opacity=".9"><path d="M-20 196h118a11 11 0 0 0-3-22 26 26 0 0 0-48-9 20 20 0 0 0-33 11H-20zM210 226h118a10 10 0 0 0-2-20 22 22 0 0 0-41-8 18 18 0 0 0-29 10h-46a9 9 0 0 0 0 18z"/></g>';
    /* Distant island, sea, reflection, cliffs. */
    o +=
      '<path fill="' +
      view.c[5] +
      '" d="M96 326l30-15 22 5 26-20 30 12 24-5 40 23z"/><rect y="325" width="384" height="95" fill="' +
      view.c[8] +
      '"/><path fill="' +
      view.c[9] +
      '" d="M214 333h122v3H214zM236 343h92v3h-92zM222 354h70v3h-70zM248 366h60v3h-60zM60 338h54v2H60zM88 352h40v2H88z"/>';
    o +=
      '<path fill="' +
      view.c[6] +
      '" d="M-4 262l26-16 18 12 16-7 20 25 9 26 22 10 12 26H-4zM388 236l-22 12-10 26-20 12-6 28-20 10-10 14h88z"/><path fill="' +
      view.c[7] +
      '" d="M-4 288l20-18 12 24 18-14 8 30 20 4 14 24H-4zM40 258l16-7 20 25-10 6zM388 258l-14 18-4 26-18 12-8 24h44zM336 286l20-12-6 20-12 6z"/>';
    o +=
      '<path fill="#fff" d="M168 341l13-34v34zM184 341v-26l11 26z"/><path fill="' +
      view.c[10] +
      '" d="M162 344h38l-6 7h-26z"/>';
    if (S.rain) {
      o += '<path stroke="#fff" stroke-opacity=".5" stroke-width="1.500" d="';
      for (i = 0; i < 46; i++) o += 'M' + ((i * 83) % 400) + ' ' + ((i * 137) % 400) + 'l-6 24';
      o += '"/>';
    }
    o += '<path fill="' + view.c[10] + '" d="M-2 400l60-14 70 8 80-12 84 11 94-9v40H-2z"/>';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 420" preserveAspectRatio="xMidYMax slice">' +
      o +
      '</svg>'
    );
  }

  function nightStarsHtml(view) {
    return (
      '<path fill="#f3eed3" d="' +
      [
        [38, 176],
        [84, 224],
        [128, 168],
        [166, 238],
        [24, 252],
        [210, 182],
        [362, 250],
      ]
        .map(function (s) {
          return (
            'M' +
            s[0] +
            ' ' +
            (s[1] - 4) +
            'l1.300 2.700 2.700 1.300-2.700 1.300-1.300 2.700-1.300-2.700-2.700-1.300 2.700-1.300z'
          );
        })
        .join('') +
      '"/>' +
      '<circle cx="' +
      (view.x - 16) +
      '" cy="' +
      (view.y - 9) +
      '" r="37" fill="' +
      view.c[3] +
      '"/>'
    );
  }
  return {
    pal: palette,
    base: function (S) {
      return P[palette(S)][10];
    },
    P: P,
    url: function (S) {
      return 'url("data:image/svg+xml,' + encodeURIComponent(svg(S)) + '")';
    },
  };
})();
