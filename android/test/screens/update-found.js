module.exports = {
  title: 'Update-found',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      N.updateState = () => JSON.stringify({ v: '1.13', ready: '', allowed: true, wifi: false, pct: -1, fault: '' });
      window.__v = 'v1.13';
      window.__nb = 0;
      const g0 = N.get.bind(N);
      N.get = (i, u) =>
        /api.github.com.*latest/.test(u)
          ? (__nb++,
            setTimeout(
              () =>
                __cb(
                  i,
                  200,
                  JSON.stringify({
                    tag_name: __v,
                    assets: [{ name: 'zenith.apk', size: 3e7, digest: 'sha256:' + 'a'.repeat(64) }],
                  }),
                ),
              5,
            ))
          : g0(i, u);
    });
    await q.evaluate(() => Updates.check(true));
    await q.waitForTimeout(200);
    const makeOlder = (ms) =>
        q.evaluate((ms) => {
          const d = Date.now;
          if (!window.__d) window.__d = d;
          const k = (window.__ms = (window.__ms || 0) + ms);
          Date.now = () => window.__d() + k;
        }, ms),
      P = () => q.evaluate(() => document.getElementById('gear').dataset.n || '');
    const a = await P();
    await q.evaluate(() => {
      __v = 'v1.15';
    });
    await makeOlder(12e4);
    await q.click('#gear');
    await q.waitForTimeout(400);
    ok(
      'version released 2 min after the last check: badge and banner',
      a === '' && (await P()) === '1' && (await q.locator('.notice.update').count()) === 1,
    );
    await q.evaluate(() => {
      __v = 'v1.16';
      window.__resume(false);
    });
    await makeOlder(36e4);
    await q.evaluate(() => window.__resume(true));
    await q.waitForTimeout(400);
    ok(
      'back in the app 6 min later: seen too, without insisting at GitHub',
      await q.evaluate(() => Updates.isNew() === '1.16' && __nb <= 4),
    );
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
