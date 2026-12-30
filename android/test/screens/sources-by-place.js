module.exports = {
  title: 'Sources by place: national images when the world map is silent, the service that sees the most first',
  async run({ openPage, ok, ctx }) {
    const asked = [];
    await ctx.route(/World_Imagery/, (route) => route.abort());
    await ctx.route(/idee\.es|swisstopo|geopf|nationalmap|cyberjapandata|pdok|basemap/, (route) => {
      asked.push(route.request().url());
      return route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#567"/></svg>',
      });
    });
    for (const [place, lat, lon, host] of [
      ['Madrid', 40.42, -3.7, 'tms-pnoa-ma.idee.es'],
      ['Bern', 46.95, 7.44, 'wmts.geo.admin.ch'],
      ['Tokyo', 35.68, 139.76, 'cyberjapandata.gsi.go.jp'],
      ['Denver', 39.74, -104.99, 'basemap.nationalmap.gov'],
      ['Marseille', 43.3, 5.4, 'data.geopf.fr'],
      ['Nairobi', -1.29, 36.82, 'data.geopf.fr'],
    ]) {
      asked.length = 0;
      const q = await openPage({ theme: 'ciel' }, `__m.lat = ${lat}; __m.lon = ${lon};`);
      await q.waitForTimeout(1500);
      /* Service asked for the images around the position, not further along a route. */
      const near = asked.filter((u) => {
        const found = /\/(\d+)\/(\d+)\/(\d+)(\.jpe?g)?$/.exec(u),
          [z, i, k] = found ? found.slice(1, 4).map(Number) : [0],
          column = /nationalmap|basemap\//.test(u) ? k : i;
        return z > 9 && Math.abs(((column + 0.5) / 2 ** z) * 360 - 180 - lon) < 1;
      });
      const hosts = [...new Set(near.map((u) => new URL(u).host))];
      ok(place + ' ' + hosts, hosts.length === 1 && hosts[0] === host);
      await q.close();
    }

    /* The main service sees 3 aircraft, all the others 12. */
    const q = await openPage({ theme: 'ciel' }, () => {
      const get = N.get.bind(N),
        list = (n) =>
          Array.from({ length: n }, (_, k) => ({
            hex: '4ca7' + (10 + k),
            lat: 43.2 + k * 0.02,
            lon: 5.4,
            alt_baro: 30000,
            gs: 450,
            track: 90,
            t: 'A320',
            flight: 'EJU' + k,
            seen_pos: 0,
          }));
      window.__asked = [];
      N.get = (i, u) => {
        const service = /adsb\.fi|flyitaly|api\.adsb\.lol|avioadsb/.exec(u);
        if (!service || /route/.test(u)) return get(i, u);
        __asked.push(service[0]);
        setTimeout(() => __cb(i, 200, JSON.stringify({ ac: list(/fi$/.test(service[0]) ? 3 : 12) })), 50);
      };
    });
    ok('nothing known: the main service first', (await q.evaluate(() => __asked[0])) === 'adsb.fi');
    const saved = () => q.evaluate(() => JSON.parse(localStorage.getItem('bestService') || '[]'));
    await q.evaluate(() => {
      const now = Date.now;
      Date.now = () => now() + 4e5;
    });
    await q.waitForFunction(() => localStorage.getItem('bestService'), null, { timeout: 60000 }).catch(() => {});
    const best = await saved();
    ok('the one that sees clearly more is remembered ' + JSON.stringify(best), best.length === 1 && best[0][1] > 0);
    await q.evaluate(() => {
      localStorage.removeItem('src2');
      sessionStorage.setItem('again', 1);
    });
    await q.reload();
    await q.waitForTimeout(2500);
    ok('then asked first at the same place', (await q.evaluate(() => __asked[0])) !== 'adsb.fi');
    await q.close();
  },
};
