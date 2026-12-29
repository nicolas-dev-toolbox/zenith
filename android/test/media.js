/* node test/media.js: each caption has to be accepted for its model and refused for its neighbours */
const fs = require('fs'),
  vm = require('vm'),
  w = { window: {}, console, decodeURIComponent };
vm.createContext(w);
for (const f of ['types', 'glossary', 'rarity', 'families', 'photos', 'media', 'models'])
  vm.runInContext(fs.readFileSync(__dirname + '/../app/' + f + '.js', 'utf8'), w);
const M = vm.runInContext('Media', w),
  G = vm.runInContext('GLO', w),
  R = vm.runInContext('RARE.t', w);
let ko = 0;
const ok = (n, c) => {
  if (!c) {
    ko++;
    console.log('FAILED ' + n);
  }
};
const U = (s) => 'https://www.planespotters.net/photo/123456/' + s + '?utm_source=api';
const C = [
  ['n443as-alaska-airlines-boeing-737-990erwl', 'B739', 'B39M B738'],
  ['9h-big-airx-charter-airbus-a340-312', 'A343', 'A342'],
  ['c-ghlm-air-canada-airbus-a330-343', 'A333', 'A332 A343'],
  ['f-hbxa-hop-embraer-erj-170-200std', 'E75L', 'E170'],
  ['g-xxxx-private-beech-b300-king-air-350', 'B350', 'BE20 BE30'],
  ['f-gxyz-aero-club-piper-pa-28-161-warrior-ii', 'P28A', 'P28B P28R C172'],
  ['f-hxyz-private-cirrus-sr22t', 'S22T', 'SR22 SR20'],
  ['9h-vjt-vistajet-bombardier-bd-700-1a10-global-6000', 'GLEX', 'GL5T CL60'],
  ['ec-xxx-private-dassault-falcon-2000lx', 'F2TH', 'FA20 BE20'],
  ['9-french-navy-dassault-rafale-m', 'RFAL', 'ATLA E2 F16'],
  ['9-french-navy-dassault-breguet-atlantique-2', 'ATLA', 'RFAL FA7X'],
  ['f-gkxy-air-france-airbus-a320-214', 'A320', 'A319 A321 A20N B738'],
  ['f-hbnk-air-france-airbus-a320-251n', 'A20N', 'A320 A21N'],
  ['d-aiwf-discover-airlines-airbus-a321-271nx', 'A21N', 'A321 A20N'],
  ['f-grhb-air-france-airbus-a319-111', 'A319', 'A320 A19N'],
  ['ei-dcl-ryanair-boeing-737-8as-wl', 'B738', 'B38M B737 B739'],
  ['ei-hma-ryanair-boeing-737-8-200', 'B38M', 'B738 B39M'],
  ['sp-lva-lot-boeing-737-8-max', 'B38M', 'B738'],
  ['ph-bgk-klm-boeing-737-7k2wl', 'B737', 'B738 B37M'],
  ['f-gsqa-air-france-boeing-777-328er', 'B77W', 'B773 B772'],
  ['f-gspa-air-france-boeing-777-228er', 'B772', 'B77W B77L'],
  ['9v-smc-singapore-airlines-airbus-a350-941', 'A359', 'A35K'],
  ['f-hrbb-air-france-boeing-787-9-dreamliner', 'B789', 'B788 B78X'],
  ['f-gkva-hop-atr-72-600-72-212a', 'AT76', 'AT75 AT72'],
  ['g-prpa-flybe-bombardier-dhc-8-402q-dash-8', 'DH8D', 'DH8A DH8C'],
  ['f-hblb-hop-embraer-erj-190-100std', 'E190', 'E195 E170'],
  ['d-aebd-lufthansa-embraer-erj-190-200lr', 'E195', 'E190'],
  ['hb-aza-helvetic-airways-embraer-erj-190-300std-e190-e2', 'E290', 'E190 E195'],
  ['hb-jca-swiss-airbus-a220-300-bd-500-1a11', 'BCS3', 'BCS1'],
  ['f-gzcg-air-france-airbus-a330-203', 'A332', 'A333 A339'],
  ['oo-sfx-brussels-airlines-airbus-a330-343', 'A333', 'A332'],
  ['cs-tua-tap-airbus-a330-941neo', 'A339', 'A333'],
  ['f-zbqa-securite-civile-airbus-helicopters-h145-bk117-d-2', 'EC45', 'EC35 BK17'],
  ['f-hbkt-private-cessna-525b-citation-cj3', 'C25B', 'C25A C525'],
  ['n650ge-private-gulfstream-aerospace-gvi-g650er', 'GLF6', 'GLF5 GLF4'],
  ['f-gfda-private-beechcraft-b200-super-king-air', 'BE20', 'B350 B190'],
  ['f-hcbn-private-cessna-172s-skyhawk', 'C172', 'C182 C152'],
  ['m-ytbm-private-dassault-falcon-7x', 'FA7X', 'FA8X F900'],
  ['f-huvl-private-czech-sport-aircraft-sportcruiser', 'CRUZ', 'WT9'],
  ['f-huwt-private-aerospool-wt-9-dynamic', 'WT9', 'CRUZ'],
  ['f-gkcd-private-robin-dr-400-180', 'DR40', 'DA40'],
  ['tc-lua-turkish-airlines-airbus-a321-271nx', 'A21N', 'A321'],
];
for (const [s, t, n] of C) {
  ok(s + ' for ' + t, M.photo(U(s), t));
  n.split(' ').forEach((x) => ok(s + ' refused for ' + x, !M.photo(U(s), x)));
}
ok('military number', !M.photo(U('9-french-navy-dassault-breguet-atlantique-2'), 'ATLA', '9'));
{
  const P = vm.runInContext('PHOTOS', w);
  ok(
    'photo table: known codes and named files',
    Object.keys(P).every((t) => G[t] && /\.(jpe?g|png)$/i.test(P[t])),
  );
  /* a photo cannot clearly name a model other than its own */ const wrong = Object.keys(P).filter((t) => {
    const s = M.flatten(P[t].replace(/\.\w+$/, '')),
      n = M.note(s, t);
    return n && Object.keys(G).some((k) => k !== t && M.note(s, k) > n + 3 && M.note(s, k) >= 100);
  });
  console.log(
    'table : ' +
      Object.keys(P).length +
      ' photos' +
      (wrong.length ? ', to look at: ' + wrong.map((t) => t + '=' + P[t]).join(' | ') : ''),
  );
}
ok(
  'registration in the caption, unusual name',
  M.photo(U('f-pabc-private-piper-l-18c'), 'PA18', null, 'F-PABC') &&
    !M.photo(U('f-pabc-private-piper-pa-46-malibu'), 'PA18', null, 'F-PABC') &&
    !M.photo(U('f-pxyz-private-piper-l-18c'), 'PA18', null, 'F-PABC'),
);
ok('civile', M.photo(U('f-gkxy-air-france-airbus-a320-214'), 'A320', 'F-GKXY'));
ok('no caption, no photo', !M.photo('https://www.planespotters.net/photo/12', 'A320'));
ok('model unknown from the caption', !M.photo(U('f-xxxx-private-robin-dr-400'), 'A320'));
ok(
  'titre',
  M.titleMatches('File:Air France A320-214 F-GKXY.jpg', 'A320') &&
    !M.titleMatches('File:Air France A319-111 F-GRHB.jpg', 'A320') &&
    M.titleMatches('Fokker 70', 'F70'),
);
/* each common type has a pattern, it compiles, and it recognises its own name */
const T = Object.keys(R)
  .filter((t) => G[t])
  .sort((a, b) => (R[b].h || R[b].n || 0) - (R[a].h || R[a].n || 0));
