// The published files, their catalogue and the three programs that read them (page, Java, Swift) agree on the same names.  node test/paths.js [folder of the built interface]
const fs = require('fs'),
  path = require('path');

const ROOT = path.join(__dirname, '..'),
  BUILT = process.argv[2] || process.env.APPLI || path.join(ROOT, 'build/assets'),
  read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8'),
  files = Object.keys(JSON.parse(read('published/catalogue.json')).files);

let bad = 0;
const ok = (name, faults) => {
  console.log(faults.length ? 'FAILED' : 'ok', name, faults.slice(0, 5).join(' | '));
  bad += faults.length;
};

/* The rule each native shell applies before writing a downloaded file. */
for (const [file, start] of [
  ['src/app/zenith/LiveModels.java', 'p.matches("'],
  ['../ios/src/Models.swift', 'paste("(x3d'],
]) {
  const code = read(file),
    at = code.indexOf('(x3d', code.indexOf(start)),
    rule = new RegExp('^' + code.slice(at, code.indexOf('"', at)).replace(/\\\\/g, '\\') + '$');
  ok(
    path.basename(file) + ' accepts every published file',
    files.filter((f) => !rule.test(f)),
  );
}

/* Folders the page asks for: each exists in the app, and the shells serve the airliners from the same one. */
const folder = /BASE = '(\w+)\/'/.exec(read('app/plane.js'))[1];
ok(
  'airliners: same folder in the page, in the app and in both shells',
  [
    ['repository', fs.existsSync(path.join(ROOT, '..', folder))],
    ['MainActivity.java', read('src/app/zenith/MainActivity.java').includes(`p.startsWith("/${folder}/")`)],
    ['Api.java', read('src/app/zenith/Api.java').includes(`"${folder}"`)],
    ['Screen.swift', read('../ios/src/Screen.swift').includes(`q.hasPrefix("${folder}/")`)],
    ['catalogue', files.some((f) => f.startsWith(folder + '/'))],
  ]
    .filter(([, right]) => !right)
    .map(([name]) => name),
);
ok(
  'pictures shipped, for a first opening without network',
  ['space', 'thumbnails'].filter((f) => !fs.existsSync(path.join(BUILT, f))),
);
ok(
  'models downloaded when shown, never shipped',
  ['x3d', folder].filter((f) => fs.existsSync(path.join(BUILT, f))),
);
process.exit(bad ? 1 : 0);
