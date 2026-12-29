// node tools/motifs.js <dossier> : motifs.txt, la règle de media.js pour la veille (Media.java, Regles.swift). TYPE<tab>expression complète<tab>noms du constructeur
const fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  D = process.argv[2],
  w = { window: {}, console, decodeURIComponent };
vm.createContext(w);
for (const f of ['types', 'glossaire', 'rarete', 'familles', 'media'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../app', f + '.js'), 'utf8'), w);
const M = vm.runInContext('Media', w),
  T = vm.runInContext('Object.keys(GLO)', w);
fs.writeFileSync(
  path.join(D, 'motifs.txt'),
  T.map((t) => [t, M.expr(t), M.marques(t).join(' ')])
    .filter((e) => e[1])
    .map((e) => e.join('\t'))
    .join('\n') + '\n',
);
