module.exports = {
  title: 'Position refused, then accepted',
  async run({ openPage, ok, snap }) {
    const q = await openPage({}, () => {
      __m.deny = 1;
    });
    ok('position refused', /Autorise-la/.test(await q.locator('#welcome').innerText()));
    await snap(q, 'accueil');
    await q.evaluate(() => {
      __m.deny = 0;
    });
    await q.click('#w1');
    await q.waitForTimeout(900);
    ok('accepted afterwards', await q.locator('#welcome').isHidden());
    await q.close();
  },
};
