module.exports = {
  title: 'Rows-of-chips',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate(() => {
      const t = Date.now();
      ['RYR1', 'TVF2', 'VLG3', 'EZY4', 'AFR5'].forEach((c, i) =>
        Col.plane({ id: '4ca00' + i, type: 'B738', call: c, alt: 9e3, d: 3 }, t - i * 9e3),
      );
    });
    const seen = [],
      wrongOnes = [];
    const V = async (n) => {
      const r = await q.evaluate(() =>
        [...document.querySelectorAll('*')]
          .filter(
            (e) =>
              e.getClientRects().length &&
              /auto|scroll/.test(getComputedStyle(e).overflowX) &&
              e.scrollWidth > e.clientWidth,
          )
          .map((e) => {
            const s = getComputedStyle(e);
            e.scrollTop = 9;
            const m = /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight,
              b = [...e.children].some(
                (c) => c.offsetTop < e.offsetTop - 1 || c.offsetTop + c.offsetHeight > e.offsetTop + e.clientHeight + 1,
              );
            e.scrollTop = 0;
            return [e.id || e.className, m, b];
          }),
      );
      r.forEach((x) => {
        seen.push(n + ' ' + x[0]);
        if (x[1] || x[2]) wrongOnes.push(n + ' ' + x);
      });
    };
    await q.evaluate(() => Hangar.open({ tab: 'col' }));
    await q.waitForTimeout(500);
    await V('hangar');
    await q.evaluate(() => document.querySelector('.kc[data-go=type]').click());
    await q.waitForTimeout(900);
    await V('fiche');
    await q.evaluate(() => document.getElementById('gear').click());
    await q.waitForTimeout(500);
    await V('reglages');
    ok(
      'rows: no vertical scrolling (' + seen.join(', ') + ') ' + wrongOnes.join(' ; '),
      seen.length > 2 && !wrongOnes.length,
    );
    await q.close();
  },
};
