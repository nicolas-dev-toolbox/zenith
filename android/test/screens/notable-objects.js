module.exports = {
  title: 'Notable-objects',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      const t = Date.now();
      Col.space({ id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' }, t, 3);
      Col.plane({ id: 'so-1', type: 'MM20', call: '', reg: 'M20-1' }, t);
      Col.game().q = [];
    }, catalogue());
    ok('ISS mythic, at the very top', (await q.evaluate(() => Game.r('s', 'sat:25544', 'iss'))) === 6);
    ok(
      'introuvables reconnus',
      (await q.evaluate(() =>
        [unfindable('A3ST'), unfindable('A320'), unfindable('AN8'), unfindable('MM20')].join(),
      )) === 'fini,,jamais,',
    );
    ok('never in a wanted notice', await q.evaluate(() => Game.notices().L.every((c) => !unfindable(c[1]))));
    ok(
      'no photo for a weather balloon',
      await q.evaluate(() =>
        ZENITH.wiki('Radiosonde', 'x', 'MM20').then(
          () => false,
          () => true,
        ),
      ),
    );
    await q.evaluate(() => Hangar.open({ card: ['s', 'sat:25544'] }));
    await q.waitForTimeout(6000);
    await snap(q, 'iss-carte');
    await q.evaluate(() => Hangar.close());
    await q.evaluate(() => Hangar.open({ card: ['t', 'MM20'] }));
    await q.waitForTimeout(4000);
    await snap(q, 'sonde-carte');
    await q.evaluate(() => Hangar.close());
    await q.evaluate(() => Hangar.open({}));
    await q.waitForTimeout(300);
    await q.evaluate(() => [...document.querySelectorAll('#hg [data-t]')].find((b) => b.dataset.t === 'todo').click());
    await q.waitForTimeout(300);
    const n0 = await q.evaluate(() => document.querySelector('.cb').innerText);
    await q.click('#hft');
    await q.waitForTimeout(200);
    await snap(q, 'introuvables');
    await q.evaluate(() => document.querySelector('[data-fk=nv]').click());
    await q.click('[data-fok]');
    await q.waitForTimeout(300);
    const n1 = await q.evaluate(() => document.querySelector('.cb').innerText);
    ok(
      'those that cannot be found, apart (' + n0.replace(/\s+/g, ' ') + ' / ' + n1.replace(/\s+/g, ' ') + ')',
      n0 !== n1,
    );
    await q.evaluate(() => document.querySelector('#hr [data-x],#hr .rw,#hr button').click());
    await q.waitForTimeout(500);
    await snap(q, 'introuvable');
    {
      const x = await q.evaluate(() => document.getElementById('hg').innerText);
      ok('detail page: not to be found', /ne compte pas dans ce/.test(x));
    }
    await q.close();
  },
};
