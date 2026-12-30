module.exports = {
  title: 'Summary of the month and of the year, sharing a card, reporting a problem',
  async run({ openPage, ok, snap, catalogue }) {
    for (const theme of ['affiche']) {
      const c = catalogue(),
        q = await openPage({ theme }, () => {
          __m.air = 'empty';
          __m.opened = [];
          __m.sent = [];
          N.tracks = () => '{}';
          N.open = (u) => __m.opened.push(u);
          N.widget = (o) => (__m.widget = JSON.parse(o));
          N.shareText = (t) => __m.sent.push(t);
          const Real = Date,
            shift = new Real(2027, 0, 2, 12).getTime() - Real.now();
          window.Date = class extends Real {
            constructor(...a) {
              a.length ? super(...a) : super(Real.now() + shift);
            }
            static now() {
              return Real.now() + shift;
            }
          };
        });
      await q.evaluate((c) => {
        window.__noCards = true;
        N.getModels = () => c;
        __models('new');
        const day = (m, d, h) => new Date(2026, m, d, h).getTime();
        for (let i = 0; i < 14; i++)
          Col.plane(
            { id: 'a' + i, type: i % 3 ? 'A320' : 'B738', call: (i % 2 ? 'EZY' : 'RYR') + i, reg: 'X', d: 4 + i },
            day(10, 2 + i, 8 + (i % 9)),
          );
        for (let i = 0; i < 9; i++)
          Col.plane(
            { id: 'b' + i, type: i ? 'A21N' : 'A388', call: 'UAE' + i, reg: 'X', d: 2.5 + i },
            day(11, 3 + i, 15 + (i % 4)),
          );
        Col.game().q = [];
        Col.save();
      }, c);
      await q.evaluate(() => {
        window.__noCards = false;
        Hangar.close();
      });
      await q.waitForTimeout(7500);
      ok(
        'opens by itself, the year first',
        (await q.evaluate(() => (document.querySelector('[data-recap].on') || { dataset: {} }).dataset.recap)) ===
          '2026',
      );
      const widget = await q.evaluate(() => __m.widget || {});
      ok(
        'widget: last pass and its airline ' + JSON.stringify(widget),
        widget.type === 'A21N' && widget.pic === 'UAE-A21N' && widget.airline === 'Emirates' && widget.n === 0,
      );
      await q.evaluate(() => {
        window.__noCards = true;
        Col.game().rv = {};
        Hangar.close();
      });
      const months = await q.evaluate(() => Object.keys(Col.months()).join());
      ok(theme + ' months: ' + months, months === '2026-11,2026-12');
      ok('the year that ended comes first', (await q.evaluate(() => Hangar.recapDue())) === '2026');
      await q.evaluate(() => Hangar.open({ page: 'recap', period: '2026' }));
      await q.waitForTimeout(900);
      const year = await q.locator('#hg').innerText();
      ok('year: 23 passes', /\b23\b/.test(year));
      ok('then the month', (await q.evaluate(() => Hangar.recapDue())) === '2026-12');
      await q.click('[data-recap="2026-12"]');
      await q.waitForTimeout(900);
      await snap(q, 'recap-' + theme);
      const month = await q.locator('#hg').innerText();
      ok('month: 9 passes, A380 the rarest', /\b9\b/.test(month) && /A380/.test(month));
      ok('both seen: nothing opens again', (await q.evaluate(() => Hangar.recapDue())) === '');
      await q.click('#rcs');
      await q.waitForTimeout(900);
      await snap(q, 'poster-' + theme);
      ok('poster of the summary', await q.evaluate(() => /9/.test(document.getElementById('af').textContent)));
      ok('back closes the poster', await q.evaluate(() => __back() && document.getElementById('af').hidden));
      await q.evaluate(() => Hangar.open({ plane: { id: 'b1', type: 'A21N', call: 'UAE1', reg: 'X' } }));
      await q.waitForTimeout(900);
      await snap(q, 'detail-' + theme);
      await q.click('#hsh');
      await q.waitForTimeout(700);
      await snap(q, 'card-' + theme);
      ok('any card can be shared', await q.evaluate(() => !document.getElementById('af').hidden));
      await q.evaluate(() => {
        __back();
        Hangar.close();
        document.getElementById('gear').click();
      });
      await q.waitForTimeout(500);
      await q.evaluate(() => document.querySelector('#set [data-pg=report]').click());
      await q.waitForTimeout(500);
      await snap(q, 'report-' + theme);
      await q.click('#rpg');
      await q.click('#rpm');
      const [address, message] = await q.evaluate(() => [__m.opened[0], __m.sent[0]]);
      ok('issue form filled in', /template=problem\.yml/.test(address) && /models/.test(address));
      ok('no position in it', !/\d\d\.\d{3,}/.test(decodeURIComponent(address) + message));
      await q.close();
    }
  },
};
