/* The real app on an Android phone (emulator with root): a version already installed, with its collection, is updated, then used with real taps.
     node test/on-phone.js <installed.apk> <new.apk> [folder for the screenshots]
   What the screen checks cannot see: Android, the WebView, the files of the APK, the update over real data. Called by release.yml before publishing. */
const { execFileSync } = require('child_process');
const fs = require('fs');
const filledCollection = require('./app/filled-collection.js');

const [installed, updated, SHOTS = '/tmp/on-phone'] = process.argv.slice(2),
  APP = 'app.zenith',
  PREFS = `/data/data/${APP}/shared_prefs/zenith.xml`,
  PORT = 9333;

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 1e8, timeout: 180e3 }).trim(),
  shell = (command) => adb('shell', command),
  sleep = (s) => new Promise((done) => setTimeout(done, s * 1000));

let failures = 0;
function ok(name, passed) {
  console.log((passed ? 'ok ' : 'FAILED ') + name);
  if (!passed) failures++;
}

/* The page of the app, through the debugging port that a test phone opens for every WebView. */
async function connect() {
  for (let left = 40; left; left--) {
    await sleep(1.5);
    try {
      const pid = shell(`pidof ${APP}`);
      adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`);
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(),
        page = pages.find((p) => /zenith\.local/.test(p.url));
      if (page) return await talk(page.webSocketDebuggerUrl);
    } catch (e) {
      /* Not started yet. */
    }
  }
  throw new Error('The page of the app never opened');
}

async function talk(address) {
  const socket = new WebSocket(address),
    waiting = {},
    errors = [];
  let last = 0;
  await new Promise((done, fail) => {
    socket.onopen = done;
    socket.onerror = fail;
  });
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === 'Runtime.exceptionThrown') {
      const { exception, text, url, lineNumber } = m.params.exceptionDetails;
      console.log('error in the page: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
      errors.push(`${(exception && exception.description) || text} ${url || ''}:${lineNumber}`);
    }
    if (m.method === 'Debugger.paused') {
      const at = m.params.callFrames
        .slice(0, 12)
        .map((f) => `${f.functionName || '?'} ${f.location.lineNumber}:${f.location.columnNumber}`);
      console.log('the page was busy in: ' + at.join(' < '));
      send('Debugger.resume');
    }
    if (waiting[m.id]) {
      waiting[m.id](m.result || {});
      delete waiting[m.id];
    }
  };
  const send = (method, params = {}) =>
    new Promise((done) => {
      const id = ++last;
      waiting[id] = done;
      socket.send(JSON.stringify({ id, method, params }));
      /* No answer: what the page is doing is written in the log. */
      if (method === 'Runtime.evaluate')
        setTimeout(
          () => waiting[id] === done && socket.send(JSON.stringify({ id: ++last, method: 'Debugger.pause' })),
          20e3,
        );
      setTimeout(() => done({}), 60e3);
    });
  await send('Runtime.enable');
  await send('Debugger.enable');
  await send('Debugger.setAsyncCallStackDepth', { maxDepth: 0 });
  return {
    errors,
    close: () => socket.close(),
    /* Value of an expression in the page; undefined when it fails. */
    read: async (expression) => {
      const { result, exceptionDetails } = await send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      return exceptionDetails || !result ? undefined : result.value;
    },
  };
}

/* A finger on the middle of an element. */
async function tap(page, selector) {
  const at = await page.read(
    `(() => { const b = document.querySelector('${selector}').getBoundingClientRect(), r = devicePixelRatio;
      return [(b.left + b.width / 2) * r, (b.top + b.height / 2) * r].map(Math.round); })()`,
  );
  if (at) shell(`input tap ${at[0]} ${at[1]}`);
  await sleep(2.5);
}

function picture(name) {
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.writeFileSync(`${SHOTS}/${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 }));
}

/* The collection goes where the app keeps it, while the app is stopped. */
function fill() {
  const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'),
    file = '/tmp/zenith-prefs.xml',
    /* Written the way the page writes it: no undefined value. */
    collection = JSON.stringify(filledCollection()),
    settings = JSON.stringify({ theme: 'affiche', radius: 25, vis43: 1, collect: false });
  fs.writeFileSync(
    file,
    `<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map>\n<string name="col">${escape(collection)}</string>\n<string name="cfg">${escape(settings)}</string>\n</map>\n`,
  );
  shell(`am force-stop ${APP}`);
  const owner = shell(`stat -c %u:%g /data/data/${APP}`);
  shell(`mkdir -p /data/data/${APP}/shared_prefs`);
  adb('push', file, PREFS);
  shell(`chown -R ${owner} /data/data/${APP}/shared_prefs && chmod 660 ${PREFS} && restorecon -R /data/data/${APP}`);
}

const start = () => shell(`am start -W -n ${APP}/.MainActivity`),
  counts = `JSON.stringify(['t', 'a', 's', 'v'].map((k) => Object.keys(Col.all(k)).length))`;

const filled = (had) => !!had && JSON.parse(had).every((n) => n > 0);

