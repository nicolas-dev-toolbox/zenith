// Screens of the Island for the README and the web page (../docs/img/island.jpg), in English.
//   bash build.sh; APPLI=$PWD/build/assets APP_LANG=en AIRLINERS=<atlaspop models> node tools/captures-island.js
const { execFileSync } = require('child_process'),
  path = require('path'),
  { launch, session } = require('../test/app/harness');

const FLEET = ['C172', 'EC35', 'A20N', 'CL2T'],
  CARDS = [...FLEET, 'B738', 'DR40', 'B77W', 'AT76', 'R44', 'RFAL', 'PC12', 'A359', 'E190', 'PA28', 'SR22'];

/** The island of someone who has played for a while. Shared with demo.js. */
async function openIsland(q) {
  await q.evaluate((cards) => {
    const now = Date.now();
    cards.forEach((type, i) =>
      Col.plane({ id: 'i' + i, type, call: '', reg: '', alt: 900, d: 3 }, now - 9e7 - i * 6e4),
    );
    Col.game().q = [];
    document.getElementById('play').click();
  }, CARDS);
  await q.waitForFunction(() => document.getElementById('island')?.shadowRoot.querySelector('#boot').hidden, null, {
    timeout: 90000,
  });
  const inside = (code) =>
    q.evaluate(
      (code) => new Function('$', code)((s) => document.getElementById('island').shadowRoot.querySelector(s)),
      code,
    );
  await q.waitForFunction(() => !document.getElementById('island').shadowRoot.querySelector('#talk').hidden);
  await inside("$('#alone').click()");
  await inside("$('#ca').click(); $('[data-p=office]').click(); $('#lv').click()");
  await inside(`const write = (e, value) => { e.value = value; e.dispatchEvent(new Event('input', { bubbles: true })); };
    write($('#cn'), 'Horizon');
    ['#f6f1e7', '#a8233a', '#123440', '#123440'].forEach((c, i) => write($('[data-k="' + i + '"]'), c));
    $('#cok').click(); $('.x')?.click()`);
  await inside(`$('#ca').click(); $('[data-p=cards]').click(); $('[data-mt=all]').click(); ${FLEET.map((t) => `$('[data-in=${t}]').click();`).join(' ')}
    $('[data-mt=mine]').click()`);
  await q.waitForTimeout(12000);
  return inside;
}
module.exports = { openIsland };

async function main() {
  const browser = await launch(),
    { openPage, close, catalogue } = await session(browser, (name, passed) => passed || console.log('FAILED ' + name)),
    q = await openPage({ theme: 'ciel', radius: 25 }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    }),
    shot = (n) => q.screenshot({ path: `/tmp/shots/en/island-${n}.png` });
  await q.evaluate((c) => Live.apply(c), catalogue());
  const inside = await openIsland(q);
  await shot('fleet');
  await inside(
    "$('.x').click(); $('#ca').click(); $('[data-p=tower]').click(); $('[data-p=circuits]').click(); $('[data-cx=C172]').click(); $('[data-ra=\"0\"]').click()",
  );
  await q.waitForTimeout(6500);
  await shot('race');
  await inside(
    "$('#out').click(); $('#gift').hidden = true; $('#ca').click(); $('[data-p=cards]').click(); $('[data-mt=mine]').click(); $('#hl').click()",
  );
  await q.waitForTimeout(6000);
  await shot('hangar');
  await inside("$('#out').click(); $('#ca').click(); $('[data-p=build]').click()");
  await q.waitForTimeout(3000);
  await shot('build');
  await close();
  await browser.close();
  execFileSync('python3', [
    '-c',
    `import sys
from PIL import Image
L = [Image.open('/tmp/shots/en/island-%s.png' % n).convert('RGB').resize((480, 975)) for n in ['fleet', 'race', 'hangar', 'build']]
o = Image.new('RGB', (480 * 4 + 24 * 3, 975), '#0d1117')
[o.paste(m, (i * 504, 0)) for i, m in enumerate(L)]
o.save(sys.argv[1] + '/island.jpg', quality=84)`,
    path.join(__dirname, '../../docs/img'),
  ]);
}
if (require.main === module) main();
