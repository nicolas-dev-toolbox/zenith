module.exports = {
  title: 'Paint-choice',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({});
    await q.waitForTimeout(500);
    await q.evaluate((c) => {
      Live.apply(c);
      Col.plane({ id: 'fa0001', type: 'FA7X', call: 'EXX12', reg: 'F-TEST', alt: 9000, d: 3 }, Date.now());
      Col.game().q = [];
    }, catalogue());
    if (await q.locator('#hg').isVisible()) await q.evaluate(() => Hangar.close());
    ok(
      "peinture d'office",
      await q.evaluate(
        () => styleOf('FA7X').k === 'azur' && Hangar.pimg({ id: 'FA7X', k: 't' }).endsWith('FA7X_azur.webp'),
      ),
    );
    await q.evaluate(() => Hangar.open({ vu: 'fa0001' }));
    await q
      .waitForSelector('#hv canvas', { timeout: 20000 })
      .catch(async () =>
        console.log(
          'FAILED 3D',
          await q.evaluate(() => document.getElementById('hg').innerText.slice(0, 300) + JSON.stringify(Plane.state())),
        ),
      );
    await q.locator('[data-st=anthracite]').click();
    await q.waitForTimeout(400);
    await q.waitForSelector('#hv canvas', { timeout: 20000 });
    await q.waitForTimeout(1500);
    ok(
      'paint chosen and kept',
      await q.evaluate(() => Col.game().st.FA7X === 'anthracite' && styleOf('FA7X').k === 'anthracite'),
    );
    await q.locator('#hst').scrollIntoViewIfNeeded();
    await snap(q, 'peinture2');
    await q.evaluate(() => {
      document.getElementById('hg').scrollTop = 0;
    });
    await q.waitForTimeout(500);
    await snap(q, 'peinture');
    await q.evaluate(() => {
      Hangar.close();
      Hangar.open({ card: ['t', 'FA7X'] });
    });
    await q.waitForTimeout(1500);
    await snap(q, 'peinture3');
    await q.evaluate(() => {
      Hangar.close();
      Hangar.open({ vu: 'fa0001' });
    });
    await q.waitForTimeout(300);
    await q.locator('[data-st=\"\"]').click();
    ok("peinture d'origine", await q.evaluate(() => styleOf('FA7X') === null));
    await q.close();
  },
};
