/* The buildings of the island: each thing to do has one place, with its sign, its door and its page. */
import * as O from './things.js';
import * as X from './gfx.js';
import { MANY, caught } from './balloons.js';
import { $, escapeText, toast } from './base.js';
import { enterHall, player } from './character.js';
import { cap } from './fleet.js';
import { inFlight } from './flights.js';
import { height } from './gfx.js';
import { button, svg } from './icons.js';
import { islandMap } from './map.js';
import { canFit } from './museum-work.js';
import { PIECES } from './museum.js';
import { CATEGORIES } from './my-aircraft.js';
import { now } from './now.js';
import { styleRows } from './panels.js';
import { radiusOf, settle } from './placed.js';
import { back } from './routes.js';
import { game } from './saved.js';
import { PANELS } from './sheets.js';
import { camera, pointB } from './stage.js';

const HOME = [-6, -30];
/* thing: what stands on the island; page: what its door opens; at: where it is built on an island that has none. */
export const PLACES = [
  { thing: 'office', page: 'office', icon: 'paint', name: () => 'Airline office', at: [-30, -28] },
  { thing: 'hangar', page: 'cards', icon: 'hangar', name: () => 'Hangar', at: [34, -78] },
  { thing: 'tower', page: 'tower', icon: 'tower', name: () => 'Control tower', at: [104, 4] },
  { thing: 'workshop', page: 'build', icon: 'build', name: () => 'Workshop', at: [72, -34] },
  { thing: 'museum', page: 'museum', icon: 'museum', name: () => 'Museum', at: [-26, 0] },
  { thing: 'cafe', page: 'cafe', icon: 'friends', name: () => 'Café', at: [-16, 22] },
];
export const placeOf = (t) => PLACES.find((p) => p.thing === t.k);

/* How much the ground rises under a building. */
function rise(x, z, rad) {
  let low = height(x, z),
    high = low;
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? rad : rad * 1.5,
      h = height(x + Math.cos(i * 0.785) * r, z + Math.sin(i * 0.785) * r);
    low = Math.min(low, h);
    high = Math.max(high, h);
  }
  return low < 1.2 ? 99 : high - low;
}
/* Nothing under it, nothing before its door, and the other buildings at a distance: each sign stays readable. */
function free(x, z, rad) {
  const r = Math.atan2(HOME[0] - x, HOME[1] - z),
    dx = x + Math.sin(r) * (rad + 6),
    dz = z + Math.cos(r) * (rad + 6);
  return !game.things.some((t) => {
    const d = Math.hypot(t.x - x, t.z - z);
    return d < radiusOf(t) + rad || (placeOf(t) && d < 36) || Math.hypot(t.x - dx, t.z - dz) < radiusOf(t) + 3;
  });
}
/** Flat and open ground for a building, as near as possible to the place wanted. */
export function openGround(x, z, rad, steep = 1.3) {
  for (let i = 0; i < 1600; i++) {
    const q = i * 0.7,
      s = Math.sqrt(i) * 2.6,
      a = x + Math.cos(q) * s,
      b = z + Math.sin(q) * s;
    if (
      height(a, b) > 1.7 &&
      rise(a, b, rad) < steep &&
      X.mask(a, b, 0) < 20 &&
      Math.hypot(a - HOME[0], b - HOME[1]) > rad + 7 &&
      free(a, b, rad)
    )
      return [a, b];
  }
  return steep < 9 ? openGround(x, z, rad, steep * 2) : null;
}
/** Every island has its six buildings, also those begun before they existed. */
export function raisePlaces() {
  for (const p of PLACES) {
    if (game.things.some((t) => t.k === p.thing) || game.inv[p.thing] > 0) continue;
    const at = openGround(...p.at, O.T_[p.thing].rad);
    if (!at) continue;
    const [x, z] = at;
    const t = {
      k: p.thing,
      x,
      z,
      y: height(x, z),
      r: Math.atan2(HOME[0] - x, HOME[1] - z),
      c: 12,
      l: 1,
      b: Date.now(),
    };
    game.things.push(t);
    settle(t);
  }
}

/* The door: a short fade, then the room or the page. */
export function enter(p) {
  $('fade').classList.add('on');
  setTimeout(() => {
    if (now.running && !now.sheet) enterHall(p.page);
    $('fade').classList.remove('on');
  }, 420);
}

/* What is waiting inside, in a few words; the second value lights the red dot. */
const STATUS = {
  office: () => [PHR('{0}: name, colours, crew', escapeText(game.cn || 'My airline'))],
  cards: () => [
    PHR(
      '{0} of {1} places used',
      game.fleet.length,
      CATEGORIES.reduce((n, c) => n + cap(c), 0),
    ),
  ],
  tower: () => {
    const all = inFlight(),
      home = all.filter(back).length;
    return home
      ? [PHR(home > 1 ? '{0} aircraft back' : '{0} plane back', home), 1]
      : [all.length ? PHR('{0} in flight', all.length) : 'Flights, circuits, runway'];
  },
  build: () => ['Build, mix, shape the land'],
  museum: () => (PIECES.some(canFit) ? ['A part to fit', 1] : ['Old machines to restore']),
  cafe: () => ['Friends, missions, games'],
};
const tile = (page, icon, name) => {
  const [text, dot] = STATUS[page]();
  return `<button data-p="${page}" class="${dot ? 'new' : ''}" aria-label="${escapeText(name)}, ${text}">${svg(icon)}<b>${escapeText(name)}</b>${dot ? `<small>${text}</small>` : ''}</button>`;
};
/** Something to do somewhere: the dot on the button of the screen. */
export const anyNews = () => Object.keys(STATUS).some((k) => STATUS[k]()[1]);
PANELS.places = () =>
  `<h2>${svg('home')}Places</h2>${islandMap()}<div class="mt doors">${PLACES.map((p) =>
    tile(p.page, p.icon, p.name()),
  ).join('')}</div>`;

