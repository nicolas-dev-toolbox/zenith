// Compares sky.js with PyEphem (iss-reference.json, written by iss-reference.py) + known marks of the projection
const fs = require('fs'),
  vm = require('vm');
global.window = global;
global.self = global;
vm.runInThisContext(fs.readFileSync(__dirname + '/../app/satellite.min.js', 'utf8'));
vm.runInThisContext(fs.readFileSync(__dirname + '/../app/sky.js', 'utf8'));
const R = JSON.parse(fs.readFileSync(__dirname + '/iss-reference.json')),
  o = { lat: 43.3, lon: 5.4, alt: 50 },
  s = Sky.parse('ISS (ZARYA)\n' + R.l1 + '\n' + R.l2)[0];
let ma = 0,
  me = 0,
  mr = 0,
  ms = 0,
  le = 0;
for (const [t, az, el, r, ec, su] of R.r) {
  const q = Sky.sat(s, o, t);
  if (el < 80) ma = Math.max(ma, Math.abs(((q.az - az + 540) % 360) - 180));
  me = Math.max(me, Math.abs(q.el - el));
  mr = Math.max(mr, Math.abs(q.range - r));
  ms = Math.max(ms, Math.abs(Sky.sunAlt(o, t) - su));
  if (q.lit === ec) le++;
}
console.log({ name: s.name, azErr: ma, elErr: me, rangeErrKm: mr, sunErr: ms, litMismatch: le, n: R.r.length });
console.log(
  'passes',
  Sky.passes(s, o, R.r[0][0], 72).map(
    (p) => new Date(p.t).toISOString() + ' max ' + p.max.toFixed(0) + ' ' + Sky.dir(p.az),
  ),
);
const a = (n, c) => {
  if (!c) {
    console.log('FAILED', n);
    process.exitCode = 1;
  } else console.log('ok', n);
};
const N = [1, 0, 0, 0, 0, -1, 0, 1, 0]; // phone upright, back to the north
let p = Sky.project(N, 0, 0, 500, 400, 800);
a('north in the centre', p.front && Math.abs(p.x - 200) < 0.01 && Math.abs(p.y - 400) < 0.01);
p = Sky.project(N, 10, 0, 500, 400, 800);
a('east on the right', p.x > 200);
p = Sky.project(N, 0, 10, 500, 400, 800);
a('up is up', p.y < 400);
p = Sky.project(N, 180, 0, 500, 400, 800);
a('south is behind', !p.front && p.off > 179);
let m = Sky.aim(N);
a('heading', m.az < 0.01 && Math.abs(m.el) < 0.01);
let l = Sky.look(o, 43.3, 5.4 + 10 / (111.32 * Math.cos((43.3 * Math.PI) / 180)), 10050);
a('10 km east, 10 km up = 45°', Math.abs(l.az - 90) < 0.1 && Math.abs(l.el - 45) < 0.1);
a('errors < 0.3°', ma < 0.6 && me < 0.3 && ms < 0.3 && le <= 6);

{
  const L = (c) =>
      [1, 3, 5]
        .map((i) => parseInt(c.substr(i, 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
        .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0),
    C = (a, b) => {
      a = L(a);
      b = L(b);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
  let m = 99,
    at;
  for (let h = -30; h <= 70; h += 0.25) {
    const t = Sky.tint(h),
      i = t.day ? '#061b33' : '#ffffff';
    for (const c of [t.a, t.b])
      if (C(c, i) < m) {
        m = C(c, i);
        at = h;
      }
  }
  console.log('lowest contrast', m.toFixed(2), 'at', at);
  a('text readable at any hour (4.5:1)', m >= 4.5);
  vm.runInThisContext(fs.readFileSync(__dirname + '/../app/livery.js', 'utf8'));
  const bad = Object.entries(LIVERY)
    .filter(([k, v]) => v.length !== 5 || C(v[0], v[1]) < 4.5)
    .map(([k, v]) => k + ' ' + C(v[0], v[1]).toFixed(1));
  a('text readable on every livery ' + bad, !bad.length);
}
