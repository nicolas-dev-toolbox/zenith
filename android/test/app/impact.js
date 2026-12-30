// Which checks does a change concern? Each check records the functions of the app it runs; coverage.json keeps the result:
//   { tests: [[name, seconds]…], functions: { "main readSky": [numbers of the tests] } }
// Written by "node test/screens.js all --map", read by "node test/screens.js changed".
const fs = require('fs'),
  path = require('path'),
  { execFileSync } = require('child_process'),
  acorn = require(path.join(__dirname, '../../.cache/esbuild/node_modules/acorn'));

const ANDROID = path.join(__dirname, '../..'),
  MAP = path.join(__dirname, '../coverage.json'),
  /* A function used everywhere: this many checks, the quickest ones, are enough here. The complete pass runs on GitHub. */
  PER_FUNCTION = 6,
  /* What the page looks like is not in the functions. */
  APPEARANCE = [
    'layout-sky',
    'layout-poster',
    'layout-format',
    'layout-livery',
    'layout-porthole',
    'hangar-themes',
    'large-map',
    'settings-icons',
  ];

const group = (script) => ({ 'app.js': 'main', 'hangar.js': 'hangar' })[script] || script;

/* Records the functions run by a page; the result goes into the set `run` when the page closes. */
async function record(page, run) {
  await page.coverage.startJSCoverage({ resetOnNavigation: false });
  const close = page.close.bind(page);
  page.close = async (...options) => {
    for (const script of await page.coverage.stopJSCoverage().catch(() => []))
      for (const f of script.functions)
        if (f.functionName && f.ranges[0].count) run.add(group(path.basename(script.url)) + ' ' + f.functionName);
    return close(...options);
  };
}

/* results: [{ name, seconds, run }] */
function writeMap(results) {
  const functions = {};
  results.forEach(({ run }, i) => run.forEach((f) => (functions[f] ??= []).push(i)));
  const sorted = Object.keys(functions)
    .sort()
    .map((f) => `${JSON.stringify(f)}:[${functions[f]}]`);
  const tests = JSON.stringify(results.map((r) => [r.name, r.seconds]));
  fs.writeFileSync(MAP, `{"tests":${tests},\n"functions":{\n${sorted.join(',\n')}\n}}\n`);
}

const git = (...args) => execFileSync('git', args, { cwd: ANDROID, encoding: 'utf8', maxBuffer: 1 << 28 });

/* { file: [changed line numbers] } since a commit, new files included. */
function changedLines(since) {
  const files = {};
  let file;
  for (const line of git('diff', '-U0', '--relative', since).split('\n')) {
    if (line.startsWith('+++ ')) file = line === '+++ /dev/null' ? null : line.slice(6);
    const hunk = /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (hunk && file) for (let i = 0; i < Math.max(1, +(hunk[2] ?? 1)); i++) (files[file] ??= []).push(+hunk[1] + i);
  }
  for (const f of git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean)) files[f] = [];
  return files;
}

/* Named functions of a script: [{ name, start, end }] */
function functionsOf(file) {
  const tree = acorn.parse(fs.readFileSync(path.join(ANDROID, file), 'utf8'), {
      ecmaVersion: 2022,
      sourceType: 'module',
      locations: true,
    }),
    found = [];
  (function visit(node, name) {
    if (/Function/.test(node.type) && (node.id || name))
      found.push({ name: node.id ? node.id.name : name, start: node.loc.start.line, end: node.loc.end.line });
    for (const key in node)
      for (const child of [node[key]].flat()) {
        if (!child || !child.type) continue;
        const given = (key === 'init' && node.id) || (key === 'value' && node.key);
        visit(child, given && given.name);
      }
  })(tree);
  return found;
}

/* Names of the checks concerned by what changed since a commit; `why` receives one line per file. */
function concerned(since, names, why) {
  try {
    git('rev-parse', '--verify', '-q', since);
  } catch (e) {
    why('no commit ' + since + ' here: general pass only');
    return [];
  }
  if (!fs.existsSync(MAP)) {
    why('no coverage.json: node test/screens.js all --map');
    return [];
  }
  const { tests, functions } = JSON.parse(fs.readFileSync(MAP, 'utf8')),
    chosen = new Set(),
    add = (list) => list.forEach((n) => names.includes(n) && chosen.add(n)),
    quickest = (list) => [...list].sort((a, b) => tests[a][1] - tests[b][1]).slice(0, PER_FUNCTION),
    byFunction = (prefix, name) => quickest(functions[prefix + ' ' + name] || []).map((i) => tests[i][0]);

  for (const [file, lines] of Object.entries(changedLines(since))) {
    const before = chosen.size,
      screen = /^test\/screens\/(.+)\.js$/.exec(file);
    if (screen) add([screen[1]]);
    else if (/^test\/app\//.test(file)) add(['layout-sky', 'settings', 'circle-and-details']);
    else if (/^app\/.*\.(css|html)$/.test(file)) add(APPEARANCE);
    else if (/^app\/.*\.js$/.test(file) && !/\.min\.js$/.test(file)) {
      const [, folder, name] = /^app\/(?:(main|hangar)\/)?(.+)$/.exec(file),
        prefix = folder || name,
        all = functionsOf(file),
        touched = all.filter((f) => lines.some((l) => l >= f.start && l <= f.end)),
        /* Outside any function, or a new one: whatever runs the rest of the file. */
        outside = lines.some((l) => !all.some((f) => l >= f.start && l <= f.end)),
        unknown = touched.some((f) => !functions[prefix + ' ' + f.name]);
      for (const f of outside || unknown || !lines.length ? all : touched) add(byFunction(prefix, f.name));
    }
    why(`${file}: ${chosen.size - before} more`);
  }
  return [...chosen];
}

module.exports = { record, writeMap, concerned };
