module.exports = {
  title: 'Settings-icons',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      N.updateState = () => JSON.stringify({ v: '1', allowed: true, wifi: true, pct: -1 });
      N.services = () => '{}';
    });
    await q.click('#gear');
    await q.waitForTimeout(400);
    const bareRows = () =>
      q.evaluate(() =>
        [...document.querySelectorAll('#set svg')]
          .filter((s) => {
            const p = s.querySelectorAll('path,circle,rect');
            return (
              !p.length ||
              [...p].some((e) => e.tagName === 'path' && !/^M/i.test(e.getAttribute('d') || '')) ||
              s.getBBox().width < 3
            );
          })
          .map((s) => (s.parentNode.innerText || '').slice(0, 30)),
      );
    const R = { homePage: await bareRows() };
    await q.evaluate(() => {
      const s = document.getElementById('set');
      s.scrollTop = s.scrollHeight;
    });
    await snap(q, 'icones');
    for (const g of await q.evaluate(() => [...document.querySelectorAll('#set [data-pg]')].map((b) => b.dataset.pg))) {
      await q.evaluate((g) => document.querySelector('#set [data-pg=' + g + ']').click(), g);
      await q.waitForTimeout(150);
      R[g] = await bareRows();
      await q.evaluate(() => __back());
      await q.waitForTimeout(100);
    }
    ok(
      'icons: no bare line ' + JSON.stringify(R),
      Object.keys(R).length > 8 && Object.values(R).every((x) => !x.length),
    );
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
