// Avant de modéliser ou de vérifier un modèle : node tools/reference.js <CODES...>
// Donne, pour chaque code, le nom exact attendu, la photo de référence vérifiée (Wikimedia Commons) et ce qu'il faut comparer un par un.
// node tools/reference.js --a-verifier [nombre] : modèles publiés jamais comparés à une photo, les plus croisés d'abord. --sans [nombre] : types qui n'ont ni 3D ni photo.
const fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  D = path.join(__dirname, '..'),
  x = { window: {}, console, decodeURIComponent };
vm.createContext(x);
for (const f of ['types', 'glossaire', 'rarete', 'familles', 'photos', 'media', 'models'])
  vm.runInContext(fs.readFileSync(path.join(D, 'app', f + '.js'), 'utf8'), x);
const g = (n) => vm.runInContext(n, x),
  G = g('GLO'),
  R = g('RARE.t'),
  P = g('PHOTOS'),
  M = g('MODELS'),
  I = g('introuvable'),
  F = g('FAM'),
  C = JSON.parse(fs.readFileSync(path.join(D, '../catalogue.json'), 'utf8')),
  S = JSON.parse(fs.readFileSync(path.join(D, 'sources.json'), 'utf8')).references || {},
  n = (t) => (R[t] && R[t].n) || 0,
  A = process.argv.slice(2);
if (A[0] === '--a-verifier') {
  const L = Object.keys(C.types)
    .filter((t) => !S[t] && !F[t])
    .sort((a, b) => n(b) - n(a));
  console.log(L.length + ' à comparer à une photo');
  console.log(L.slice(0, +A[1] || 30).join(' '));
} else if (A[0] === '--sans') {
  const L = Object.keys(R)
    .filter((t) => G[t] && !I(t) && !P[t] && !M[t] && !C.types[t] && !F[t])
    .sort((a, b) => n(b) - n(a));
  console.log(L.length + ' sans 3D ni photo vérifiée');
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
        ({ J: 'avion', T: 'turbopropulseur', P: 'à pistons', H: 'hélicoptère' }[G[t].c] || G[t].c) +
        ', moteurs : ' +
        G[t].m,
    );
    console.log(
      P[t]
        ? ' photo vérifiée : https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(P[t].replace(/ /g, '_'))
        : ' pas de photo dans la table : en chercher une dont le titre nomme exactement ce modèle (pas un voisin de la même famille)',
    );
    console.log(
      ' à comparer : longueur et envergure ; place, forme et dièdre de l’aile ; haubans ; empennage bas, en croix, en T, en V ou double ; train fixe ou rentré, roulette avant ou arrière, carénages ; nombre, place et forme des moteurs ; pales ; verrière et nombre de hublots ; forme du nez',
    );
  }
