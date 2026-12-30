// The interface in a browser, with a fake phone (phone.js) and no network. Every check gets a fresh one: nothing is left from the previous check.
const fs = require('fs'),
  path = require('path'),
  { chromium } = require('playwright'),
  phone = require('./phone'),
  { OFFSET, shiftClock } = require('./clock'),
  { layoutFaults, overlaps } = require('./layout'),
  { record } = require('./impact');

const ROOT = path.join(__dirname, '../..'),
  BUILT = process.env.APPLI || path.join(ROOT, 'build/assets'),
  LANGUAGE = process.env.APP_LANG || 'fr',
  PUBLISHED = path.join(ROOT, 'published'),
  ATLASPOP = process.env.AIRLINERS || path.join(ROOT, '.cache/airliners');

/* Orbit of the Station, computed for December 2026. */
const ISS = {
  l1: '1 25544U 98067A   26356.66666667  .00016000  00000-0  29000-3 0  9992',
  l2: '2 25544  51.6400 120.0000 0006000  90.0000 270.0000 15.50000000400000',
};

const svg = (content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#4d6b3c"/>${content}</svg>`;
const GROUND = svg(
  '<path d="M0 170Q120 120 256 200V256H0Z" fill="#1d4a63"/><path d="M0 60L256 130M90 0V256" stroke="#8d8a78" stroke-width="5"/>',
);

/* The online catalogue, with the real passes of a private file when there is one (PASSAGES). */
function catalogue() {
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'published/catalogue.json'), 'utf8')),
    passes = process.env.PASSAGES;
  all.hist = passes && fs.existsSync(passes) ? JSON.parse(fs.readFileSync(passes, 'utf8')) : {};
  return JSON.stringify(all);
}

/* File of the interface for an address, in the language of the checks. */
function builtFile(address) {
  const name = address === '/' ? 'index.html' : decodeURIComponent(address),
    places = [LANGUAGE === 'en' ? '' : path.join(BUILT, LANGUAGE, name), path.join(BUILT, name)];
  if (name.startsWith('/airliners/'))
    places.unshift(path.join(PUBLISHED, name), path.join(ATLASPOP, name.slice('/airliners/'.length)));
  if (/^.(x3d|space|thumbnails)./.test(name)) places.push(path.join(PUBLISHED, name));
  return places.find((file) => file && fs.existsSync(file));
}

const launch = () =>
  chromium.launch({
    args: [
      '--use-gl=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--enable-unsafe-swiftshader',
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
  });

/* A picture of sky, served as the photo of any aircraft. Drawn once: a busy machine sometimes refuses a screenshot. */
let sky;
async function skyPhoto(ctx) {
  for (let left = 5; !sky; left--) {
    const page = await ctx.newPage();
    await page.setContent('<body style="margin:0;background:linear-gradient(#7fb3e0,#cfe6f5)">');
    sky = await page.screenshot({ type: 'jpeg' }).catch((e) => {
      if (!left) throw e;
    });
    await page.close();
  }
  return sky;
}

/* report(name, passed): called for each check. run: receives the functions of the app that were used (impact.js).
   slowness: how many times longer to wait. */
async function session(browser, report, run, slowness = 1) {
  const ctx = await browser.newContext({
      viewport: { width: 384, height: 780 },
      deviceScaleFactor: 2,
      permissions: ['camera'],
    }),
    bad = (name) => report(name, false),
    ok = (name, passed) => report(name, !!passed),
    /* What a check may change: ground(path) draws a map image. */
    images = { ground: null };

  const photo = await skyPhoto(ctx);

  await ctx.route('**/*', (route) => {
    const { host, pathname } = new URL(route.request().url());
    if (host === 'zenith.local') {
      const file = builtFile(pathname);
      if (file) {
        const contentType = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' }[path.extname(file)];
        return route.fulfill({ path: file, contentType });
      }
      if (!/sans-modele|^.airliners./.test(pathname)) bad('file missing ' + pathname);
      return route.fulfill({ status: 404, body: '' });
    }
    if (/World_Imagery|geopf/.test(host + pathname))
      return images.ground
        ? route.fulfill({ contentType: 'image/bmp', body: images.ground(pathname) })
        : route.fulfill({ contentType: 'image/svg+xml', body: GROUND });
    if (/World_Bound/.test(pathname))
      return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' });
    if (/plnspttrs|upload/.test(host)) return route.fulfill({ contentType: 'image/jpeg', body: photo });
    return route.abort();
  });
  await ctx.addInitScript(shiftClock, OFFSET);
  await ctx.addInitScript(phone, ISS);

  /* config: settings of the app (withCards: let the new cards open by themselves); init: runs in the page before the app. */
  async function openPage(config = {}, init) {
    const q = await ctx.newPage();
    if (run) await record(q, run);
    const wait = q.waitForTimeout.bind(q);
    q.waitForTimeout = (ms) => wait(ms * slowness);
    q.setDefaultTimeout(30000 * slowness);
    q.on('pageerror', (e) => bad(e.message + ' ' + String(e.stack).split('\n').slice(1, 4).join(' | ')));
    await q.addInitScript((c) => {
      __m.cfg = JSON.stringify({ theme: 'ciel', radius: 10, ver: 33, ...c });
      if (!c.withCards) window.__noCards = 1;
      if (!c.withGuides) window.__noGuides = 1;
    }, config);
    if (init) await q.addInitScript(init);
    await q.goto('https://zenith.local/');
    await q.waitForTimeout(1500);
    return q;
  }
  const close = async () => {
    for (const q of ctx.pages()) await q.close();
    await ctx.close();
  };
  /* To look at, never a check: a picture refused by the machine is not a failure. */
  const snap = (q, name) => q.screenshot({ path: '/tmp/ui-' + name + '.png' }).catch(() => {});

  return { ctx, openPage, snap, ok, bad, images, catalogue, layoutFaults, overlaps, close };
}

shiftClock(OFFSET);
module.exports = { launch, session };
