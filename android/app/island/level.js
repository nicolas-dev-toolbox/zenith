import * as O from './things.js';
import { $ } from './base.js';
import { todo } from './goals.js';
import { pic } from './models.js';
import { canFit } from './museum-work.js';
import { EXPO, PIECES, STYLES } from './museum.js';
import { now } from './now.js';
import { choose } from './rewards.js';
import { game, save } from './saved.js';
import { PANELS } from './sheets.js';
import { chime } from './sounds.js';

/* Level of the island: everything that is placed counts */
export const LEVELS = [
  [0, 'Islet'],
  [30, 'Stopover'],
  [75, 'Airfield'],
  [135, 'Airport'],
  [210, 'Great stopover'],
  [300, 'Crossroads'],
  [420, 'Legend'],
];
export const indoors = () => now.view === 'hall';
export function level() {
  const p = game.xp,
    nx = LEVELS[game.lv + 1],
    lo = LEVELS[game.lv][0];
  $('lvl').innerHTML =
    `<b></b><span>${LEVELS[game.lv][1]}${nx ? ` <i><i style="width:${Math.max(4, Math.min(100, ((p - lo) / (nx[0] - lo)) * 100))}%"></i></i>` : ''}</span>`;
  $('lvl').firstChild.textContent = game.name;
  if (now.guest) {
    $('lvl').lastChild.textContent = PHR('Island of {0}', now.guest.n);
    return;
  }
  todo();
  if (nx && p >= nx[0] && $('talk').hidden && $('gift').hidden && !now.flight && !now.sel && !indoors()) {
    game.lv++;
    game.pts += 2;
    save();
    chime(3);
    choose('Your island becomes', LEVELS[game.lv][1], 2);
  }
}
/* The island gains land: the side and the landscape are chosen. */
export const UPGRADES = {
  hangar: 'One more airliner place',
  tower: 'Planes pass more often',
  workshop: 'More metal',
  cafe: 'More wood',
  mill: 'More wood',
};
PANELS.museum = () =>
  `<h2>Museum</h2><p>The machines nobody will see flying over again. Find their parts, fit them, display them.</p>${PIECES.map(
    (k) => {
      const d = EXPO[k],
        n = game.mus[k],
        p = game.part[k] || 0;
      if (n === undefined)
        return `<div class="mu lo">${pic(k)}<span><b>Wreck to discover</b><small style="color:${O.RC[d.r]}">${O.RAR[d.r]}</small></span></div>`;
      const on = game.things.some((t) => t.e === k);
      return `<div class="mu">${pic(k)}<span><b>${d.n}</b><small>${d.a}. ${n > 4 ? 'Restored' : p ? PHR('To fit: {0}', d.q[n]) : PHR('Missing: {0}', d.q[n])}</small>${p && n < 5 && !canFit(k) ? '<small>You need 2 metal</small>' : ''}<i class="pg">${d.q.map((_, i) => `<i class="${i < n ? 'on' : i < n + p ? 'ha' : ''}"></i>`).join('')}</i></span><div>${p && n < 5 ? `<button class="btn" data-fit="${k}" ${canFit(k) ? '' : 'disabled'}>Fit¦a part</button>` : ''}${on ? `<button class="btn alt" ${n > 4 && STYLES['p_' + k] ? 'data-det' : 'data-see'}="${k}">See</button>` : `<button class="btn alt" data-ex="${k}">Display</button>`}</div></div>`;
    },
  ).join('')}`;
PANELS.display = () =>
  `<h2>What do you want to display here?</h2><div class="gr">${Object.keys(EXPO)
    .filter((k) => game.mus[k] !== undefined)
    .map(
      (k) =>
        `<button class="it" data-ex="${k}" style="--r:${EXPO[k].mine ? '#0e7c86' : O.RC[EXPO[k].r]}">${pic(k)}<b>${EXPO[k].n}</b>${EXPO[k].mine ? '' : `<small>${game.mus[k]}/5</small>`}</button>`,
    )
    .join('')}</div>${now.spot && now.spot.e ? '<button class="lk" id="off">Leave it empty</button>' : ''}`;
/* Routes: an aircraft really leaves, for the real duration, and comes back with something from the city */
