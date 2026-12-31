/* My aircraft: what is on the island and the places left, or the whole collection to pick from. */
import { escapeText } from './base.js';
import { cap, deploy, used } from './fleet.js';
import { button, svg } from './icons.js';
import { pic } from './models.js';
import { CAPS, EXPO } from './museum.js';
import { now } from './now.js';
import { keepY } from './panels.js';
import { away, back, lineRow } from './routes.js';
import { game } from './saved.js';
import { PANELS } from './sheets.js';

const CATEGORIES = ['light', 'heli', 'liner', 'special'],
  view = { tab: '', query: '' };
const onIsland = (k) => game.fleet.includes(k);
const room = (c) => cap(c) - used(c);
const freeText = (c) => (room(c) > 0 ? PHR(room(c) > 1 ? '{0} free places' : '{0} free place', room(c)) : 'Full');
const heading = (c) => `<h3>${svg(c)}${CAPS[c][0]} <small>${freeText(c)}</small></h3>`;

const row = (k, detail, buttons, one = '') =>
  `<div class="mr ${one}"><button class="mp" data-det="${k}">${pic(k)}<span><b>${escapeText(EXPO[k].n)}</b><small>${detail}</small></span></button><div class="ac">${buttons}</div></div>`;

function stateOf(k) {
  return lineRow(k) || (game.dmg?.[k] ? 'To repair' : 'Ready to go');
}
function actions(k) {
  if (back(k)) return button('unload', 'Unload', `data-un="${k}"`);
  if (away(k)) return '';
  const first = game.dmg?.[k] ? button('repair', 'Repair', `data-fx="${k}"`) : button('fly', 'Fly', `data-go="${k}"`),
    route = game.dmg?.[k] ? '' : button('send', 'Send¦on a route', `data-li="${k}"`, 'alt');
  return first + route + button('remove', 'Put away', `data-in="${k}"`, 'alt');
}
function mine() {
  return CATEGORIES.map((c) => {
    const L = game.fleet.filter((k) => EXPO[k].cat === c);
    return `${heading(c)}${L.map((k) => row(k, stateOf(k), actions(k))).join('')}${
      room(c) > 0 ? `<button class="fr" data-ct="${c}">${svg('add')}Free place<b>Choose</b></button>` : ''
    }`;
  }).join('');
}
const plain = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '');
function addButton(k) {
  if (onIsland(k)) return `<span class="ok">${svg('check')}On the island</span>`;
  return room(EXPO[k].cat) > 0
    ? button('add', 'Add¦to the island', `data-in="${k}"`)
    : `<span class="no">${svg('lock')}No place left</span>`;
}
function collection() {
  const all = Object.keys(EXPO).filter((k) => EXPO[k].mine && Col.has('t', k)),
    found = all.filter((k) => plain(EXPO[k].n + k).includes(plain(view.query)));
  if (!all.length)
    return '<p class="nt">No aircraft yet. The first one arrives as soon as it passes above you, in the Sky tab.</p>';
  return `<input id="mq" type="search" placeholder="Search" aria-label="Search" value="${escapeText(view.query)}">${CATEGORIES.map(
    (c) => {
      const L = found.filter((k) => EXPO[k].cat === c).sort((a, b) => EXPO[a].n.localeCompare(EXPO[b].n));
      return L.length
        ? `<div id="c-${c}"></div>${heading(c)}${L.map((k) => row(k, k, addButton(k), 'one')).join('')}`
        : '';
    },
  ).join('')}${found.length ? '' : '<p class="nt">Nothing with this name.</p>'}`;
}
PANELS.cards = () => {
  const tab = view.tab || (game.fleet.length ? 'mine' : 'all'),
    count = Object.keys(EXPO).filter((k) => EXPO[k].mine && Col.has('t', k)).length,
    tabs = [
      ['mine', 'On my island', game.fleet.length],
      ['all', 'My cards', count],
    ];
  return `<h2>${svg('fleet')}My fleet</h2><div class="tw">${tabs
    .map(
      ([id, name, n]) =>
        `<button data-mt="${id}" class="${tab === id ? 'on' : ''}">${name}<small>${n}</small></button>`,
    )
    .join('')}</div>${tab === 'mine' ? mine() : collection()}${
    tab === 'mine' ? '<button class="lk" data-p="island">Get more places</button>' : ''
  }`;
};
/** Taps of this panel. true: it was one of them. */
export function myAircraftClick(d, sheet) {
  if (d.mt) {
    view.tab = d.mt;
    keepY();
    sheet.scrollTop = 0;
  } else if (d.ct) {
    view.tab = 'all';
    view.query = '';
    keepY();
    sheet.querySelector('#c-' + d.ct)?.scrollIntoView();
  } else if (d.in) {
    deploy(d.in);
    view.tab ||= 'all';
    keepY();
  } else return false;
  return true;
}
export function search(input) {
  view.query = input.value;
  const at = input.selectionStart,
    box = input.closest('#sheet');
  keepY();
  const next = box.querySelector('#mq');
  next.focus();
  next.setSelectionRange(at, at);
}
/** Opens on the collection: nothing on the island yet, or a goal that asks for an aircraft. */
export const showCollection = () => {
  view.tab = 'all';
  now.sheet = null;
};
