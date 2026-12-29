module.exports = {
  title: 'Airline-names',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      const g0 = N.get.bind(N);
      N.get = (i, u) =>
        /adsb.fi/.test(u)
          ? setTimeout(
              () =>
                __cb(
                  i,
                  200,
                  JSON.stringify({
                    ac: [
                      {
                        hex: '0a1',
                        lat: 43.32,
                        lon: 5.42,
                        alt_geom: 9000,
                        gs: 200,
                        track: 212,
                        t: 'AT76',
                        r: 'TS-LBE',
                        flight: 'TUX12',
                        seen_pos: 1,
                      },
                      {
                        hex: '0a2',
                        lat: 43.3,
                        lon: 5.35,
                        alt_geom: 20000,
                        gs: 400,
                        track: 90,
                        t: 'A320',
                        r: 'TS-IMU',
                        flight: 'TAR718',
                        seen_pos: 1,
                      },
                      {
                        hex: '0a3',
                        lat: 43.28,
                        lon: 5.45,
                        alt_geom: 3000,
                        gs: 90,
                        track: 90,
                        t: 'C172',
                        r: 'SP-S123',
                        flight: 'SPS123',
                        seen_pos: 1,
                      },
                      {
                        hex: '0a4',
                        lat: 43.25,
                        lon: 5.4,
                        alt_geom: 20000,
                        gs: 400,
                        track: 90,
                        t: 'B738',
                        r: 'TC-JFC',
                        flight: 'TKJ4',
                        seen_pos: 1,
                      },
                    ],
                  }),
                ),
              5,
            )
          : g0(i, u);
    });
    await q.waitForFunction(() => __dbg.s.planes['0a4'], null, { timeout: 9000 }).catch(() => 0);
    const T = async (i) => {
      await q.evaluate((i) => ZENITH.select(i), i);
      await q.waitForTimeout(350);
      return (await q.locator('#info').innerText()).replace(/\s+/g, ' ');
    };
    const a = await T('0a1'),
      b = await T('0a2'),
      c = await T('0a3');
    ok('Tunisair Express and Tunisair distinct', /Tunisair Express/.test(a) && /Tunisair(?! Express)/.test(b));
    ok(
      'registration, not an airline: ' + c.slice(0, 60),
      !/SPASA/.test(c) && (await q.evaluate(() => Col.al(__dbg.s.planes['0a3'].call) === '')),
    );
    ok(
      'AJet without the Turkish livery, Lufthansa CityLine with that of Lufthansa',
      await q.evaluate(
        () =>
          !((model3d('B738', 'TKJ4') || {}).file || '').includes('THY') &&
          (model3d('A20N', 'CLH4') || {}).file.includes('DLH'),
      ),
    );
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
