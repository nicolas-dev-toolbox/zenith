// Checks of the screens, in a browser (npm i -g playwright). One file per subject in screens/.
//   node test/screens.js                 general pass: every screen opens, no error, no broken text (20 s)
//   node test/screens.js balloons cards  the same, then the files whose name or title contains one of these words
//   node test/screens.js all             everything (about 15 min): change of the watch, the readings, the collection
//   node test/screens.js list            the subjects
// APP_LANG=en: general pass in another language than French. VERBOSE=1: also lists what passed.
const fs = require('fs'),
  os = require('os'),
  path = require('path');

const FOLDER = path.join(__dirname, 'screens'),
  GENERAL = 'general-pass',
  LONGEST = 240e3;

const words = process.argv.slice(2).map((w) => w.toLowerCase()),
  all = words[0] === 'all',
  tests = fs
    .readdirSync(FOLDER)
    .filter((f) => f.endsWith('.js'))
    .map((f) => ({ name: f.slice(0, -3), ...require(path.join(FOLDER, f)) }));

if (words[0] === 'list') {
  tests.forEach((t) => console.log(t.name.padEnd(28) + t.title));
  process.exit();
}

const { launch, session } = require('./app/harness');
const chosen = tests.filter(
  (t) => all || t.name === GENERAL || words.some((w) => (t.name + ' ' + t.title).toLowerCase().includes(w)),
);

async function runOne(browser, test) {
  const failed = [],
    started = performance.now();
  let passed = 0;
  const s = await session(browser, (name, ok) => {
    if (ok) passed++;
    else failed.push(name);
    if (ok && process.env.VERBOSE) console.log('ok ' + name);
  });
  let timer;
  const late = new Promise((_, stop) => (timer = setTimeout(() => stop(new Error('too long')), LONGEST)));
  await Promise.race([test.run(s), late]).catch((e) => failed.push(String(e.stack || e).slice(0, 700)));
  clearTimeout(timer);
  await s.close().catch(() => {});
  const seconds = Math.round((performance.now() - started) / 1000);
  console.log(`${failed.length ? 'FAILED' : 'ok    '} ${test.name}: ${passed} checks, ${seconds} s`);
  failed.forEach((f) => console.log('   FAILED ' + f));
  return failed.length;
}

/* Several at a time; what fails is run again alone, because gestures and animations depend on the speed of the machine. */
(async () => {
  const browser = await launch(),
    queue = chosen.slice(),
    again = [];
  let failures = 0;
  const worker = async () => {
    for (let t; (t = queue.shift());) if (await runOne(browser, t)) again.push(t);
  };
  await Promise.all(Array.from({ length: all ? Math.min(3, os.cpus().length) : 1 }, worker));
  if (again.length && all) console.log('Again, one at a time:');
  for (const t of again) failures += all ? await runOne(browser, t) : 1;
  await browser.close().catch(() => {});
  console.log(failures ? failures + ' FAILED' : 'ALL GREEN');
  process.exit(failures ? 1 : 0);
})();
