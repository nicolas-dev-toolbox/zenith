import * as O from './things.js';
import { $, TAU, icon, pick, rand, smooth1, toast } from './base.js';
import { race } from './circuits.js';
import { ringMeshes } from './courses.js';
import { land, retry } from './flight.js';
import { happened } from './goals.js';
import { endHelp } from './hints.js';
import { pic, whirl } from './models.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { can, keepY, pay } from './panels.js';
import { burst, puff } from './particles.js';
import { game, save } from './saved.js';
import { chime, playSound } from './sounds.js';
import { alt } from './stage.js';

/* Accident: the aircraft is never lost, but it has to be repaired before leaving again. */
export const REPAIR_COST = {
  light: {
    wood: 2,
    metal: 2,
  },
  heli: {
    metal: 4,
    wood: 1,
  },
  special: {
    metal: 6,
    wood: 2,
  },
  liner: {
    metal: 8,
    stone: 2,
  },
};
export function crash(why) {
  const f = now.flight;
  if (!f || f.crash) return;
  f.crash = 0.01;
  endHelp();
  const o = f.p.m.position,
    sea = alt(o.x, o.z) < 0.4;
  if (!f.race) {
    /* The rings already flown are not lost, and a quarter of the style is kept. */
    for (let i = 0; i < f.got; i++) game.mat[pick(['wood', 'stone', 'metal'])]++;
    f.kept = f.got;
    /* The first flights are for learning: Mado takes care of the aircraft. */
    if ((game.tot.fly || 0) >= 3) (game.dmg ||= {})[f.k] = 1;
    save();
  }
  playSound('engine', 0);
  playSound('boom');
  if (navigator.vibrate) navigator.vibrate([80, 40, 120]);
  toast(why);
  for (const b of ['act', 'throttle', 'hu', 'hd', 'gauge', 'tank', 'fl', 'br', 'hv']) $(b).hidden = true;
  ringMeshes.count = 0;
  now.rings = [];
  if (sea) {
    for (let i = 0; i < 70; i++) {
      const a = rand() * TAU,
        q = rand() * 7;
      puff(
        o.x + Math.cos(a) * q * 0.4,
        0.4,
        o.z + Math.sin(a) * q * 0.4,
        Math.cos(a) * q,
        7 + rand() * 12,
        Math.sin(a) * q,
        pick(['#ffffff', '#dff3f7', '#bfe3ec']),
        1.8,
        1.7,
        -15,
        0.9,
        1,
      );
    }
  } else {
    burst(o.x, o.y + 1, o.z, 40, ['#ffb347', '#ff7a2e', '#ffe08a'], 11, 1.4);
    for (let i = 0; i < 12; i++)
      puff(
        o.x + rand() * 4 - 2,
        o.y + 1 + rand() * 2,
        o.z + rand() * 4 - 2,
        rand() * 5 - 2.5,
        2 + rand() * 5,
        rand() * 5 - 2.5,
        pick(['#4a4644', '#6b6663', '#35312f']),
        2.4,
        2.8,
        0,
        0.42,
        2,
      );
  }
}
/* The aircraft still flies: one tap, and it is on its final approach. */
function again(k, f) {
  $('gift').innerHTML =
    `<div class="gc"><small>It happens to the best pilots</small>${pic(k)}<b>Mado has repaired it</b><p>${f.kept ? PHR('Rings kept: {0}, one material for each.', f.kept) : 'Nothing is lost.'}</p><div class="gb"><button class="btn" data-g="again">${f.heli ? 'Fly again' : 'Try the landing again'}</button><button class="btn alt" data-g="ok">Later</button></div></div>`;
  $('gift').hidden = false;
  $('gift').onclick = (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    $('gift').hidden = true;
    if (b.dataset.g === 'again') retry(k);
  };
}
export function wreck(dt) {
  const f = now.flight,
    o = f.p.m.position;
  f.crash += dt;
  if (alt(o.x, o.z) < 0.4) {
    o.y -= dt * 0.9;
    f.p.m.rotation.x += dt * 0.12;
    if (rand() < dt * 14) puff(o.x + rand() * 3 - 1.5, 0.2, o.z + rand() * 3 - 1.5, 0, 1.4, 0, '#eaf7f8', 0.7, 1);
  } else if (rand() < dt * 8)
    puff(
      o.x + rand() * 2 - 1,
      o.y + 1,
      o.z + rand() * 2 - 1,
      0.8,
      3.4,
      0.4,
      pick(['#4a4644', '#6b6663']),
      1.7,
      3,
      0,
      0.4,
      1.5,
    );
  f.p.m.rpm = smooth1(f.p.m.rpm, 0, 3, dt);
  whirl(f.p.m, dt);
  if (f.crash > 2.3) {
    const k = f.k;
    if (f.race) {
      const n = f.race.n;
      f.crash = 0;
      return race(k, n);
    }
    land(-1);
    setTimeout(() => {
      const fine = !game.dmg?.[k];
      if (fine) return again(k, f);
      $('gift').innerHTML =
        `<div class="gc"><small>Nothing broken but the aircraft</small>${pic(k)}<b>To repair</b><p>${PHR('{0} is waiting at its place.', EXPO[k].n)} You need:</p><div class="ms">${Object.entries(
          REPAIR_COST[EXPO[k].cat],
        )
          .map(
            ([m, n]) =>
              `<span>${icon(m)}${O.MATS[m][0]}<b>${n}</b>${(game.mat[m] || 0) >= n ? '' : `<small>${PHR('you have {0}', game.mat[m] || 0)}</small>`}</span>`,
          )
          .join('')}</div><div class="gb"><button class="btn" data-g="ok">All right</button></div></div>`;
      $('gift').hidden = false;
      $('gift').onclick = (e) => {
        if (e.target.closest('button')) $('gift').hidden = true;
      };
    }, 500);
  }
}
export function repair(k) {
  const c = REPAIR_COST[EXPO[k].cat];
  if (!can(c))
    return toast(
      PHR(
        'You are missing: {0}',
        Object.entries(c)
          .filter(([m, n]) => (game.mat[m] || 0) < n)
          .map(([m, n]) => n - (game.mat[m] || 0) + ' ' + O.MATS[m][0])
          .join(', '),
      ),
    );
  pay(c);
  delete game.dmg[k];
  save();
  const t = game.things.find((t) => t.e === k);
  if (t) burst(t.x, t.y + 2, t.z, 34, ['#ffd24a', '#ffffff', '#ff9a2e'], 8, 0.5);
  playSound('craft');
  chime(2);
  happened('repaired');
  toast(PHR('{0} is as good as new', EXPO[k].n));
  if (now.sheet) keepY();
}
/* Hitting a building in flight is an accident. */
