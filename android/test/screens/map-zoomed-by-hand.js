module.exports = {
  title: 'Map-zoomed-by-hand',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' }, "__m.air='empty';N.tracks=()=>'{}'");
    await q.evaluate(() => {
      __dbg.ingest([
        {
          hex: '4d2322',
          flight: 'RYR5BK',
          t: 'B738',
          lat: 43.31,
          lon: 5.4,
          alt_geom: 35400,
          gs: 100,
          track: 244,
          seen_pos: 0,
        },
        {
          hex: '4d2399',
          flight: 'RYR1',
          t: 'B738',
          lat: 43.47,
          lon: 5.4,
          alt_geom: 9000,
          gs: 100,
          track: 10,
          seen_pos: 0,
        },
      ]);
      __dbg.collect();
    });
    await q.waitForTimeout(500);
    const bx = await q.locator('#cv,canvas').first().boundingBox();
    const cx = bx.x + bx.width / 2,
      cy = bx.y + bx.height / 2;
    /* Both taps sent by the page: from here, a slow machine would leave more than 320 ms between them, which is no longer a double tap. */
    const settled = async () => {
      for (let last = null, i = 0; i < 40; i++) {
        await q.waitForTimeout(150);
        const zoom = await q.evaluate(() => __dbg.s.cam.z);
        if (last !== null && Math.abs(zoom - last) < 0.002) return;
        last = zoom;
      }
    };
    for (let i = 0; i < 2; i++) {
      await q.evaluate(
        ([x, y]) => {
          const canvas = document.getElementById('cv');
          for (const type of ['pointerdown', 'pointerup', 'pointerdown', 'pointerup'])
            canvas.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true }));
        },
        [cx + 90, cy + 60],
      );
      await settled();
    }
    const z = () => q.evaluate(() => [__dbg.mode, __dbg.s.cam.z, ...__dbg.P(43.31, 5.4), ...__dbg.size()]);
    const a = await z();
    await q.evaluate(() => ZENITH.select('4d2322'));
    await q.waitForTimeout(800);
    await settled();
    const b = await z();
    const seen = a[2] > 0 && a[2] < a[4] && a[3] > 0 && a[3] < a[5];
    ok(
      'map zoomed: nothing moves ' + [a[0], a[1].toFixed(1), b[1].toFixed(1), seen],
      a[0] === 'free' && (seen ? b[0] === 'free' && Math.abs(a[1] - b[1]) < 0.6 : b[0] === 'circle'),
    );
    await q.evaluate(() => ZENITH.select('4d2399'));
    await q.waitForTimeout(800);
    ok('off screen: back to the circle, not to the whole route', (await z())[0] === 'circle');
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
