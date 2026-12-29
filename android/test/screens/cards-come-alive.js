module.exports = {
  title: 'Cards-come-alive',
  async run({ openPage, ok, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      const t = Date.now();
      Col.plane({ id: 'h1', type: 'EC35', call: '', reg: 'F-H', alt: 900, d: 3 }, t);
      Col.plane({ id: 'h2', type: 'C172', call: '', reg: 'F-C', alt: 900, d: 3 }, t);
      Col.game().q = [];
    }, catalogue());
    await q.evaluate(() => Hangar.open({ card: ['t', 'EC35'] }));
    await q.waitForTimeout(250);
    ok('single card: picture first', await q.evaluate(() => !document.querySelector('.rt .nw canvas')));
    ok(
      'single card: 3D without a touch',
      await q.waitForSelector('#rc.d3 .nw canvas', { timeout: 20000 }).then(
        () => true,
        () => false,
      ),
    );
    const Y = () => q.evaluate(() => Plane.state());
    const a = await Y();
    await q.waitForTimeout(700);
    const b = await Y();
    ok('elle tourne ' + [a.yaw, b.yaw], b.yaw > a.yaw && b.auto);
    const bx = await q.locator('.rt .nw canvas').boundingBox();
    await q.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2);
    await q.mouse.down();
    await q.mouse.move(bx.x + bx.width / 2 + 60, bx.y + bx.height / 2 + 8, { steps: 6 });
    const d = await Y();
    await q.waitForTimeout(3200);
    const d1 = await Y();
    ok('finger down: it waits', !d.auto && !d1.auto && d1.yaw === d.yaw);
    await q.mouse.up();
    await q.waitForTimeout(400);
    ok('just released: not yet', !(await Y()).auto);
    await q.waitForTimeout(1500);
    const e = await Y();
    ok('the rotation resumes by itself', e.auto && e.yaw > d.yaw);
    await q.evaluate(() => {
      Hangar.close();
      Col.game().q = [
        { k: 't', id: 'EC35' },
        { k: 't', id: 'C172' },
      ];
      Hangar.open({ rev: 1 });
    });
    await q.waitForTimeout(500);
    await q.click('#rc');
    ok(
      'batch, first card',
      await q.waitForSelector('#rc.d3 .nw canvas', { timeout: 25000 }).then(
        () => true,
        () => false,
      ),
    );
    await q.click('#rn');
    await q.waitForTimeout(450);
    ok('next card: picture first', await q.evaluate(() => !document.querySelector('#rc .nw canvas')));
    ok(
      'batch, next card',
      await q.waitForSelector('#rc.d3 .nw canvas', { timeout: 25000 }).then(
        () => true,
        () => false,
      ),
    );
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
