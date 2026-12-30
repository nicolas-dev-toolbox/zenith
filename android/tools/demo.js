// Short film of the README (../docs/img/demo.webp) and of the web page (demo.mp4, demo.jpg), recorded in the app itself, in English.
//   bash build.sh; APPLI=$PWD/build/assets APP_LANG=en AIRLINERS=<atlaspop models> node tools/demo.js [scene…]     after captures-play.js and captures.js, needs ffmpeg and Pillow
// The page runs several times slower than real time while pictures are taken, then the film gives them back their speed: smooth on any machine.
const fs = require('fs'),
  path = require('path'),
  { execFileSync } = require('child_process'),
  { launch, session } = require('../test/app/harness'),
  { relief, neutralRoute } = require('./invented-place');
const OUT = path.join(__dirname, '../../docs/img'),
  WORK = '/tmp/demo',
  SHOTS = '/tmp/shots/en',
  only = process.argv.slice(2);

/* Runs in the page before the app: every clock of the page slows down once slow() is called. */
function slowClocks() {
  const now = performance.now.bind(performance),
    RealDate = Date,
    later = setTimeout.bind(window),
    every = setInterval.bind(window),
    frame = requestAnimationFrame.bind(window);
  let factor = 1,
    since = 0,
    before = 0;
  const time = () => before + (now() - since) / factor,
    start = RealDate.now() - now();
  performance.now = time;
  window.Date = class extends RealDate {
    constructor(...parts) {
      parts.length ? super(...parts) : super(start + time());
    }
    static now() {
      return start + time();
    }
  };
  window.setTimeout = (f, ms, ...rest) => later(f, (ms || 0) * factor, ...rest);
  window.setInterval = (f, ms, ...rest) => every(f, (ms || 0) * factor, ...rest);
  window.requestAnimationFrame = (f) => frame(() => f(time()));
  window.__slow = (n) => {
    before = time();
    since = now();
    factor = n;
  };
  window.__wait = later;
}

