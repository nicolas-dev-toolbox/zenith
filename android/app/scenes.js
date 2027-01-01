/* Illustrated tiles: each activity has its own scene, made of what the player owns. The whole tile is the button; words stay under the picture. */
var Scenes = (function () {
  var CHEVRON = '<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    PLANE =
      'M0-15C1.800-15 2.600-11 2.600-7.500L2.600-4 15 4.500 15 7.500 2.600 4 2 10 6 13 6 15 0 13.500-6 15-6 13-2 10-2.600 4-15 7.500-15 4.500-2.600-4-2.600-7.500C-2.600-11-1.800-15 0-15Z';
  var HOUSE = '<svg viewBox="0 0 24 24"><path d="M4 11.500L12 5l8 6.500V20H4z"/></svg>';
  function picture(src, cls) {
    return src ? '<img class="' + cls + '" alt="" src="' + src + '">' : '';
  }
  /* Split flaps, as on the board of an airport. */
  function flaps(text, cls) {
    return (
      '<span class="flaps ' +
      (cls || '') +
      '">' +
      String(text)
        .split('')
        .map(function (c) {
          return '<i>' + ZENITH.esc(c) + '</i>';
        })
        .join('') +
      '</span>'
    );
  }
  /* o = {name, title, line, attributes, wide}: name chooses the colours, picture is one of the scenes below. */
  function tile(o, scene) {
    return (
      '<button class="tile s-' +
      o.name +
      (o.wide ? ' wide' : '') +
      '" ' +
      o.attributes +
      '><span class="scene" aria-hidden="true">' +
      scene +
      '</span><span class="words"><span><b>' +
      o.title +
      '</b><small>' +
      o.line +
      '</small></span>' +
      (o.wide ? CHEVRON : '') +
      '</span></button>'
    );
  }
  function header(name, scene) {
    return (
      '<div class="tile wide s-' + name + ' top" aria-hidden="true"><span class="scene">' + scene + '</span></div>'
    );
  }
  return {
    tile: tile,
    header: header,
    /* How many times will it pass? The model over the board, and two numbers still to come. */
    board: function (src, code, mine, theirs) {
      return (
        picture(src, 'fly') +
        '<span class="board">' +
        flaps(code, 'code') +
        '<span>' +
        flaps(mine, 'one') +
        flaps(theirs, 'two') +
        '</span></span>'
      );
    },
    /* The same aircraft, from one home to the other. */
    /* An island in the sea, and who lives there. */
    island: function (owner) {
      return (
        '<svg class="isl" viewBox="0 0 320 120" preserveAspectRatio="xMidYMax slice"><path fill="#fff" opacity=".7" d="M40 34q8-12 20-6 10-12 22 0 14-2 14 8H36q0-2 4-2zM232 24q6-9 15-4 8-9 17 0 10-1 10 6h-46z"/><path fill="#efd9a4" d="M60 96q30-26 96-28 76-2 110 28z"/><path fill="#6fae58" d="M84 84q20-40 58-42 34 8 46 26 30-6 56 18-80 14-160-2z"/><path fill="#5a9149" d="M108 74q12-28 34-31 20 6 30 30z"/><path fill="#4b5860" d="M166 83l46-5 3 4-48 6z"/><path fill="#fbf6ea" d="M214 78V58h7v20z"/><path fill="#d9573f" d="M212 58l5-8 6 8z"/><path fill="#2f8fb0" d="M0 94q20-7 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v26H0z"/></svg><span class="home">' +
        owner +
        '</span>'
      );
    },
    relay: function (me, friend, on) {
      return (
        '<svg class="arc' +
        (on ? ' on' : '') +
        '" viewBox="0 0 160 100"><path d="M22 74Q80-12 138 74"/><g transform="translate(80 31) rotate(90) scale(.900)"><path class="pl" d="' +
        PLANE +
        '"/></g></svg><span class="home a">' +
        (me || HOUSE) +
        '</span><span class="home b">' +
        (friend || HOUSE) +
        '</span>'
      );
    },
    /* A shape against the sun; its picture once the day is over. */
    shape: function (src, known) {
      return '<span class="sun"></span>' + picture(src, 'shape' + (known ? ' known' : ''));
    },
    /* The circle, and what crosses it. */
    radar: function () {
      return (
        '<svg class="radar" viewBox="0 0 160 100"><circle cx="80" cy="50" r="44"/><circle cx="80" cy="50" r="24"/><path class="ray" d="M80 50L111 19"/><circle class="me" cx="80" cy="50" r="4"/><g transform="translate(98 34) rotate(50) scale(.700)"><path class="pl" d="' +
        PLANE +
        '"/></g><g transform="translate(50 66) rotate(-70) scale(.520)"><path class="pl" d="' +
        PLANE +
        '"/></g></svg>'
      );
    },
    /* Held in the ring of the finder. */
    ring: function (src) {
      return (
        picture(src, 'held') +
        '<svg class="hold" viewBox="0 0 160 100"><circle cx="80" cy="46" r="36"/><path d="M71 88l6 6 12-13"/></svg>'
      );
    },
    /* Three cards; one of them ticked for the squadron. */
    fan: function (sources, ticked) {
      return (
        '<span class="fan">' +
        sources
          .map(function (src, i) {
            return '<span class="c' + i + '">' + picture(src, '') + '</span>';
          })
          .join('') +
        (ticked ? '<svg class="done" viewBox="0 0 24 24"><path d="M5 12.5l5 5L19 7"/></svg>' : '') +
        '</span>'
      );
    },
    spin: function (src) {
      return (
        '<svg class="turn" viewBox="0 0 160 100"><path d="M22 62A60 16 0 0 0 138 62M138 62l-9-4M138 62l2 9"/></svg>' +
        picture(src, 'held larger')
      );
    },
    photo: function (src) {
      return picture(src, 'whole');
    },
    globe: function () {
      return '<svg class="globe" viewBox="0 0 160 100"><circle cx="80" cy="104" r="78"/><path d="M80 26V182M2 104H158M80 26Q28 60 28 104M80 26Q132 60 132 104M12 66Q80 86 148 66"/><path class="lit" d="M80 26Q48 47 35 75Q57 79 80 79Z"/></svg>';
    },
    /* The hours of a day, the busiest one lit. */
    hours: function (values) {
      var most = Math.max.apply(null, values.concat(1));
      return (
        '<svg viewBox="0 0 168 112" preserveAspectRatio="none">' +
        values
          .map(function (n, h) {
            var tall = n ? Math.max(6, (n / most) * 74) : 3;
            return (
              '<rect class="' +
              (n === most ? 'hot' : 'hour') +
              '" x="' +
              (12 + h * 6) +
              '" y="' +
              (94 - tall).toFixed(1) +
              '" width="4" height="' +
              tall.toFixed(1) +
              '" rx="1.500"/>'
            );
          })
          .join('') +
        '</svg>'
      );
    },
    /* Three tails on the apron. */
    apron: function (sources) {
      return (
        '<span class="line"></span>' +
        sources
          .slice(0, 3)
          .map(function (src, i) {
            return picture(src, 'park bay' + i);
          })
          .join('')
      );
    },
  };
})();
