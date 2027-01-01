import * as O from './things.js';
import { pop, rand, toast } from './base.js';
import { hero, play, player } from './character.js';
import { cap } from './fleet.js';
import { happened, quest, today } from './goals.js';
import { level } from './level.js';
import { can, pay } from './panels.js';
import { burst, puff } from './particles.js';
import { groundOf, sync } from './placed.js';
import { clock, durationText } from './routes.js';
import { game, save } from './saved.js';
import { chime, playSound } from './sounds.js';

/* Building sites: time is real, one crew per site, and the player opens the result. Production: limited, collected on the spot. */
export const PRODUCES = {
  workshop: 'metal',
  mill: 'wood',
  well: 'stone',
  turbine: 'metal',
  cafe: 'wood',
};
export const HARVEST_MS = 72e5;
export const crewsBusy = () => game.things.filter((t) => t.up).length;
export const BUILD_MS = [0, 6e5, 27e5];
export const ready = (t) =>
  PRODUCES[t.k] && t.p ? Math.min(4 * (t.l || 1) + 1, Math.floor(((clock() - t.p) / HARVEST_MS) * (t.l || 1))) : 0;
/** The next level of a building: the first one is cheap, the next ones are not. */
export const nextCost = (t) =>
  Object.fromEntries(
    Object.entries(O.T_[t.k].f).map(([k, n]) => [k, Math.round(n * [0.5, 1.3, 2][(t.l || 1) - 1 || 0])]),
  );
export function works(t) {
  const f = nextCost(t);
  if (t.up) return toast('The work is already under way');
  if (crewsBusy() >= cap('crew')) return toast('Your crew is already at work. Enlarge your island to hire another');
  if (!can(f)) return toast('You need more materials');
  pay(f);
  t.up = clock() + BUILD_MS[t.l || 1] * (t.k === 'tower' || t.k === 'lighthouse' ? 2 : 1);
  save();
  playSound('craft');
  happened('up');
  toast(PHR('Work started: ready in {0}', durationText(t.up - clock())));
  sync(false);
}
export function inaugurate(t) {
  t.up = 0;
  t.l = (t.l || 1) + 1;
  game.xp += 10;
  save();
  sync();
  burst(t.x, t.y + 5, t.z, 60, ['#ffd24a', '#fff', game.co[1]], 13, 0.7);
  chime(3);
  play(hero, 'Cheer', 1);
  player.busy = 1.6;
  pop('xp', '+10');
  toast(PHR('{0}: level {1}!', O.T_[t.k].n, t.l));
  level();
  quest();
}
export function reap(t) {
  const n = ready(t),
    m = PRODUCES[t.k];
  if (!n) return;
  t.p = clock();
  game.mat[m] = (game.mat[m] || 0) + n;
  save();
  playSound('put');
  burst(t.x, t.y + 4, t.z, 18, [O.MATS[m][1], '#fff'], 7, 0.5);
  pop(m, `+${n} (${game.mat[m]})`);
  navigator.vibrate?.(12);
  happened('collect');
}
export function harvest(v, m) {
  game.did[v.id] = today();
  game.mat[m] = (game.mat[m] || 0) + 2;
  const extra = rand() < 0.12;
  if (extra) game.mat.metal++;
  save();
  v.sh = 1;
  burst(
    v.x,
    v.y + (m === 'wood' ? 4 : 1),
    v.z,
    16,
    m === 'wood' ? ['#5fae5a', '#8fc45a', '#a8733f'] : ['#cfcac0', '#9a9184'],
    6,
    0.6,
  );
  playSound(m === 'wood' ? 'put' : 'thud');
  pop(m, `+2 (${game.mat[m]})`);
  if (extra) pop('metal', `+1 (${game.mat.metal})`);
  navigator.vibrate?.(12);
  v.s *= 0.86;
  happened(m);
}
export function water(t) {
  t.w = today();
  for (let i = 0; i < 40; i++)
    puff(
      t.x + rand() * 3 - 1.5,
      groundOf(t) + 4 + rand() * 2,
      t.z + rand() * 3 - 1.5,
      0,
      -3,
      0,
      '#7cc3ea',
      0.4,
      0.9,
      -9,
    );
  playSound('put');
  save();
  toast('Watered. It will have grown tomorrow.');
}
