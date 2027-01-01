module.exports = {
  title: 'First-opening',
  async run({ openPage, ok }) {
    /* A phone that never had the app, under a sky where satellites keep passing. */
    const fresh = await openPage({}, () => {
      __m.air = 'empty';
      window.__radius = 900;
      const real = Date.now.bind(Date),
        shift = Date.parse('2026-12-30T08:00:00Z') - real();
      Date.now = () => real() + shift;
    });
    await fresh.waitForFunction(() => localStorage.getItem('satVu'), null, { timeout: 30000 }).catch(() => {});
    await fresh.waitForTimeout(800);
    const owned = await fresh.evaluate(() => ({
      passed: Object.values(Col.all('s')).filter((e) => e.f < Date.now() - 12e4).length,
      models: Col.count('t'),
      airlines: Col.count('a'),
      followed: !!localStorage.getItem('satVu'),
    }));
    ok(
      'nothing collected from before the installation ' + JSON.stringify(owned),
      !owned.passed && !owned.models && !owned.airlines && owned.followed,
    );
    await fresh.close();

    const q = await openPage({ ver: 0, gap: 15 }, () => {
      localStorage.setItem(
        'col',
        JSON.stringify({
          t: { A319: { n: 1, f: 1, l: 1 } },
          a: {},
          p: {},
          s: {},
          v: { q: { n: 1, l: 1, t: 1, type: 'A319' } },
        }),
      );
    });
    ok(
      'requested settings',
      await q.evaluate(() => {
        const c = JSON.parse(__m.cfg);
        return c.alerts && c.collect && c.gap === 0 && c.ver === 33;
      }),
    );
    await q.close();
  },
};
