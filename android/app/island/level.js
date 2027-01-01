import * as O from './things.js';
import { balloonReward } from './balloons.js';
import { $ } from './base.js';
import { friendReward } from './folk.js';
import { todo } from './goals.js';
import { button, svg } from './icons.js';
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
/** What is next: a new name for the island, then one step more every 150 points, without end. */
export function nextStep() {
  const nx = LEVELS[game.lv + 1];
  if (nx) return { from: LEVELS[game.lv][0], to: nx[0], name: nx[1], n: game.lv + 1 };
  const more = (game.more ||= { from: Math.max(game.xp, LEVELS[game.lv][0]), n: 0 }),
    from = more.from + more.n * 150;
  return { from, to: from + 150, name: LEVELS[game.lv][1], n: game.lv + 1 + more.n, more };
}
export const indoors = () => now.view === 'hall';
export function level() {
  const p = game.xp,
    nx = nextStep();
  $('lvl').innerHTML =
    `<b></b><span>${LEVELS[game.lv][1]}${nx.more?.n ? ' ' + nx.n : ''} <i><i style="width:${Math.max(4, Math.min(100, ((p - nx.from) / (nx.to - nx.from)) * 100))}%"></i></i></span>`;
  $('lvl').firstChild.textContent = game.name;
  if (now.guest) {
    $('lvl').lastChild.textContent = PHR('Island of {0}', now.guest.n);
    return;
  }
  todo();
  const calm = $('talk').hidden && $('gift').hidden && !now.flight && !now.sel && !now.sheet && !indoors();
  if (game.owe && calm) return choose(...game.owe);
  if (balloonReward() || friendReward(calm)) return;
  if (p < nx.to || !$('talk').hidden || !$('gift').hidden || now.flight || now.sel || indoors()) return;
  if (nx.more) nx.more.n++;
  else game.lv++;
  game.pts += nx.more ? 1 : 2;
  save();
  chime(3);
  if (nx.more) choose(PHR('Level {0}', nx.n + 1), 'Your island grows', 2);
  else choose('Your island becomes', LEVELS[game.lv][1], 2);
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
  `<h2>${svg('museum')}Museum</h2><p>Machines nobody will see flying over again. Find their parts and restore them.</p>${now.view === 'hall' ? '' : button('hangar', 'Walk inside', 'id="mw"', 'alt')}${PIECES.map(
    (k) => {
      const d = EXPO[k],
        n = game.mus[k],
        p = game.part[k] || 0;
      if (n === undefined) return '';
      const on = game.things.some((t) => t.e === k && !t.in);
      return `<div class="mu">${pic(k)}<span><b>${d.n}</b><small>${d.a}. ${n > 4 ? 'Restored' : p ? PHR('To fit: {0}', d.q[n]) : PHR('Missing: {0}', d.q[n])}</small>${p && n < 5 && !canFit(k) ? '<small>You need 2 metal</small>' : ''}<i class="pg">${d.q.map((_, i) => `<i class="${i < n ? 'on' : i < n + p ? 'ha' : ''}"></i>`).join('')}</i></span><div>${p && n < 5 ? `<button class="btn" data-fit="${k}" ${canFit(k) ? '' : 'disabled'}>Fit¦a part</button>` : ''}${on ? `<button class="btn alt" ${n > 4 && STYLES['p_' + k] ? 'data-det' : 'data-see'}="${k}">See</button><button class="btn alt" data-sh="${k}">Bring in</button>` : `<button class="btn alt" data-ex="${k}">Put outside</button>`}</div></div>`;
    },
  ).join('')}${
    PIECES.some((k) => game.mus[k] === undefined)
      ? `<h3>Wrecks to discover</h3><div class="wr">${PIECES.filter((k) => game.mus[k] === undefined)
          .map((k) => `<span>${pic(k)}<small style="color:${O.RT[EXPO[k].r]}">${O.RAR[EXPO[k].r]}</small></span>`)
          .join('')}</div><p class="nt">Their parts come from parcels, gifts and missions.</p>`
      : ''
  }`;
PANELS.display = () =>
  `<h2>What do you want to display here?</h2><div class="gr">${Object.keys(EXPO)
    .filter((k) => game.mus[k] !== undefined)
    .map(
      (k) =>
        `<button class="it" data-ex="${k}" style="--r:${EXPO[k].mine ? '#0e7c86' : O.RC[EXPO[k].r]}">${pic(k)}<b>${EXPO[k].n}</b>${EXPO[k].mine ? '' : `<small>${game.mus[k]}/5</small>`}</button>`,
    )
    .join('')}</div>${now.spot && now.spot.e ? '<button class="lk" id="off">Leave it empty</button>' : ''}`;
/* Routes: an aircraft really leaves, for the real duration, and comes back with something from the city */
