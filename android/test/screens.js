// Checks of the screens, in a browser (npm i -g playwright). One file per subject in screens/.
//   node test/screens.js                 general pass: every screen opens, no error, no broken text (20 s)
//   node test/screens.js balloons cards  the same, then the files whose name or title contains one of these words
//   node test/screens.js changed         the same, then the checks that run the functions changed since origin/main (or: changed <commit>)
//   node test/screens.js all             everything (about 15 min): change of the watch, the readings, the collection
//   node test/screens.js all --map       the same, and records which check runs which function (coverage.json)
//   node test/screens.js all --part=2/12   one twelfth of them: GitHub runs the twelve at the same time (complete.yml)
//   node test/screens.js list            the subjects
// APP_LANG=en: general pass in another language than French. VERBOSE=1: also lists what passed.
const fs = require('fs'),
  os = require('os'),
  path = require('path');

const FOLDER = path.join(__dirname, 'screens'),
  /* Always run: every screen, and the update over a phone that already has a collection. */
  ALWAYS = ['general-pass', 'existing-collection'],
  LONGEST = 420e3;

const words = process.argv.slice(2).map((w) => w.toLowerCase()),
  all = words[0] === 'all',
  map = all && words.includes('--map'),
  part = /--part=(\d+)\/(\d+)/.exec(words.join(' ')),
  tests = fs
    .readdirSync(FOLDER)
    .filter((f) => f.endsWith('.js'))
    .map((f) => ({ name: f.slice(0, -3), ...require(path.join(FOLDER, f)) }));

if (words[0] === 'list') {
  tests.forEach((t) => console.log(t.name.padEnd(28) + t.title));
  process.exit();
}

/* Parts of about the same length, from the seconds in coverage.json: the longest first, each to the emptiest part. */
function inPart(list) {
  if (!part) return list;
  const file = path.join(__dirname, 'coverage.json'),
    seconds = new Map(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).tests : []),
    length = (t) => seconds.get(t.name) || 30,
    parts = Array.from({ length: +part[2] }, () => ({ total: 0, list: [] }));
  for (const t of [...list].sort((a, b) => length(b) - length(a) || (a.name < b.name ? -1 : 1))) {
    const emptiest = parts.reduce((a, b) => (b.total < a.total ? b : a));
    emptiest.list.push(t);
    emptiest.total += length(t);
  }
  return parts[part[1] - 1].list;
}

const { launch, session } = require('./app/harness'),
  { concerned, writeMap } = require('./app/impact');

/* "changed" may come with a commit, then with other words. */
function changedTests() {
  const at = words.indexOf('changed');
  if (at < 0) return [];
  const [since] = /^[0-9a-f~^]{7,}$|^head|\//.test(words[at + 1] || '') ? words.splice(at + 1, 1) : ['origin/main'];
  words.splice(at, 1);
  return concerned(
    since.replace(/^head/, 'HEAD'),
    tests.map((t) => t.name),
    (line) => console.log(line),
  );
}
const affected = changedTests(),
  chosen = tests.filter(
    (t) =>
      all ||
      ALWAYS.includes(t.name) ||
      affected.includes(t.name) ||
      words.some((w) => (t.name + ' ' + t.title).toLowerCase().includes(w)),
  ),
  results = [];
if (affected.length) console.log('Concerned: ' + affected.join(', '));

async function runOne(browser, test, slowness = 1) {
  const failed = [],
    started = performance.now();
  let passed = 0;
  const run = map && new Set();
  const report = (name, ok) => {
    if (ok) passed++;
    else failed.push(name);
    if (ok && process.env.VERBOSE) console.log('ok ' + name);
  };
  let timer, s;
  const late = new Promise((_, stop) => (timer = setTimeout(() => stop(new Error('too long')), LONGEST * slowness)));
  const checks = async () => {
    s = await session(browser, report, run, slowness);
    await test.run(s);
  };
  await Promise.race([checks(), late]).catch((e) => failed.push(String(e.stack || e).slice(0, 700)));
  clearTimeout(timer);
  if (s) await s.close().catch(() => {});
  const seconds = Math.round((performance.now() - started) / 1000);
  results.push({ name: test.name, seconds, run });
  console.log(`${failed.length ? 'FAILED' : 'ok    '} ${test.name}: ${passed} checks, ${seconds} s`);
  failed.forEach((f) => console.log('   FAILED ' + f));
  return failed.length;
}

/* Several at a time; what fails is run again alone, because gestures and animations depend on the speed of the machine. */
(async () => {
  const browser = await launch(),
    queue = inPart(chosen),
    again = [];
  let failures = 0;
  const worker = async () => {
    for (let t; (t = queue.shift());) if (await runOne(browser, t)) again.push(t);
  };
  await Promise.all(
    Array.from({ length: all || affected.length > 4 ? Math.min(process.env.CI ? 2 : 3, os.cpus().length) : 1 }, worker),
  );
  if (again.length) console.log('Again, one at a time:');
  for (const t of again) {
    /* Last chance with every wait three times as long: a machine shared with others can be that slow. */
    if ((await runOne(browser, t)) && (await runOne(browser, t, 3))) failures++;
  }
  await browser.close().catch(() => {});
  /* A check run twice: the last result. */
  if (map && !failures) writeMap([...new Map(results.map((r) => [r.name, r])).values()]);
  console.log(failures ? failures + ' FAILED' : 'ALL GREEN');
  process.exit(failures ? 1 : 0);
})();
