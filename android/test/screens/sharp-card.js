module.exports = {
  title: 'Sharp-card',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      const t = Date.now();
      Col.space({ id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' }, t, 3);
      ['A320', 'C172', 'DA42', 'A388', 'A124', 'EC45'].forEach((y, i) =>
        Col.plane({ id: 'n' + i, type: y, call: '', reg: 'F-N' + i, alt: 9000, d: 3 }, t),
      );
      Col.game().q = [];
    }, catalogue());
    for (const [k, i] of [
      ['s', 'sat:25544'],
      ['t', 'A320'],
      ['t', 'C172'],
      ['t', 'DA42'],
      ['t', 'A388'],
      ['t', 'A124'],
    ]) {
      await q.evaluate(([k, i]) => Hangar.open({ card: [k, i] }), [k, i]);
      await q.waitForTimeout(2600);
      const r = await q.evaluate(() => {
        const n = document.querySelector('.rt>.nw'),
          h = document.querySelector('.rt>.ho'),
          z = (e) => +getComputedStyle(e).zIndex || 0;
        return [document.querySelector('#hg').className, !h || z(n) > z(h) || !!n.querySelector('.ph1')];
      });
      ok('sharp card ' + i + ' ' + r[0], r[1]);
      await snap(q, 'nette-' + i.replace(/\W/g, ''));
    }
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
