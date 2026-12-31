// Check of the live catalogue: node test/catalogue.js [folder] [--sha]   --sha computes the files section again
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  crypto = require('crypto');
global.window = global;
global.N = { getModels: () => '' };
global.localStorage = { getItem: () => null, setItem() {} };
global.document = { getElementById: () => null };
const app = path.join(__dirname, '../app'),
  D = path.resolve(process.argv.slice(2).find((a) => !a.startsWith('-')) || path.join(__dirname, '../published')),
  F = D + '/catalogue.json';
const C = JSON.parse(fs.readFileSync(F, 'utf8'));
const walk = (d) =>
    fs
      .readdirSync(d, { withFileTypes: true })
      .flatMap((e) => (e.isDirectory() ? walk(d + '/' + e.name) : [path.relative(D, d + '/' + e.name)])),
  disk = ['x3d', 'space', 'thumbnails', 'airliners']
    .filter((d) => fs.existsSync(D + '/' + d))
    .flatMap((d) => walk(D + '/' + d))
    .filter((f) => /\.(glb|webp)$/.test(f))
    .sort(),
  sha = (f) =>
    crypto
      .createHash('sha256')
      .update(fs.readFileSync(D + '/' + f))
      .digest('hex');
if (process.argv.includes('--sha')) {
  C.files = {};
  disk.forEach((f) => (C.files[f] = { sha: sha(f), n: fs.statSync(D + '/' + f).size }));
  C.date = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(F, JSON.stringify(C, null, 1) + '\n');
  console.log(disk.length, 'files recorded');
}
for (const f of ['language', 'types', 'airlines', 'glossary', 'media', 'collection', 'livery', 'data', 'models'])
  vm.runInThisContext(fs.readFileSync(app + '/' + f + '.js', 'utf8'));
const X = new Set(
    Object.keys(MODELS)
      .map((t) => MODELS[t].x)
      .filter(Boolean),
  ),
  M = new Set(
    Object.keys(MODELS)
      .map((t) => MODELS[t].m)
      .filter(Boolean),
  );
vm.runInThisContext(fs.readFileSync(app + '/live.js', 'utf8'));
const SO = /^(RS41|MM10|MM20|GDFM|IMET|SOND|HAMB)$/;
/* weather balloons: variable size, no range */ let bad = 0;
const ok = (n, l) => {
  console.log(l.length ? 'FAILED' : 'ok', n, l.slice(0, 8).join(' | '));
  bad += l.length;
};
const T = C.types || {},
  has = (f) => !!C.files[f],
  inApp = (f) => fs.existsSync(app + '/' + f);
