// Screens of what there is to do, for the README (../docs/img/play.jpg, logbook.jpg) and the web page (../docs/img/en), in English, on invented places.
//   bash build.sh; APPLI=$PWD/build/assets APP_LANG=en node tools/captures-play.js <folder of regions made by regions.py> <bmng.jpg: NASA Blue Marble, 5400 x 2700>
// The satellite pictures of the stamps are cut in the Blue Marble (public domain), with python3 and Pillow.
const fs = require('fs'),
  path = require('path'),
  { execFileSync } = require('child_process'),
  { launch, session } = require('../test/app/harness');
const [, , SHAPES, EARTH] = process.argv,
  OUT = path.join(__dirname, '../../docs/img'),
  TILES = `
import base64, io, json, math, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
earth = Image.open(sys.argv[1]).convert('RGB')
W, H = earth.size
out = {}
for address in json.load(sys.stdin):
    z, y, x = map(int, address.split('/')[-3:])
    n = 2 ** z
    lat = lambda t: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * t / n))))
    tile = Image.new('RGB', (256, 256))
    for row in range(256):
        v = (90 - lat(y + (row + 0.5) / 256)) / 180 * H
        strip = earth.resize((256, 1), Image.BICUBIC, (x / n * W, v - 0.5, (x + 1) / n * W, v + 0.5)) if 0.5 < v < H - 1 else None
        if strip: tile.paste(strip, (0, row))
    b = io.BytesIO(); tile.save(b, 'JPEG', quality=88)
    out[address] = 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
print(json.dumps(out))
`,
  PLACES = [
    ['US-TX', 'US', 'Texas', 41, 'B738'],
    ['JP-01', 'JP', 'Hokkaido', 12, 'A320'],
    ['US-CA', 'US', 'California', 87, 'B77W'],
    ['BR-BA', 'BR', 'Bahia', 6, 'A320'],
    ['AU-TAS', 'AU', 'Tasmania', 9, 'EC35'],
    ['CA-BC', 'CA', 'British Columbia', 23, 'C172'],
    ['ZA-WC', 'ZA', 'Western Cape', 15, 'A320'],
    ['IS-8', 'IS', 'Southern Region', 4, 'B738'],
  ];

const FLEET = [
    ['A320', 'AFR', 26],
    ['A20N', 'EZY', 45],
    ['B738', 'RYR', 50],
    ['EC35', '', 4],
    ['C172', '', 9],
    ['B77W', 'UAE', 7],
    ['RFAL', '', 1],
    ['E190', 'KLM', 12],
    ['A21N', 'WZZ', 17],
  ],
  /* A sky for the finder, behind the marks. */
  SKY =
    'radial-gradient(60% 18% at 30% 30%,rgba(255,255,255,.75),transparent),radial-gradient(70% 14% at 80% 44%,rgba(255,255,255,.6),transparent),radial-gradient(50% 10% at 20% 58%,rgba(255,255,255,.5),transparent),linear-gradient(#2f74c4,#8fc0ea 70%,#cfe3f3)';

function collection([fleet, places]) {
  const day = 864e5,
    now = Date.now();
  fleet.forEach(([type, airline, n]) => {
    for (let i = 0; i < n; i++)
      Col.plane(
        {
          id: type + airline + i,
          type,
          call: airline ? airline + (100 + i) : '',
          reg: airline ? 'X-' + (100 + i * 7) : '',
          alt: 9000,
          d: 3,
        },
        now - 25 * day + i * 4e6,
      );
  });
  ['A20N', 'EC35', 'C172', 'B77W'].forEach((t, i) => Play.enlist(i, t));
  Col.plane({ id: 'now', type: 'EC35', call: '', reg: '', d: 2 }, Date.now());
  places.forEach(([i, c, name, n, y], k) => {
    Play.stamp({ i, c, name }, n, y);
    Col.game().rg[i].t = now - (k * 47 + 3) * day;
  });
  Game.bilan();
  Object.assign(Col.game(), { q: [], vu: 1, qd: [] });
}

async function logbook(q, shot) {
  const files = {};
  PLACES.forEach(([, c]) => (files[c] = fs.readFileSync(path.join(SHAPES, c + '.json'), 'utf8')));
  await q.evaluate((files) => {
    const get = N.get;
    N.get = (i, u) => {
      const c = (/sky\/shapes\/(\w+)\.json$/.exec(u) || [])[1];
      return files[c] ? setTimeout(() => __cb(i, 200, files[c]), 5) : get.call(N, i, u);
    };
    Hangar.open({ tab: 'defi' });
    document.querySelector('[data-page=places]').click();
  }, files);
  await q.addStyleTag({ content: '#toast { display: none !important; }' });
  await q.waitForTimeout(1500);
  await q.evaluate(() => (hg.scrollTop = 900));
  await q.waitForTimeout(900);
  const wanted = await q.evaluate(() =>
    [...document.querySelectorAll('.stp image')].map((i) => i.getAttribute('href')),
  );
  const images = JSON.parse(
    execFileSync('python3', ['-c', TILES, EARTH], { input: JSON.stringify([...new Set(wanted)]), maxBuffer: 1e9 }),
  );
  await q.evaluate(
    (images) =>
      document.querySelectorAll('.stp image').forEach((i) => i.setAttribute('href', images[i.getAttribute('href')])),
    images,
  );
  await q.evaluate(() => (hg.scrollTop = 0));
  await q.waitForTimeout(600);
  await shot('logbook-world');
  await q.click('[data-land=US]');
  await q.waitForTimeout(1100);
  await shot('logbook-country');
  await q.evaluate(() => (hg.scrollTop = document.querySelector('.stps').offsetTop - 130));
  await q.waitForTimeout(500);
  await shot('logbook-stamps');
}

