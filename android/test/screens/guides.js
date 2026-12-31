const fs = require('fs'),
  path = require('path'),
  APP = path.join(__dirname, '../../app');
module.exports = {
  title: 'Guides: every page has its own, shown once, read again from the settings',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel', withGuides: true }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    const shown = () => q.evaluate(() => (document.querySelector('#guide h2') || {}).textContent || ''),
      wait = (ms = 1300) => q.waitForTimeout(ms),
      close = () => q.click('#gdok');
    await wait();
    ok('first opening: ' + (await shown()), (await shown()) === 'Le ciel');
    await snap(q, 'guide');
    ok('back closes it', await q.evaluate(() => __back() && !document.getElementById('guide')));
    await q.evaluate(() => {
      Col.plane({ id: 'a1', type: 'A320', call: 'AFR12', reg: 'F-A' }, Date.now());
      Col.game().q = [];
      Hangar.open({ tab: 'defi' });
    });
    /* On a phone, a position arrives every second: it must not chase the guide away. */
    for (let i = 0; i < 6; i++) {
      await q.evaluate(() => __loc({ lat: 48, lon: 2.3 }));
      await wait(200);
    }
    await wait();
    ok('challenges', (await shown()) === 'Défis');
    await close();
    await q.click('[data-span=long]');
    await q.click('[data-page=places]');
    await wait();
    ok('logbook', (await shown()) === 'Le carnet de bord');
    await close();
    await q.evaluate(() => Hangar.back());
    await wait();
    ok('never twice', (await shown()) === '');
    await q.evaluate(() => Hangar.close());
    /* The list of the settings opens them all again. */
    const names = await q.evaluate(() => {
      const box = document.createElement('div');
      box.innerHTML = Guides.list();
      document.body.appendChild(box);
      const L = [...box.querySelectorAll('[data-guide]')].map((b) => {
        b.click();
        const g = document.getElementById('guide');
        return [
          b.dataset.guide,
          !!g && g.querySelectorAll('li').length >= 2,
          g && g.querySelector('.sheet').scrollHeight <= innerHeight,
        ];
      });
      Guides.close();
      box.remove();
      return L;
    });
    ok('each opens and fits the screen ' + names, names.length > 10 && names.every((n) => n[1] && n[2]));
    /* A page added without a guide is an oversight. */
    const pages = await q.evaluate(() => Guides.pages),
      read = (f) => fs.readFileSync(path.join(APP, f), 'utf8'),
      kinds = (text) => [...text.matchAll(/s\.k === '(\w+)'/g)].map((m) => m[1]),
      expected = [
        ...kinds(read('hangar/navigation.js').split('export function openPage')[0]).map((k) => 'hangar/' + k),
        ...kinds(read('friends.js')).map((k) => 'friends/' + k),
      ],
      missing = [...new Set(expected)].filter((p) => !pages.includes(p));
    ok(
      expected.length + ' pages, without a guide: ' + (missing.join() || 'none'),
      expected.length > 15 && !missing.length,
    );
    await q.close();
  },
};
