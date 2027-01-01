// A word that the code compares, or uses as a key, must be the same in every language: once translated, a button no longer does anything.
//   node tools/code-words.js      reads build/assets, in English
const fs = require('fs'),
  path = require('path'),
  ROOT = path.join(__dirname, '..'),
  BUILT = path.join(ROOT, 'build/assets'),
  acorn = require(path.join(ROOT, '.cache/esbuild/node_modules/acorn'));

/* Names that are translated on both sides of the comparison. */
const BOTH_SIDES = ['Tiangong station', 'launch'],
  SKIP = /^(language|glossary|changelog|three|satellite|gltf|noble|qrcode|bgu)/;
const words = (file) => [
  ...acorn.tokenizer(fs.readFileSync(file, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }),
];
const isCompared = (L, i) =>
  ['===', '!=='].includes(L[i - 1]?.value) ||
  ['===', '!=='].includes(L[i + 1]?.value) ||
  L[i - 1]?.type.label === 'case' ||
  (L[i + 1]?.type.label === ':' && ['{', ','].includes(L[i - 1]?.type.label));

/* What tools/languages.js would translate. In the Island it leaves single small words alone. */
const translated = (texts, file, word) =>
  !(file === 'island.js' && /^[a-z]+$/.test(word)) && (texts[file + '¦' + word] ?? texts[word] ?? word) !== word;

let wrong = 0;
for (const file of fs.readdirSync(BUILT).filter((f) => f.endsWith('.js') && !SKIP.test(f))) {
  const L = words(path.join(BUILT, file)),
    used = new Set();
  L.forEach((t, i) => {
    if (t.type.label === 'string' && isCompared(L, i)) used.add(t.value);
    /* The names written inside the pages: data-o="up". */
    if (['template', 'string'].includes(t.type.label))
      for (const m of String(t.value).matchAll(/data-[a-z]+="([^"$]+)"/g)) used.add(m[1]);
  });
  for (const code of fs.readdirSync(path.join(ROOT, 'languages')).filter((f) => /^[a-z]{2}\.json$/.test(f))) {
    const { texts } = JSON.parse(fs.readFileSync(path.join(ROOT, 'languages', code), 'utf8'));
    for (const word of used)
      if (!BOTH_SIDES.includes(word) && translated(texts, file, word)) {
        wrong++;
        console.log(`FAILED ${file}: "${word}" is used by the code and ${code} translates it`);
      }
  }
}
console.log(wrong ? wrong + ' FAILED' : 'ok no word of the code is translated');
process.exit(wrong ? 1 : 0);
