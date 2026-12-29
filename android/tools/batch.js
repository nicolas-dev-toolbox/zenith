// Checks of a batch, even when the app expects the language (LG variable): node tools/batch.js models|gaps <atlaspop models> --lot [--images=/tmp] [--neufs]
// --neufs: only the types added since the last commit (a few seconds instead of several minutes)
// Runs test/<name>.js as it is, only giving LG to the check page.
const fs = require('fs'),
  path = require('path'),
  Module = require('module'),
  [n] = process.argv.splice(2, 1),
  f = path.join(__dirname, '../test/' + n + '.js'),
  m = new Module(f, module);
m.filename = f;
m.paths = Module._nodeModulePaths(path.dirname(f));
const N = process.argv.includes('--neufs')
  ? Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '../../catalogue.json'))).types).filter(
      (
        (a) => (t) =>
          !a[t]
      )(
        JSON.parse(
          require('child_process').execSync('git show HEAD:catalogue.json', {
            cwd: path.join(__dirname, '../..'),
            maxBuffer: 1 << 28,
          }),
        ).types,
      ),
    )
  : null;
m._compile(
  fs
    .readFileSync(f, 'utf8')
    .replace(/<script>window\.N=/g, '<script>window.LG="fr";window.N=')
    .replace(
      '!LOT||(a?(CAT.fleet[a]||[]).includes(t):!!CAT.types[t])',
      N ? JSON.stringify(N) + '.includes(t)&&!a' : '$&',
    ),
  f,
);
