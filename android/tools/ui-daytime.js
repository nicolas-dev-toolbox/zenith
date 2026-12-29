// Runs test/ui.js as if it were 1.30 pm: in the evening, "vite" can fail (ISS card not counted, cards opened on top) even without a change.
//   MODELES=<atlaspop models> node tools/ui-daytime.js vite
const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  { spawnSync } = require('child_process');
const T = path.join(__dirname, '../test');
const n = new Date(),
  v = new Date(n);
v.setHours(13, 30, 0, 0);
const O = n.getHours() >= 16 || n.getHours() < 9 ? v - n : 0;
let s = fs
  .readFileSync(T + '/ui.js', 'utf8')
  .replace(/__dirname/g, JSON.stringify(T))
  .replace(/require\('(\.\.?\/[^']*)'\)/g, (m, a) => 'require(' + JSON.stringify(path.join(T, a)) + ')');
const a = 'const snap=(q,n)';
if (!s.includes(a)) throw Error('test/ui.js a changé');
s = s.replace(
  a,
  () =>
    'await ctx.addInitScript(O=>{const D=Date,F=function(...x){return new.target?(x.length?new D(...x):new D(D.now()+O)):new D(D.now()+O).toString()};F.prototype=D.prototype;F.now=()=>D.now()+O;F.parse=D.parse;F.UTC=D.UTC;window.Date=F},' +
    O +
    ');\n' +
    a,
);
const f = path.join(fs.mkdtempSync(os.tmpdir() + '/ui-'), 'ui.js');
fs.writeFileSync(f, s);
process.exit(spawnSync('node', [f, ...process.argv.slice(2)], { stdio: 'inherit' }).status);
