// Runs in the page: a fake phone (window.N, see MainActivity.java) and fake services. window.__m tells it how to behave:
//   air 'ok', 'empty', 'off', 'service' or 'fallback'; az, el where the phone points; deny refuses the position…
module.exports = function phone(iss) {
  if (location.host !== 'zenith.local') return;
  window.__radius = 10;
  const S = (window.__m = { cfg: '{"theme":"ciel","radius":10,"ver":33}', air: 'ok', az: 60, el: 20, log: [] });
  let T0 = Date.now();
  window.__t0 = (v) => {
    T0 = v;
  };
  const ac = () => {
    const t = (Date.now() - T0) / 1000,
      k = (v) => (v * t) / 3600;
    return {
      ac: [
        {
          hex: '39c4a1',
          flight: 'EJU41AB ',
          r: 'F-TEST',
          t: 'A20N',
          lat: 43.36 - k(0.35),
          lon: 5.42 + k(5),
          gs: 240,
          track: 105,
          alt_geom: 9500,
          alt_baro: 9300,
          baro_rate: -1100,
          seen_pos: 1,
        },
        {
          hex: '4ca7b2',
          flight: 'RYR9XY',
          r: 'EI-ABC',
          t: 'B738',
          lat: 43.2,
          lon: 5.55,
          gs: 420,
          track: 20,
          alt_geom: 35000,
          baro_rate: 0,
          seen_pos: 0,
        },
        {
          hex: '3b7b6d',
          flight: '<b>X',
          t: 'ZZZZ',
          desc: 'ROTOR <img src=x onerror=alert(1)>',
          lat: 43.31,
          lon: 5.3,
          gs: 90,
          track: 200,
          alt_geom: 1500,
          seen_pos: 2,
        },
        {
          hex: '471f2a',
          flight: 'WZZ374',
          r: 'HA-LVX',
          t: 'A21N',
          lat: 43.1,
          lon: 5.5,
          gs: 430,
          track: 232,
          alt_geom: 36000,
          baro_rate: 0,
          seen_pos: 1,
        },
        { hex: 'aaaaaa', lat: 43.44, lon: 5.21, alt_baro: 'ground', gs: 5 },
      ],
    };
  };
  const res = (u) => {
    S.log.push(u);
    if (S.air === 'off') return [0, ''];
    if (S.air === 'service' && /adsb.lol.v2|adsb.fi/.test(u)) return [429, ''];
    if (u.includes('api.adsb.lol')) return [200, S.air === 'empty' ? '{"ac":[]}' : JSON.stringify(ac())];
    if (u.includes('adsb.fi'))
      return [S.air === 'fallback' ? 500 : 200, S.air === 'empty' ? '{"ac":[]}' : JSON.stringify(ac())];
    if (/flyitaly|opensky|avioadsb|adsb.one|glidernet/.test(u)) return [403, ''];
    if (u.includes('adsb.lol/data/traces')) {
      if (!S.trace || !u.endsWith('/22/trace_full_4d2322.json')) return [404, ''];
      const n = Date.now() / 1e3 - 2400,
        T = [];
      for (let i = 0; i <= 230; i++) {
        const k = i / 230;
        T.push([
          i * 10,
          45.5 + (43.52 - 45.5) * k + 0.25 * Math.sin(k * 3.1),
          12.35 + (5.75 - 12.35) * k,
          i < 3 ? 'ground' : 30000,
          400,
          250,
          i === 4 ? 2 : 0,
        ]);
      }
      T.unshift([-9000, 41, 2, 30000, 400, 250, 0]);
      return [200, JSON.stringify({ icao: '4d2322', timestamp: n, trace: T })];
    }
    if (u.includes('RYR5BK'))
      return u.includes('vrs')
        ? [
            200,
            JSON.stringify({
              _airports: [
                { iata: 'VCE', location: 'Venezia', lat: 45.505, lon: 12.352 },
                { iata: 'BCN', location: 'Barcelona', lat: 41.297, lon: 2.078 },
              ],
            }),
          ]
        : [404, ''];
    if (u.includes('open-meteo'))
      return [
        200,
        JSON.stringify({
          current: {
            cloud_cover: S.cloud == null ? 10 : S.cloud,
            precipitation: S.rain || 0,
            weather_code: S.rain ? 61 : 0,
          },
        }),
      ];
    if (u.includes('vrs-standing') && u.includes('WZZ374'))
      return [
        200,
        JSON.stringify({
          _airports: [
            { iata: 'CGN', location: 'Cologne', lat: 50.866, lon: 7.143 },
            { iata: 'TZL', location: 'Tuzla', lat: 44.459, lon: 18.725 },
          ],
        }),
      ];
    if (u.includes('/v0/aircraft/4d'))
      return [
        200,
        JSON.stringify({
          response: {
            aircraft: {
              icao_type: u.endsWith('3333') ? 'A388' : 'B38M',
              registration: 'EI-HGV',
              registered_owner_operator_flag_code: 'RYR',
            },
          },
        }),
      ];
    if (u.includes('/v0/aircraft/')) return [404, ''];
    if (u.includes('/callsign/WZZ374'))
      return [
        200,
        JSON.stringify({
          response: {
            flightroute: {
              callsign_iata: 'W6374',
              airline: { name: 'Wizz Air' },
              origin: { iata_code: 'WAW', municipality: 'Warsaw', latitude: 52.166, longitude: 20.967 },
              destination: { iata_code: 'LTN', municipality: 'London', latitude: 51.875, longitude: -0.368 },
            },
          },
        }),
      ];
    if (u.includes('commons.wikimedia'))
      return [
        200,
        JSON.stringify({
          query: {
            pages: {
              1: {
                index: 1,
                title: 'File:Ryanair Boeing 737-800.jpg',
                imageinfo: [
                  {
                    width: 3000,
                    height: 2000,
                    thumburl: 'https://upload.wikimedia.org/c/960px-r.jpg',
                    descriptionurl: 'https://commons.wikimedia.org/wiki/File:R.jpg',
                    extmetadata: { Artist: { value: '<a>Test</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' } },
                  },
                ],
              },
            },
          },
        }),
      ];
    if (u.includes('/callsign/EJU'))
      return [
        200,
        JSON.stringify({
          response: {
            flightroute: {
              callsign_iata: 'EC41AB',
              airline: { name: 'easyJet Europe' },
              origin: { iata_code: 'NTE', municipality: 'Nantes', latitude: 47.153, longitude: -1.61 },
              destination: { iata_code: 'MRS', municipality: 'Marseille', latitude: 43.437, longitude: 5.215 },
            },
          },
        }),
      ];
    if (u.includes('/hex/39c4a1'))
      return [
        200,
        JSON.stringify({
          photos: [
            {
              thumbnail_large: { src: 'https://t.plnspttrs.net/a.jpg' },
              photographer: 'Test Photographe',
              link: 'https://www.planespotters.net/photo/1/f-test-easyjet-europe-airbus-a320-251n',
            },
          ],
        }),
      ];
    if (u.includes('planespotters')) return [200, '{"photos":[]}'];
    if (u.includes('wikipedia.org/w/api.php')) {
      const t = decodeURIComponent(/gsrsearch=([^&]*)/.exec(u)[1]).replace(' aircraft', '');
      return [
        200,
        JSON.stringify({
          query: {
            pages: {
              1: {
                index: 1,
                title: t,
                thumbnail: { source: 'https://upload.wikimedia.org/x/960px-b.jpg' },
                fullurl: 'https://en.wikipedia.org/x',
              },
            },
          },
        }),
      ];
    }
    if (u.includes('wikipedia'))
      return [
        200,
        JSON.stringify({
          thumbnail: { source: 'https://upload.wikimedia.org/x/330px-a.jpg' },
          originalimage: { width: 3000 },
          content_urls: { mobile: { page: 'https://en.m.wikipedia.org/x' } },
        }),
      ];
    if (u.includes('GROUP=stations')) return [200, 'ISS (ZARYA)             \r\n' + iss.l1 + '\r\n' + iss.l2 + '\r\n'];
    if (u.includes('GROUP=visual') && S.panneSat) return [403, ''];
    if (u.includes('GROUP=visual'))
      return [
        200,
        'SL-3 R/B\n' +
          iss.l1.replace('25544', '11111') +
          '\n' +
          iss.l2.replace('25544', '11111').replace('120.0000', '200.0000'),
      ];
    return [404, ''];
  };
  window.N = {
    get(i, u) {
      setTimeout(() => {
        const r = res(u);
        window.__cb(i, r[0], r[1]);
      }, 30);
    },
    getCfg: () => S.cfg,
    setCfg(j, r) {
      S.cfg = j;
    },
    tracks: () =>
      JSON.stringify({
        '39c4a1': Array.from({ length: 12 }, (_, i) => [
          43.43 - i * 0.005,
          5.1 + i * 0.026,
          3600 - i * 50,
          T0 - (12 - i) * 20000,
        ]),
      }),
    takeTarget: () => {
      const t = S.t || '';
      S.t = '';
      return t;
    },
    bars() {},
    inset: () => 48,
    lastPos: () => 'null',
    details() {
      S.det = 1;
    },
    askAlways() {
      S.alw = 1;
    },
    follow() {
      setTimeout(
        () =>
          S.deny ? window.__loc(null, 'denied') : window.__loc({ lat: S.lat || 43.3, lon: S.lon || 5.4, alt: 60 }),
        50,
      );
    },
    askCamera() {
      setTimeout(() => window.__cam(true), 30);
    },
    sensors(o) {
      S.sens = o;
    },
    rot() {
      if (!S.sens) return '';
      const a = (S.az * Math.PI) / 180,
        e = (S.el * Math.PI) / 180,
        f = [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)],
        r = [Math.cos(a), -Math.sin(a), 0],
        u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      return [r[0], u[0], -f[0], r[1], u[1], -f[1], r[2], u[2], -f[2], 3].join(',');
    },
    declination: () => 2.5,
    light: () => (S.lux == null ? 5000 : S.lux),
    focal: () => 0.75,
    buzz() {
      S.buzz = (S.buzz || 0) + 1;
    },
    open(u) {
      S.open = u;
    },
    askBattery() {
      S.bat = 1;
    },
    appSettings() {},
    health: () => '{"notif":true,"battery":false,"always":false}',
    testNotif() {
      S.test = 1;
    },
  };
};
