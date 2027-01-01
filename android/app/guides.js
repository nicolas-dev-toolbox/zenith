/* Short guides: what a part of the app is for, shown the first time it opens, and again from the settings.
   Every page has its guide: a page missing from OF is an error (test/screens/guides.js). A new feature comes with its guide, or completes one. */
var Guides = (function () {
  var picture = function (name) {
      return 'thumbnails/' + name + '.webp';
    },
    KEY = 'guides',
    WAIT = 700;
  /* In the order of the list of the settings. s = scene, L = what it is, what to do, what it brings. */
  var ALL = {
    sky: {
      n: 'The sky',
      s: function () {
        return Scenes.radar();
      },
      L: [
        'Whatever flies within 25 km of you becomes yours, even when the app is closed.',
        'Swipe to go from one aircraft to the next. Tap it to learn everything about it.',
        'The map follows your fingers: move it, zoom, tap what flies.',
      ],
    },
    finder: {
      n: 'The finder',
      s: function () {
        return Scenes.ring(picture('EZY-A320'));
      },
      L: [
        'Point the phone at the sky: the arrow leads you to the aircraft.',
        'Keep it in the ring until it turns green. Its card earns the Eyewitness version.',
        'Only what you can really see counts: outdoors, close enough, under the clouds.',
      ],
    },
    cards: {
      n: 'Your cards',
      s: function () {
        return Scenes.fan([picture('AFR-A320'), picture('EC35'), picture('UAE-B77W')]);
      },
      L: [
        'One card per model. Its colour says how rare it is in the world, from common to mythic.',
        'Every pass brings it closer to bronze, silver, then gold.',
        'Night, storm, snow, a pass right above you: each one unlocks a version.',
      ],
    },
    page: {
      n: 'An aircraft up close',
      s: function () {
        return Scenes.spin(picture('UAE-B77W'));
      },
      L: [
        'Turn it with one finger, zoom with two, change its sky.',
        'Its card opens from here. Turn it over: its history is on the back.',
        'Share it as a picture, or put it in your showcase.',
      ],
    },
    find: {
      n: 'To find',
      s: function () {
        return Scenes.shape(picture('A320'), 0);
      },
      L: [
        'All the models that you do not have yet, with their rarity.',
        '“Seen around you”: they flew nearby without entering your circle. They are your best chances.',
        'Filter by kind, by country or by airline to know what to watch for.',
      ],
    },
    log: {
      n: 'The log',
      s: function () {
        return Scenes.apron([picture('KLM-B77W'), picture('AFR-A320'), picture('EC35')]);
      },
      L: ['Every aircraft that passed above you, the latest first.', 'Tap one to find its registration and its route.'],
    },
    challenges: {
      n: 'Challenges',
      s: function () {
        return Scenes.fan([picture('EZY-A320'), picture('A320'), picture('EC35')], 1);
      },
      L: [
        'Choose five cards for the squadron of the day: each one that flies earns points.',
        'Three missions a day, and wanted aircraft every week.',
        'Medals, series and trophies fill up by themselves.',
      ],
    },
    day: {
      n: 'Your day',
      s: function () {
        return Scenes.apron([picture('EZY-A320'), picture('EC35'), picture('AFR-A320')]);
      },
      L: [
        'What passed since midnight, hour by hour, and what stood out.',
        'Open it from the figures under the sky, or from the challenges.',
        'An old acquaintance is an aircraft that has already passed above you several times.',
      ],
    },
    recap: {
      n: 'Your summary',
      s: function () {
        return Scenes.hours([0, 0, 0, 0, 0, 1, 4, 9, 12, 10, 8, 9, 11, 10, 9, 10, 12, 14, 13, 10, 8, 6, 3, 1]);
      },
      L: [
        'Every month, what flew above you: how many, the rarest, the closest, the one you see the most.',
        'It opens by itself when a month ends. The year has its own too.',
        'Share it as a picture: it says neither where you are nor when.',
      ],
    },
    guess: {
      n: 'Guess the model',
      s: function () {
        return Scenes.shape(picture('UAE-B77W'), 0);
      },
      L: [
        'Five shapes a day, taken from what flies above you.',
        'Each right answer earns points, and five out of five a bonus.',
        'A model that you missed comes back later, next to the one you mistook it for.',
      ],
    },
    fleets: {
      n: 'Fleets',
      s: function () {
        return Scenes.apron([picture('EZY-A320'), picture('AFR-A320'), picture('BAW-A320')]);
      },
      L: [
        'Every aircraft has its own registration. How many of the same airline have you met?',
        'Points at 5, 15, 40 and 100 different aircraft.',
      ],
    },
    logbook: {
      n: 'The logbook',
      s: function () {
        return Scenes.globe();
      },
      L: [
        'The first aircraft that passes above you in a region lights it up on the map of the world.',
        'Each region gives its stamp: its real shape, seen by satellite.',
        'Zoom with two fingers, tap a region for its name, a stamp to go there and see its history.',
      ],
    },
    night: {
      n: 'The night sky',
      s: function () {
        return Scenes.photo('space/comet-sun.webp');
      },
      L: [
        'Shooting stars, comets and asteroids count when they cross your sky at night.',
        'Cameras and NASA record them: they reach you a few hours later.',
      ],
    },
    friends: {
      n: 'Friends',
      s: function () {
        return Scenes.relay('', '', 1);
      },
      L: [
        'Send your link or show your code: each sees the cards of the other.',
        'Compare, congratulate, challenge.',
        'Your position and the time of a pass are never sent.',
      ],
    },
    island: {
      n: 'The Island',
      s: function () {
        return Scenes.apron([picture('A320'), picture('EC35'), picture('UAE-B77W')]);
      },
      L: [
        'Each building has its purpose: the hangar for your aircraft, the tower for flights and circuits, the workshop to build.',
        'Your airline has its office: name, colours, uniforms. The café leads to your friends and to the games.',
        'What really passes above you drops parcels here. Mado answers your questions at any time.',
      ],
    },
    forecasts: {
      n: 'Forecasts',
      s: function () {
        return Scenes.board(picture('AFR-A320'), 'A320', '?', '?');
      },
      L: [
        'Choose a friend, a model that you both have, a day or a week.',
        'Each one guesses how many times it will pass above their own home.',
        'The closest wins a version of the card. The other loses nothing.',
      ],
    },
    relays: {
      n: 'Relays',
      s: function () {
        return Scenes.relay('', '', 1);
      },
      L: [
        'Turn them on, and ask your friend to do the same.',
        'When the same aircraft passes above both of you on the same day, you both win a version of its card.',
      ],
    },
    showcase: {
      n: 'Your showcase',
      s: function () {
        return Scenes.fan([picture('EC35'), picture('UAE-B77W'), picture('AFR-A320')]);
      },
      L: [
        'Your nine favourite cards, in the order that you like.',
        'Your friends see it, and so does anyone who has your link.',
      ],
    },
  };
  /* Page of the app: its guide. An empty name: nothing to explain there. */
  var OF = {
    'sky/map': 'sky',
    'sky/aim': 'finder',
    'tab/col': 'cards',
    'tab/todo': 'find',
    'tab/vus': 'log',
    'tab/defi': 'challenges',
    'hangar/page': 'page',
    'hangar/night': 'night',
    'hangar/vit': 'showcase',
    'hangar/vch': '',
    'hangar/rev': '',
    'hangar/abs': '',
    'hangar/cie': '',
    'hangar/squad': '',
    'hangar/day': 'day',
    'hangar/recap': 'recap',
    'hangar/guess': 'guess',
    'hangar/fleets': 'fleets',
    'hangar/places': 'logbook',
    island: 'island',
    'friends/home': 'friends',
    'friends/friend': '',
    'friends/carte': '',
    'friends/lien': '',
    'friends/avc': '',
    'friends/reg': '',
    'friends/debut': '',
    'friends/fcast': 'forecasts',
    'friends/fhome': 'forecasts',
    'friends/relays': 'relays',
  };
  var current = '',
    timer = 0,
    seen = {};
  try {
    seen = JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch (e) {}
  function busy() {
    return (
      !document.getElementById('welcome').hidden ||
      !document.getElementById('set').hidden ||
      !!document.querySelector('.pk, .rv, #guide')
    );
  }
  /* Called by every page as it opens. */
  function visit(page) {
    if (!(page in OF)) console.error('no-guide', page);
    current = page;
    clearTimeout(timer);
    var name = OF[page];
    if (!name || seen[name] || window.__noGuides) return;
    (function wait() {
      timer = setTimeout(function () {
        if (current !== page) return;
        if (busy()) wait();
        else show(name);
      }, WAIT);
    })();
  }
  function show(name) {
    var g = ALL[name],
      box = document.createElement('div');
    close();
    seen[name] = 1;
    try {
      localStorage.setItem(KEY, JSON.stringify(seen));
    } catch (e) {}
    box.id = 'guide';
    box.innerHTML =
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="' +
      ZENITH.esc(g.n) +
      '">' +
      Scenes.header(g.s === ALL.forecasts.s ? 'board' : sceneName(name), g.s()) +
      '<h2>' +
      g.n +
      '</h2><ol>' +
      g.L.map(function (line) {
        return '<li>' + line + '</li>';
      }).join('') +
      '</ol><button class="pil main" id="gdok">Got it¦understood</button></div>';
    document.body.appendChild(box);
    box.onclick = function (e) {
      if (e.target === box || e.target.id === 'gdok') close();
    };
    document.getElementById('gdok').focus({ preventScroll: true });
  }
  function sceneName(name) {
    return (
      {
        sky: 'world',
        finder: 'day',
        find: 'guess',
        guess: 'guess',
        fleets: 'apron',
        log: 'apron',
        logbook: 'world',
        friends: 'relay',
        relays: 'relay',
        page: 'day',
      }[name] || 'night'
    );
  }
  function close() {
    var box = document.getElementById('guide');
    if (box) box.remove();
    return !!box;
  }
  /* Page of the settings: all of them, to read again. */
  function list() {
    return (
      '<div class="guides">' +
      Object.keys(ALL)
        .map(function (name) {
          return (
            '<button data-guide="' +
            name +
            '"><span class="tile s-' +
            (name === 'forecasts' ? 'board' : sceneName(name)) +
            '"><span class="scene">' +
            ALL[name].s() +
            '</span></span><b>' +
            ALL[name].n +
            '</b></button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-guide]');
    if (b) show(b.dataset.guide);
  });
  function opened() {
    return !!document.getElementById('guide');
  }
  return {
    visit: visit,
    show: show,
    close: close,
    opened: opened,
    list: list,
    names: Object.keys(ALL),
    pages: Object.keys(OF),
  };
})();
