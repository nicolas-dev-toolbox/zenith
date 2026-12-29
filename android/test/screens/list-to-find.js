module.exports = {
  title: 'List-to-find',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.click('#hangar');
    await q.waitForTimeout(400);
    await q.click('[data-t=todo]');
    await q.waitForTimeout(300);
    const n = await q.locator('#hr .hr').count();
    await q.evaluate(() => {
      const h = document.getElementById('hg');
      h.scrollTop = h.scrollHeight;
    });
    await q.waitForTimeout(400);
    const n1 = await q.locator('#hr .hr').count();
    await q.evaluate(() => {
      document.getElementById('hg').scrollTop = 0;
    });
    await q.click('#hft');
    await q.waitForTimeout(200);
    ok(
      'list to find: more and filters ' + n + ' > ' + n1,
      n1 > n && n >= 50 && (await q.locator('#fs [data-fk=r][data-fv="3"]').isEnabled()),
    );
    await q.close();
  },
};
