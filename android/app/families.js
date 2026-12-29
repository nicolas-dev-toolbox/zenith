/* ICAO codes that name a family of aircraft and not a model: without them the details were empty ("ULAC").
   Name, article, fallback photo search, caption, silhouette, figures, sentence. The glossary and the rarities have these codes too. */
var FAM = {
  ULAC: {
    g: 'ULM',
    a: 'a microlight',
    w: 'Ultralight_aviation',
    q: ['Ultralight', 'aircraft'],
    s: [
      ['1 or 2', 'seats'],
      ['500 kg', 'maximum weight, about'],
      ['70 km/h', 'can also fly this slowly'],
    ],
    t: 'An ultralight aircraft, usually built in small numbers or from a kit. Flown for leisure at low altitude, with a simple licence.',
  },
  GLID: {
    g: 'Glider, no engine',
    a: 'a glider',
    w: 'Glider_(sailplane)',
    q: ['Glider', 'sailplane'],
    i: 'PLN',
    s: [
      ['None', 'engine'],
      ['1 or 2', 'seats'],
      ['40 km', 'covered while losing 1,000 m, about'],
    ],
    t: 'It flies without an engine, climbing in warm air or in the wind rising over hills. A plane or a winch launches it.',
  },
  GLIM: {
    g: 'Motor glider',
    a: 'a motor glider',
    w: 'Motor_glider',
    q: ['glider', 'motor'],
    i: 'PLN',
    s: [
      ['1', 'auxiliary engine'],
      ['1 or 2', 'seats'],
    ],
    t: 'A glider with an engine: it takes off on its own, then can switch it off and soar.',
  },
  BALL: {
    g: 'Balloon, no engine',
    a: 'a balloon',
    w: 'Hot_air_balloon',
    q: ['Balloon', 'hot air'],
    i: 'BAL',
    s: [
      ['None', 'engine'],
      ['1783', 'first crewed flight'],
      ['100 °C', 'air in the envelope, about'],
    ],
    t: 'Carried by hot air or a light gas. It goes where the wind takes it: the pilot only chooses the altitude.',
  },
  SHIP: {
    g: 'Airship¦name',
    a: 'an airship',
    w: 'Airship',
    q: ['Airship', 'flight'],
    i: 'DIR',
    s: [
      ['1852', 'first flight'],
      ['Helium', 'the gas that lifts it today'],
    ],
    t: 'A balloon that can be steered, with engines and rudders. Only a few dozen fly worldwide.',
  },
  GYRO: {
    g: 'Autogyro¦name',
    a: 'an autogyro',
    w: 'Autogyro',
    q: ['Autogyro', 'flight'],
    s: [
      ['1 or 2', 'seats'],
      ['1923', 'first flight'],
    ],
    t: 'It looks like a helicopter, but its rotor spins freely, pushed by the air. A propeller drives it forward.',
  },
  UHEL: {
    g: 'Ultralight helicopter',
    a: 'an ultralight helicopter',
    w: 'Revolution_Mini-500',
    q: ['helicopter', 'ultralight'],
    s: [
      ['1 or 2', 'seats'],
      ['Leisure', 'use'],
    ],
    t: 'A tiny leisure helicopter, often sold as a kit.',
  },
  PARA: {
    g: 'Powered paraglider',
    a: 'a powered paraglider',
    w: 'Powered_paragliding',
    q: ['Paramotor', 'flight'],
    i: 'VOI',
    s: [
      ['1 or 2', 'seats'],
      ['50 km/h', 'vitesse, environ'],
    ],
    t: 'A paraglider or a fabric wing with a small engine. One of the slowest flying machines.',
  },
  DRON: {
    g: 'No pilot on board',
    a: 'a drone',
    w: 'Quadcopter',
    q: ['Quadcopter', 'drone'],
    i: 'DRO',
    s: [
      ['None', 'pilot on board'],
      ['Remote', 'control'],
    ],
    t: 'An aircraft with nobody on board, flown from the ground.',
  },
  RS41: {
    x: 1,
    g: 'Weather balloon',
    a: 'a weather balloon',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['Finland', 'manufacturer’s country, Vaisala'],
      ['100 g', 'probe weight, about'],
      ['20 to 30 km', 'altitude where the balloon bursts'],
      ['None', 'engine'],
    ],
    t: 'A balloon filled with light gas carries a small box that measures temperature, humidity and wind, then bursts and lets it fall back. Many weather stations release one or two a day. The RS41 is one of the most common.',
  },
  MM10: {
    x: 1,
    g: 'Weather balloon',
    a: 'a weather balloon',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['France', 'manufacturer’s country, Meteomodem'],
      ['20 to 30 km', 'altitude where the balloon bursts'],
      ['None', 'engine'],
    ],
    t: 'A balloon filled with light gas carries a small box that measures temperature, humidity and wind, then bursts and lets it fall back. Many weather stations release one or two a day. The M10 is French, like its successor, the M20.',
  },
  MM20: {
    x: 1,
    g: 'Weather balloon',
    a: 'a weather balloon',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['France', 'manufacturer’s country, Meteomodem'],
      ['36 g', 'probe weight, battery included'],
      ['20 to 30 km', 'altitude where the balloon bursts'],
      ['None', 'engine'],
    ],
    t: 'A balloon filled with light gas carries a small box that measures temperature, humidity and wind, then bursts and lets it fall back. Many weather stations release one or two a day. The M20 is French, and one of the lightest.',
  },
  GDFM: {
    x: 1,
    g: 'Weather balloon',
    a: 'a weather balloon',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['Germany', 'manufacturer’s country, GRAW'],
      ['20 to 30 km', 'altitude where the balloon bursts'],
      ['None', 'engine'],
    ],
    t: 'A balloon filled with light gas carries a small box that measures temperature, humidity and wind, then bursts and lets it fall back. Many weather stations release one or two a day. ',
  },
  IMET: {
    x: 1,
    g: 'Weather balloon',
    a: 'a weather balloon',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['United States', 'manufacturer’s country, InterMet'],
      ['20 to 30 km', 'altitude where the balloon bursts'],
      ['None', 'engine'],
    ],
    t: 'A balloon filled with light gas carries a small box that measures temperature, humidity and wind, then bursts and lets it fall back. Many weather stations release one or two a day. ',
  },
  SOND: {
    x: 1,
    g: 'Weather balloon',
    a: 'a weather balloon',
    w: 'Radiosonde',
    q: ['Radiosonde', 'balloon'],
    i: 'BAL',
    s: [
      ['20 to 30 km', 'altitude where the balloon bursts'],
      ['None', 'engine'],
    ],
    t: 'A balloon filled with light gas carries a small box that measures temperature, humidity and wind, then bursts and lets it fall back. Many weather stations release one or two a day. This one is an uncommon model.',
  },
  HAMB: {
    x: 2,
    g: 'High-altitude balloon',
    a: 'an amateur balloon',
    w: 'High-altitude_balloon',
    q: ['High-altitude', 'balloon'],
    i: 'BAL',
    s: [
      ['Enthusiasts', 'launched by individuals or schools'],
      ['None', 'engine'],
    ],
    t: 'A balloon launched by radio amateurs, a school or a club, tracked by radio. Some burst after two hours, others drift for days.',
  },
  ZZZZ: {
    g: 'Model without an official code',
    a: '',
    w: 'Homebuilt_aircraft',
    q: ['Homebuilt', 'aircraft'],
    s: [],
    t: 'This model has no official code: it is often home-built, a prototype or an old model.',
  },
};
var FAMW = {};
Object.keys(FAM).forEach(function (k) {
  var f = FAM[k];
  TYPES[k] = [GLO[k].n, f.w];
  f.ex = f.a ? 'Example: ' + f.a + ', not the one you saw' : 'Example of a home-built aircraft';
  FAMW[f.w] = f.ex;
  FAMW[f.q.join(' ')] = f.ex;
});
/* French microlight callsign: F-J followed by 3 letters (the registration itself starts with the number of the department). */
function microlightSign(r) {
  return /^F-?J[A-Z]{3}$/.test(r || '');
}

/* Not to be found: retired from service everywhere, or missing from a world database of 650,000 real aircraft. They are not offered as something to find; if they pass anyway, the card is given like any other.
   Checked retirements: Beluga A300-600ST (last flight on 29 January 2026), An-225 (destroyed in 2022), KC-135E, A-3 and BAC One-Eleven. */
var FINI = { A3ST: 1, A225: 1, K35E: 1, A3: 1, BA11: 1 };
function unfindable(t) {
  return FINI[t] ? 'fini' : typeof t === 'string' && GLO[t] && !FAM[t] && RARE.t[t] && !RARE.t[t].n ? 'jamais' : '';
}
