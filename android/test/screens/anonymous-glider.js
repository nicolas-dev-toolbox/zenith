module.exports = {
  title: 'Anonymous-glider',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      Date.prototype.getHours = () => 14;
      const g0 = N.get.bind(N);
      N.get = (i, u) =>
        /glidernet/.test(u)
          ? setTimeout(
              () =>
                __cb(
                  i,
                  200,
                  '<markers><m a="43.32,5.42,_25,c59d2625,969,09:12:13,2,212,180,0.0,8,SafeSky,0,c59d2625"/></markers>',
                ),
              5,
            )
          : /adsb.fi/.test(u)
            ? setTimeout(
                () =>
                  __cb(
                    i,
                    200,
                    JSON.stringify({
                      ac: [
                        { hex: '~9d2625', lat: 43.32, lon: 5.42, alt_geom: 3180, gs: 97, track: 212, seen_pos: 1 },
                        {
                          hex: '39aaaa',
                          lat: 43.2,
                          lon: 5.3,
                          alt_geom: 9000,
                          gs: 200,
                          track: 90,
                          t: 'B738',
                          r: 'F-HBNK',
                          flight: 'TVF1',
                          seen_pos: 1,
                        },
                      ],
                    }),
                  ),
                5,
              )
            : g0(i, u);
    });
    await q
      .waitForFunction(() => Object.values(__dbg.s.planes).some((p) => p.sortKey), null, { timeout: 9000 })
      .catch(() => 0);
    await q.evaluate(() => ZENITH.select('~9d2625'));
    await q.waitForTimeout(900);
    const x = await q.locator('#info').innerText();
    ok(
      'anonymous pilot described: ' + x.replace(/\s+/g, ' ').slice(0, 110),
      /Petit avion à hélice/.test(x) && /sans donner son immatriculation. Il va vers/.test(x.replace(/\s+/g, ' ')),
    );
    ok(
      'the neighbour keeps its name, no card for the anonymous one',
      await q.evaluate(() => !__dbg.s.planes['39aaaa'].sortKey && !Col.has('t', '')),
    );
    await snap(q, 'anonyme');
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
