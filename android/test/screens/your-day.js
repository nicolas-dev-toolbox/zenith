/* The day at a glance, models seen around, the guessing game that brings back what was missed, gains of the squadron. */
module.exports = {
  title: 'Your day, models seen around, missed shapes that come back',
  async run({ openPage, ok, snap }) {
    for (const theme of (process.env.THEMES || 'ciel').split(' ')) {
      const q = await openPage({ theme }, () => {
        __m.air = 'empty';
        N.tracks = () => '{}';
      });
      await q.waitForFunction(() => window.ZENITH && window.Hangar && Col.game());
      await q.evaluate(() => {
        ['v', 't', 'a', 'p', 's'].forEach((k) => Object.keys(Col.all(k)).forEach((i) => delete Col.all(k)[i]));
        Col.game().sq = null;
      });
      const empty = await q.evaluate(() => {
        Hangar.open({ page: 'day' });
        return [!!document.querySelector('.hrs'), /minuit/.test(hg.textContent)].join();
      });
      ok('an empty day says so, without a chart ' + empty, empty === 'false,true');
      await q.evaluate(() => {
        Hangar.close();
        const now = Date.now(),
          start = new Date().setHours(0, 0, 0, 0),
          at = (i) => start + ((now - start) * (i + 1)) / 14;
        for (let i = 0; i < 12; i++)
          Col.plane(
            {
              id: 'a' + i,
              type: ['A320', 'B738', 'C172'][i % 3],
              call: 'AFR' + i,
              reg: 'F-GKX' + 'ABCDEFGHIJKL'[i],
              alt: 9000,
              d: 3 + i,
            },
            at(i),
          );
        Col.plane({ id: 'r', type: 'RFAL', reg: '', d: 14, alt: 3000 }, at(5));
        Col.get('v', 'a4').n = 6;
        Col.game().q = [];
        Game.bilan();
        Col.game().qd = [];
        Hangar.open({ page: 'day' });
      });
      await q.waitForTimeout(500);
      await snap(q, 'day-' + theme);
      const day = await q.evaluate(() => [
        document.querySelector('.sp.day b').textContent,
        [...document.querySelectorAll('#hg [data-go=vu]')].map((b) => b.dataset.v).join(' '),
        document.querySelectorAll('.hrs .hot').length,
        hg.scrollWidth <= innerWidth,
      ]);
      ok('thirteen passes, the rarest, the closest, the one met again ' + day, day.join() === '13,r a0 a4,1,true');
      if (theme === 'ciel') await rules(q, ok);
      await q.evaluate(() => {
        Hangar.close();
        Col.game().nb = { F16: [4, Date.now(), 38], EUFI: [1, Date.now(), 61] };
        Hangar.open({ tab: 'todo' });
      });
      await q.waitForTimeout(400);
      await snap(q, 'around-' + theme);
      const first = await q.evaluate(() =>
        [...document.querySelectorAll('#hr > *')].slice(0, 3).map((e) => e.dataset.v || e.textContent),
      );
      ok('seen around: on top of what is to be found ' + first, /^Aperçus autour de toi2,F16,EUFI$/.test(first.join()));
      await q.evaluate(() => {
        Hangar.close();
        Hangar.open({ tab: 'defi' });
      });
      await q.waitForTimeout(400);
      await snap(q, 'now-' + theme);
      await q.evaluate(() => (hg.scrollTop = 620));
      await q.waitForTimeout(300);
      await snap(q, 'now2-' + theme);
      await q.click('[data-span=long]');
      await q.evaluate(() => (hg.scrollTop = 0));
      await q.waitForTimeout(400);
      await snap(q, 'long-' + theme);
      const parts = await q.evaluate(() => [...document.querySelectorAll('[data-part]')].map((p) => p.hidden).join());
      ok('challenges: one half at a time ' + parts, parts === 'true,false');
      await q.evaluate(() => Hangar.close());
      await q.waitForFunction(() => document.body.classList.contains('calm'), null, { timeout: 15000 }).catch(() => {});
      await q.evaluate(() => {
        const c = document.getElementById('nums');
        c.click();
      });
      ok('the figures of the sky open the day', await q.evaluate(() => !hg.hidden && !!document.querySelector('.hrs')));
      await q.close();
    }
  },
};

async function rules(q, ok) {
  const around = await q.evaluate(() => {
    const real = Date.now;
    const game = Col.game();
    game.gu = null;
    const first = Play.guesses().L[0],
      wrong = first[1].find((t) => t !== first[0]);
    Play.answer(wrong);
    Date.now = () => real() + 864e5;
    const next = Play.guesses().L,
      back = next.find((x) => x[0] === first[0]);
    while (Play.guesses().a.length < next.length && next[Play.guesses().a.length] !== back) Play.answer('');
    Play.answer(first[0]);
    Date.now = real;
    game.gu = null;
    return [!!back && back[1].includes(wrong) && back[2] === 1, back && back[1].length, !game.gz[first[0]]].join();
  });
  ok('a missed shape comes back with the model it was mistaken for ' + around, around === 'true,4,true');
  const gains = await q.evaluate(() => {
    const D = 864e5,
      gain = (type, n, days) => {
        const e = Col.get('t', type),
          before = [e.n, e.f];
        e.n = n;
        e.f = Date.now() - days * D;
        const g = Play.progress(type);
        [e.n, e.f] = before;
        return g;
      };
    return [gain('A320', 1, 0), gain('RFAL', 3, 0.5), gain('RFAL', 200, 40), gain('RFAL', 1, 60)].join();
  });
  ok('squadron: a rare model counts from the first day, habits take over later ' + gains, gains === '1,3,1,5');
}
