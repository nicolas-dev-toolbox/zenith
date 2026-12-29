// node tools/patterns.js <folder>: patterns.txt, the rule of media.js for the background watch (Media.java, Swift). TYPE<tab>full expression<tab>manufacturer names
const fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  D = process.argv[2],
  w = { window: {}, console, decodeURIComponent };
vm.createContext(w);
for (const f of ['types', 'glossary', 'rarity', 'families', 'media'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../app', f + '.js'), 'utf8'), w);
const M = vm.runInContext('Media', w),
  T = vm.runInContext('Object.keys(GLO)', w);
fs.writeFileSync(
  path.join(D, 'patterns.txt'),
  T.map((t) => [t, M.expr(t), M.marks(t).join(' ')])
    .filter((e) => e[1])
    .map((e) => e.join('\t'))
    .join('\n') + '\n',
);
