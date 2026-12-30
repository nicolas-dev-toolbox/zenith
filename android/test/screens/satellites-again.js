module.exports = {
  title: 'Satellites skipped by version 1.35: counted once at the next opening, never twice',
  async run({ openPage, ok }) {
    const q = await openPage({}, () => {
      __m.air = 'empty';
      window.__radius = 900;
      const real = Date.now.bind(Date),
        shift = Date.parse('2026-12-30T08:00:00Z') - real();
      Date.now = () => real() + shift;
      if (!localStorage.getItem('done')) {
        localStorage.setItem('done', 1);
        /* The date was moved on to a few minutes ago, with an empty collection. */
        localStorage.setItem('satVu', String(Date.now() - 3e5));
        localStorage.setItem('ouvert', String(Date.now() - 3e5));
      }
    });
    const count = () => q.evaluate(() => Object.entries(Col.all('s')).map(([id, e]) => [id, e.n, e.f]));
    await q.waitForFunction(() => localStorage.getItem('satAgain'), null, { timeout: 30000 }).catch(() => {});
    await q.waitForTimeout(800);
    const first = await count(),
      old = first.filter(([, , at]) => at < Date.parse('2026-12-30T07:50:00Z'));
    ok('passes of the night recovered: ' + old.length, old.length > 0);
    await q.reload();
    await q.waitForTimeout(3500);
    const second = await count();
    ok(
      'opened again: not counted twice',
      first.every(([id, n]) => second.find((e) => e[0] === id)[1] <= n + 1) &&
        (await q.evaluate(() => localStorage.getItem('satAgain') === '1')),
    );
    await q.close();
  },
};
