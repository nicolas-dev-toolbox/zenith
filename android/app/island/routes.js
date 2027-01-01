import * as O from './things.js';
import { atlas, bend, mapPoint } from './atlas.js';
import { icon, pop, rand, toast } from './base.js';
import { refreshHall } from './character.js';
import { happened, todo } from './goals.js';
import { expose } from './models.js';
import { drive } from './motor.js';
import { EXPO } from './museum.js';
import { toSend } from './my-aircraft.js';
import { now } from './now.js';
import { closeSheet, panel } from './panels.js';
import { gift, someMaterials } from './parcels.js';
import { nextPart, nextSty } from './rewards.js';
import { game, save } from './saved.js';
import { PANELS } from './sheets.js';
import { playSound } from './sounds.js';
import { thumbnail } from './thumbs.js';

/* Routes: an aircraft really leaves, for the real duration, and comes back with something from the city */
/* The island is near the player, to within a degree: the routes have real distances. */
export const home = () => {
  const p = ZENITH.me();
  return p ? [Math.round(p.lat), Math.round(p.lon)] : [46, 2];
};
export const RADIAN = Math.PI / 180;
export const distanceTo = (v) => {
  const [la, lo] = home();
  const a =
    Math.sin(((v[1] - la) * RADIAN) / 2) ** 2 +
    Math.cos(la * RADIAN) * Math.cos(v[1] * RADIAN) * Math.sin(((v[2] - lo) * RADIAN) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
};
export const tripTime = (k, v) => (distanceTo(v) / EXPO[k].trip[0] + 0.25) * 2 * 36e5;
export const durationText = (ms) => {
  const m = Math.max(1, Math.round(ms / 6e4));
  return m < 60 ? m + ' min' : ((m / 60) | 0) + ' h ' + String(m % 60).padStart(2, '0');
};
export const away = (k) => game.line[k];
export const clock = () => Date.now();
now.destination = null;
export function send(k, v) {
  if (away(k) || now.flight) return;
  const fromMap = now.sheet === 'flights';
  game.line[k] = {
    to: v[0],
    t: clock(),
    d: tripTime(k, v),
  };
  save();
  remindMe();
  closeSheet();
  expose();
  happened('route');
  playSound('engine', k);
  if (now.audio) drive(now.audio, 1, 1, 0.6, 1, 0.5);
  setTimeout(() => now.flight || playSound('engine', 0), 2600);
  toast(PHR('{0} leaves for {1}. Back in {2}', EXPO[k].n, v[0], durationText(game.line[k].d)));
  todo();
  refreshHall();
  /* Back to where the next one is chosen: the city on the map, or the list of the hangar. */
  if (fromMap) return panel('flights');
  toSend();
  panel('cards');
}
/** A message when the next aircraft is back, if the player asked for it. Nothing at night. */
export function remindMe() {
  if (!window.N?.remind) return;
  const next = Object.keys(game.line)
    .filter((k) => EXPO[k] && !back(k))
    .sort((a, b) => game.line[a].t + game.line[a].d - game.line[b].t - game.line[b].d)[0];
  if (!game.bell || !next) return window.N.remind(0, '', '');
  const l = game.line[next],
    at = new Date(l.t + l.d),
    others = Object.keys(game.line).filter((k) => k !== next && game.line[k].t + game.line[k].d < +at + 72e5).length;
  if (at.getHours() >= 21 || at.getHours() < 9) {
    if (at.getHours() >= 21) at.setDate(at.getDate() + 1);
    at.setHours(9, 0, 0, 0);
  }
  window.N.remind(
    at.getTime(),
    PHR('{0} is back from {1}', EXPO[next].n, l.to),
    others
      ? PHR('{0} more will be back within two hours.', others)
      : 'Something is waiting to be unloaded on your island.',
  );
}
export const back = (k) => game.line[k] && clock() >= game.line[k].t + game.line[k].d;
export function unload(k) {
  const l = game.line[k],
    v = O.CITIES.find((v) => v[0] === l.to);
  if (!back(k)) return;
  delete game.line[k];
  remindMe();
  const first = !game.link.includes(l.to);
  {
    const x = first ? 20 : 5 + Math.min(5, (distanceTo(v) / 500) | 0);
    if (first) game.link.push(l.to);
    game.xp += x;
    pop('xp', '+' + x);
  }
  save();
  expose();
  closeSheet();
  happened('back');
  const far = distanceTo(v),
    g = {
      mats: someMaterials(cargo(k, v)),
    };
  /* The more one goes there, the better the chance of what only this city has. */
  const own = O.onlyFrom(v);
  game.trips = game.trips || {};
  game.trips[l.to] = (game.trips[l.to] || 0) + 1;
  if (own && rand() * 100 < ownChance(v)) {
    g.item = own;
    game.trips[l.to] = 0;
  } else if (first || rand() < 0.45) g.item = v[3 + ((rand() * 2) | 0)];
  else if (rand() < 0.5) g.part = nextPart();
  else g.sty = nextSty();
  gift(first ? PHR('{0}: linked to your island!', l.to) : PHR('Back from {0}', l.to), g);
}
/** Chances out of 100 to bring back what only this city has: less for the rarest, more each time one comes back without it. */
export const ownChance = (v) => {
  const k = O.onlyFrom(v);
  return k ? Math.min(90, [60, 40, 25, 14, 7, 3][O.T_[k].r] * (1 + (game.trips?.[v[0]] || 0) * 0.5)) : 0;
};
/** Materials brought back: the longer the trip, the more there are. */
export const cargo = (k, v) => Math.min(24, 3 + Math.round((tripTime(k, v) / 36e5) * 0.8));
/* What a route brings, told before leaving. */
export const pays = (v) => {
  const n = Math.min(5, (distanceTo(v) / 500) | 0),
    lk = game.link.includes(v[0]),
    it = [v[3], v[4]].filter((k) => O.T_[k]);
  const own = O.onlyFrom(v);
  return `<div class="win"><b>What it brings back</b><div class="ms">${icon('wood')}${icon('stone')}${icon('metal')}<span>${PHR('{0} materials', cargo(now.current, v))}</span><span>${icon('xp')}+${lk ? 5 + n : 20}</span></div><p>${lk ? 'And one chance in two of a souvenir:' : 'First time: a souvenir for sure:'}</p><div class="so">${it.map((k) => `<span><img src="${thumbnail(k)}" alt="">${O.T_[k].n}<em style="color:${O.RT[O.T_[k].r]}">${O.RAR[O.T_[k].r]}</em></span>`).join('<i>or</i>')}</div>${own ? `<p>${PHR('Only there, {0} chances in 100:', Math.round(ownChance(v)))}</p><div class="so"><span class="${game.seen[own] ? '' : 'nk'}"><img src="${thumbnail(own)}" alt="">${O.T_[own].n}<em style="color:${O.RT[O.T_[own].r]}">${O.RAR[O.T_[own].r]}</em></span></div>` : ''}${lk ? '<p class="nt">Otherwise, a museum part or a paint.</p>' : ''}</div>`;
};
PANELS.routes = () => {
  const W = O.CITIES.map((v, i) => ({
      v,
      i,
      p: mapPoint(v[1], v[2]),
      d: distanceTo(v),
      ok: distanceTo(v) * 1.02 < EXPO[now.current].trip[1],
      lk: game.link.includes(v[0]),
    })),
    b = mapPoint(...home()),
    sel2 = now.destination !== null && W[now.destination];
  const line = (p, now) => `<path class="ln ${now}" d="M${b}Q${bend(b, p)} ${p}"/>`,
    reach = W.filter((w) => w.ok).map((w) => w.p);
  return `<h2>${PHR('Route: {0}', EXPO[now.current].n)}</h2>${atlas(
    'routes',
    now.current,
    [b, ...(reach.length ? reach : [mapPoint(50, 10)])],
    W.filter((w) => w.lk)
      .map((w) => line(w.p, ''))
      .join('') +
      (sel2 ? line(sel2.p, 'now') : '') +
      `<circle class="me" cx="${b[0]}" cy="${b[1]}"/>` +
      W.map(
        (w) =>
          `<g data-ci="${w.i}" class="${w.ok ? '' : 'no'} ${w.lk ? 'lk2' : ''} ${sel2 === w ? 'on' : ''}"><circle class="tap" cx="${w.p[0]}" cy="${w.p[1]}"/><circle class="pt" cx="${w.p[0]}" cy="${w.p[1]}"/><text class="${sel2 === w ? 'hi' : ''}" x="${w.p[0]}" y="${w.p[1]}" dy="-.75em">${w.v[0]}</text></g>`,
      ).join(''),
  )}${sel2 ? `<div class="mu" style="border:0;grid-template-columns:minmax(0,1fr) auto"><span><b>${sel2.v[0]}</b><small>${Math.round(sel2.d)} km. ${sel2.ok ? PHR('There and back: {0}', durationText(tripTime(now.current, sel2.v))) : 'Too far for this aircraft'}${sel2.lk ? '' : '. Never linked'}</small></span><div>${sel2.ok ? `<button class="btn" id="gol">Send off</button>` : ''}</div></div>${sel2.ok ? pays(sel2.v) : ''}` : `<p>${PHR('Tap a city: {0} within reach of this aircraft. Real distances, real durations.', reach.length)}</p>`}`;
};
export const lineRow = (k) => {
  const l = away(k);
  return l
    ? back(k)
      ? PHR('Back from {0}¦a plane', l.to)
      : PHR('To {0}, back in {1}', l.to, durationText(l.t + l.d - clock()))
    : '';
};
