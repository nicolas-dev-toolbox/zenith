// Vignettes manquantes seulement (10 s au lieu de 4 min) : node tools/vignettes_neuves.js <modèles atlaspop>
// --appli : celles livrées dans l'APK (app/vignettes) au lieu du catalogue
// Reprend test/vignettes.js --lot et saute celles qui existent déjà : effacer une vignette pour la refaire.
const fs = require('fs'),
  path = require('path'),
  Module = require('module'),
  f = path.join(__dirname, '../test/vignettes.js');
const a = 'const shot=(t,c)=>p.evaluate(',
  s = fs.readFileSync(f, 'utf8');
if (!s.includes(a) || !s.includes('shot(t,c);save(t,u)') || !s.includes("shot(t,a);save(a+'-'+t,u)"))
  throw Error('test/vignettes.js a changé : adapter ce script');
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
