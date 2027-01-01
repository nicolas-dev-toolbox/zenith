// The code is written in English; this tool makes the other languages.
//   node tools/languages.js <folder>           writes <folder>/<code>/ (scripts, index.html and native.json) for each languages/<code>.json
//   node tools/languages.js --missing [code]   texts of the code without a translation (must be empty before delivering)
//
// In the code, "text¦context" tells apart two uses of the same English text ("Back¦go back", "Back¦other side"). The context is never displayed.
// languages/<code>.json has three parts:
//   texts      English text of the code -> translation. "file.js¦text" wins over "text".
//   catalogue  English text of the online catalogue -> translation; in French, the catalogue carries it ("fr")
//   patterns   [regular expression, replacement] for the same texts
// languages/ignore.txt lists the texts that look like sentences but are not displayed.
const fs = require('fs'),
  path = require('path'),
  ROOT = path.join(__dirname, '..'),
  LANGUAGES = path.join(ROOT, 'languages'),
  acorn = require(path.join(ROOT, '.cache/esbuild/node_modules/acorn')),
  { BUNDLES, MODULES, bundled } = require('./bundle');

const SOURCE = 'en',
  CODES = [SOURCE + '.json', ...fs.readdirSync(LANGUAGES)]
    .filter((f) => /^[a-z]{2}\.json$/.test(f))
    .map((f) => f.slice(0, 2));
/* Scripts without a text of their own; glossary.js and language.js are handled apart. */
const SKIP =
  /^(three|gltf|satellite|noble|qrcode|bgu|airlines|glossary|scenery|changelog|language|media|photos|old-names)/;

const readApp = (file) => (BUNDLES[file] ? bundled(file) : fs.readFileSync(path.join(ROOT, 'app', file), 'utf8'));
const translatedFiles = () => [
  ...fs.readdirSync(path.join(ROOT, 'app')).filter((f) => /\.(js|html)$/.test(f) && !SKIP.test(f)),
  ...Object.keys(BUNDLES),
];
/* Same key whatever the apostrophe or the space. */
const normal = (s) => s.replace(/[\u2019]/g, "'").replace(/\u00a0/g, ' ');
const withoutContext = (s) => s.replace(/¦[^¦]*$/, '');

function countryNames(code) {
  const from = new Intl.DisplayNames([SOURCE], { type: 'region' }),
    to = new Intl.DisplayNames([code], { type: 'region' }),
    letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
    names = {};
  for (const a of letters)
    for (const b of letters) {
      let name;
      try {
        name = from.of(a + b);
      } catch (e) {
        continue;
      }
      if (name && name !== a + b) names[name] = to.of(a + b);
    }
  return names;
}

function dictionary(code) {
  const file = code === SOURCE ? {} : JSON.parse(fs.readFileSync(path.join(LANGUAGES, code + '.json'), 'utf8')),
    texts = new Map(Object.entries(file.texts || {}).map(([k, v]) => [normal(k), v]));
  return { code, texts, catalogue: file.catalogue || {}, patterns: file.patterns || [] };
}