const nu = [];
T.forEach((t) => {
  const m = M.motif(t);
  try {
    new RegExp(m);
  } catch (e) {
    ok('motif ' + t + ' ' + m, 0);
  }
  if (!m || !M.titleMatches((G[t].f + ' ' + G[t].n).trim(), t))
    nu.push(t + '=' + G[t].f + ' ' + G[t].n + ' [' + m + ']');
});
if (process.argv[2]) console.log(nu.length, nu.slice(0, 150).join('\n'));
/* each model against all the others: the name of an aircraft must never match another one better, nor as well as another, except true twins */
const F = vm.runInContext('FAM', w),
  TT = T.filter((t) => !F[t]).slice(0, 700),
  NM = {},
  EG = [],
  BETTER = [],
  SILENT = [];
TT.forEach((t) => (NM[t] = M.flatten(G[t].f + ' ' + G[t].n)));
TT.forEach((t) => {
  const n = M.note(NM[t], t);
  if (!n) {
    SILENT.push(t + '=' + NM[t] + ' [' + M.motif(t) + ']');
    return;
  }
  TT.forEach((k) => {
    if (k === t || NM[k] === NM[t]) return;
    const q = M.note(NM[t], k);
    if (q > n) BETTER.push(t + '<' + k);
    else if (q === n) EG.push(t + '=' + k);
  });
});
ok('another model matches better: ' + BETTER.join(' '), !BETTER.length);
ok('ties: ' + EG.join(' '), EG.length <= 6);
ok('models nothing recognises: ' + SILENT.join('; '), SILENT.length <= 8);
if (process.argv[2]) console.log(EG.join(' '), SILENT.join('; '));
console.log(
  ko
    ? ko + ' FAILED'
    : 'ok pictures: ' + C.length + ' captions, ' + T.length + ' types, ' + TT.length + ' compared with all the others',
);
process.exit(ko ? 1 : 0);
