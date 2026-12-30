// Previews of the themes in the settings: node tools/theme-previews.js, then python3 tools/previews.py. Broad daylight, invented relief seen from the sky.
const { launch, session } = require('../test/app/harness'),
  { relief, neutralRoute } = require('./invented-place');
(async () => {
  const browser = await launch(),
    { openPage, images, close } = await session(browser, (name, passed) => passed || console.log('FAILED ' + name));
  images.ground = relief;
  for (const [i, th] of ['ciel', 'affiche', 'format', 'livree', 'hublot'].entries()) {
    const q = await openPage({ theme: th }, () => {
      const D = Date,
        d = (() => {
          const n = new D();
          return new D(n.getFullYear(), n.getMonth(), n.getDate(), 12, 40) - n;
        })();
      window.Date = class extends D {
        constructor(...a) {
          a.length ? super(...a) : super(D.now() + d);
        }
        static now() {
          return D.now() + d;
        }
      };
      __t0(Date.now());
    });
    await q.addInitScript(neutralRoute);
    await q.emulateMedia({ reducedMotion: 'reduce' });
    await q.reload();
    await q.waitForTimeout(4500);
    await q.evaluate(() => {
      Game.empty(Game.file().map(Game.card));
      if (!document.getElementById('hg').hidden) Hangar.close();
      document.getElementById('toast').classList.remove('show');
    });
    await q.waitForTimeout(2200);
    await q.screenshot({ path: '/tmp/th' + (i + 1) + '.png' });
    await q.close();
  }
  await close();
  await browser.close();
})();
