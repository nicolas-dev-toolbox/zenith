module.exports = {
  title: 'Arrows',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      const L = [
        ['A20N', 'EZY12AB'],
        ['B738', 'RYR34'],
        ['EC35', ''],
        ['C172', ''],
        ['A320', 'AFR12'],
      ].map((x, i) => ({
        hex: 'fa000' + i,
        flight: x[1],
        r: 'F-X' + i,
        t: x[0],
        lat: 43.3 + 0.02 * i,
        lon: 5.4 + 0.03 * i,
        alt_geom: 4000 + i * 300,
        gs: 120,
        track: 90,
        seen_pos: 0,
      }));
      window.__L = L;
      __dbg.ingest(L);
      setInterval(() => __dbg.ingest(__L), 3000);
      ZENITH.redraw();
    }, catalogue());
    await q.waitForTimeout(6000);
    const R = await q.evaluate(async () => {
      const w = (t) => new Promise((r) => setTimeout(r, t)),
        o = { im: [], viv: [], gap: 0 };
      let on = 1,
        l = performance.now();
      (function f() {
        const n = performance.now();
        o.gap = Math.max(o.gap, n - l);
        l = n;
        if (on) requestAnimationFrame(f);
      })();
      for (let i = 0; i < 4; i++) {
        document.getElementById('next').click();
        await w(330);
        const im = document.getElementById('im');
        o.im.push(
          (/thumbnails/.test(im.src) && im.complete && im.naturalWidth > 0) ||
            im.src.slice(0, 60) + im.complete + im.naturalWidth + document.getElementById('sub').textContent,
        );
        o.viv.push(!document.querySelector('#viv canvas'));
      }
      on = 0;
      o.gap = Math.round(o.gap);
      return o;
    });
    ok(
      'arrows: picture ready, nothing heavy ' + JSON.stringify(R),
      R.im.every((x) => x === true) && R.viv.every(Boolean),
    );
    ok(
      'when stopped, the live model arrives',
      await q.waitForSelector('#viv canvas', { timeout: 25000 }).then(
        () => true,
        () => false,
      ),
    );
    await q.waitForTimeout(900);
    await snap(q, 'fleches');
    const h0 = await q.evaluate(() => document.getElementById('stage').offsetHeight);
    await q.evaluate(() => document.getElementById('grow').click());
    await q.waitForTimeout(900);
    const h1 = await q.evaluate(() => document.getElementById('stage').offsetHeight);
    ok('map enlarged: ' + h0 + ' then ' + h1, h1 > h0 * 1.5);
    await q.evaluate(() => document.getElementById('grow').click());
    await q.waitForTimeout(900);
    ok(
      'map reduced: back',
      await q.evaluate((h) => Math.abs(document.getElementById('stage').offsetHeight - h) < 3, h0),
    );
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
