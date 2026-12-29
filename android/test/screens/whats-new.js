module.exports = {
  title: 'Whats-new',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      N.updateState = () => JSON.stringify({ v: '1.0', allowed: true, wifi: false, pct: -1 });
      localStorage.setItem('maj', '{}');
    });
    const R = await q.evaluate(() => {
      const r = Updates.parse({
          tag_name: 'v9.10',
          assets: [],
          body: 'x\n<!-- zenith-notes {"en":["Hello <b>"],"fr":["Salut <b>"]} -->\ny',
        }),
        z = Updates.parse({ tag_name: 'v9.10', assets: [], body: 'rien' });
      return JSON.stringify([r.notes, z.notes]);
    });
    ok('notes read from the page of the version ' + R, R === '[["Salut <b>"],[]]' || R === '[["Hello <b>"],[]]');
    await q.click('#gear');
    await q.waitForTimeout(300);
    await q.evaluate(() => document.querySelector('#set [data-pg=updates]').click());
    await q.waitForTimeout(300);
    ok(
      "what's new on screen",
      await q.evaluate(
        () =>
          document.querySelectorAll('.notes').length >= CHANGELOG.length &&
          document.querySelector('.notes li').textContent.length > 9 &&
          document.getElementById('set').scrollWidth <= innerWidth,
      ),
    );
    await snap(q, 'nouveautes');
    await q.close();
  },
};
