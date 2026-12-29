// Missing thumbnails only (10 s instead of 4 min): node tools/new-thumbnails.js <atlaspop models>
// --appli: those shipped in the APK (app/vignettes) instead of the catalogue
// Uses test/thumbnails.js --lot and skips those that already exist: delete a thumbnail to make it again.
const fs = require('fs'),
  path = require('path'),
  Module = require('module'),
  f = path.join(__dirname, '../test/thumbnails.js');
const a = 'const shot=(t,c)=>p.evaluate(',
  s = fs.readFileSync(f, 'utf8');
if (!s.includes(a) || !s.includes('shot(t,c);save(t,u)') || !s.includes("shot(t,a);save(a+'-'+t,u)"))
  throw Error('test/thumbnails.js a changé : adapter ce script');
const la = "fs.existsSync(out+'/'+";
if (process.argv.includes('--appli')) process.argv.splice(process.argv.indexOf('--appli'), 1);
else process.argv.push('--lot');
const m = new Module(f, module);
m.filename = f;
m.paths = Module._nodeModulePaths(path.dirname(f));
m._compile(
  s
    .replace('<script>window.N=', '<script>window.LG="fr";window.N=')
    .replace('const u=await shot(t,c);save(t,u)', 'if(' + la + "t+'.webp'))continue;const u=await shot(t,c);save(t,u)")
    .replace(
      "const u=await shot(t,a);save(a+'-'+t,u)",
      'if(' + la + "a+'-'+t+'.webp'))continue;const u=await shot(t,a);save(a+'-'+t,u)",
    ),
  f,
);
