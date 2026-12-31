// The two big scripts of the interface are written as small modules, one per screen or subject, and gathered into one file each:
//   app/main/index.js -> app.js        app/hangar/index.js -> hangar.js        app/island/index.js -> island.js
// Used by languages.js, which translates the result. node tools/bundle.js app.js prints one of them.
const path = require('path'),
  ROOT = path.join(__dirname, '..'),
  esbuild = require(path.join(ROOT, '.cache/esbuild/node_modules/esbuild'));

const BUNDLES = { 'app.js': 'main', 'hangar.js': 'hangar', 'island.js': 'island' },
  /* The island is a module, read when its tab opens, and shares three.js with the 3D models. */
  MODULES = ['island.js'];
const done = {};

function bundled(file) {
  return (done[file] ??= esbuild.buildSync({
    entryPoints: [path.join(ROOT, 'app', BUNDLES[file], 'index.js')],
    bundle: true,
    write: false,
    format: MODULES.includes(file) ? 'esm' : 'iife',
    external: ['three', 'gltf'],
    treeShaking: false,
    charset: 'utf8',
    logLevel: 'error',
  }).outputFiles[0].text);
}

module.exports = { BUNDLES, MODULES, bundled };
if (require.main === module) process.stdout.write(bundled(process.argv[2]));