const row = (icon, name, detail, data) =>
  `<button class="go" ${data}>${svg(icon)}<span><b>${name}</b><small>${detail}</small></span>${svg('next')}</button>`;
PANELS.office = () =>
  `<h2>${svg('paint')}${escapeText(game.cn || 'My airline')}</h2><div class="lv">${game.co
    .map((c) => `<i style="background:${c}"></i>`)
    .join(
      '',
    )}</div>${row('paint', 'Name and colours', 'On the fleet, the hangar, the tower', 'id="lv"')}${row('hand', 'Uniforms and smoke', 'Yours, and those of the islanders', 'data-p="crew"')}${row('hangar', 'My fleet', PHR('{0} aircraft', game.fleet.length), 'data-p="cards"')}`;
/* Each of these pages shows what it changes, behind it. */
PANELS.surface = () =>
  `<h2>${svg('paint')}Runway</h2>${styleRows(['runway', 'lights'])}<div class="gb">${button('undo', 'Draw it elsewhere', 'id="pr"', 'alt')}</div>`;
PANELS.crew = () => `<h2>${svg('paint')}Uniforms and smoke</h2>${styleRows(['uniform', 'outfit', 'smoke'])}`;
PANELS.scenery = () => `<h2>${svg('island')}Water and air</h2>${styleRows(['water', 'air'])}`;
/** Where the camera looks while one of them is open. */
export function showcase(page) {
  const r = game.run,
    mid = (u) => [r[0] + (r[2] - r[0]) * u, r[1] + (r[3] - r[1]) * u],
    along = Math.atan2(r[0] - r[2], r[1] - r[3]);
  return {
    surface: { at: mid(0.3), d: 62, tilt: 0.42, turn: along },
    crew: { at: [player.x, player.z], d: 6.4, tilt: 0.1, turn: player.a },
    scenery: { at: [0, 0], d: 260, tilt: 0.55, turn: 0.6 },
  }[page];
}
PANELS.tower = () =>
  `<h2>${svg('tower')}Control tower</h2>${
    row(
      'send',
      'World map',
      `${PHR('{0} cities linked of {1}', game.link.length, O.CITIES.length)}${inFlight().length ? '. ' + STATUS.tower()[0] : ''}`,
      'data-p="flights"',
    ) +
    row('circuits', 'Circuits', 'Times and medals', 'data-p="circuits"') +
    row('paint', 'Runway', 'Where it is, its surface, its lights', 'data-p="surface"')
  }<p class="nt">${PHR('Balloons caught today: {0} of {1}. Fly into them.', caught().length, MANY)}</p>`;

/* Names of the buildings. */
const signs = {};
function signOf(p) {
  if (signs[p.page]) return signs[p.page];
  const e = document.createElement('button');
  e.className = 'sign';
  e.onclick = () => (Math.hypot(e.at.x - player.x, e.at.z - player.z) < 45 ? enter(p) : walkTo(e.at, p));
  $('signs').append(e);
  return (signs[p.page] = e);
}
function walkTo(t, p) {
  player.goal = { x: t.x + Math.sin(t.r) * (radiusOf(t) + 1), z: t.z + Math.cos(t.r) * (radiusOf(t) + 1) };
  toast(PHR('On the way: {0}', p.name()));
}
const standing = (p) => game.things.find((q) => q.k === p.thing);
/* One name at a time: the building close by, or the one straight ahead. Nothing otherwise. */
function aimed() {
  let best = null,
    score = 1;
  for (const p of PLACES) {
    const t = standing(p);
    if (!t) continue;
    const d = Math.hypot(t.x - player.x, t.z - player.z) - radiusOf(t),
      turn = Math.atan2(player.x - t.x, player.z - t.z) - player.cy,
      aside = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
    if (d < 3 || d > 75 || aside > 0.5) continue;
    const s = d < 16 ? d / 40 : 0.4 + aside / 0.28 + d / 300;
    if (s < score) [score, best] = [s, p];
  }
  return best;
}
export function moveSigns() {
  const box = $('signs'),
    shown = now.view === 'foot' && !now.flight && !now.sheet && !now.guest && $('talk').hidden && $('gift').hidden;
  box.hidden = !shown;
  if (!shown) return;
  const p = aimed();
  for (const q of PLACES) signOf(q).classList.toggle('on', q === p);
  if (!p) return;
  const e = signOf(p),
    t = (e.at = standing(p)),
    name = p.name();
  if (e.dataset.n !== name) {
    e.dataset.n = name;
    e.innerHTML = svg(p.icon) + escapeText(name);
  }
  pointB.set(t.x, t.y + Math.min(11, O.T_[t.k].h) + 1, t.z).project(camera);
  const top = parseFloat(getComputedStyle($('hud')).top) || 0,
    w = e.offsetWidth / 2,
    x = Math.max(w + 8, Math.min(innerWidth - w - 86, ((pointB.x + 1) / 2) * innerWidth)),
    y = Math.max(205, ((1 - pointB.y) / 2) * innerHeight - top);
  e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
}
