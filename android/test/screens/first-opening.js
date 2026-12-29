module.exports = {
  title: 'First-opening',
  async run({ openPage, ok }) {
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