/* Applies f to the visible parts of a piece of code: outside tags, plus the attributes read aloud. */
function visible(s, f) {
  const attributes = (t) =>
    t.replace(/((?:aria-label|placeholder|title|alt)=")([^"<]*)/g, (x, before, value) => before + f(value));
  if (!/[<>]|=("|$)/.test(s)) return f(s);
  const head = /^[^<>]*>/.exec(s);
  let done = '',
    rest = s;
  if (head && !/^[^<]*</.test(head[0])) {
    done = attributes(head[0]);
    rest = s.slice(head[0].length);
  } else if (!/[<>]/.test(s)) return attributes(s);
  return done + rest.replace(/<[^>]*(>|$)|[^<]+/g, (x) => (x[0] === '<' ? attributes(x) : f(x)));
}

/* Translator of one file. The source language only loses its contexts. */
function translator(dict, file, onMissing) {
  return (s) => {
    if (dict.code === SOURCE) return withoutContext(s);
    const key = normal(s),
      found = dict.texts.get(file + '¦' + key) ?? dict.texts.get(key);
    if (found != null) return found;
    if (onMissing) onMissing(s);
    return withoutContext(s);
  };
}

const quoted = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";

function translateScript(source, file, dict, onMissing) {
  const tr = translator(dict, file, onMissing);
  let out = '',
    at = 0;
  for (const token of acorn.tokenizer(source, {
    ecmaVersion: 2022,
    sourceType: /plane/.test(file) || MODULES.includes(file) ? 'module' : 'script',
  })) {
    let next = null;
    if (token.type.label === 'string') {
      const value = token.value;
      let text;
      /* data.js: "AFR|Air France|France|airfrance.fr;…", only the country is translated */
      if (/^[A-Z0-9]{3}\|/.test(value))
        text = value
          .split(';')
          .map((row) => {
            const cell = row.split('|');
            if (cell.length > 3) cell[2] = tr(cell[2]);
            return cell.join('|');
          })
          .join(';');
      /* In the Island a single small word is a name used by the code ("up", "in"), unless it is written with a context. */
      else if (file === 'island.js' && /^[a-z]+$/.test(value)) text = value;
      else text = visible(value, tr);
      if (text !== value) next = quoted(text);
    } else if (token.type.label === 'regexp') {
      const key = '/' + token.value.pattern + '/',
        text = tr(key);
      if (text !== key) next = text + token.value.flags;
    }
    /* The bundler joins a text and the template next to it. */
    if (token.type.label === 'template' && BUNDLES[file] && token.value) {
      const text = visible(token.value, tr);
      if (text !== token.value) next = text.replace(/[\\`]|\$\{/g, '\\$&');
    }
    if (next != null) {
      out += source.slice(at, token.start) + next;
      at = token.end;
    }
  }
  return out + source.slice(at);
}

const translateHtml = (source, file, dict, onMissing) =>
  source
    .replace('<html lang="' + SOURCE + '">', '<html lang="' + dict.code + '">')
    .replace(/(<script[\s\S]*?<\/script\s*>|<svg[\s\S]*?<\/svg\s*>)|<[^>]*>|[^<]+/g, (x, code) =>
      code ? x : visible(x, translator(dict, file, onMissing)),
    );

/* glossary.js: only the names of the families are texts, "CODE||name". */
function translateGlossary(source, dict) {
  const tr = translator(dict, 'glossary.js', (name) => {
    throw new Error('glossary.js, no translation: ' + name);
  });
  return source.replace(/^(\w+\|\|)([^|]+)/gm, (x, code, name) => code + tr(name));
}

/* language.js carries the translations of what comes from the online catalogue. */
function translateLanguage(source, dict) {
  const texts = {};
  if (dict.code !== SOURCE) {
    const all = { ...countryNames(dict.code), ...dict.catalogue };
    for (const k in all) texts[k.replace(/'/g, '\u2019')] = texts[k] = all[k];
  }
  const head = /var LG = 'en',\s*DICO = \{\},\s*REGL = \[\];/;
  if (!head.test(source)) throw new Error('language.js: declaration of LG, DICO and REGL not found');
  return source.replace(
    head,
    () => `var LG='${dict.code}',DICO=${JSON.stringify(texts)},REGL=${JSON.stringify(dict.patterns)};`,
  );
}

function translateFile(file, dict, onMissing) {
  const source = readApp(file);
  if (file === 'language.js') return translateLanguage(source, dict);
  if (file === 'glossary.js') return translateGlossary(source, dict);
  return (file.endsWith('html') ? translateHtml : translateScript)(source, file, dict, onMissing);
}

/* Texts of the native code: Lang.t("…"), Lang.f("…"), say("…"). */
function nativeTexts() {
  const found = new Map();
  for (const folder of [path.join(ROOT, 'src/app/zenith'), path.join(ROOT, '../ios/src')])
    for (const file of fs.readdirSync(folder))
      for (const m of fs
        .readFileSync(path.join(folder, file), 'utf8')
        .matchAll(/(?:Lang\.[tf]|say|saysAloud)\(\s*(?:[^()"]*\? *)?"((?:[^"\\]|\\.)*)"(?: *: *"((?:[^"\\]|\\.)*)")?/g))
        for (const text of [m[1], m[2]])
          if (text) found.set(JSON.parse('"' + text.replace(/\\u\{(\w+)\}/g, '\\u$1') + '"'), file);
  return found;
}

function nativeDictionary(dict) {
  const out = {};
  for (const k in dict.catalogue) out[normal(k)] = dict.catalogue[k];
  for (const [k, v] of dict.texts) if (!/\.(js|html)¦|^\//.test(k)) out[k] = v;
  return out;
}

const ignored = new Set(
  fs.readFileSync(path.join(LANGUAGES, 'ignore.txt'), 'utf8').split('\n').filter(Boolean).map(normal),
);
/* Does this string look like a text for the user? */
function looksLikeText(s) {
  const t = s.trim();
  if (/^\/.+\/$/.test(t)) return false; /* a regular expression */
  if (!/[A-Za-zÀ-ÿœŒ]{2}/.test(t) || /url\(|^,?\.[a-z]+( |$)/.test(t)) return false;
  if (ignored.has(normal(t)) || ignored.has(normal(s))) return false;
  /* Code of the graphics chip, and a font setting. */
  if (
    /\b(varying|uniform|vec[234]|outgoingLight|gl_\w+|discard|float)\b|#(ifdef|include)|px Gabarito|^linear-gradient/.test(
      t,
    )
  )
    return false;
  if (/^[a-z0-9_$.#:-]+$/.test(t)) return false;
  if (/^[\w-]+([ .#>[\]=:*()"'-]+[\w-]*)*$/.test(t) && /[=>#[\]{}"]|^\.|\bpx\b|\d(px|deg|em)/.test(t)) return false;
  return (
    /[À-ÿœ’«¦]/.test(t) ||
    /[a-z]{2,} [a-z]{2,}/i.test(t) ||
    /^[A-ZÀ-Ý][a-zà-ÿ]+/.test(t) ||
    (/^[ ,.:]/.test(s) && /[a-z]{2}/.test(t)) ||
    /[a-z]{2,}[ ,:]$/.test(s)
  );
}

function missing(code) {
  const dict = dictionary(code),
    out = [],
    seen = new Set(),
    add = (file, s) => {
      const key = normal(s.trim());
      if (seen.has(key)) return;
      seen.add(key);
      out.push([file, s]);
    };
  for (const file of translatedFiles()) translateFile(file, dict, (s) => looksLikeText(s) && add(file, s));
  for (const [text, file] of nativeTexts()) if (!dict.texts.has(normal(text))) add(file, text);
  return out;
}

function build(folder) {
  for (const code of CODES) {
    const dict = dictionary(code),
      to = code === SOURCE ? folder : path.join(folder, code);
    fs.mkdirSync(to, { recursive: true });
    for (const file of [...translatedFiles(), 'language.js', 'glossary.js'])
      fs.writeFileSync(path.join(to, file), translateFile(file, dict));
    fs.writeFileSync(path.join(to, 'native.json'), JSON.stringify(nativeDictionary(dict)));
  }
  console.log('languages: ' + CODES.join(', '));
}

module.exports = { CODES, SOURCE, looksLikeText, normal };
if (require.main === module) {
  const [first, second] = process.argv.slice(2);
  if (first === '--missing') {
    const all = (second ? [second] : CODES.filter((c) => c !== SOURCE)).flatMap((code) =>
      missing(code).map(([file, text]) => [code, file, text]),
    );
    all.forEach(([code, file, text]) => console.log(code + ' ' + file + '\t' + JSON.stringify(text)));
    console.error(all.length + ' text(s) without a translation');
    process.exit(all.length ? 1 : 0);
  }
  if (!first || !fs.existsSync(first)) {
    console.error('usage: node tools/languages.js <existing folder> | --missing [code]');
    process.exit(2);
  }
  build(first);
}
