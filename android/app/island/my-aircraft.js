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
import { isInside } from './shelter.js';

export const CATEGORIES = ['liner', 'light', 'heli', 'special'],
  SORTS = [
    ['rare', 'Rarest'],
    ['seen', 'Most seen'],
    ['name', 'Name'],
  ],
  view = { tab: '', query: '', only: '', sort: 'rare' };
const onIsland = (k) => game.fleet.includes(k);
export const roomIn = (c) => cap(c) - used(c);
const freeText = (c) => (roomIn(c) > 0 ? PHR(roomIn(c) > 1 ? '{0} free places' : '{0} free place', roomIn(c)) : 'Full');
const heading = (c) => `<h3>${svg(c)}${CAPS[c][0]} <small>${freeText(c)}</small></h3>`;

const row = (k, detail, buttons, one = '') =>
  `<div class="mr ${one}"><button class="mp" data-det="${k}">${pic(k)}<span><b>${escapeText(EXPO[k].n)}</b><small>${detail}</small></span></button><div class="ac">${buttons}</div></div>`;

function stateOf(k) {
  return lineRow(k) || (game.dmg?.[k] ? 'To repair' : 'Ready to go');
}
function actions(k) {
  if (back(k)) return button('unload', 'Unload', `data-un="${k}"`);
  if (away(k)) return button('send', 'Follow', `data-fo="${k}"`);
  const first = game.dmg?.[k] ? button('repair', 'Repair', `data-fx="${k}"`) : button('fly', 'Fly', `data-go="${k}"`),
    route = game.dmg?.[k] ? '' : button('send', 'Send¦on a route', `data-li="${k}"`, 'alt');
  /* Outside, it can be put away in the hangar; inside, it can only leave the island. */
  return (
    first +
    route +
    (isInside(k)
      ? button('remove', 'Remove', `data-in="${k}"`, 'alt')
      : button('hangar', 'Put away', `data-sh="${k}"`, 'alt'))
  );
}
/** Those that are here: the others are on the world map until they come back. */
const here = () => game.fleet.filter((k) => !away(k) || back(k));
function gone() {
  const n = game.fleet.length - here().length;
  return n
    ? `<button class="fr" data-p="flights">${svg('send')}${PHR('In flight: {0}', n)}<b>World map</b></button>`
    : '';
}
function mine() {
  const list = CATEGORIES.map((c) => {
    const L = here().filter((k) => EXPO[k]?.cat === c);
    return `${heading(c)}${L.map((k) => row(k, stateOf(k), actions(k))).join('')}${
      roomIn(c) > 0 ? `<button class="fr" data-ct="${c}">${svg('add')}Free place<b>Choose</b></button>` : ''
    }`;
  }).join('');
  return gone() + list;
}
const plain = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '');
function addButton(k) {
  if (onIsland(k)) return `<span class="ok">${svg('check')}On the island</span>`;
  return roomIn(EXPO[k].cat) > 0
    ? button('add', 'Add¦to the island', `data-in="${k}"`)
    : `<span class="no">${svg('lock')}No place left</span>`;
}
const ORDER = {
  rare: (a, b) => Game.r('t', b) - Game.r('t', a),
  seen: (a, b) => Col.all('t')[b].n - Col.all('t')[a].n,
  name: () => 0,
};
const byName = (a, b) => EXPO[a].n.localeCompare(EXPO[b].n);
const cards = () => Object.keys(EXPO).filter((k) => EXPO[k].mine && Col.has('t', k));
function filters(all) {
  const one = (c, name, n) =>
    `<button data-mf="${c}" class="${view.only === c ? 'on' : ''}">${c ? svg(c) : ''}${name}<small>${n}</small></button>`;
  return `<div class="tabs mf">${one('', 'All', all.length)}${CATEGORIES.map((c) =>
    one(c, CAPS[c][0], all.filter((k) => EXPO[k].cat === c).length),
  ).join('')}</div>`;
}
function collection() {
  const all = cards(),
    found = all
      .filter((k) => (!view.only || EXPO[k].cat === view.only) && plain(EXPO[k].n + k).includes(plain(view.query)))
      .sort((a, b) => ORDER[view.sort](a, b) || byName(a, b));
  if (!all.length)
    return '<p class="nt">No aircraft yet. The first one arrives as soon as it passes above you, in the Sky tab.</p>';
  const at = SORTS.findIndex((q) => q[0] === view.sort);
  return `<div class="fd"><input id="mq" type="search" placeholder="Search" aria-label="Search" value="${escapeText(view.query)}"><button data-mo="${SORTS[(at + 1) % SORTS.length][0]}" aria-label="${PHR('Sorted by: {0}', SORTS[at][1])}">${svg('sort')}${SORTS[at][1]}</button></div>${filters(all)}${
    view.only ? heading(view.only) : ''
  }${found.map((k) => row(k, CAPS[EXPO[k].cat][0], addButton(k), 'one')).join('')}${
    found.length ? '' : '<p class="nt">No card here.</p>'
  }`;
}
PANELS.cards = () => {
  const tab = view.tab || (game.fleet.length ? 'mine' : 'all'),
    count = cards().length,
    tabs = [
      ['mine', 'In the hangar', here().length],
      ['all', 'My cards', count],
    ];
  return `<h2>${svg('hangar')}Hangar</h2><div class="tw">${tabs
    .map(
      ([id, name, n]) =>
        `<button data-mt="${id}" class="${tab === id ? 'on' : ''}">${name}<small>${n}</small></button>`,
    )
    .join('')}</div>${tab === 'mine' ? mine() : collection()}${
    tab === 'mine'
      ? `<div class="ac">${button('hangar', 'Walk inside', 'id="hl"', 'alt')}${button('add', 'Get more places', 'data-p="island"', 'alt')}</div>`
      : ''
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
    view.only = d.ct;
    keepY();
    sheet.scrollTop = 0;
  } else if (d.mf !== undefined || d.mo) {
    if (d.mo) view.sort = d.mo;
    else view.only = d.mf;
    const x = sheet.querySelector('.mf').scrollLeft;
    keepY();
    sheet.querySelector('.mf').scrollLeft = x;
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
/** Opens on the aircraft that are here. */
export const toSend = () => {
  view.tab = 'mine';
};
/** Opens on the collection: nothing on the island yet, or a goal that asks for an aircraft. */
export const showCollection = () => {
  view.tab = 'all';
  now.sheet = null;
};
