module.exports = {
  title: 'Weather-balloons',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      localStorage.removeItem('sonT');
      N.tracks = () => '{}';
      const g0 = N.get.bind(N);
      __m.so = [];
      N.get = (i, u) => {
        if (/sondehub/.test(u)) {
          __m.so.push(u);
          const d = new Date(Date.now() - 6e4).toISOString();
          setTimeout(
            () =>
              __cb(
                i,
                200,
                /amateur/.test(u)
                  ? '{}'
                  : JSON.stringify({
                      '012-2-34567': {
                        lat: 43.33,
                        lon: 5.43,
                        alt: 12000,
                        vel_v: 5,
                        vel_h: 20,
                        heading: 90,
                        type: 'M20',
                        datetime: d,
                      },
                      posee: { lat: 43.3, lon: 5.4, alt: 80, vel_v: 0, vel_h: 0, type: 'RS41', datetime: d },
                    }),
              ),
            5,
          );
          return;
        }
        return g0(i, u);
      };
    });
    await q.waitForTimeout(2500);
    const R = await q.evaluate(() => ({
      ids: Object.keys(__dbg.planes),
      alt: Math.round((__dbg.planes['so-012-2-34567'] || {}).alt),
      has: Col.has('t', 'MM20'),
      n: __m.so.length,
      u: __m.so[0],
    }));
    ok(
      'weather balloon ' + JSON.stringify(R),
      R.ids.join() === 'so-012-2-34567' &&
        Math.abs(R.alt - 12300) < 30 &&
        R.has &&
        R.n === 2 &&
        /sondes.lat=43.\d\d&lon=5.\d\d&distance=150000&last=900/.test(R.u),
    );
    await q.evaluate(() => {
      Col.game().q = [];
      Hangar.close();
    });
    await q.waitForTimeout(900);
    const T = await q.evaluate(() => document.getElementById('info').textContent);
    await snap(q, 'ballon');
    ok(
      'balloon screen',
      /Ballon-sonde M20/.test(T) && /Numéro 012-2-34567/.test(T) && /Il monte, emporté par le vent/.test(T),
    );
    await q.evaluate(() => Hangar.open({ tab: 'col' }));
    await q.waitForTimeout(500);
    await q.evaluate(() => document.querySelector('.kc[data-go=type][data-v=MM20]').click());
    await q.waitForTimeout(1500);
    const f = await q.locator('#hg').innerText();
    ok(
      'balloon detail page',
      /36 g/.test(f) && /SondeHub/.test(f) && !/Modèle exact/.test(f) && !/undefined|MM20/.test(f),
    );
    await snap(q, 'ballon-fiche');
    await q.close();
  },
};
