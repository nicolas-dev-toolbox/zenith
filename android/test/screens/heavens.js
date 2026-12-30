module.exports = {
  title: 'Shooting stars, comets, asteroids: counted only if they crossed the sky of the user, at night',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      const real = Date.now.bind(Date),
        shift = Date.parse('2026-12-30T09:00:00Z') - real();
      Date.now = () => real() + shift;
      const s = (iso) => Date.parse(iso) / 1e3,
        meteors = [
          /* 60 km away, in the night: seen */
          [s('2026-12-29T23:10:00Z'), 43.7, 5.9, 43.75, 6, 100, 85, 41, -1, 'QUA'],
          /* same place, same night, brighter than Venus, unknown shower */
          [s('2026-12-30T01:10:00Z'), 43.7, 5.9, 43.75, 6, 100, 80, 60, -5.2, ''],
          /* far away: below the roofs */
          [s('2026-12-30T01:20:00Z'), 48.7, 16, 48.8, 16, 100, 85, 35, -2, 'GEM'],
          /* before the user arrived here */
          [s('2026-12-27T01:20:00Z'), 43.7, 5.9, 43.75, 6, 100, 85, 35, -2, 'URS'],
        ],
        index = {
          v: 1,
          days: { '2026-12-27': 1, '2026-12-29': 1, '2026-12-30': 2 },
          asteroids: [
            { id: '2026 YA1', t: s('2026-12-29T22:00:00Z'), km: 200000, v: 9, h: 27, ra: 90, dec: 20 },
            { id: '2026 YB1', t: s('2026-12-29T22:00:00Z'), km: 200000, v: 9, h: 27, ra: 270, dec: -20 },
            { id: '2027 AA', t: s('2027-01-02T22:00:00Z'), km: 30000, v: 9, h: 27, ra: 90, dec: 20 },
          ],
          comets: [
            {
              id: '2026 A2',
              name: 'C/2026 A2 (Bok)',
              t: s('2026-12-30T06:00:00Z'),
              mag: 11,
              km: 2e8,
              ra: 100,
              dec: 30,
            },
            { id: '2026 X9', name: 'C/2026 X9', t: s('2026-12-30T06:00:00Z'), mag: 9, km: 2e8, ra: 100, dec: -80 },
          ],
        },
        get = N.get;
      N.get = (i, u) => {
        const m = /zenith\/sky\/(.+)$/.exec(u);
        if (!m) return get.call(N, i, u);
        const day = /meteors\/(.+)\.json/.exec(m[1]),
          answer =
            m[1] === 'index.json'
              ? index
              : day && meteors.filter((r) => new Date(r[0] * 1e3).toISOString().startsWith(day[1]));
        setTimeout(() => __cb(i, answer ? 200 : 404, JSON.stringify(answer)), 10);
      };
    });
    await q.waitForFunction(() => window.__dbg && __dbg.s.me);
    const r = await q.evaluate(async () => {
      const p = __dbg.s.me;
      Col.game().me = { la: p.lat, lo: p.lon, t: Date.parse('2026-12-28T00:00:00Z') };
      __dbg.heavens();
      await new Promise((done) => setTimeout(done, 1500));
      const first = Object.entries(Col.all('s')).map(([id, e]) => id + ' ' + e.kind + ' ' + e.n);
      return { first, xp: Col.get('s', 'met:BIG') && Col.get('s', 'met:BIG').x };
    });
    ok(
      'only what crossed the sky: ' + JSON.stringify(r),
      r.first.sort().join() ===
        [
          'ast:2026YA1 asteroid 1',
          'com:2026A2 comet 1',
          'met:ANY stray 1',
          'met:BIG fireball 1',
          'met:QUA meteor 1',
        ].join(),
    );
    /* Their pages, their cards, their 3D models. */
    for (const [id, kind, words] of [
      ['met:QUA', 'meteor', /Quadrantid/],
      ['met:BIG', 'fireball', /Boule de feu|Fireball/i],
      ['ast:2026YA1', 'asteroid', /2026 YA1/],
      ['com:2026A2', 'comet', /Bok/],
      ['met:PER', 'meteor', /Pers[ée]id/],
    ]) {
      await q.evaluate(
        ([id, kind]) => Hangar.open({ obj: { id, kind, name: (Col.get('s', id) || {}).name } }),
        [id, kind],
      );
      const seen = !id.endsWith('PER');
      if (seen) await q.waitForSelector('#hv canvas', { timeout: 25000 }).catch(() => {});
      await q.waitForTimeout(500);
      const t = await q.evaluate(() => [
        document.querySelector('#hg').innerText,
        !!document.querySelector('#hv canvas'),
        [...document.querySelectorAll('#hg img')].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
      ]);
      ok(id + ': name, 3D, no broken picture ' + t[2], words.test(t[0]) && t[1] === seen && !t[2].length);
      ok(id + ': explained, with its source', /NASA|Global Meteor Network/.test(t[0]) && t[0].length > 330);
      ok(id + ': nothing left in words of code', !/undefined|NaN|\{0\}/.test(t[0]));
      await q.evaluate(() => {
        hg.scrollTop = 300;
      });
      await q.waitForTimeout(200);
      await snap(q, 'heavens-' + id.replace(':', ''));
      await q.evaluate(() => Hangar.close());
    }
    await q.evaluate(() => Hangar.open({ card: ['s', 'com:2026A2'] }));
    await q.waitForTimeout(1500);
    await snap(q, 'heavens-card');
    /* The next asteroid is above the horizon or not: both are said, never counted in advance. */
    await q.evaluate(() => Hangar.open({ tab: 'defi' }));
    ok('coming up', await q.evaluate(() => /2027 AA/.test(hg.innerText) && !Col.has('s', 'ast:2027AA')));
    await q.close();
  },
};
