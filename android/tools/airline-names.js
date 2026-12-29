// node tools/airline-names.js: one airline, one name. Names chosen by hand (data.js, catalogue.json) replace those of the general list (airlines.js), also read by the notifications.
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
    ['rarity', 'models', 'hangar']
      .slice(0, 2)
      .map((f) => fs.readFileSync(R + 'app/' + f + '.js', 'utf8'))
      .join('\n'),
    w,
  );
  const RA = vm.runInContext('RARE.a', w),
    AL = vm.runInContext('ALIAS', w),
    cn = vm.runInContext('airlineName', w),
    v = /function realFlight\(c, r\) \{([\s\S]*?)\n  \}/.exec(fs.readFileSync(R + 'app/app.js', 'utf8'))[1],
    flight = new Function('c', 'r', v);
  const wrongOnes = Object.keys(A).filter(
      (k) =>
        !/^[A-Z]{3}$/.test(k) ||
        !A[k].trim() ||
        /&\w+;/.test(A[k]) ||
        !RA[k] ||
        cn(k + '12') !== (D[k] ? D[k][0] : A[k]),
    ),
    duplicate = {};
  Object.keys(D).forEach((k) => (duplicate[D[k][0]] = duplicate[D[k][0]] || []).push(k));
  const both = Object.values(duplicate).filter((x) => x.length > 1);
  const testCase = [
      ['OMM218', 'OM-M218', 'OM-M218'],
      ['SPS123', 'SP-S123', 'SP-S123'],
      ['TAR218', 'TS-IMU', 'TAR218'],
      ['FHURI', 'F-HURI', 'FHURI'],
      ['TUX12', '', 'TUX12'],
    ].filter((x) => flight(x[0], x[1]) !== x[2]),
    col = ['TKJ', 'LVL', 'LAV'].filter((k) => AL[k]);
  console.log(Object.keys(A).length + ' compagnies vérifiées');
  if (wrongOnes.length || both.length || testCase.length || col.length) {
    console.log('ECHEC', wrongOnes.slice(0, 20), both, testCase, col);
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
