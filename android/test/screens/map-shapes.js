module.exports = {
  title: 'Map: each kind of aircraft has its own shape, selected or not',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      window.__drawn = [];
      const fill = CanvasRenderingContext2D.prototype.fill;
      CanvasRenderingContext2D.prototype.fill = function (path) {
        if (path instanceof Path2D && this.canvas.id === 'cv') __drawn.push(path);
        return path ? fill.apply(this, arguments) : fill.call(this);
      };
    });
    const types = ['A320', 'EC35', 'R44', 'C172', 'AT76', 'RFAL', 'GLID', 'BALL', 'SHIP', 'PARA', 'DRON', 'RS41'];
    await q.evaluate((types) => {
      const list = types.map((t, i) => ({
        hex: 'fa00' + (10 + i),
        flight: 'T' + i,
        t,
        lat: 43.42 - 0.075 * Math.floor(i / 3),
        lon: 5.24 + 0.14 * (i % 3),
        alt_geom: 2500 + i * 300,
        gs: 60,
        track: 30,
        seen_pos: 0,
      }));
      __dbg.ingest(list);
      setInterval(() => __dbg.ingest(list), 2000);
      ZENITH.redraw();
    }, types);
    await q.waitForTimeout(2500);
    const r = await q.evaluate((types) => {
      __drawn.length = 0;
      ZENITH.redraw();
      return { keys: types.map((t) => t + ' ' + Hangar.silhouetteKey(t)) };
    }, types);
    ok(
      'right shape for each ' + r.keys,
      r.keys.join() ===
        'A320 J,EC35 H,R44 H,C172 P,AT76 T,RFAL D,GLID PLN,BALL BAL,SHIP DIR,PARA VOI,DRON DRO,RS41 BAL',
    );
    await q.waitForFunction(() => new Set(__drawn).size >= 8, null, { timeout: 8000 }).catch(() => {});
    const shapes = await q.evaluate(() => new Set(__drawn).size);
    ok('different shapes on the map: ' + shapes, shapes >= 8);
    await q.click('#grow').catch(() => {});
    await q.waitForTimeout(900);
    await snap(q, 'shapes');
    await q.close();
  },
};
