// node tools/long-functions.js: a function does one thing and fits on about one screen. Longer than LONGEST lines: split it into named steps, as revealCards in hangar/reveal.js.
const fs = require('fs'),
  path = require('path'),
  acorn = require(path.join(__dirname, '../.cache/esbuild/node_modules/acorn'));

const LONGEST = 80,
  APP = path.join(__dirname, '../app'),
  LIBRARIES = /\.min\.js$|gltf\.js|bgu\.js/;

const files = ['', 'main/', 'hangar/', 'island/'].flatMap((folder) =>
  fs
    .readdirSync(path.join(APP, folder))
    .filter((f) => f.endsWith('.js') && !LIBRARIES.test(f))
    .map((f) => folder + f),
);

/* A script wraps everything in a function called at once: that one does not count. */
function functionsOf(node, found = [], called = false) {
  if (!node || typeof node.type !== 'string') return found;
  if (/Function/.test(node.type) && !called) found.push(node);
  for (const key in node)
    for (const child of [node[key]].flat())
      if (child && child.type) functionsOf(child, found, node.type === 'CallExpression' && key === 'callee');
  return found;
}

let count = 0,
  tooLong = 0;
for (const file of files) {
  const source = fs.readFileSync(path.join(APP, file), 'utf8'),
    tree = acorn.parse(source, { ecmaVersion: 2022, sourceType: 'module', locations: true });
  for (const f of functionsOf(tree)) {
    const lines = f.loc.end.line - f.loc.start.line + 1;
    count++;
    if (lines <= LONGEST) continue;
    tooLong++;
    console.log(`FAILED app/${file}:${f.loc.start.line} ${(f.id && f.id.name) || 'function'} has ${lines} lines`);
  }
}
if (!tooLong) console.log(`ok ${count} functions, none longer than ${LONGEST} lines`);
process.exit(tooLong ? 1 : 0);