ok(
  'allowed paths',
  Object.keys(C.files).filter(
    (f) =>
      !/^(x3d|space|thumbnails|airliners\/[a-z0-9]{3,5}(\/tex|\/liv)?)\/[A-Za-z0-9_.-]{1,60}\.(glb|webp)$/.test(f) ||
      f.includes('..'),
  ),
);
ok('files present and intact', [
  ...Object.keys(C.files).filter((f) => !disk.includes(f) || sha(f) !== C.files[f].sha),
  ...disk.filter((f) => !has(f)).map((f) => 'forgotten: ' + f),
]);
ok(
  'size per file < 15 MB',
  Object.keys(C.files).filter((f) => C.files[f].n > 15e6),
);
ok('applied by the app', Live.apply(JSON.stringify(C)) ? [] : ['refused']);
ok(
  'types known to the glossary',
  Object.keys(T).filter((t) => !GLO[t]),
);
ok(
  'model available',
  Object.keys(T).filter((t) =>
    T[t].x
      ? !has('x3d/' + T[t].x + '.glb') && !X.has(T[t].x)
      : !has('airliners/' + T[t].m + '/model.glb') && !M.has(T[t].m),
  ),
);
ok(
  'real dimensions',
  Object.keys(T).filter((t) => !SO.test(t) && !T[t].near && !(T[t].real && T[t].real[0] > 3 && T[t].real[1] > 2)),
);
ok(
  'characteristics',
  Object.keys(T).filter(
    (t) =>
      !SO.test(t) &&
      !SPEC[t] &&
      !/^(CRUZ|BW60|CP10|M700|SVNH|C42|NG5|BR23|SHRK|PAY1|FA6X|GLID|ULAC)$/.test(
        t,
      ) /* incomplete sources: nothing invented */,
  ),
);
{
  const AN = new Set(JSON.parse(fs.readFileSync(__dirname + '/legacy.json', 'utf8'))),
    RF = JSON.parse(fs.readFileSync(__dirname + '/../sources.json', 'utf8')).references || {};
  ok(
    'new model compared with a photo of this model',
    Object.keys(T).filter((t) => !AN.has(t) && !(RF[t] && RF[t].photo && String(RF[t].checked || '').length > 40)),
  );
}
ok(
  'thumbnails of the types',
  Object.keys(T).filter(
    (t) => T[t].x && !T[t].near && !has('thumbnails/' + t + '.webp') && !inApp('thumbnails/' + t + '.webp'),
  ),
);
const pairs = Object.keys(C.fleet || {}).flatMap((a) => C.fleet[a].map((t) => [a, t]));
ok('liveries that can be displayed', pairs.filter(([a, t]) => !model3d(t, a + '1') || !CIE[a]).map(String));
ok(
  'thumbnails of the liveries',
  pairs
    .filter(([a, t]) => !has('thumbnails/' + a + '-' + t + '.webp') && !inApp('thumbnails/' + a + '-' + t + '.webp'))
    .map(String),
);
ok(
  'every livery has its thumbnail',
  Object.keys(MODELS)
    .filter((t) => !MODELS[t].x && t !== 'A318')
    .flatMap((t) =>
      Object.keys(LIV[MODELS[t].m] || {})
        .filter(
          (a) =>
            a !== 'BLC' && !has('thumbnails/' + a + '-' + t + '.webp') && !inApp('thumbnails/' + a + '-' + t + '.webp'),
        )
        .map((a) => a + '-' + t),
    ),
);
ok(
  'livery added = aircraft listed',
  Object.keys(C.liveries || {}).flatMap((m) =>
    Object.keys(C.liveries[m])
      .filter((a) => !pairs.some((p) => p[0] === a))
      .map((a) => a + ' ' + m),
  ),
);
ok(
  'complete space objects',
  (C.space || [])
    .filter(
      (e) =>
        !(
          e.re &&
          /^[a-z0-9]+$/.test(e.k || '') &&
          e.n &&
          e.s &&
          e.w &&
          e.spec &&
          e.rot &&
          has('x3d/' + e.k + '.glb') &&
          has('space/' + e.k + '-sun.webp') &&
          has('space/' + e.k + '-shade.webp')
        ),
    )
    .map((e) => e.n),
);
const ST = C.styles || {};
ok(
  'complete paints',
  Object.keys(ST)
    .flatMap((t) => [
      ...ST[t]
        .filter(
          (s) =>
            !(
              /^[a-z0-9]{2,16}$/.test(s.k || '') &&
              s.n &&
              s.fr &&
              has('x3d/' + t + '_' + s.k + '.webp') &&
              has('thumbnails/' + t + '_' + s.k + '.webp') &&
              C.files['x3d/' + t + '_' + s.k + '.webp'].n < 6e4 &&
              (!s.c || new RegExp(s.c))
            ),
        )
        .map((s) => t + '_' + s.k),
      ...(!MODELS[t] /* model removed: dressings kept for its new version */ ||
      (MODELS[t].x && ST[t].filter((s) => s.d).length < 2 && new Set(ST[t].map((s) => s.k)).size === ST[t].length)
        ? []
        : [t]),
    ])
    .concat(
      Object.keys(C.files).filter(
        (f) =>
          /^x3d\/.*\.webp$/.test(f) &&
          !/^x3d\/island_/.test(f) /* scenery of the Island, not a paint */ &&
          !Object.keys(ST).some((t) => ST[t].some((s) => f === 'x3d/' + t + '_' + s.k + '.webp')),
      ),
    ),
);
ok(
  'credits and licences',
  [...new Set([...Object.keys(C.files).filter((f) => /^x3d\/|model\.glb$|\/liv\//.test(f))])].filter(
    (f) =>
      !(C.credits || []).some(
        (c) =>
          (c.files || []).includes(f) &&
          c.author &&
          /GPL|CC0|CC BY( |$|-SA)|public domain|NASA/i.test(c.license || '') &&
          !/NC|ND/.test(c.license) &&
          c.url,
      ),
  ),
);
process.exit(bad ? 1 : 0);
