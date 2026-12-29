// Check of the routes with the real lines (vradarserver/standing-data): node test/routes.js <folder with routes.csv and airports.csv> [java classes]
const fs = require('fs'),
  vm = require('vm'),
  cp = require('child_process');
global.window = global;
global.self = global;
for (const f of ['satellite.min.js', 'sky.js', 'airlines.js', 'data.js'])
  vm.runInThisContext(fs.readFileSync(__dirname + '/../app/' + f, 'utf8'));
const D = process.argv[2],
  csv = (l) => {
    const o = [];
    let c = '',
      q = false;
    for (const ch of l) {
      if (ch === '"') q = !q;
      else if (ch === ',' && !q) {
        o.push(c);
        c = '';
      } else c += ch;
    }
    o.push(c);
    return o;
  };
const A = {};
fs.readFileSync(D + '/airports.csv', 'utf8')
  .split(/\r?\n/)
  .forEach((l) => {
    const v = csv(l);
    if (v[2] && v[6]) A[v[2]] = { c: v[3] || v[2], n: v[4], lat: +v[6], lon: +v[7] };
  });
const R = [];
fs.readFileSync(D + '/routes.csv', 'utf8')
  .split(/\r?\n/)
  .forEach((l) => {
    const v = l.trim().split(',');
    if (v.length < 5) return;
    const s = v[4].split('-').map((x) => A[x]);
    if (s.length >= 2 && s.every(Boolean))
      for (let i = 1; i < s.length; i++)
        if (Sky.km(s[i - 1].lat, s[i - 1].lon, s[i].lat, s[i].lon) > 150)
          R.push({ call: v[0], al: v[1], o: s[i - 1], d: s[i] });
  });
let sd = 42;
const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
  g = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
/* realistic flight: side deviation, climb, cruise, 3 degree descent */
function fly(r, t) {
  const p = Sky.arc(r.o.lat, r.o.lon, r.d.lat, r.d.lon, 200),
    i = Math.max(1, Math.min(198, Math.round(t * 200))),
    dd = Sky.km(r.o.lat, r.o.lon, r.d.lat, r.d.lon),
    b = Sky.bearing(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]),
    lat = Math.max(-1, Math.min(1, g() / 2)) * Math.min(90, dd * 0.09) * Math.sin(Math.PI * t),
    q = ((b + 90) * Math.PI) / 180,
    la = p[i][0] + (lat * Math.cos(q)) / 110.57,
    lo = p[i][1] + (lat * Math.sin(q)) / (111.32 * Math.cos((la * Math.PI) / 180)),
    a = t * dd,
    z = dd - a,
    cr = Math.min(11300, 3000 + dd * 9),
    up = 300 + a * 62,
    dn = 300 + z * 55,
    alt = Math.min(cr, up, dn);
  return {
    lat: la,
    lon: lo,
    track: Sky.norm(b + g() * 8),
    gs: alt > 6000 ? 440 : 250,
    alt,
    vs: alt === cr ? 0 : alt === up ? 9 : -8,
  };
}
let fail = 0;
const ok = (n, c, x) => {
  console.log(c ? 'ok' : 'FAILED', n, x || '');
  if (!c) fail++;
};
console.log(R.length, 'real legs,', Object.keys(A).length, 'airports');
const by = {};
R.forEach((r) => (by[r.al] = by[r.al] || []).push(r));
function run(list, label, min, rej) {
  let T = 0,
    F = 0,
    n = 0,
    m = 0,
    S = [];
  for (const r of list) {
    for (const p of r.p) {
      n++;
      if (Sky.fits(r, p) != null) T++;
      const w = by[r.al][Math.floor(rnd() * by[r.al].length)];
      if (w.o !== r.o && w.d !== r.d) {
        m++;
        if (Sky.fits(w, p) != null) {
          F++;
          if (S.length < 4) S.push(`${w.o.c}-${w.d.c} accepté pour un ${r.o.c}-${r.d.c}`);
        }
      }
    }
  }
  const a = (100 * T) / n,
    b = 100 * (1 - F / m);
  ok(label + ': true routes accepted', a >= min, a.toFixed(1) + ' % sur ' + n);
  ok(
    label + ': wrong routes rejected',
    b >= rej,
    b.toFixed(1) + ' % sur ' + m + (S.length ? ' ; ex. ' + S.join(', ') : ''),
  );
}
const some = [];
for (let i = 0; i < 12000; i++) {
  const r = R[Math.floor(rnd() * R.length)];
  some.push(Object.assign({ p: [fly(r, 0.03 + 0.94 * rnd())] }, r));
}
run(some, 'All over Europe and beyond', 98, 95);
const M = { lat: 43.3, lon: 5.4 },
  mrs = [];
