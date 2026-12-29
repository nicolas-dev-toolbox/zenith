// node tools/compagnies.js : une compagnie, un nom. Les noms choisis à la main (data.js, catalogue.json) remplacent ceux de la liste générale (airlines.js), lue aussi par les notifications.
const vm = require('vm'),
  fs = require('fs'),
  R = __dirname + '/../',
  w = { window: {} };
vm.createContext(w);
for (const f of ['airlines', 'data']) vm.runInContext(fs.readFileSync(R + 'app/' + f + '.js', 'utf8'), w);
const A = vm.runInContext('AIRLINES', w),
  D = Object.assign({}, vm.runInContext('CIE', w), JSON.parse(fs.readFileSync(R + '../catalogue.json', 'utf8')).cie),
  L = Object.keys(D).filter((k) => A[k] !== D[k][0]);
if (process.argv[2] === '--ecart') {
  vm.runInContext(
    ['rarete', 'models', 'hangar']
      .slice(0, 2)
      .map((f) => fs.readFileSync(R + 'app/' + f + '.js', 'utf8'))
      .join('\n'),
    w,
  );
  const RA = vm.runInContext('RARE.a', w),
    AL = vm.runInContext('ALIAS', w),
    cn = vm.runInContext('cieName', w),
    v = /function vraiVol\(c, r\) \{([\s\S]*?)\n  \}/.exec(fs.readFileSync(R + 'app/app.js', 'utf8'))[1],
    vol = new Function('c', 'r', v);
  const mal = Object.keys(A).filter(
      (k) =>
        !/^[A-Z]{3}$/.test(k) ||
        !A[k].trim() ||
        /&\w+;/.test(A[k]) ||
        !RA[k] ||
        cn(k + '12') !== (D[k] ? D[k][0] : A[k]),
    ),
    dup = {};
  Object.keys(D).forEach((k) => (dup[D[k][0]] = dup[D[k][0]] || []).push(k));
  const deux = Object.values(dup).filter((x) => x.length > 1);
  const cas = [
      ['OMM218', 'OM-M218', 'OM-M218'],
      ['SPS123', 'SP-S123', 'SP-S123'],
      ['TAR218', 'TS-IMU', 'TAR218'],
      ['FHURI', 'F-HURI', 'FHURI'],
      ['TUX12', '', 'TUX12'],
    ].filter((x) => vol(x[0], x[1]) !== x[2]),
    col = ['TKJ', 'LVL', 'LAV'].filter((k) => AL[k]);
  console.log(Object.keys(A).length + ' compagnies vérifiées');
  if (mal.length || deux.length || cas.length || col.length) {
    console.log('ECHEC', mal.slice(0, 20), deux, cas, col);
    process.exit(1);
  }
  console.log(L.length + ' nom(s) différent(s) ' + L.join(' '));
  process.exit(L.length ? 1 : 0);
}
L.forEach((k) => (A[k] = D[k][0]));
const s = fs.readFileSync(R + 'app/airlines.js', 'utf8'),
  i = s.indexOf('{'),
  j = s.lastIndexOf('}') + 1;
fs.writeFileSync(R + 'app/airlines.js', s.slice(0, i) + JSON.stringify(A) + s.slice(j));
console.log(L.length + ' nom(s) alignés');
