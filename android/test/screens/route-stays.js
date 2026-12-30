module.exports = {
  title: '"Show the route" stays on screen through the following readings',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' });
    await q.waitForTimeout(2500);
    await q.click('#full');
    const readings = () => q.evaluate(() => __m.log.filter((u) => /adsb/.test(u)).length),
      before = await readings();
    await q.waitForFunction((n) => __m.log.filter((u) => /adsb/.test(u)).length > n + 1, before, { timeout: 60000 });
    await q.waitForTimeout(1000);
    ok('still the whole route', (await q.evaluate(() => __dbg.mode)) === 'route');
    await q.click('#full');
    ok('back to the circle when asked', (await q.evaluate(() => __dbg.mode)) === 'circle');
    await q.close();
  },
};
