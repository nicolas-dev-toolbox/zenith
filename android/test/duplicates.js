// No duplicate between runs, even simultaneous ones. Keys: type "A388", livery "a20n/VLG", space object "esp/sl16".
//   Without write access to the repository: "libre" then a GitHub issue to tell the others.
//   node test/duplicates.js free KEY...           says what is already done or reserved
//   node test/duplicates.js reserve RUN KEY...    reserves and pushes at once; taken keys are refused (code 2 if none is free)
//   node test/duplicates.js check RUN           before each push: nothing twice with main, the app or another run
//   node test/duplicates.js release RUN            at the end, successful or not
// A forgotten reservation expires after 12 h.
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  { execFileSync } = require('child_process');
const D = path.join(__dirname, '..'),
  R = path.join(D, 'reservations.json'),
  [cmd, ...arg] = process.argv.slice(2);
const git = (...a) =>
  execFileSync('git', ['-C', D, ...a], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 1 << 26,
  }).trim();
const readFile = (ref, f) => {
  try {
    return JSON.parse(
      ref
        ? git('show', ref + ':' + (/^published\//.test(f) ? f.slice('published/'.length) : 'android/' + f))
        : fs.readFileSync(path.join(D, f), 'utf8'),
    );
  } catch (e) {
    if (ref && !/exist|exists on disk/.test(String(e.stderr || e))) throw e;
    return null;
  }
};
const keys = (c) =>
  new Set(
    !c
      ? []
      : [
          ...Object.keys(c.types || {}).filter((t) => !c.types[t].near),
          ...Object.keys(c.liveries || {}).flatMap((m) => Object.keys(c.liveries[m]).map((a) => m + '/' + a)),
          ...(c.space || []).map((e) => 'space/' + e.k),
        ],
  );
const app = (() => {
  const x = { window: {}, Date };
  vm.createContext(x);
  vm.runInContext(fs.readFileSync(D + '/app/models.js', 'utf8') + ';this.m=MODELS;this.l=LIV', x);
  return keys({ types: x.m, liv: x.l });
})();
const lively = (r) => (r || []).filter((e) => Date.now() - Date.parse(e.date) < 12 * 36e5);
const ok = (k) => /^([A-Z0-9]{2,4}|[a-z0-9]{3,5}\/[A-Z]{3}|esp\/[a-z0-9]+)$/.test(k);
const statusText = (k, me, cat, res) =>
  cat.has(k)
    ? 'already in the catalogue'
    : app.has(k)
      ? "déjà dans l'appli"
      : (res.find((e) => e.passage !== me && e.keyList.includes(k)) || {}).passage
        ? 'reserved by another run'
        : '';
const push = (msg, runIt) => {
  for (let i = 0; i < 6; i++) {
    git('fetch', '-q', 'origin', 'main');
    const w = fs.mkdtempSync(require('os').tmpdir() + '/resa-');
    git('worktree', 'add', '-q', '--detach', w, 'origin/main');
    try {
      const f = w + '/android/reservations.json';
      const r = runIt(lively(readFile('origin/main', 'reservations.json')));
      if (!r) return false;
      fs.writeFileSync(f, JSON.stringify(r, null, 1) + '\n');
      const g = (...a) => execFileSync('git', ['-C', w, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      g('add', 'android/reservations.json');
      if (!g('status', '--porcelain').trim()) return true;
      g('commit', '-qm', msg);
      try {
        g('push', '-q', 'origin', 'HEAD:main');
        git('fetch', '-q', 'origin', 'main');
        return true;
      } catch (e) {
        if (!/rejected|non-fast-forward|fetch first|cannot lock ref/.test(String(e.stderr))) throw e;
      }
    } finally {
      git('worktree', 'remove', '--force', w);
    }
  }
  throw Error('push refused six times');
};
if (cmd === 'free') {
  git('fetch', '-q', 'origin', 'main');
  const cat = keys(readFile('origin/main', 'published/catalogue.json')),
    res = lively(readFile('origin/main', 'reservations.json'));
  arg.forEach((k) => console.log(k, !ok(k) ? 'invalid key' : statusText(k, '', cat, res) || 'free'));
} else if (cmd === 'reserve') {
  const [me, ...k] = arg;
  if (!me || !k.length || !k.every(ok)) {
    console.error('usage: reserve RUN KEY...; invalid keys:', k.filter((x) => !ok(x)).join(' '));
    process.exit(1);
  }
  let taken = [];
  push('Reserve ' + me, (res) => {
    const cat = keys(readFile('origin/main', 'published/catalogue.json'));
    taken = k.filter((x, i) => {
      const e = statusText(x, me, cat, res);
      if (e) console.log('REFUSED', x, e);
      return !e && k.indexOf(x) === i;
    });
    if (!taken.length) return null;
    const m = res.find((e) => e.passage === me);
    if (m) {
      m.keyList = [...new Set([...m.keyList, ...taken])];
      m.date = new Date().toISOString();
    } else res.push({ passage: me, date: new Date().toISOString(), keyList: taken });
    return res;
  });
  console.log('reserved:', taken.join(' ') || 'nothing');
  process.exit(taken.length ? 0 : 2);
} else if (cmd === 'check') {
  const me = arg[0] || '';
  git('fetch', '-q', 'origin', 'main');
  const base = git('merge-base', 'HEAD', 'origin/main'),
    b = keys(readFile(base, 'published/catalogue.json')),
    o = keys(readFile('origin/main', 'published/catalogue.json')),
    C = readFile('', 'published/catalogue.json'),
    res = lively(readFile('origin/main', 'reservations.json')),
    own = res.find((e) => e.passage === me);
  let bad = 0;
  const describe = (k, m) => {
    console.log('DOUBLON', k, m);
    bad++;
  };
  const brandNew = [...keys(C)].filter((k) => !b.has(k));
  brandNew.forEach((k) => {
    if (o.has(k)) describe(k, 'published meanwhile by another run');
    else {
      const e = statusText(k, me, o, res);
      if (e) describe(k, e);
      else if (!own || !own.keyList.includes(k)) describe(k, 'not reserved by this run');
    }
  });
  [...o].filter((k) => !keys(C).has(k) && b.has(k)).forEach((k) => describe(k, 'removed from the catalogue'));
  const seen = {};
  Object.keys(C.files || {})
    .filter((f) => /^x3d\/|\/liv\//.test(f))
    .forEach((f) => {
      const s = C.files[f].sha;
      if (seen[s]) describe(f, 'same file as ' + seen[s]);
      seen[s] = f;
    });
  console.log(bad ? bad + ' problem(s)' : 'ok, ' + brandNew.length + ' addition(s), no duplicate');
  process.exit(bad ? 1 : 0);
} else if (cmd === 'release') {
  push('Release ' + arg[0], (res) => res.filter((e) => e.passage !== arg[0]));
  console.log('released');
} else {
  console.error('free | reserve | check | release');
  process.exit(1);
}
