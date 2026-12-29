module.exports = {
  title: 'Live-model',
  async run({ openPage, ok, snap }) {
    for (const th of ['ciel', 'affiche', 'format', 'livree', 'hublot']) {
      const q = await openPage({ theme: th });
      if (await q.locator('#hg').isVisible()) await q.evaluate(() => Hangar.close());
      const lu = await q.waitForSelector('#viv canvas', { timeout: 25000 }).then(
        () => 1,
        () => 0,
      );
      ok('live model ' + th, lu);
      await q.waitForTimeout(700);
      const d = await q.evaluate(() => {
        const a = document.getElementById('viv').getBoundingClientRect();
        return Math.abs(a.left + a.width / 2 - innerWidth / 2);
      });
      ok('centred model ' + th + ' ' + d, d < 2);
      await snap(q, 'viv-' + th);
      if (th === 'ciel') {
        const y = await q.evaluate(() => Plane.state().yaw);
        await q.waitForTimeout(600);
        ok('model: it turns', await q.evaluate((y) => Plane.state().yaw !== y, y));
        await q.click('#gear');
        await q.waitForTimeout(900);
        ok('model: stopped in the settings', !(await q.locator('#viv canvas').count()));
        await q.evaluate(() => document.getElementById('sky').click());
        ok(
          'model: comes back',
          await q.waitForSelector('#viv canvas', { timeout: 20000 }).then(
            () => 1,
            () => 0,
          ),
        );
        await q.click('#viv canvas');
        await q.waitForTimeout(500);
        ok('model: a tap opens the detail page', await q.locator('#hg').isVisible());
      }
      await q.close();
    }
  },
};
