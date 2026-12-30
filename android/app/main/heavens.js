/* Shooting stars, comets and asteroids: read twice a day from the branch "sky" of the repository (tools/sky-data.js), counted if they crossed the user's sky. */
import { tellNews } from './collecting.js';
import { httpGetJson } from './network.js';
import { state } from './state.js';

export const SKY_DATA = 'https://raw.githubusercontent.com/nicolas-dev-toolbox/zenith/sky/';
const EVERY = 3 * 36e5,
  /* High enough to be above roofs and trees. */
  METEOR_HEIGHT = 20,
  COMET_HEIGHT = 15,
  FIREBALL = -4,
  NIGHT = -6,
  DEEP_NIGHT = -12;

let readAt = 0;
export let upcoming = { asteroids: [], comets: [] };

function memory() {
  const G = Col.game();
  return (G.hv = G.hv || { d: {}, a: {}, c: 0 });
}

/* Since when the user has been here: nothing is counted for a night spent somewhere else. */
function hereSince() {
  const me = Col.game().me,
    p = state.position;
  return me && Sky.km(me.la, me.lo, p.lat, p.lon) < 60 ? me.t : Date.now();
}

function space(id, kind, name, t, facts) {
  return Col.space({ id, kind, name, facts }, t);
}

function countMeteor(row) {
  const t = row[0] * 1e3,
    height = Heavens.meteorHeight(state.position, row),
    shower = SHOWERS[row[9]],
    facts = { t, el: Math.round(height), v: row[7], m: row[8], h: [row[5], row[6]] };
  if (height < METEOR_HEIGHT || Sky.sunPos(state.position, t).alt > NIGHT) return false;
  const counted = shower
    ? space('met:' + row[9], 'meteor', shower.n, t, facts)
    : space('met:ANY', 'stray', 'Shooting star', t, facts);
  return (row[8] <= FIREBALL && space('met:BIG', 'fireball', 'Fireball', t, facts)) || counted;
}

/* The files of the last days, one after the other; a day is read again only when meteors were added to it. */
async function countMeteors(days) {
  const M = memory(),
    since = hereSince();
  let counted = false;
  for (const day of Object.keys(days || {}).sort()) {
    if (M.d[day] === days[day] || Date.parse(day) + 864e5 < since) continue;
    const rows = await httpGetJson(SKY_DATA + 'meteors/' + day + '.json');
    rows
      .filter((row) => row[0] * 1e3 >= since)
      .forEach((row) => {
        counted = countMeteor(row) || counted;
      });
    M.d[day] = days[day];
  }
  Object.keys(M.d).forEach((day) => {
    if (!(days || {})[day]) delete M.d[day];
  });
  return counted;
}

const shortId = (prefix, id) => prefix + ':' + id.replace(/[^\w]/g, '').slice(0, 12);

function countAsteroids(list) {
  const M = memory(),
    since = hereSince();
  return (list || []).filter((a) => {
    const t = a.t * 1e3,
      id = shortId('ast', a.id);
    if (t > Date.now() || t < since || M.a[id]) return false;
    M.a[id] = t;
    const height = Heavens.height(state.position, t, a.ra, a.dec, a.km);
    if (height < 0) return false;
    return space(id, a.km < Heavens.MOON / 10 ? 'grazer' : 'asteroid', a.id, t, {
      t,
      el: Math.round(height),
      km: a.km,
      v: a.v,
      s: Heavens.size(a.h),
    });
  }).length;
}

/* A comet counts once a night, when it is high enough in a dark sky. */
function countComets(list) {
  const M = memory(),
    from = Math.max(hereSince(), M.c, Date.now() - 864e5);
  let counted = 0;
  (list || []).forEach((c) => {
    for (let t = from; t <= Date.now(); t += 12e5) {
      const height = Heavens.height(state.position, t, c.ra, c.dec, c.km);
      if (height < COMET_HEIGHT || Sky.sunPos(state.position, t).alt > DEEP_NIGHT) continue;
      const id = shortId('com', c.id),
        known = Col.get('s', id);
      if (known && t - known.l < 12 * 36e5) break;
      if (space(id, c.mag <= 6 ? 'greatcomet' : 'comet', c.name, t, { t, el: Math.round(height), km: c.km, m: c.mag }))
        counted++;
      break;
    }
  });
  M.c = Date.now();
  return counted;
}

export function heavens() {
  if (!state.position || state.demoMode || !Col.game().me || Date.now() - readAt < EVERY) return;
  readAt = Date.now();
  httpGetJson(SKY_DATA + 'index.json')
    .then(async (index) => {
      upcoming = { asteroids: index.asteroids || [], comets: index.comets || [] };
      const small = countAsteroids(index.asteroids) + countComets(index.comets),
        meteors = await countMeteors(index.days);
      Col.save();
      if (small || meteors) tellNews();
    })
    .catch(() => {
      readAt = Date.now() - EVERY + 6e5;
    });
}
