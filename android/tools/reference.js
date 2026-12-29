// Before modelling or checking a model: node tools/reference.js <CODES...>
// Gives, for each code, the exact name expected, the checked reference photo (Wikimedia Commons) and what has to be compared one by one.
// node tools/reference.js --to-check [number]: published models never compared with a photo, the most often met first. --without [number]: types with neither 3D nor a photo.
const fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  D = path.join(__dirname, '..'),
  x = { window: {}, console, decodeURIComponent };
vm.createContext(x);
for (const f of ['types', 'glossary', 'rarity', 'families', 'photos', 'media', 'models'])
  vm.runInContext(fs.readFileSync(path.join(D, 'app', f + '.js'), 'utf8'), x);
const g = (n) => vm.runInContext(n, x),
  G = g('GLO'),
  R = g('RARE.t'),
  P = g('PHOTOS'),
  M = g('MODELS'),
  I = g('unfindable'),
  F = g('FAM'),
  C = JSON.parse(fs.readFileSync(path.join(D, '../catalogue.json'), 'utf8')),
  S = JSON.parse(fs.readFileSync(path.join(D, 'sources.json'), 'utf8')).references || {},
  n = (t) => (R[t] && R[t].n) || 0,
  A = process.argv.slice(2);
if (A[0] === '--to-check') {
  const L = Object.keys(C.types)
    .filter((t) => !S[t] && !F[t])
    .sort((a, b) => n(b) - n(a));
  console.log(L.length + ' to compare with a photo');
  console.log(L.slice(0, +A[1] || 30).join(' '));
} else if (A[0] === '--without') {
  const L = Object.keys(R)
    .filter((t) => G[t] && !I(t) && !P[t] && !M[t] && !C.types[t] && !F[t])
    .sort((a, b) => n(b) - n(a));
  console.log(L.length + ' with neither 3D nor a checked photo');
  console.log(
    L.slice(0, +A[1] || 40)
      .map((t) => t + ' ' + G[t].f + ' ' + G[t].n + ' (' + n(t) + ')')
      .join('\n'),
  );
} else
  for (const t of A) {
    if (!G[t]) {
      console.log(t, 'code inconnu');
      continue;
    }
    console.log(
      '\n' +
        t +
        ' : ' +
        G[t].f +
        ' ' +
        G[t].n +
        ', ' +
        ({ J: 'aircraft', T: 'turbopropulseur', P: 'piston', H: 'helicopter' }[G[t].c] || G[t].c) +
        ', moteurs : ' +
        G[t].m,
    );
    console.log(
      P[t]
        ? ' checked photo: https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(P[t].replace(/ /g, '_'))
        : ' no photo in the table: look for one whose title names exactly this model (not a neighbour of the same family)',
    );
    console.log(
      ' to compare: length and wingspan; place, shape and dihedral of the wing; struts; low, cruciform, T, V or twin tail; fixed or retracted gear, tail or nose wheel, fairings; number, place and shape of the engines; blades; canopy and number of windows; shape of the nose',
    );
  }
