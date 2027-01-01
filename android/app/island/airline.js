/* The airline (name, colours, cities, runway) and the page of one aircraft. */
import { REPAIR_COST } from './accidents.js';
import { escapeText, icon } from './base.js';
import { button } from './icons.js';
import { pic } from './models.js';
import { EXPO, STYLES } from './museum.js';
import { now } from './now.js';
import { styleRows } from './panels.js';
import { away, back, lineRow } from './routes.js';
import { game } from './saved.js';
import { PANELS } from './sheets.js';
import { isInside } from './shelter.js';

const line = (buttons) => `<div class="gb left">${buttons}</div>`;

function commands(k, d) {
  const here = game.fleet.includes(k),
    broken = game.dmg?.[k];
  if (back(k)) return line(button('unload', 'Unload', `data-un="${k}"`));
  if (away(k)) return '';
  const fly = broken
    ? button('repair', 'Repair', `data-fx="${k}"`)
    : button('fly', here ? 'Fly' : 'Bring in and fly', `data-go="${k}"`);
  return line(
    fly +
      (here && !broken && d.trip ? button('send', 'Send on a route', `data-li="${k}"`, 'alt') : '') +
      (here && !broken && now.view !== 'hall'
        ? button(
            isInside(k) ? 'exit' : 'hangar',
            isInside(k) ? 'Park it outside' : 'Put it in the hangar',
            `data-sh="${k}"`,
            'alt',
          )
        : '') +
      button(here ? 'remove' : 'add', here ? 'Put away' : 'Just bring in', `data-sw="${k}"`, 'alt'),
  );
}
const repairCost = (d) =>
  `<div class="win"><b>To repair</b><div class="ms">${Object.entries(REPAIR_COST[d.cat])
    .map(
      ([m, n]) =>
        `<span>${icon(m)}<b>${n}</b>${(game.mat[m] || 0) >= n ? '' : `<small>${PHR('you have {0}', game.mat[m] || 0)}</small>`}</span>`,
    )
    .join('')}</div></div>`;
PANELS.aircraft = () => {
  const k = now.current,
    d = EXPO[k],
    restored = game.mus[k] > 4,
    ready = d.mine && game.fleet.includes(k) && !away(k) && !game.dmg?.[k];
  return `<h2>${escapeText(d.n)}</h2>${pic(k).replace('class="', 'class="hero ')}${
    away(k) ? `<p>${lineRow(k)}.</p>` : ''
  }${d.mine ? commands(k, d) : ''}${game.dmg?.[k] ? repairCost(d) : ''}${
    d.t
      ? `<p>${restored ? d.t : PHR('Being restored: {0} parts of 5. Missing: {1}', game.mus[k] || 0, d.q[game.mus[k] || 0])}</p>`
      : ''
  }${STYLES['p_' + k] && (d.mine || restored) ? styleRows(['p_' + k]) : ''}`;
};
