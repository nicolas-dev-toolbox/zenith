module.exports = {
  title: 'Whole-route',
  async run({ openPage, ok, snap }) {
    for (const tr of [1, 0])
      for (const th of ['ciel', 'affiche']) {
        const q = await openPage({ theme: th }, '__m.air="empty";__m.trace=' + tr + ';N.tracks=()=>"{}"');
        await q.evaluate(() => {
          __dbg.s.cfg.radius = 25;
          __dbg.ingest([
            {
              hex: '4d2322',
              flight: 'RYR5BK',
              r: 'EI-T',
              t: 'B738',
              lat: 43.42,
              lon: 5.62,
              alt_geom: 35400,
              gs: 470,
              track: 244,
              seen_pos: 0,
            },
            {
              hex: '4d2399',
              flight: 'RYR1',
              t: 'B738',
              lat: 43.25,
              lon: 5.3,
              alt_geom: 3000,
              gs: 200,
              track: 10,
              seen_pos: 0,
            },
          ]);
          __dbg.collect();
        });
        await q.waitForTimeout(600);
        const z0 = await q.evaluate(() => {
          const z = __dbg.s.cam.z;
          ZENITH.select('4d2322');
          return z;
        });
        await q.waitForTimeout(1500);
        ok(
          'aircraft tapped: same scale ' + th,
          await q.evaluate((z) => __dbg.mode === 'circle' && Math.abs(__dbg.s.cam.z - z) < 2, z0),
        );
        if (tr) await snap(q, 'itin-pres-' + th);
        await q.evaluate(() => document.getElementById('full').click());
        await q.waitForTimeout(3000);
        const R = await q.evaluate(() => {
          const p = __dbg.planes['4d2322'],
            z = __dbg.nowPos(p),
            I = __dbg.itinerary(p, z),
            [w, h] = __dbg.size(),
            within = (a) => {
              const v = __dbg.P(a[0], a[1]);
              return v[0] > 4 && v[0] < w - 4 && v[1] > 4 && v[1] < h - 4;
            },
            A = I.ap,
            c = Sky.bearing(A[0][0], A[0][1], A[2][0], A[2][1]),
            L = I.av.concat(I.flown, [A]).flat();
          let mx = 0;
          for (const l of I.av.concat([A]))
            for (let i = 2; i < l.length; i++) {
              const t = Math.abs(
                Sky.turn
                  ? ((Sky.bearing(l[i - 1][0], l[i - 1][1], l[i][0], l[i][1]) -
                      Sky.bearing(l[i - 2][0], l[i - 2][1], l[i - 1][0], l[i - 1][1]) +
                      540) %
                      360) -
                      180
                  : 0,
              );
              mx = Math.max(mx, t);
            }
          return {
            mode: __dbg.mode,
            trackSeen: (I.flown[0] || []).length,
            departure: Sky.km(L[0][0], L[0][1], 45.505, 12.352),
            arr: Sky.km(A[A.length - 1][0], A[A.length - 1][1], 41.297, 2.078),
            dc: Math.abs(c - p.track),
            mx,
            inside: L.every(within),
            b: document.getElementById('full').textContent,
          };
        });
        ok(
          'whole route ' + th + (tr ? ' reading ' : ' assumed ') + JSON.stringify(R),
          R.mode === 'route' &&
            (tr ? R.trackSeen > 100 : R.trackSeen < 9) &&
            R.departure < 40 &&
            R.arr < 1 &&
            R.dc < 6 &&
            R.mx < 12 &&
            R.inside &&
            R.b === 'Recentrer',
        );
        await snap(q, 'itin-' + th + tr);
        await q.click(th === 'affiche' ? '#sky' : '#full');
        await q.waitForTimeout(700);
        ok('back to the circle', await q.evaluate(() => __dbg.mode === 'circle'));
        if (tr) await snap(q, 'itin-c-' + th);
        await q.close();
      }
  },
};