async function useIt(page) {
  const parts = `['ZENITH', 'Col', 'Hangar', 'Friends', 'Plane'].filter((name) => !window[name]).join()`;
  let missing = await page.read(parts);
  /* The 3D engine loads after the rest, slowly on a phone without a graphics card. */
  for (let left = 20; left && missing !== ''; left--) {
    await sleep(2);
    missing = await page.read(parts);
  }
  ok('the page has every part ' + missing, missing === '');
  const text = (id) =>
      page.read(`document.getElementById('${id}').hidden ? '' : document.getElementById('${id}').innerText`),
    clear = () => page.read(`(() => { for (let i = 0; i < 6 && __back(); i++); })()`);
  ok('the Sky screen says something', ((await page.read('document.body.innerText')) || '').length > 60);
  picture('sky');
  for (const [tab, screen, expected] of [
    ['hangar', 'hg', /A320/],
    ['friends', 'po', /\w{3}/],
    ['gear', 'set', /Report a problem/],
  ]) {
    let opened = false;
    /* A satellite may offer its card at that very moment: a finger then tries again. */
    for (let left = 3; left && !opened; left--) {
      await clear();
      await tap(page, `#${tab}`);
      opened = expected.test((await text(screen)) || '');
    }
    ok(`tab ${tab} opens under the finger`, opened);
    picture(tab);
  }
  await clear();
  await tap(page, '#play');
  let island = '';
  /* Its scenery is downloaded the first time, and an emulator draws it slowly. */
  for (let left = 60; left && !/places/i.test(island); left--) {
    await sleep(2);
    island =
      (await page.read(
        "(() => { const h = document.getElementById('island'), r = h && !h.hidden && h.shadowRoot; return r && r.querySelector('#boot').hidden ? r.querySelector('#bar').innerText : r ? r.querySelector('#boot').innerText : ''; })()",
      )) || '';
  }
  ok('the Island opens under the finger ' + island.replace(/\s+/g, ' ').slice(0, 80), /places/i.test(island));
  picture('island');
  await clear();
}

/* Models are not in the APK: the phone has to fetch one, then have it without network. */
async function model(page) {
  const size = `fetch('/' + Object.keys(JSON.parse(N.getModels()).files).find((f) => /^x3d.*glb$/.test(f)))
    .then((r) => r.arrayBuffer()).then((b) => b.byteLength)`;
  let first = 0;
  for (let left = 12; left && !(first > 1e4); left--) {
    await sleep(3);
    first = await page.read(size);
  }
  ok(`3D model downloaded: ${first} bytes`, first > 1e4);
  shell('svc wifi disable; svc data disable');
  await sleep(2);
  ok('kept on the phone, without network', (await page.read(size)) === first);
  shell('svc wifi enable; svc data enable');
}

/* Windows of the app that Android draws: the page is one, a dialog above it is one more. */
const windows = () =>
  (shell('dumpsys window windows').match(new RegExp(`Window #\\d+ Window\\{\\S+ u0 ${APP}/[^}]*\\}`, 'g')) || [])
    .length;

/* A page that does not start: Android itself must offer the repair. The page is broken on purpose, before Android looks at it. */
async function rescue(page) {
  page.close();
  shell(`am force-stop ${APP}`);
  start();
  const broken = await connect();
  await broken.read(`Object.defineProperty(window, 'Hangar', { get() {}, set() {}, configurable: true }) && 1`);
  const before = windows();
  await sleep(13);
  let read = '';
  /* The tool that reads the screen of an emulator sometimes finds nothing at all: the window of the dialog is then the proof. */
  for (let left = 6; left && !/Look for a repair/i.test(read); left--) {
    await sleep(3);
    read = shell(
      'rm -f /sdcard/screen.xml; uiautomator dump /sdcard/screen.xml 2>&1; cat /sdcard/screen.xml 2>/dev/null; true',
    );
  }
  const after = windows(),
    seen = /Look for a repair/i.test(read) || (/null root node/.test(read) && before === 1 && after === 2);
  ok(`a page that does not start offers a repair (windows: ${before}, then ${after})`, seen);
  if (!seen) console.log(read.slice(0, 1500), await broken.read('typeof window.Hangar'));
  picture('rescue');
  broken.close();
}

(async () => {
  adb('root');
  await sleep(3);
  adb('wait-for-device');
  adb('install', '-r', installed);
  for (const right of ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'POST_NOTIFICATIONS'])
    shell(`pm grant ${APP} android.permission.${right} || true`);
  adb('emu', 'geo', 'fix', '-20', '-30'); // Middle of the ocean: no aircraft comes and opens a card under the finger.
  /* Before the first start: an app already running would write its own empty collection over this one. */
  let had = '';
  for (let left = 3; left && !filled(had); left--) {
    fill();
    start();
    const before = await connect();
    await sleep(4);
    had = (await before.read(counts)) || '';
    console.log('before the update: ' + had);
    before.close();
  }
  ok('the installed version has a collection', filled(had));
  shell('logcat -c');
  adb('install', '-r', updated);
  start();
  const page = await connect();
  await sleep(8);
  /* What passes above the test phone meanwhile may add to it. */
  const has = (await page.read(counts)) || '[]';
  ok(`the collection is still there: ${has}`, filled(had) && JSON.parse(had).every((n, i) => JSON.parse(has)[i] >= n));
  await useIt(page);
  await model(page);
  const errors = page.errors.slice();
  await rescue(page);
  ok('no error in the page ' + errors.join(' | ').slice(0, 600), !errors.length);
  const crashes = shell('logcat -d -b crash')
    .split('\n')
    .filter((l) => l.includes(APP));
  ok('the app never stopped ' + crashes.slice(0, 3).join(' '), !crashes.length);
  process.exit(failures ? 1 : 0);
})().catch((e) => {
  console.log('FAILED ' + e.message);
  try {
    picture('failure');
  } catch (x) {
    /* No phone left. */
  }
  process.exit(1);
});
