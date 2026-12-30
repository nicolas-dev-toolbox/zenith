module.exports = {
  title: 'Map-moves',
  async run({ openPage, ok, snap, ctx }) {
    const q = await openPage({ theme: 'livree' }, () => {
      const o = setInterval(() => {
        if (!window.Sky || !window.__dbg) return;
        clearInterval(o);
        const t0 = Date.now();
        Sky.sat = (s, ob, t) => ({
          az: 200,
          el: /25544/.test(s.id) ? 80 : -5,
          range: 790,
          lat: /25544/.test(s.id) ? 43.38 - ((t - t0) / 1e3) * 0.055 : -40,
          lon: 5.4 + ((t - t0) / 1e3) * 0.002,
          h: 769,
          v: 26905,
          lit: true,
        });
      }, 5);
    });
    await q.waitForSelector('#rc', { timeout: 12000 }).catch(() => {});
    await q.waitForTimeout(600);
    const sat = () =>
      q.evaluate(() => {
        const h = __dbg.s.hits.find((h) => /^sat:/.test(h[2])),
          g = Sky.sat({ id: 'sat:25544' }, 0, Date.now()),
          z = __dbg.P(g.lat, g.lon),
          [w, H] = __dbg.size();
        return { h, z, in: z[0] > 0 && z[0] < w && z[1] > 0 && z[1] < H, me: __dbg.P(43.3, 5.4), w, H };
      });
    await snap(q, 'direct');
    await q.evaluate(() => __back());
    await q.evaluate(() => ZENITH.select('sat:25544'));
    /* The camera glides there, more slowly on a slow machine. */
    const arrived = async () => {
      let v;
      for (let i = 0; i < 40; i++) {
        await q.waitForTimeout(250);
        v = await sat();
        if (v.in && v.h && v.me[0] > 0 && v.me[0] < v.w && v.me[1] > 0 && v.me[1] < v.H) break;
      }
      return v;
    };
    let a = await arrived();
    ok(
      'satellite and me visible together',
      a.in && !!a.h && a.me[0] > 0 && a.me[0] < a.w && a.me[1] > 0 && a.me[1] < a.H,
    );
    await snap(q, 'sat-1');
    await q.click('#grow');
    await q.waitForTimeout(600);
    const c = await q.locator('#cv').boundingBox(),
      near = (x) => !x.h || Math.hypot(x.h[0] - x.z[0], x.h[1] - x.z[1]) < 9;
    let valid = true,
      seen = 0,
      hors = 0;
    const cdp = await ctx.newCDPSession(q),
      tp = (t, P) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: P });
    for (const [dx, dy, k] of [
      [-120, 60, 1],
      [140, -160, 1],
      [0, 0, 0.4],
      [0, 0, 3],
      [-160, 120, 1],
      [60, 40, 0.5],
      [-180, -200, 1],
      [-180, -200, 1],
      [-180, -200, 1],
    ]) {
      const X = c.x + c.width / 2,
        Y = c.y + c.height / 2;
      if (k === 1) {
        await tp('touchStart', [{ x: X, y: Y, id: 1 }]);
        for (let i = 1; i <= 6; i++) {
          await tp('touchMove', [{ x: X + (dx * i) / 6, y: Y + (dy * i) / 6, id: 1 }]);
          const v = await sat();
          valid =
            valid && near(v) && !!v.h === (v.z[0] > -30 && v.z[0] < v.w + 30 && v.z[1] > -30 && v.z[1] < v.H + 30);
          v.h ? seen++ : hors++;
        }
      } else {
        const d0 = k < 1 ? 120 : 50;
        const w0 = await q.evaluate(() => {
          const s = __dbg.s.cam;
          return s.z;
        });
        await tp('touchStart', [
          { x: X - d0, y: Y, id: 1 },
          { x: X + d0, y: Y, id: 2 },
        ]);
        for (let i = 1; i <= 6; i++) {
          const d = d0 * (1 + ((k - 1) * i) / 6);
          await tp('touchMove', [
            { x: X - d, y: Y, id: 1 },
            { x: X + d, y: Y, id: 2 },
          ]);
          const v = await sat();
          valid = valid && near(v);
          v.h ? seen++ : hors++;
        }
        {
          await q.waitForTimeout(120);
          const dz = (await q.evaluate(() => __dbg.s.cam.z)) - w0;
          ok('pincer x' + k + ' ' + dz.toFixed(2) + ' depuis ' + w0.toFixed(2), Math.abs(dz - Math.log2(k)) < 0.25);
        }
      }
      await tp('touchEnd', []);
    }
    ok(
      'the object follows the map during moves and zooms (' + seen + ' vus, ' + hors + ' off screen)',
      valid && seen > 3 && hors > 3,
    );
    await snap(q, 'sat-2');
    await q.click('#full');
    a = await arrived();
    ok('recentring finds it again', a.in && !!a.h);
    await q.close();
  },
};
