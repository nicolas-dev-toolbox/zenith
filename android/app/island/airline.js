/* The airline (name, colours, cities, runway) and the page of one aircraft. */
import * as O from './things.js';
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

const line = (buttons) => `<div class="gb left">${buttons}</div>`;

PANELS.airline = () =>
  `<h2>${game.cn ? escapeText(game.cn) : 'My airline'}</h2>${line(
    button('fleet', 'My fleet', 'data-p="cards"') +
      button('paint', 'Name and colours', 'id="lv"', 'alt') +
      button('hangar', 'Visit the hangar', 'id="hl"', 'alt'),
  )}<h3>Cities</h3><p>${PHR(
    game.link.length > 1 ? '{0} cities linked of {1}.' : '{0} city linked of {1}.',
    game.link.length,
    O.CITIES.length,
  )} An aircraft sent on a route really leaves, and brings something back.</p><h3>My runway</h3>${line(
    button('undo', 'Redraw the runway', 'id="pr"', 'alt'),
  )}`;

function commands(k, d) {
  const here = game.fleet.includes(k),
    broken = game.dmg?.[k];
  if (back(k)) return line(button('unload', 'Unload', `data-un="${k}"`));
  if (away(k)) return '';
  const fly = broken
    ? button('repair', 'Repair', `data-fx="${k}"`)
    : button('fly', here ? 'Fly' : 'Bring in and fly', `data-go="${k}"`);
  return line(
    (now.view === 'hall' ? '' : fly) +
      (here && !broken && d.trip ? button('send', 'Send on a route', `data-li="${k}"`, 'alt') : '') +
      button(here ? 'remove' : 'add', here ? 'Put away' : 'Just bring in', `data-sw="${k}"`, 'alt'),
  );
}
const repairCost = (d) =>
  `<div class="win"><b>To repair</b><div class="ms">${Object.entries(REPAIR_COST[d.cat])
    .map(([m, n]) => `<span>${icon(m)}${game.mat[m] || 0}/${n}</span>`)
    .join('')}</div></div>`;
const GAINS = `<div class="win"><b>In flight, you earn</b><div class="ms"><span>${icon('ring')}One material per ring</span><span>${icon('xp')}up to +14 for the course</span><span>${icon('metal')}up to +6 for a good landing</span></div><p class="nt">You must land gently on the runway for all of it to count.</p></div>`;

PANELS.aircraft = () => {
  const k = now.current,
    d = EXPO[k],
    restored = game.mus[k] > 4,
    ready = d.mine && game.fleet.includes(k) && !away(k) && !game.dmg?.[k];
  return `<h2>${escapeText(d.n)}</h2>${pic(k).replace('class="', 'class="hero ')}${
    away(k) ? `<p>${lineRow(k)}.</p>` : ''
  }${d.mine ? commands(k, d) : ''}${game.dmg?.[k] ? repairCost(d) : ''}${ready ? GAINS : ''}${
    d.t
      ? `<p>${restored ? d.t : PHR('Being restored: {0} parts of 5. Missing: {1}', game.mus[k] || 0, d.q[game.mus[k] || 0])}</p>`
      : ''
  }${STYLES['p_' + k] && (d.mine || restored) ? styleRows(['p_' + k]) : ''}`;
};
