// node tools/minify.js <folder>: removes comments and spaces from .js and .css files (called by build.sh). Names do not change: the scripts talk to each other through global variables.
const fs = require('fs'),
  path = require('path'),
  es = require(path.join(__dirname, '../.cache/esbuild/node_modules/esbuild')),
  d = process.argv[2];
let a = 0,
  b = 0;
const L = fs
  .readdirSync(d)
  .filter((f) => /^[a-z]{2}$/.test(f))
  .flatMap((l) => fs.readdirSync(path.join(d, l)).map((f) => l + '/' + f));
for (const f of fs.readdirSync(d).concat(L))
  if (/\.(js|css)$/.test(f)) {
    const p = path.join(d, f),
      s = fs.readFileSync(p, 'utf8'),
      r = es.transformSync(s, {
        loader: f.endsWith('css') ? 'css' : 'js',
        minifyWhitespace: true,
        charset: 'utf8',
        legalComments: 'inline',
        logLevel: 'error',
      }).code;
    a += s.length;
    b += r.length;
    fs.writeFileSync(p, r);
  }
console.log('scripts and styles: ' + (a >> 10) + ' ko, ' + (b >> 10) + ' ko');
