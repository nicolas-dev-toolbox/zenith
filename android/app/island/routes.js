import * as O from './things.js';
import { icon, pop, rand, toast } from './base.js';
import { follow } from './flights.js';
import { happened, todo } from './goals.js';
import { expose } from './models.js';
import { drive } from './motor.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { closeSheet, draw, thumbnail } from './panels.js';
import { gift, someMaterials } from './parcels.js';
import { nextPart, nextSty } from './rewards.js';
import { game, save } from './saved.js';
import { PANELS } from './sheets.js';
import { playSound } from './sounds.js';

/* Routes: an aircraft really leaves, for the real duration, and comes back with something from the city */
/* The island is near the player, to within a degree: the routes have real distances. */
export const home = () => {
  const p = ZENITH.me();
  return p && p[0] > 36 && p[0] < 62 && p[1] > -10 && p[1] < 28 ? p.map(Math.round) : [46, 2];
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
now.coast = null;
now.destination = null;
fetch('coast.json')
  .then((r) => r.json())
  .then((j) => {
    now.coast = j;
    if (now.sheet === 'routes') draw();
  })
  .catch(() => {});
export const mapPoint = (la, lo) => [(lo + 27) * 5.6, (72 - la) * 7.4];
export function send(k, v) {
  if (away(k) || now.flight) return;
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
  follow(k);
}
/** A message when the next aircraft is back, if the player asked for it. Nothing at night. */
export function remindMe() {
  if (!window.N?.remind) return;
  const next = Object.keys(game.line)
    .filter((k) => EXPO[k] && !back(k))
    .sort((a, b) => game.line[a].t + game.line[a].d - game.line[b].t - game.line[b].d)[0];
  if (!game.bell || !next) return window.N.remind(0, '', '');
  const l = game.line[next],
    at = new Date(l.t + l.d);
  if (at.getHours() >= 21 || at.getHours() < 9) {
    if (at.getHours() >= 21) at.setDate(at.getDate() + 1);
    at.setHours(9, 0, 0, 0);
  }
  window.N.remind(
    at.getTime(),
    PHR('{0} is back from {1}', EXPO[next].n, l.to),
    'Something is waiting to be unloaded on your island.',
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
  if (first || rand() < 0.45) g.item = v[3 + ((rand() * 2) | 0)];
  else if (rand() < 0.5) g.part = nextPart();
  else g.sty = nextSty();
  gift(first ? PHR('{0}: linked to your island!', l.to) : PHR('Back from {0}', l.to), g);
}
/** Materials brought back: the longer the trip, the more there are. */
export const cargo = (k, v) => Math.min(24, 3 + Math.round((tripTime(k, v) / 36e5) * 0.8));
/* What a route brings, told before leaving. */
export const pays = (v) => {
  const n = Math.min(5, (distanceTo(v) / 500) | 0),
    lk = game.link.includes(v[0]),
    it = [v[3], v[4]].filter((k) => O.T_[k]);
  return `<div class="win"><b>What it brings back</b><div class="ms">${icon('wood')}${icon('stone')}${icon('metal')}<span>${PHR('{0} materials', cargo(now.current, v))}</span><span>${icon('xp')}+${lk ? 5 + n : 20}</span></div><p>${lk ? 'And one chance in two of a souvenir:' : 'First time: a souvenir for sure:'}</p><div class="so">${it.map((k) => `<span><img src="${thumbnail(k)}" alt="">${O.T_[k].n}<em style="color:${O.RT[O.T_[k].r]}">${O.RAR[O.T_[k].r]}</em></span>`).join('<i>or</i>')}</div>${lk ? '<p class="nt">Otherwise, a museum part or a paint.</p>' : ''}</div>`;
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
  return `<h2>${PHR('Route: {0}', EXPO[now.current].n)}</h2><div class="map"><svg viewBox="28 -6 330 440" preserveAspectRatio="xMidYMid slice">${(
    now.coast || []
  )
    .map((r) => {
      let s = '';
      for (let i = 0; i < r.length; i += 2)
        s +=
          (i ? 'L' : 'M') +
          mapPoint(r[i + 1], r[i])
            .map((n) => n.toFixed(1))
            .join(' ');
      return `<path d="${s}Z"/>`;
    })
    .join('')}${W.filter((w) => w.lk && w.p[0] < 370)
    .map((w) => `<path class="ln" d="M${b}Q${(b[0] + w.p[0]) / 2} ${(b[1] + w.p[1]) / 2 - 22} ${w.p}"/>`)
    .join(
      '',
    )}${sel2 && sel2.p[0] < 370 ? `<path class="ln now" d="M${b}Q${(b[0] + sel2.p[0]) / 2} ${(b[1] + sel2.p[1]) / 2 - 22} ${sel2.p}"/>` : ''}<circle class="me" cx="${b[0]}" cy="${b[1]}" r="7"/>${W.filter(
    (w) => w.p[0] < 370,
  )
    .map(
      (w) =>
        `<g data-ci="${w.i}" class="${w.ok ? '' : 'no'} ${w.lk ? 'lk2' : ''} ${now.destination === w.i ? 'on' : ''}"><circle cx="${w.p[0]}" cy="${w.p[1]}" r="15" fill="transparent"/><circle class="pt" cx="${w.p[0]}" cy="${w.p[1]}" r="5"/><text x="${w.p[0]}" y="${w.p[1] - 9}">${w.v[0]}</text></g>`,
    )
    .join(
      '',
    )}</svg></div>${sel2 ? `<div class="mu" style="border:0;grid-template-columns:minmax(0,1fr) auto"><span><b>${sel2.v[0]}</b><small>${Math.round(sel2.d)} km. ${sel2.ok ? PHR('There and back: {0}', durationText(tripTime(now.current, sel2.v))) : 'Too far for this aircraft'}${sel2.lk ? '' : '. Never linked'}</small></span><div>${sel2.ok ? `<button class="btn" id="gol">Send off</button>` : ''}</div></div>${sel2.ok ? pays(sel2.v) : ''}` : '<p>Tap a city. Real distances, real durations.</p>'}`;
};
export const lineRow = (k) => {
  const l = away(k);
  return l
    ? back(k)
      ? PHR('Back from {0}¦a plane', l.to)
      : PHR('To {0}, back in {1}', l.to, durationText(l.t + l.d - clock()))
    : '';
};
