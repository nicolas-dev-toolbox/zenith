import * as O from './things.js';
import * as X from './gfx.js';
import { $, TAU, escapeText, pick, rand } from './base.js';
import { styleOf } from './fleet.js';
import { U, height } from './gfx.js';
import { brief, dayGift, today } from './goals.js';
import { EXPO, STYLES } from './museum.js';
import { now } from './now.js';
import { panel } from './panels.js';
import { drops } from './parcels.js';
import { sync } from './placed.js';
import { back, clock, lineRow, unload } from './routes.js';
import { game, save } from './saved.js';
import { slope } from './stage.js';
import { PRODUCES, ready, reap } from './works.js';

export function style() {
  const w = styleOf('water'),
    c = STYLES.water[1][w][2].split(',');
  if (w) {
    U.uShal.value.set(c[0]);
    U.uDeep.value.set(c[1]);
  } else {
    const k = X.CLIMATES[game.cl].w;
    U.uShal.value.set(k[0]);
    U.uDeep.value.set(k[1]);
  }
  U.uPlk.value = w === 5 ? 1 : 0;
  U.uRun.value.set(STYLES.runway[1][styleOf('runway')][2]);
  U.uStar.value = styleOf('runway') === 5 ? 1 : 0;
  U.uAur.value = styleOf('air') === 5 ? 1 : 0;
}
/* A tree only grows if it was watered, and not before the next day. */
export function grow() {
  let c = 0;
  for (const t of game.things)
    if (t.k === 'sapling' && t.w && t.w !== today() && (t.l || 1) < 3) {
      t.l = (t.l || 1) + 1;
      t.w = '';
      c++;
    }
  if (c) {
    sync();
    save();
  }
  return c;
}
export function washed(n, txt) {
  let k = 0;
  for (let i = 0; i < 500 && k < n; i++) {
    const x = rand() * 380 - 190,
      z = rand() * 380 - 190,
      h = height(x, z);
    if (h > 0.4 && h < 3.4 && slope(x, z) < 0.6) {
      drops.push({
        x,
        z,
        sx: x,
        sz: z,
        y: h,
        v: pick(O.CITIES),
        c: 1 + ((rand() * 10) | 0),
        a: rand() * TAU,
        gold: false,
        txt: !k && txt ? txt : '',
      });
      k++;
    }
  }
  return k;
}
export function morning(n, g) {
  const R0 = [],
    row = (t, s0, b, k) =>
      R0.push(
        `<div class="mu nr"><span><b>${t}</b>${s0 ? `<small>${s0}</small>` : ''}</span>${b ? `<button class="btn" data-g="${k}">${b}</button>` : ''}</div>`,
      ),
    out = Object.keys(game.line),
    reaps = game.things.filter((t) => ready(t) > 0),
    done = game.things.filter((t) => t.up && clock() >= t.up);
  for (const k of out.filter(back)) row(EXPO[k].n, lineRow(k), 'Unload', 'un:' + k);
  if (reaps.length)
    row('Production ready', reaps.map((t) => ready(t) + ' ' + O.MATS[PRODUCES[t.k]][0]).join(', '), 'Collect', 'reap');
  if (game.gift) row('Gift of the day', 'And three ideas in your notebook', 'Open', 'gift');
  for (const t of done) row(O.T_[t.k].n, 'Work finished, go and open it');
  if (game.pts) row('Extensions', PHR('{0} to place', game.pts), 'Choose', 'island');
  for (const k of out.filter((k) => !back(k))) row(EXPO[k].n, lineRow(k));
  if (n) row('On the beach', 'The sea brought a parcel');
  if (g) row('Your tree', 'It has grown');
  if (now.fire) row('A fire on the hill', 'Take what it needs to put it out');
  if (!R0.length) return brief();
  $('gift').innerHTML =
    `<div class="gc back"><small>${escapeText(game.name)}</small><b>While you were away</b><div class="nl">${R0.slice(0, 7).join('')}</div><div class="gb"><button class="btn alt" data-g="ok">See my island</button></div></div>`;
  $('gift').hidden = false;
  $('gift').onclick = (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    const q = b.dataset.g;
    $('gift').hidden = true;
    if (q === 'ok') return brief();
    if (q === 'reap') {
      reaps.forEach(reap);
      return morning(n, g);
    }
    if (q === 'island') return panel('island');
    if (q === 'gift') dayGift();
    else if (q.startsWith('un:')) {
      now.current = q.slice(3);
      unload(now.current);
    }
    const w = setInterval(() => {
      if ($('gift').hidden && !now.flight && !now.sheet) {
        clearInterval(w);
        if (Object.keys(game.line).some(back) || game.gift) morning(0, 0);
      }
    }, 700);
  };
}
/* The character: goes everywhere, sees what can be done, one button to act */
