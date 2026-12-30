// Meteors, close asteroids and visible comets of the last days, made small for phones. Run twice a day by .github/workflows/sky-data.yml, which publishes the folder on the branch "sky".
//   node tools/sky-data.js <folder>
// Sources: Global Meteor Network (CC BY 4.0), NASA/JPL CNEOS and Horizons.
//   index.json                 {v, date, days: {day: number of meteors}, asteroids: [{id, t, km, v, h, ra, dec}], comets: [{id, name, t, mag, km, ra, dec}]}
//   meteors/<day>.json         [[time (s), lat, lon, lat, lon, km up, km up, km/s, magnitude, shower code]…]: start, end
const fs = require('fs'),
  path = require('path');

const METEORS = 'https://globalmeteornetwork.org/data/traj_summary_data/daily/',
  JPL = 'https://ssd-api.jpl.nasa.gov/cad.api',
  HORIZONS = 'https://ssd.jpl.nasa.gov/api/horizons.api',
  COMETS = 'https://ssd-api.jpl.nasa.gov/sbdb_query.api',
  FAINTEST_COMET = 13,
  AU = 149597870.7,
  MOON_AU = 0.00256955529,
  DAY = 864e5,
  KEPT_DAYS = 5;

async function read(address) {
  for (let left = 2; ; left--) {
    try {
      const answer = await fetch(address, {
        headers: { 'user-agent': 'Zenith (+https://github.com/nicolas-dev-toolbox/zenith)' },
        signal: AbortSignal.timeout(60000),
      });
      if (!answer.ok) throw new Error('HTTP ' + answer.status);
      return await answer.text();
    } catch (error) {
      if (!left) throw new Error(address + ': ' + error.message);
      await new Promise((done) => setTimeout(done, 5000));
    }
  }
}

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10),
  round = (x, digits) => +(+x).toFixed(digits);

