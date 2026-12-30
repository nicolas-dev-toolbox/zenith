// A page where the real 3D rendering of the app (plane.js) runs, for the tools and checks that look at models.
const fs = require('fs'),
  http = require('http'),
  path = require('path'),
  vm = require('vm'),
  { chromium } = require('playwright'),
  { bundled } = require('./bundle');

const APP = path.join(__dirname, '../app'),
  PUBLISHED = path.join(__dirname, '../published'),
  DATA = ['satellite.min', 'types', 'airlines', 'glossary', 'media', 'collection', 'data', 'models', 'live', 'sky'],
  TYPES = {
    '.js': 'text/javascript',
    '.glb': 'model/gltf-binary',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
  };

const readCatalogue = () => JSON.parse(fs.readFileSync(PUBLISHED + '/catalogue.json', 'utf8'));

function html(withData) {
  const data = withData
    ? '<script>window.N={getModels:()=>""};window.LG="en";' +
      DATA.map((f) => fs.readFileSync(`${APP}/${f}.js`, 'utf8')).join('\n') +
      '</script>'
    : '';
  return `<script type="importmap">{"imports":{"three":"./three.min.js"}}</script>${data}<script type="module" src="plane.js"></script>`;
}

/* data: also load the types, airlines and the online catalogue. atlaspop: folder of the airliner models.
   file(address): path of a file given by the caller, before the published ones and those of the app. */
async function openModelPage({ data = false, atlaspop, file = () => null, viewport } = {}) {
  const locate = (address) =>
    [
      file(address),
      path.join(PUBLISHED, address),
      atlaspop &&
        address.startsWith('/airliners/') &&
        path.join(atlaspop, path.posix.normalize(address.slice('/airliners/'.length))),
      path.join(APP, address),
    ].find((f) => f && fs.existsSync(f));
  const server = http
    .createServer((request, answer) => {
      const address = decodeURIComponent(request.url.split('?')[0]);
      if (address === '/') return answer.writeHead(200, { 'content-type': 'text/html' }).end(html(data));
      const found = locate(address);
      if (!found) return answer.writeHead(404).end();
      const type = TYPES[path.extname(found)] || 'application/octet-stream';
      answer.writeHead(200, { 'content-type': type }).end(fs.readFileSync(found));
    })
    .listen(0);
  const browser = await chromium.launch({
      args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
    }),
    page = await browser.newPage(viewport && { viewport });
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.goto('http://localhost:' + server.address().port + '/');
  await page.waitForFunction('window.Plane');
  if (data) await page.evaluate((c) => Live.apply(c), readCatalogue());
  const close = async () => {
    await browser.close();
    server.close();
  };
  return { page, close };
}

/* Types shipped with the app. */
const shippedTypes = () => vm.runInNewContext(/CANON = (\[[^\]]*\])/.exec(bundled('hangar.js'))[1]);

/* Types added since the last commit. */
function newTypes() {
  const before = JSON.parse(
    require('child_process').execSync('git show HEAD:catalogue.json', { cwd: PUBLISHED, maxBuffer: 1 << 28 }),
  ).types;
  return Object.keys(readCatalogue().types).filter((t) => !before[t]);
}

const writeImage = (to, dataUrl) => fs.writeFileSync(to, Buffer.from(dataUrl.split(',')[1], 'base64'));

module.exports = { APP, PUBLISHED, openModelPage, readCatalogue, shippedTypes, newTypes, writeImage };