async function finder(q, shot) {
  await q.evaluate(() => {
    Hangar.close();
    window.__sun = 30;
    __m.lux = 9000;
    const { lat, lon } = __dbg.s.me,
      one = () =>
        __dbg.ingest([
          {
            hex: 'fd0001',
            flight: 'EZY12AB',
            t: 'A20N',
            r: '',
            lat: lat + 0.04,
            lon,
            alt_geom: 11000,
            gs: 300,
            track: 90,
            seen_pos: 0,
          },
        ]);
    one();
    one();
    __dbg.collect();
    Col.game().q = [];
    setInterval(() => {
      const p = __dbg.planes.fd0001,
        n = __dbg.nowPos(p),
        l = Sky.look(__dbg.s.me, n.lat, n.lon, n.alt);
      __m.az = l.az - 2.5 + 0.6;
      __m.el = l.el + 0.6;
    }, 30);
  });
  await q.click('#vis');
  await q.evaluate((sky) => {
    document.getElementById('cam').style.opacity = 0;
    document.getElementById('cv').style.background = sky;
  }, SKY);
  await q.waitForTimeout(3300);
  await q.evaluate(() => document.getElementById('toast').remove());
  await shot('finder');
}

(async () => {
  const browser = await launch(),
    { openPage, close } = await session(browser, (name, passed) => passed || console.log('FAILED ' + name)),
    q = await openPage({ theme: 'ciel', radius: 25 }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    }),
    shot = (n) => q.screenshot({ path: '/tmp/shots/en/' + n + '.png' }),
    page = async (name, action) => {
      await q.evaluate(action);
      await q.waitForTimeout(900);
      await shot(name);
    };
  await q.waitForFunction(() => window.__dbg && __dbg.s.me);
  await q.evaluate(collection, [FLEET, PLACES]);
  await page('squadron', () => Hangar.open({ tab: 'defi' }));
  await page('day', () => {
    const start = new Date().setHours(0, 0, 0, 0),
      busy = [7, 7, 8, 8, 8, 9, 10, 11, 11, 12, 12, 13, 14, 16, 17, 17, 17, 17, 18, 18, 18, 19, 20, 21];
    /* A whole day behind us, whatever the hour of the capture. */
    const real = Date.now;
    Date.now = () => start + 22 * 36e5;
    busy.forEach((h, i) => {
      const [type, call] = [
        ['A320', 'EZY'],
        ['B738', 'RYR'],
        ['B77W', 'AFR'],
        ['EC35', ''],
      ][i % 4];
      Col.plane(
        { id: 'day' + i, type, call: call && call + (200 + i), reg: 'X-D' + i, d: 2 + (i % 9), alt: 9000 },
        start + h * 36e5 + i * 6e4,
      );
    });
    Col.plane({ id: 'day4', type: 'A388', call: 'UAE73', reg: 'X-DAY', d: 6, alt: 11000 }, start + 15 * 36e5);
    Date.now = real;
    Col.get('v', 'day5').n = 7;
    Hangar.open({ page: 'day' });
  });
  await q.evaluate(() => {
    Hangar.close();
    Hangar.open({ tab: 'defi' });
  });
  await page('guess', () => document.querySelector('[data-page=guess]').click());
  await page('fleets', () => {
    Hangar.back();
    document.querySelector('[data-page=fleets]').click();
  });
  await q.evaluate(() => Hangar.close());
  for (const [name, id, kind, label, facts] of [
    ['asteroid', 'ast:2026GX3', 'asteroid', '2026 GX3', { km: 143200, v: 9.4, s: [40, 90], el: 52 }],
    ['comet', 'com:2026K1', 'greatcomet', 'C/2026 K1', { km: 81e6, m: 4.2, el: 31 }],
    ['fireball', 'met:BIG', 'fireball', 'Fireball', { v: 34, m: -6, h: [96, 41], el: 47 }],
  ]) {
    await q.evaluate(
      ([id, kind, name, facts]) => {
        const t = Date.now() - 36e5;
        Col.space({ id, kind, name, facts: { t, ...facts } }, t);
        Col.game().q = [];
        Hangar.open({ obj: { id, kind, name } });
      },
      [id, kind, label, facts],
    );
    await q
      .waitForFunction(() => document.querySelector('#hv canvas') && !document.querySelector('.hat'), null, {
        timeout: 60000,
      })
      .catch(() => {});
    await q.waitForTimeout(3000);
    await shot(name);
    await q.evaluate(() => Hangar.close());
  }
  await logbook(q, shot);
  await finder(q, shot);
  await close();
  await browser.close();
  execFileSync('python3', [
    '-c',
    `import sys
from PIL import Image
for n in sys.argv[2:]:
    m = Image.open('/tmp/shots/en/%s.png' % n).convert('RGB'); m.thumbnail((620, 1400)); m.save('%s/en/%s.webp' % (sys.argv[1], n), quality=82)`,
    OUT,
    'day',
    'squadron',
    'guess',
    'fleets',
    'finder',
    'asteroid',
    'comet',
    'fireball',
    'logbook-world',
    'logbook-country',
    'logbook-stamps',
  ]);
})();