for (const r of R) {
  if (mrs.length > 9000) break;
  const L = Sky.arc(r.o.lat, r.o.lon, r.d.lat, r.d.lon, 60);
  let b = 1e9,
    k = 0;
  L.forEach((p, i) => {
    const d = Sky.km(p[0], p[1], M.lat, M.lon);
    if (d < b) {
      b = d;
      k = i;
    }
  });
  if (b < 70 && k > 0 && k < 60) mrs.push(Object.assign({ p: [fly(r, k / 60)] }, r));
}
run(mrs, 'Au-dessus de Marseille', 98, 93);
/* a case seen for real: WZZ374 heading south-west, present in both databases */
const cap = { lat: 43.1, lon: 5.5, track: 232, gs: 430, alt: 11000, vs: 0 },
  L = (o, d) => ({ o: A[o], d: A[d] });
ok('real case: Warsaw-London refused', Sky.fits(L('EPWA', 'EGGW'), cap) === null);
ok('real case: Cologne-Tuzla refused', Sky.fits(L('EDDK', 'LQTZ'), cap) === null);
ok('same place: Milan-Alicante accepted', Sky.fits(L('LIMC', 'LEAL'), cap) != null);
ok('same place, opposite direction refused', Sky.fits(L('LEAL', 'LIMC'), cap) === null);
ok(
  'at 11,000 m just after take-off: refused',
  Sky.fits(L('LFML', 'LFPG'), { lat: 43.55, lon: 5.3, track: 350, gs: 430, alt: 11000, vs: 0 }) === null,
);
ok(
  'normal take-off',
  Sky.fits(L('LFML', 'LFPG'), { lat: 43.55, lon: 5.2, track: 330, gs: 230, alt: 1800, vs: 10 }) != null,
);
ok(
  'arrival with a detour',
  Sky.fits(L('LFPG', 'LFML'), { lat: 43.3, lon: 5.4, track: 300, gs: 200, alt: 1100, vs: -4 }) != null,
);
const names = [
  ['Warsaw', 'Varsovie'],
  ['London', 'Londres'],
  ['Bâle/Mulhouse', 'Bâle-Mulhouse'],
  ['Algiers', 'Alger'],
  ["Paris (Roissy-en-France, Val-d'Oise)", 'Paris'],
  ['Nice', 'Nice'],
  ['Palma De Mallorca', 'Palma de Majorque'],
];
ok(
  'cities in French',
  names.every((n) => city(n[0]) === n[1]),
  names.filter((n) => city(n[0]) !== n[1]).join(' '),
);
ok(
  'airlines by callsign',
  airlineName('WZZ374') === 'Wizz Air' &&
    airlineName('VOE12A') === 'Volotea' &&
    airlineName('FGABC') === '' &&
    airlineName('CSDVX') === '',
  [airlineName('WZZ374'), airlineName('FGABC')].join('|'),
);
if (process.argv[3]) {
  const S = some.slice(0, 4000).map((r) => {
    const w = rnd() < 0.5 ? r : by[r.al][Math.floor(rnd() * by[r.al].length)],
      p = r.p[0];
    return [w.o.lat, w.o.lon, w.d.lat, w.d.lon, p.lat, p.lon, p.track, p.gs, p.alt, p.vs];
  });
  fs.writeFileSync('/tmp/rs.txt', S.map((x) => x.join(' ')).join('\n'));
  fs.mkdirSync('/tmp/jr/app/zenith', { recursive: true });
  fs.writeFileSync(
    '/tmp/jr/RT.java',
    'package app.zenith;public class RT{public static void main(String[] a)throws Exception{for(String l:java.nio.file.Files.readAllLines(java.nio.file.Paths.get("/tmp/rs.txt"))){String[] v=l.split(" ");double[] d=new double[10];for(int i=0;i<10;i++)d[i]=Double.parseDouble(v[i]);System.out.println(Route.fits(d[0],d[1],d[2],d[3],d[4],d[5],d[6],d[7],d[8],d[9]));}for(String s:new String[]{"a20n/liv/WZZ-1.webp","a20n/tex/Static-Elements.webp","../x/model.glb","a20n/liv/../../x.webp","b738/model.glb"})System.err.println(s+" "+Api.modelPath(s));}}',
  );
  cp.execSync(`javac -cp ${process.argv[3]} -d /tmp/jr /tmp/jr/RT.java 2>/dev/null`);
  const o = cp.spawnSync('java', ['-cp', '/tmp/jr:' + process.argv[3], 'app.zenith.RT'], { encoding: 'utf8' }),
    J = o.stdout.trim().split('\n').map(Number);
  let bad = 0;
  S.forEach((v, i) => {
    const r = Sky.fits(
      { o: { lat: v[0], lon: v[1] }, d: { lat: v[2], lon: v[3] } },
      { lat: v[4], lon: v[5], track: v[6], gs: v[7], alt: v[8], vs: v[9] },
    );
    if (r === null ? J[i] !== -1 : Math.abs(r - J[i]) > 1e-6) bad++;
  });
  ok('alerts: Android = app', bad === 0 && J.length === S.length, bad + ' differences out of ' + S.length);
  console.log(
    o.stderr
      .split('\n')
      .filter((l) => / (true|false)$/.test(l))
      .join(' ; '),
  );
}
process.exit(fail ? 1 : 0);
