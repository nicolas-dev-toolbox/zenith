module.exports = {
  title: 'Finger-anchor',
  async run({ openPage, ok, ctx }) {
    const q = await openPage();
    const c = await q.locator('#cv').boundingBox(),
      X = c.x + 110,
      Y = c.y + 90;
    const g = () =>
      q.evaluate(
        ([X, Y]) => {
          const a = __dbg.P(43.3, 5.4),
            b = __dbg.P(43.4, 5.5);
          return [(X - a[0]) / (b[0] - a[0]), (Y - a[1]) / (b[1] - a[1])];
        },
        [110, 90],
      );
    const g0 = await g(),
      cdp = await ctx.newCDPSession(q),
      tp = (t, P) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: P });
    await tp('touchStart', [
      { x: X - 30, y: Y, id: 1 },
      { x: X + 30, y: Y, id: 2 },
    ]);
    for (let i = 1; i <= 8; i++)
      await tp('touchMove', [
        { x: X - 30 - i * 8, y: Y, id: 1 },
        { x: X + 30 + i * 8, y: Y, id: 2 },
      ]);
    await tp('touchEnd', []);
    const g1 = await g();
    ok('zoom anchored under the fingers', Math.hypot(g1[0] - g0[0], g1[1] - g0[1]) < 0.06);
    const j = await q.evaluate(async () => {
      const p = __dbg.items().find((z) => /EJU/.test(z.call)),
        K = () => {
          const z = __dbg.nowPos(p);
          return [z.lat, z.lon];
        },
        a = K();
      __dbg.ingest([
        {
          hex: p.id,
          lat: a[0] + 0.012,
          lon: a[1] - 0.009,
          alt_geom: p.alt / 0.3048,
          gs: p.gs,
          track: p.track,
          seen_pos: 0,
          flight: p.call,
          r: p.reg,
          t: p.type,
        },
      ]);
      const b = K(),
        t0 = Date.now();
      await new Promise((r) => setTimeout(r, 3800));
      const c = K();
      return [
        Sky.km(a[0], a[1], b[0], b[1]),
        Math.abs(Sky.km(a[0] + 0.012, a[1] - 0.009, c[0], c[1]) - (((p.gs * 1.852) / 3600) * (Date.now() - t0)) / 1000),
      ];
    });
    ok('aircraft: slides without jumping ' + j.map((v) => v.toFixed(2)), j[0] < 0.05 && j[1] < 0.8);
    await q.close();
  },
};
