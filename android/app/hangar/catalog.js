/* What can be found: space objects, types with a model, names and search. */
import { state } from './state.js';

/* Space objects: k = family (picture and model), id = catalogue number when the object is unique. */
export var SPACE_OBJECTS = [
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
    k: 'rocketstage',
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
/* Showers of shooting stars, fireballs, comets, asteroids. x = picture and model; own = what is known of each pass is kept with the card. */
function dayOfYear(p) {
  var d = p.split('-');
  return new Date(2027, d[0] - 1, +d[1]).toLocaleDateString(LOC, { day: 'numeric', month: 'long' });
}
var METEOR_SOURCE = 'Recorded by the cameras of the Global Meteor Network.',
  NASA_SOURCE = 'Tracked by NASA.';
var DOWN = [0, 0.75, -0.42];
/* The faster it enters the air, the bluer it burns: yellow, green, then blue. */
function fire(speed) {
  return speed >= 58 ? '-blue' : speed >= 34 ? '-green' : '';
}
/* Real asteroids, measured by radar or by a probe: the ones that pass have never been seen up close and borrow their shape. */
export var MEASURED = {
  'asteroid-bennu': 'Bennu',
  'asteroid-geographos': 'Geographos',
  'asteroid-kleopatra': 'Kleopatra',
  'asteroid-toutatis': 'Toutatis',
  'asteroid-mithra': 'Mithra',
  'asteroid-golevka': 'Golevka',
  'asteroid-hw1': '1996 HW1',
};
var ASTEROIDS = Object.keys(MEASURED),
  COMETS = ['comet', 'comet-green'];
Object.keys(SHOWERS)
  .sort(function (a, b) {
    return SHOWERS[a].p < SHOWERS[b].p ? -1 : 1;
  })
  .forEach(function (code) {
    var s = SHOWERS[code];
    SPACE_OBJECTS.push({
      k: 'meteor',
      x: 'shower' + fire(s.v),
      id: 'met:' + code,
      n: s.n,
      s: 'Shooting stars, around ' + dayOfYear(s.p),
      w: s.n,
      own: 1,
      spec: [
        [dayOfYear(s.p), 'peak'],
        [ZENITH.fr(s.v * 3600) + ' km/h', 'speed'],
        ['Up to ' + s.r, 'per hour, in a perfect sky'],
      ].concat(s.c ? [[s.c, 'source of the dust']] : []),
      about:
        s.a +
        ' A shower happens when the Earth crosses a trail of dust in space: each grain burns up as it enters the air.',
      source: METEOR_SOURCE,
      rot: DOWN,
    });
  });
SPACE_OBJECTS.push(
  {
    k: 'stray',
    x: 'meteor',
    id: 'met:ANY',
    n: 'Shooting star',
    s: 'Outside the main showers',
    about:
      'A grain of dust, often smaller than a pea, that burns up as it enters the air. On any dark night, a few can be seen every hour.',
    source: METEOR_SOURCE,
    w: 'Meteoroid',
    own: 1,
    spec: [
      ['1 mm to 1 cm', 'usual size'],
      ['80 to 120 km up', 'where it burns'],
    ],
    rot: DOWN,
  },
  {
    k: 'fireball',
    id: 'met:BIG',
    n: 'Fireball',
    s: 'Shooting star brighter than Venus',
    about:
      'A pebble instead of a grain of dust: enough to light up the landscape for a second. The largest sometimes drop meteorites.',
    source: METEOR_SOURCE,
    w: 'Bolide',
    own: 1,
    spec: [
      ['A few cm', 'usual size'],
      ['80 to 120 km up', 'where it burns'],
    ],
    rot: DOWN,
  },
  {
    k: 'asteroid',
    x: 'asteroid-toutatis',
    shapes: ASTEROIDS,
    n: 'Asteroid',
    s: 'Passed closer than the Moon',
    about:
      'A rock left over from the birth of the Solar System. More than a hundred a year are spotted passing closer than the Moon, often a few days before, or after.',
    source: NASA_SOURCE,
    w: 'Near-Earth object',
    own: 1,
    spec: [],
    rot: [0.2, 0.7, 0.25],
  },
  {
    k: 'grazer',
    x: 'asteroid-golevka',
    shapes: ASTEROIDS,
    n: 'Asteroid',
    s: 'Passed ten times closer than the Moon',
    about:
      'Nearer than the satellites that broadcast television. A rock left over from the birth of the Solar System, spotted a few days before its pass, or just after.',
    source: NASA_SOURCE,
    w: 'Near-Earth object',
    own: 1,
    spec: [],
    rot: [0.2, 0.7, 0.25],
  },
  {
    k: 'comet',
    shapes: COMETS,
    n: 'Comet',
    s: 'Visible in an amateur telescope',
    about:
      'A ball of ice and dust, a few kilometres wide. Near the Sun it heats up, and its gas draws a tail that can stretch for millions of kilometres.',
    source: NASA_SOURCE,
    w: 'Comet',
    own: 1,
    spec: [],
    rot: [0, 0.8, 0.3],
  },
  {
    k: 'greatcomet',
    x: 'comet',
    shapes: COMETS,
    n: 'Comet',
    s: 'Visible to the naked eye',
    about:
      'A ball of ice and dust, a few kilometres wide. Near the Sun it heats up, and its gas draws a tail that can stretch for millions of kilometres.',
    source: NASA_SOURCE,
    w: 'Great comet',
    own: 1,
    spec: [],
    rot: [0, 0.8, 0.3],
  },
);
/* Picture and 3D model of a family of space objects. */
export function modelName(family) {
  return family.x || family.k;
}
/* One item per displayed model, in alphabetical order. */
export var CANON = [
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
export function shownName(t) {
  return typeName(t);
}

export function normalized(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/* Start of a word ("iss" does not find "Suisse"); a number is searched everywhere ("320"). */
export function matchesQuery(s) {
  var n = normalized(s);
  return normalized(state.query)
    .split(' ')
    .every(function (w) {
      return /^\d/.test(w) ? n.indexOf(w) >= 0 : (' ' + n).indexOf(' ' + w) >= 0;
    });
}

/* Liveries available in 3D for a type, and types available for an airline. */
export function airlines(t) {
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

export function typesOf(a) {
  return (FLEET[a] || []).filter(function (t) {
    return MODELS[t] && !MODELS[t].x && model3d(t, a + '1');
  });
}