/* Columns are found by their name: "+/-" columns sit between them. */
function parseMeteors(text) {
  const lines = text.split(/[\r\n]+/),
    titles = lines.find((l) => /LatBeg/.test(l) && /HtEnd/.test(l));
  if (!titles) return [];
  const names = titles
      .replace(/^#/, '')
      .split(';')
      .map((s) => s.trim()),
    at = Object.fromEntries(
      ['LatBeg', 'LonBeg', 'HtBeg', 'LatEnd', 'LonEnd', 'HtEnd', 'Vinit', 'Peak'].map((n) => [n, names.indexOf(n)]),
    );
  if (Object.values(at).some((i) => i < 0)) throw new Error('meteors: columns have changed');
  return lines
    .filter((l) => /^\d{14}_/.test(l))
    .map((l) => {
      const c = l.split(';').map((s) => s.trim());
      return {
        id: c[0],
        row: [
          Math.round(Date.parse(c[2].replace(' ', 'T').slice(0, 19) + 'Z') / 1e3),
          round(c[at.LatBeg], 3),
          round(c[at.LonBeg], 3),
          round(c[at.LatEnd], 3),
          round(c[at.LonEnd], 3),
          round(c[at.HtBeg], 1),
          round(c[at.HtEnd], 1),
          round(c[at.Vinit], 1),
          round(c[at.Peak], 1),
          /^[A-Z]{3}$/.test(c[4]) ? c[4] : '',
        ],
      };
    })
    .filter((m) => m.row.slice(0, 8).every(Number.isFinite));
}

async function meteors(folder, index) {
  const files = [...(await read(METEORS)).matchAll(/href="(traj_summary_(\d{8})_solrange[^"]+\.txt)"/g)]
      .sort((a, b) => (a[2] < b[2] ? -1 : 1))
      .slice(-KEPT_DAYS - 2)
      .map((m) => m[1]),
    found = new Map();
  for (const file of files) for (const m of parseMeteors(await read(METEORS + file))) found.set(m.id, m.row);
  const days = {};
  for (const row of found.values()) (days[dayOf(row[0] * 1e3)] ||= []).push(row);
  const kept = Object.keys(days).filter((d) => Date.parse(d) > Date.now() - (KEPT_DAYS + 1) * DAY);
  if (!kept.length) throw new Error('meteors: nothing for the last days');
  fs.rmSync(path.join(folder, 'meteors'), { recursive: true, force: true });
  fs.mkdirSync(path.join(folder, 'meteors'), { recursive: true });
  index.days = {};
  for (const d of kept.sort()) {
    days[d].sort((a, b) => a[0] - b[0]);
    index.days[d] = days[d].length;
    fs.writeFileSync(
      path.join(folder, 'meteors', d + '.json'),
      '[' + days[d].map((r) => JSON.stringify(r)).join(',\n') + ']\n',
    );
  }
}

/* Direction seen from the centre of the Earth; the phone works out how high it was in its own sky. */
async function direction(command, julian) {
  const q = (s) => encodeURIComponent("'" + s + "'"),
    answer = await read(
      `${HORIZONS}?format=json&COMMAND=${q(command)}&OBJ_DATA=${q('NO')}&MAKE_EPHEM=${q('YES')}&EPHEM_TYPE=${q('OBSERVER')}` +
        `&CENTER=${q('500@399')}&TLIST=${q(julian)}&QUANTITIES=${q('2,9,20')}&ANG_FORMAT=${q('DEG')}&CSV_FORMAT=${q('YES')}`,
    ),
    line = /\$\$SOE\s*\n(.+)/.exec(JSON.parse(answer).result || '');
  if (!line) return null;
  const c = line[1].split(',').map((s) => s.trim());
  return { ra: round(c[3], 3), dec: round(c[4], 3), mag: round(c[5], 1), km: Math.round(c[7] * AU) };
}

/* Comets near the Sun, kept when an amateur telescope can show them. CAP: the latest apparition only. */
async function comets(index) {
  const now = Date.now() / DAY + 2440587.5,
    limits = encodeURIComponent(
      JSON.stringify({ AND: ['q|LT|2.2', `tp|RG|${(now - 200).toFixed(1)}|${(now + 200).toFixed(1)}`] }),
    ),
    j = JSON.parse(await read(`${COMETS}?fields=pdes,full_name,M1,K1&sb-kind=c&sb-cdata=${limits}`)),
    list = [];
  for (const [id, name, m1] of j.data || []) {
    if (m1 != null && +m1 > 17) continue;
    const d = await direction(`DES=${id};CAP;NOFRAG`, now.toFixed(6)).catch((e) => console.error(e.message));
    console.error('comet', name.trim(), d ? 'magnitude ' + d.mag : 'no answer');
    if (d && d.mag <= FAINTEST_COMET)
      list.push({ id, name: name.trim(), t: Math.round(Date.now() / 1e3), mag: d.mag, km: d.km, ra: d.ra, dec: d.dec });
  }
  index.comets = list.sort((a, b) => a.mag - b.mag);
}

async function asteroids(index) {
  const far = (days) => dayOf(Date.now() + days * DAY),
    j = JSON.parse(await read(`${JPL}?dist-max=${MOON_AU}&date-min=${far(-10)}&date-max=${far(30)}&sort=date`)),
    col = (n) => (j.fields || []).indexOf(n),
    known = Object.fromEntries((index.asteroids || []).map((a) => [a.id + a.t, a])),
    list = [];
  for (const a of j.data || []) {
    const julian = a[col('jd')],
      t = Math.round((julian - 2440587.5) * 86400),
      id = a[col('des')];
    const seen = known[id + t] || (await direction('DES=' + id + ';', julian).catch(() => null));
    if (seen)
      list.push({
        id,
        t,
        km: seen.km,
        v: round(a[col('v_rel')], 1),
        h: round(a[col('h')], 1),
        ra: seen.ra,
        dec: seen.dec,
      });
  }
  index.asteroids = list;
}

async function main(folder) {
  const file = path.join(folder, 'index.json'),
    index = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  /* One source down must not lose the others. */
  const results = await Promise.allSettled([meteors(folder, index), asteroids(index).then(() => comets(index))]);
  results.filter((r) => r.reason).forEach((r) => console.error(r.reason.message));
  if (results.every((r) => r.reason)) process.exit(1);
  Object.assign(index, { v: 1, date: new Date().toISOString() });
  fs.writeFileSync(file, JSON.stringify(index) + '\n');
  console.log(JSON.stringify(index));
}

module.exports = { parseMeteors };
if (require.main === module) main(process.argv[2]);
