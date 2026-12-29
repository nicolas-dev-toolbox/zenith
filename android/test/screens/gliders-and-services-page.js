module.exports = {
  title: 'Gliders-and-services-page',
  async run({ openPage, ok, snap }) {
    const q = await openPage({}, () => {
      Date.prototype.getHours = () => 14;
      N.tracks = () => '{}';
      N.services = () =>
        JSON.stringify({
          'opendata.adsb.fi': { n: 12, max: 0, pause: Date.now() + 3e5, ok: Date.now() - 9e5, code: 500 },
          'api.adsb.lol': { n: 480, max: 480, pause: 0, ok: Date.now() - 9e6, code: 200 },
          'opensky-network.org': { n: 31, max: 390, pause: 0, ok: Date.now() - 5e3, code: 200 },
          'avioadsb.org': { n: 1, max: 0, pause: Date.now() + 4e7, ok: 0, code: 403 },
        });
      N.hasFi = () => false;
      N.retryServices = () => {};
      N.setFi = (k) => {
        __m.fi = k;
      };
      const g0 = N.get.bind(N);
      __m.nb = 0;
      N.get = (i, u) => {
        const R = (c, b) => setTimeout(() => __cb(i, c, b), 5);
        if (/opensky/.test(u)) {
          __m.os = u;
          __m.nb++;
          return R(
            200,
            JSON.stringify({
              time: 1,
              states: [
                [
                  '4d2222',
                  'RYR1    ',
                  'Malta',
                  Date.now() / 1e3 - 3,
                  0,
                  5.42,
                  43.32,
                  10000,
                  false,
                  210,
                  45,
                  0,
                  null,
                  10200,
                  null,
                  false,
                  0,
                ],
              ],
            }),
          );
        }
        if (/glidernet/.test(u)) {
          __m.og = u;
          return R(
            200,
            '<markers><m a="43.35,5.45,DRF,F-CABC,1200,20:45:52,4,293,100,0.8,1,LFMA,DD0C07,db9d47d1"/></markers>',
          );
        }
        if (/adsb.fi|adsb.lol.v2|avioadsb|adsb.one/.test(u)) return R(500, '');
        return g0(i, u);
      };
    });
    const R = await q.evaluate(() => {
      const p = __dbg.planes;
      return {
        ids: Object.keys(p).sort(),
        v: p['4d2222'] && Math.round(p['4d2222'].gs),
        t: p['4d2222'] && p['4d2222'].type,
        g: p.dd0c07 && p.dd0c07.type,
        os: __m.os,
        og: __m.og,
      };
    });
    ok(
      'OpenSky seul, planeur en plus ' + JSON.stringify(R),
      R.ids.join() === '4d2222,dd0c07' &&
        R.v === 408 &&
        R.t === 'B38M' &&
        R.g === 'GLID' &&
        /lamin=42.30&lomin=4.03&lamax=44.30&lomax=6.77/.test(R.os) &&
        /c=42.89&e=4.84&b=43.71&d=5.96/.test(R.og),
    );
    await q.evaluate(() => {
      const r = document.getElementById('rs');
      if (r) r.click();
    });
    await q.waitForTimeout(900);
    await q.evaluate(() => {
      const r = document.getElementById('rs');
      if (r) r.click();
    });
    await q.waitForTimeout(500);
    await q.click('#gear');
    await q.click('[data-pg=services]');
    await q.waitForTimeout(200);
    await snap(q, 'services');
    await q.click('#svt');
    await q.waitForTimeout(300);
    const T = await q.locator('#set').innerText();
    await snap(q, 'services2');
    ok('services page', /OpenSky/.test(T) && /1 vu/.test(T) && /En panne/.test(T) && /Budget du jour utilisé/.test(T));
    await q.fill('#svi', 'abcdefghijklmnop1234');
    await q.click('#svk');
    ok('FlyItaly key passed on', await q.evaluate(() => __m.fi === 'abcdefghijklmnop1234'));
    const a = await q.evaluate(() => __m.nb);
    await q.waitForTimeout(12500);
    const b = await q.evaluate(() => __m.nb);
    ok('limited service: no request before 20 s (' + (b - a) + ')', b - a <= 1);
    await q.close();
  },
};
