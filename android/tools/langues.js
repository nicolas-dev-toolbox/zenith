// node tools/languages.js <folder>           makes <folder>/<code>/ (scripts and index.html translated) for each languages/<code>.json
// node tools/languages.js --manque [code]    source texts without a translation (must be empty before delivering)
// Dictionary: "text": "translation"; "file.js¦text" wins; "/pattern/" for a regular expression; "@pays" added on its own (Intl); "~" = rules [pattern, replacement].
const fs = require('fs'),
  path = require('path'),
  R = path.join(__dirname, '..'),
  ac = require(path.join(R, '.cache/esbuild/node_modules/acorn'));
const HORS = /^(three|gltf|satellite|noble|qrcode|bgu|airlines|glossaire|decor|changelog|langue|media|photos)/,
  L = fs
    .readdirSync(R + '/langues')
    .filter((f) => /^[a-z]{2}\.json$/.test(f))
    .map((f) => f.slice(0, 2));
const norm = (s) => s.replace(/[’\u2019]/g, "'").replace(/\u00a0/g, ' ');
function dico(code) {
  const d = JSON.parse(fs.readFileSync(R + '/langues/' + code + '.json', 'utf8')),
    m = new Map(),
    reg = (d['~'] || []).map((r) => [new RegExp(r[0], 'g'), r[1]]);
  delete d['~'];
  const a = new Intl.DisplayNames(['fr'], { type: 'region' }),
    b = new Intl.DisplayNames([code], { type: 'region' }),
    A = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
    country = {};
  for (const x of A)
    for (const y of A) {
      let f;
      try {
        f = a.of(x + y);
      } catch (e) {
        continue;
      }
      if (f && f !== x + y) {
        m.set(norm(f), b.of(x + y));
        country[f] = b.of(x + y);
      }
    }
  for (const k in d) m.set(norm(k), d[k]);
  return { m, reg, d, pays: country };
}
const lettres = /[A-Za-zÀ-ÿœŒ]{2}/;
/* visible parts of a piece of code: outside tags, plus the attributes read aloud */
function visible(s, f) {
  const A = /((?:aria-label|placeholder|title|alt)=")([^"<]*)/g;
  const at = (t) => t.replace(A, (x, p, v) => p + f(v));
  if (!/[<>]|=("|$)/.test(s)) return f(s);
  const deb = /^[^<>]*>/.exec(s);
  let o = '',
    r = s;
  if (deb && !/^[^<]*</.test(deb[0])) {
    o = at(deb[0]);
    r = s.slice(deb[0].length);
  } else if (!/[<>]/.test(s)) return at(s);
  return o + r.replace(/<[^>]*(>|$)|[^<]+/g, (x) => (x[0] === '<' ? at(x) : f(x)));
}
function traduit(D, fic, manq) {
  /* an SVG drawing is not a number: never touched */ const nb = (t) =>
    /[MLVQCST]-?\d[\d.]*[ ,]-?\d/.test(t) ||
    (!/[A-Za-zÀ-ÿ]/.test(t) && /^[\d .,-]+$/.test(t) && t.trim().split(' ').length > 2)
      ? t
      : (process.env.NB && /\d[  \u202f]\d{3}(?!\d)/.test(t) && console.error('nb', fic, t.slice(0, 90)), 0) ||
          D.code === 'en'
        ? t.replace(/(\d)[  \u202f](\d{3})(?!\d)/g, '$1,$2').replace(/(\d),(\d{1,2})(?= ?(m|t|h|s|kg)\b)/g, '$1.$2')
        : t.replace(/(\d)[  \u202f](\d{3})(?!\d)/g, '$1.$2');
  return (s) => {
    const k = norm(s),
      v = D.m.get(fic + '¦' + k) ?? D.m.get(k);
    if (v != null) return v;
    const t = s.trim(),
      w = t && t !== s ? D.m.get(norm(t)) : null;
    if (w != null) return s.replace(t, () => w);
    let u = s;
    for (const [r, p] of D.reg) u = u.replace(r, p);
    if (u !== s) return nb(u);
    u = nb(s);
    if (manq && lettres.test(s)) manq(s);
    return u;
  };
}
function script(code, src, fic, D, manq) {
  let o = '',
    p = 0;
  const T = traduit(D, fic, manq);
  for (const t of ac.tokenizer(src, { ecmaVersion: 2022, sourceType: /plane/.test(fic) ? 'module' : 'script' })) {
    const l = t.type.label;
    let n = null;
    if (l === 'string') {
      const v = t.value;
      let w;
      if (/^[A-Z0-9]{3}\|/.test(v))
        w = v
          .split(';')
          .map((x) => {
            const q = x.split('|');
            if (q.length > 3) q[2] = D.m.get(norm(q[2])) || q[2];
            return q.join('|');
          })
          .join(';');
      else w = visible(v, T);
      if (w !== v) n = "'" + w.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";
    } else if (l === 'regexp') {
      const rg = norm('/' + t.value.pattern + '/'),
        v = D.m.get(fic + '¦' + rg) ?? D.m.get(rg);
      if (v) n = v + t.value.flags;
    }
    if (n != null) {
      o += src.slice(p, t.start) + n;
      p = t.end;
    }
  }
  return o + src.slice(p);
}
const FR =
  /[à-ÿœ]|\b(le|la|les|de|du|des|un|une|et|ou|dans|sur|pour|par|avec|ton|ta|tes|est|sont|plus|passe|croisé)\b/i;
/* a lone lowercase word is often an internal code: reported only if it is in languages/mots.txt */
const words = new Set(
    fs
      .readFileSync(R + '/langues/mots.txt', 'utf8')
      .split(/\s+/)
      .filter(Boolean),
  ),
  ign = new Set(
    fs
      .readFileSync(R + '/langues/ignore.txt', 'utf8')
      .split('\n')
      .filter(Boolean)
      .map(norm),
  );
function suspect(s) {
  const t = s.trim();
  if (/url\(|^,?\.[a-z]+( |$)/.test(t)) return false;
  if (ign.has(norm(t)) || ign.has(norm(s))) return false;
  if (/^[a-z0-9_$.#:-]+$/.test(t)) return words.has(t);
  if (/^[\w-]+([ .#>[\]=:*()"'-]+[\w-]*)*$/.test(t) && /[=>#[\]{}"]|^\.|\bpx\b|\d(px|deg|em)/.test(t)) return false;
  return (
    /[À-ÿœ’«]/.test(t) ||
    /[a-z]{2,} [a-z]{2,}/i.test(t) ||
    /^[A-ZÀ-Ý][a-zà-ÿ]+/.test(t) ||
    (/^[ ,.:]/.test(s) && /[a-z]{2}/.test(t)) ||
    /[a-z]{2,}[ ,:]$/.test(s)
  );
}
function missing(code) {
  const D = dico(code);
  D.code = code;
  const o = [],
    seen = new Set();
  for (const f of fs.readdirSync(R + '/app').filter((f) => /\.(js|html)$/.test(f) && !HORS.test(f))) {
    const s = fs.readFileSync(R + '/app/' + f, 'utf8'),
      m = (x) => {
        const k = norm(x.trim());
        if (!seen.has(k) && suspect(x)) {
          seen.add(k);
          o.push([f, x]);
        }
      };
    if (f.endsWith('html'))
      s.replace(/<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>|[^<]+/g, (x) => {
        visible(x, traduit(D, f, m));
        return x;
      });
    else script(code, s, f, D, m);
  }
  for (const f of fs.readdirSync(R + '/src/app/zenith'))
    fs.readFileSync(R + '/src/app/zenith/' + f, 'utf8').replace(
      /(?:Lang\.[tf]|dit)\("((?:[^"\\]|\\.)*)"\)/g,
      (x, v) => {
        if (!D.m.has(norm(JSON.parse('"' + v + '"'))) && !seen.has(v)) {
          seen.add(v);
          o.push([f, v]);
        }
        return x;
      },
    );
  return o;
}
module.exports = { L, missing, dico, script };
if (require.main === module) {
  const a = process.argv.slice(2);
  if (a[0] === '--manque') {
    const o = (a[1] ? [a[1]] : L).flatMap((c) => missing(c).map((x) => [c + ' ' + x[0], x[1]]));
    o.forEach((x) => console.log(x[0] + '\t' + JSON.stringify(x[1])));
    console.error(o.length + ' texte(s) sans traduction');
    process.exit(o.length ? 1 : 0);
  }
  const S = a[0];
  if (!S || !fs.existsSync(S)) {
    console.error('usage: node tools/langues.js <existing folder> | --manque [code]');
    process.exit(2);
  }
  for (const code of L) {
    const D = dico(code);
    D.code = code;
    const d = S + '/' + code;
    fs.mkdirSync(d, { recursive: true });
    for (const f of fs
      .readdirSync(R + '/app')
      .filter((f) => (/\.(js|html)$/.test(f) && !HORS.test(f)) || f === 'langue.js' || f === 'glossaire.js')) {
      let s = fs.readFileSync(R + '/app/' + f, 'utf8');
      if (f === 'langue.js') {
        const T = { ...D.pays };
        for (const k in D.d) if (!/¦|^\//.test(k)) T[k] = D.d[k];
        const X = {};
        for (const k in T) X[k.replace(/'/g, '\u2019')] = X[k] = T[k];
        const head = /var LG = 'fr',\s*DICO = \{\},\s*REGL = \[\];/;
        if (!head.test(s)) throw new Error('langue.js: declaration of LG, DICO and REGL not found');
        const rules = D.reg.map((r) => [r[0].source, r[1]]);
        s = s.replace(
          head,
          () => `var LG='${code}',DICO=${JSON.stringify(X)},REGL=${JSON.stringify(rules)};`,
        );
      } else if (f === 'glossaire.js')
        s = s.replace(/^(\w+\|\|)([^|]+)/gm, (x, a, n) => {
          const v = D.m.get(norm('glossaire.js¦' + n));
          if (!v) throw new Error('glossaire sans traduction : ' + n);
          return a + v;
        });
      else if (f.endsWith('html'))
        s = s
          .replace('<html lang="fr">', '<html lang="' + code + '">')
          .replace(/(<script[\s\S]*?<\/script\s*>|<svg[\s\S]*?<\/svg\s*>)|<[^>]*>|[^<]+/g, (x, h) =>
            h ? x : visible(x, traduit(D, f)),
          );
      else s = script(code, s, f, D);
      fs.writeFileSync(d + '/' + f, s);
    }
    const J = {};
    for (const k in D.d) if (!/¦|^\//.test(k)) J[norm(k)] = D.d[k];
    fs.writeFileSync(d + '/natif.json', JSON.stringify(J));
  }
  console.log('langues : fr, ' + L.join(', '));
}
