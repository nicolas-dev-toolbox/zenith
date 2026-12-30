// node tools/missing.js [number]: types without a 3D model, from the most flown to the rarest in the world, with what sources.json already says about them
const fs = require('fs'),
  vm = require('vm'),
  path = require('path'),
  D = path.join(__dirname, '..'),
  parse = (f) => fs.readFileSync(path.join(D, f), 'utf8'),
  x = { window: {}, Date, console };
vm.createContext(x);
vm.runInContext(
  parse('app/glossary.js') +
    '\n' +
    parse('app/rarity.js') +
    '\n' +
    parse('app/models.js') +
    ';this.G=typeof GLO!=="undefined"?GLO:{};this.R=RARE;this.M=MODELS',
  x,
);
const C = JSON.parse(parse('published/catalogue.json')),
  S = JSON.parse(parse('sources.json')),
  V = {};
Object.entries(S.repositories).forEach(([d, o]) =>
  String(o.key || '')
    .split(/[ ,]+/)
    .forEach((k) => (V[k] = V[k] || []).push(d + ' (' + o.state + (o.reason ? ', ' + o.reason : '') + ')')),
);
const T = Object.keys(x.R.t)
  .filter((t) => !x.M[t] && (!C.types[t] || C.types[t].near))
  .sort((a, b) => (x.R.t[b].h || x.R.t[b].n || 0) - (x.R.t[a].h || x.R.t[a].n || 0));
console.log(T.length + ' types without a model');
T.slice(0, +process.argv[2] || 40).forEach((t) => console.log(t, JSON.stringify(x.R.t[t]), (V[t] || []).join('; ')));
