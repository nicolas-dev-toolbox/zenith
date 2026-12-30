module.exports = {
  title: 'A phone coming from a version before 1.38: other folders and names, nothing lost',
  async run({ openPage, ok, catalogue }) {
    const q = await openPage(
      { theme: 'ciel' },
      `(() => {
        const now = Date.now(), fresh = ${JSON.stringify(catalogue())};
        let got = JSON.stringify({ v: 1, date: '2026-12-29', types: { FA7X: { x: 'fa7x', real: [23, 26] } }, liv: {}, fleet: {}, spec: {}, cie: {}, esp: [], styles: { FA7X: [{ k: 'azur', n: 'Bleu' }] }, files: { 'vignettes/FA7X_azur.webp': { sha: '0', n: 1 } } });
        if (!localStorage.getItem('done')) {
          localStorage.setItem('done', 1);
          localStorage.setItem('col', JSON.stringify({
            t: { FA7X: { n: 3, f: now - 9e7, l: now - 8e7 }, C172: { n: 1, f: now - 9e7, l: now - 8e7 } }, a: {}, p: {}, v: {},
            s: { 'sat:9': { n: 1, f: now - 9e7, l: now - 8e7, name: 'Étage de fusée SL-8', kind: 'fusee' },
                 'sat:10': { n: 2, f: now - 9e7, l: now - 8e7, name: 'Étage de fusée Zenit-2', kind: 'fuszenit' } },
            g: { st: { FA7X: 'anthracite', C172: 'rouge' }, med: 3 },
          }));
        }
        N.getCol = undefined; N.setCol = undefined;
        N.getModels = () => got;
        N.syncModels = () => setTimeout(() => { got = fresh; __models('new'); }, 900);
      })()`,
    );
    const toasts = await q.evaluate(() => document.getElementById('toast').innerText);
    ok(
      'every card kept, under its new kind',
      await q.evaluate(
        () =>
          Col.has('t', 'FA7X') &&
          Col.has('t', 'C172') &&
          Col.get('s', 'sat:9').kind === 'rocketstage' &&
          Col.get('s', 'sat:10').kind === 'roczenit' &&
          Col.get('s', 'sat:9').name === 'Étage de fusée SL-8',
      ),
    );
    await q.evaluate(() => Live.check(true));
    await q.waitForTimeout(1800);
    const after = await q.evaluate(() => ({
      paint: styleOf('FA7X') && styleOf('FA7X').k,
      picture: Hangar.pimg({ id: 'FA7X', k: 't' }),
      toast: document.getElementById('toast').innerText,
      rocket: Hangar.cardFamily('roczenit').k,
    }));
    ok(
      'the paint chosen is the same, new catalogue in place ' + JSON.stringify(after),
      after.paint === 'charcoal' &&
        after.picture.endsWith('thumbnails/FA7X_charcoal.webp') &&
        after.rocket === 'roczenit',
    );
    ok('what was already there is not announced as new', !/3D/.test(toasts + after.toast));
    await q.close();
  },
};
