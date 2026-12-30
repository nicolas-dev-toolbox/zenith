/* What crosses the night sky without being an aircraft or a satellite: showers of shooting stars, fireballs, comets, asteroids.
   Names and geometry only. The readings come from main/heavens.js. */
var SHOWERS = {
  /* code of the International Astronomical Union: name, day of the peak, speed in km/s, where the dust comes from, most per hour under a perfect sky (International Meteor Organization), one fact */
  QUA: {
    n: 'Quadrantids',
    p: '01-04',
    v: 41,
    c: '2003 EH1',
    r: 80,
    a: 'Named after a constellation that no longer exists. The peak lasts only a few hours.',
  },
  LYR: {
    n: 'Lyrids',
    p: '04-22',
    v: 49,
    c: 'C/1861 G1 (Thatcher)',
    r: 18,
    a: 'Watched for more than 2,600 years: one of the oldest showers known.',
  },
  ETA: {
    n: 'Eta Aquariids',
    p: '05-06',
    v: 66,
    c: '1P/Halley',
    r: 50,
    a: 'Dust of Halley’s comet. They are best seen from the southern hemisphere.',
  },
  CAP: {
    n: 'Alpha Capricornids',
    p: '07-31',
    v: 23,
    c: '169P/NEAT',
    r: 5,
    a: 'Few of them, but slow and often bright.',
  },
  SDA: {
    n: 'Southern Delta Aquariids',
    p: '07-31',
    v: 41,
    c: '96P/Machholz',
    r: 25,
    a: 'Rather faint. The further south you are, the better you see them.',
  },
  PER: {
    n: 'Perseids',
    p: '08-12',
    v: 59,
    c: '109P/Swift-Tuttle',
    r: 100,
    a: 'The most famous of all: long bright trails on August nights.',
  },
  AUR: {
    n: 'Aurigids',
    p: '09-01',
    v: 66,
    c: 'C/1911 N1 (Kiess)',
    r: 6,
    a: 'Quiet in most years, with a rare surprise now and then.',
  },
  DRA: {
    n: 'Draconids',
    p: '10-08',
    v: 21,
    c: '21P/Giacobini-Zinner',
    r: 5,
    a: 'Best seen in the early evening, unlike the others. In 1933 and 1946 it became a storm.',
  },
  ORI: {
    n: 'Orionids',
    p: '10-21',
    v: 66,
    c: '1P/Halley',
    r: 20,
    a: 'The other shower born of Halley’s comet, very fast.',
  },
  STA: {
    n: 'Southern Taurids',
    p: '11-05',
    v: 27,
    c: '2P/Encke',
    r: 5,
    a: 'Slow and few, but known for their fireballs.',
  },
  NTA: {
    n: 'Northern Taurids',
    p: '11-12',
    v: 29,
    c: '2P/Encke',
    r: 5,
    a: 'Sisters of the Southern Taurids, a week later, with fireballs too.',
  },
  LEO: {
    n: 'Leonids',
    p: '11-17',
    v: 71,
    c: '55P/Tempel-Tuttle',
    r: 10,
    a: 'The fastest of all. About every 33 years, they can turn into a storm.',
  },
  GEM: {
    n: 'Geminids',
    p: '12-14',
    v: 35,
    c: '3200 Phaethon',
    r: 150,
    a: 'The richest of the year. They come from an asteroid, not from a comet.',
  },
  COM: {
    n: 'Comae Berenicids',
    p: '12-16',
    v: 65,
    r: 3,
    a: 'A discreet winter shower, very fast. Its origin is still uncertain.',
  },
  URS: {
    n: 'Ursids',
    p: '12-22',
    v: 33,
    c: '8P/Tuttle',
    r: 10,
    a: 'They come from near the Little Bear, visible all night from the north.',
  },
};
var Heavens = (function () {
  var RAD = Math.PI / 180,
    EARTH = 6371,
    MOON = 384400;
  /* Next peak of a shower, at midnight UTC. */
  function peak(code, now) {
    var d = SHOWERS[code].p.split('-'),
      year = new Date(now).getUTCFullYear(),
      t = Date.UTC(year, d[0] - 1, +d[1]);
    return t < now - 864e5 ? Date.UTC(year + 1, d[0] - 1, +d[1]) : t;
  }
  /* Height above the horizon, in degrees, of a direction given from the centre of the Earth (right ascension, declination, distance). */
  function height(place, t, ra, dec, km) {
    var sidereal = 280.46061837 + 360.98564736629 * (t / 864e5 + 2440587.5 - 2451545) + place.lon,
      H = (sidereal - ra) * RAD,
      la = place.lat * RAD,
      de = dec * RAD,
      sine = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H);
    /* Close objects are seen lower from the ground than from the centre of the Earth. */
    var up = km * sine - EARTH,
      across = km * Math.sqrt(Math.max(0, 1 - sine * sine));
    return Math.atan2(up, across) / RAD;
  }
  /* Highest point of a meteor in the sky of a place: row = [s, lat, lon, lat, lon, km up, km up, …], start then end. */
  function meteorHeight(place, row) {
    return Math.max(
      ...[
        [row[1], row[2], row[5]],
        [row[3], row[4], row[6]],
      ].map(function (p) {
        var d = Sky.km(place.lat, place.lon, p[0], p[1]);
        return Math.atan2(p[2] - (d * d) / (2 * EARTH), d) / RAD;
      }),
    );
  }
  /* Size in metres deduced from the brightness: the surface can be dark or light, so a range. */
  function size(h) {
    return [0.25, 0.05].map(function (albedo) {
      var m = (1329e3 / Math.sqrt(albedo)) * Math.pow(10, -h / 5);
      return m < 10 ? Math.max(1, Math.round(m)) : Math.round(m / 5) * 5;
    });
  }
  return { MOON: MOON, peak: peak, height: height, meteorHeight: meteorHeight, size: size };
})();