/* A few cards, met for the first time today. */
async function newCards(q) {
  await q.evaluate(() => {
    const now = Date.now();
    [
      ['A20N', 'EZY12AB', 4],
      ['EC35', '', 1],
    ].forEach(([type, call, d], i) => Col.plane({ id: 'n' + i, type, call, reg: '', alt: 3000, d }, now));
    Col.space({ id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' }, now, 3);
    Col.game().q = [
      { k: 't', id: 'A20N' },
      { k: 't', id: 'EC35' },
      { k: 's', id: 'sat:25544' },
    ];
    Hangar.open({ rev: 1 });
  });
  await q.waitForSelector('#pq');
}

async function detail(q) {
  await q.evaluate(() => {
    Col.plane({ id: 'n0', type: 'A20N', call: 'EZY12AB', reg: '', alt: 3000, d: 4 }, Date.now());
    Col.game().q = [];
    Hangar.open({ vu: 'n0' });
  });
  await q.waitForTimeout(6000);
}

/* The page of an object of the sky, once its 3D model is there. */
const objectPage = (id, kind, name, facts) => async (q) => {
  await q.evaluate(
    ([id, kind, name, facts]) => {
      const t = Date.now() - 36e5;
      Col.space(kind === 'iss' ? { id, name, raw: name } : { id, kind, name, facts: { t, ...facts } }, t, 3);
      Col.game().q = [];
      Hangar.open({ obj: { id, kind, name } });
    },
    [id, kind, name, facts],
  );
  await modelReady(q);
};

async function modelReady(q) {
  await q
    .waitForFunction(() => document.querySelector('#hv canvas') && !document.querySelector('.hat'), null, {
      timeout: 60000,
    })
    .catch(() => console.log('  no 3D'));
  await q.waitForTimeout(4000);
}

async function balloon(q) {
  await q.evaluate(() => {
    Col.plane({ id: 'b', type: 'RS41', call: '', reg: '', alt: 18000, d: 6 }, Date.now());
    Col.game().q = [];
    Hangar.open({ vu: 'b' });
  });
  await modelReady(q);
}

async function album(q) {
  await q.evaluate(() => {
    ['v', 't', 'a', 'p'].forEach((k) => Object.keys(Col.all(k)).forEach((i) => delete Col.all(k)[i]));
    __m.air = 'empty';
    const types = 'A20N RFAL EC35 B744 B77W C172 B738 AT76 C130 EUFI E190 A359 DR40 B748 GLF6 A400 PC12 B78X'.split(
        ' ',
      ),
      airlines = { A20N: 'EZY', B744: 'BAW', B77W: 'UAE', B738: 'RYR', E190: 'KLM', A359: 'SIA', B78X: 'SIA' };
    types.forEach((type, i) =>
      Col.plane(
        { id: 'h' + i, type, call: airlines[type] ? airlines[type] + (10 + i) : '', reg: '', alt: 3000, d: 5 },
        Date.now() - i * 6e4,
      ),
    );
    Game.bilan();
    Object.assign(Col.game(), { q: [], vu: 1, qd: [] });
    Hangar.open({ tab: 'col' });
  });
  await q.waitForTimeout(3000);
}

/* The album slides under the finger, on the clock of the page. */
const slide = (q) =>
  q.evaluate(() => {
    const page = document.getElementById('hg'),
      start = performance.now(),
      step = () => {
        const part = Math.min(1, (performance.now() - start) / 2600);
        page.scrollTop = 1150 * part * part * (3 - 2 * part);
        if (part < 1) requestAnimationFrame(step);
      };
    step();
  });

const tap = (id) => (q) => q.evaluate((id) => document.getElementById(id).click(), id);

/* Each scene: what to prepare, how long it is filmed, and what the finger does meanwhile [second, action]. */
const SCENES = {
  sky: { seconds: 3, text: 'Something flies over you', prepare: (q) => q.waitForTimeout(3000) },
  pack: {
    seconds: 8.6,
    text: 'You get its card',
    prepare: newCards,
    moves: [
      [0.6, tap('pq')],
      [1.8, tap('rc')],
      [3.4, tap('rn')],
      [5, tap('rn')],
    ],
  },
  model: { seconds: 2.8, slow: 40, text: 'Planes in their real colours, in 3D', prepare: detail },
  station: {
    seconds: 2.6,
    slow: 40,
    text: 'The Space Station, satellites, rocket stages',
    prepare: objectPage('sat:25544', 'iss', 'ISS'),
  },
  balloon: { seconds: 2.2, slow: 40, text: 'Weather balloons', prepare: balloon },
  fireball: {
    seconds: 2.2,
    slow: 40,
    text: 'Shooting stars and fireballs',
    prepare: objectPage('met:BIG', 'fireball', 'Fireball', { v: 34, m: -6, h: [96, 41], el: 47 }),
  },
  comet: {
    seconds: 2,
    slow: 40,
    text: 'Comets',
    prepare: objectPage('com:2026K1', 'greatcomet', 'C/2026 K1', { km: 81e6, m: 4.2, el: 31 }),
  },
  asteroid: {
    seconds: 2.2,
    slow: 40,
    text: 'Asteroids closer than the Moon',
    prepare: objectPage('ast:2026GX3', 'asteroid', '2026 GX3', { km: 143200, v: 9.4, s: [40, 90], el: 52 }),
  },
  map: { text: 'A world map that fills up', stills: ['logbook-world', 'logbook-country', 'logbook-stamps'], each: 1.1 },
  friends: {
    text: 'Friends, forecasts and relays, without a server',
    stills: ['ui-p-accueil', 'ui-p-ami', 'ui-p-cmp', 'ui-p-forecast-ready'],
    each: 1.1,
  },
  themes: { text: 'Five looks', stills: ['th1', 'th2', 'th3', 'th4', 'th5'], each: 0.8 },
  album: { seconds: 3.2, text: 'No luck, nothing to buy', prepare: album, moves: [[0.3, slide]] },
};

/* Screens already taken for the README, shown one after the other. */
function stillScene(name, scene) {
  const frames = scene.stills.flatMap((still, i) => [
    [`${SHOTS}/${still}.png`, i * scene.each * 1000],
    [`${SHOTS}/${still}.png`, (i + 1) * scene.each * 1000 - 1],
  ]);
  fs.writeFileSync(path.join(WORK, name + '.json'), JSON.stringify(frames));
}

async function film(browser, name) {
  const scene = SCENES[name],
    slow = scene.slow || 5,
    folder = path.join(WORK, name),
    s = await session(browser, (what, passed) => passed || console.log('  ' + what)),
    frames = [];
  fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  s.images.ground = relief;
  await s.ctx.addInitScript((c) => {
    N.getModels = () => c;
  }, s.catalogue());
  await s.ctx.addInitScript(slowClocks);
  await s.ctx.addInitScript(neutralRoute);
  const q = await s.openPage({ radius: 25 }),
    devtools = await s.ctx.newCDPSession(q);
  await q.addStyleTag({ content: '#toast { display: none !important; }' });
  await scene.prepare(q);
  await devtools.send('Animation.enable');
  await devtools.send('Animation.setPlaybackRate', { playbackRate: 1 / slow });
  const start = await q.evaluate((n) => (__slow(n), performance.now()), slow),
    moves = [...(scene.moves || [])];
  for (let t = 0; t < scene.seconds * 1000;) {
    if (moves.length && t >= moves[0][0] * 1000) await moves.shift()[1](q);
    const shot = await devtools.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    t = (await q.evaluate(() => performance.now())) - start;
    const file = path.join(folder, String(frames.length).padStart(4, '0') + '.jpg');
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
    frames.push([file, t]);
  }
  fs.writeFileSync(path.join(WORK, name + '.json'), JSON.stringify(frames));
  console.log(name, frames.length, 'pictures for', scene.seconds, 's');
  await s.close();
}

/* The background of each scene, with its sentence. The last one is the title. */
async function backgrounds(browser) {
  const q = await browser.newPage({ viewport: { width: 880, height: 640 }, deviceScaleFactor: 2 }),
    font = (name) =>
      `@font-face{font-family:${name};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(OUT, '..', name + '.woff2'), 'base64')})}`,
    texts = Object.entries(SCENES).map(([name, scene]) => [name, scene.text]);
  for (const [name, text] of [...texts, ['title', '']]) {
    await q.setContent(
      `<style>${font('anybody')}${font('mona')}
      body{margin:0;height:640px;display:flex;align-items:center;color:#fff;background:radial-gradient(circle at 76% 60%,#a94f9a 0,#7a3fa8 26%,#1b1458 66%,#070b26)}
      p{margin:0 0 0 64px;width:400px;font:800 50px/1.12 anybody;font-stretch:120%;text-wrap:balance}
      div{width:100%;text-align:center}h1{margin:0;font:800 104px anybody;font-stretch:130%}h2{margin:18px 0 0;font:400 27px mona;color:#e9dcfa}</style>` +
        (text
          ? `<p>${text}</p>`
          : '<div><h1>Zénith</h1><h2>Look up. Whatever flies over you becomes a card.</h2></div>'),
    );
    await q.evaluate(() => document.fonts.ready);
    await q.waitForTimeout(300);
    await q.screenshot({ path: path.join(WORK, 'back-' + name + '.png') });
  }
  await q.close();
}

(async () => {
  fs.mkdirSync(WORK, { recursive: true });
  const browser = await launch();
  await backgrounds(browser);
  for (const [name, scene] of Object.entries(SCENES))
    if (scene.stills) stillScene(name, scene);
    else if (!only.length || only.includes(name)) await film(browser, name);
  await browser.close();
  if (!process.env.NO_EDIT)
    execFileSync('python3', [path.join(__dirname, 'demo.py'), WORK, OUT, ...Object.keys(SCENES)], { stdio: 'inherit' });
})();
