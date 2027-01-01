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
import { LEVELS } from './level.js';
import { canFit } from './museum-work.js';
import { PIECES } from './museum.js';
import { CATEGORIES } from './my-aircraft.js';
import { now } from './now.js';
import { panel, styleRows } from './panels.js';
import { radiusOf, settle } from './placed.js';
import { back } from './routes.js';
import { game } from './saved.js';
import { PANELS } from './sheets.js';
import { camera, pointB } from './stage.js';

const HOME = [-6, -30];
/* thing: what stands on the island; page: what its door opens; at: where it is built on an island that has none. */
export const PLACES = [
  { thing: 'office', page: 'office', icon: 'paint', name: () => game.cn || 'My airline', at: [-30, -28] },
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

/* Two of them have a real room to walk in; its board opens the same page. */
const ROOMS = { cards: 1, museum: 1 };
/* The door: a short fade, then the room or the page. */
export function enter(p) {
  $('fade').classList.add('on');
  setTimeout(() => {
    if (now.running && !now.sheet) ROOMS[p.page] ? enterHall(p.page === 'museum') : panel(p.page);
    $('fade').classList.remove('on');
  }, 420);
}

/* What is waiting inside, in a few words; the second value lights the red dot. */
const STATUS = {
  office: () => ['Name, colours, crew'],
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
  island: () =>
    game.pts
      ? [PHR(game.pts > 1 ? '{0} extensions to place' : '{0} extension to place', game.pts), 1]
      : [LEVELS[game.lv][1]],
};
const tile = (page, icon, name) => {
  const [text, dot] = STATUS[page]();
  return `<button data-p="${page}" class="${dot ? 'new' : ''}">${svg(icon)}<b>${escapeText(name)}</b><small>${text}</small></button>`;
};
/** Something to do somewhere: the dot on the button of the screen. */
export const anyNews = () => Object.keys(STATUS).some((k) => STATUS[k]()[1]);
PANELS.places = () =>
  `<h2>${svg('home')}Places</h2><p>Each building has its own purpose. Walk in through the door, or choose it here.</p><div class="mt">${
    PLACES.map((p) => tile(p.page, p.icon, p.name())).join('') + tile('island', 'island', game.name)
  }</div>`;

const row = (icon, name, detail, data) =>
  `<button class="go" ${data}>${svg(icon)}<span><b>${name}</b><small>${detail}</small></span>${svg('next')}</button>`;
PANELS.office = () =>
  `<h2>${svg('paint')}${escapeText(game.cn || 'My airline')}</h2><div class="lv">${game.co
    .map((c) => `<i style="background:${c}"></i>`)
    .join(
      '',
    )}<span>Your colours are on the fleet, the hangar and the tower.</span></div>${button('paint', 'Name and colours', 'id="lv"')}${styleRows(['uniform', 'outfit', 'smoke'])}`;
PANELS.tower = () =>
  `<h2>${svg('tower')}Control tower</h2>${
    row(
      'send',
      'Flights',
      inFlight().length ? STATUS.tower()[0] : 'Follow your aircraft on the map',
      'data-p="flights"',
    ) +
    row('circuits', 'Circuits', 'Times and medals', 'data-p="circuits"') +
    `<div class="go">${svg('games')}<span><b>Balloons of the day</b><small>${PHR('Fly into them: {0} of {1}', caught().length, MANY)}</small></span></div>` +
    row('undo', 'Redraw the runway', 'Drag from one end to the other', 'id="pr"')
  }<h3>Cities<small> ${PHR('{0} of {1}', game.link.length, O.CITIES.length)}</small></h3><div class="ci">${O.CITIES.map(
    (v) => `<span class="${game.link.includes(v[0]) ? 'on' : ''}">${v[0]}</span>`,
  ).join(
    '',
  )}</div><p class="nt">An aircraft sent to a city links it to your island and brings something back.</p>${styleRows(['runway', 'lights'])}`;

/* Signs: above each building, always the same size, faint when it is far. */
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
export function moveSigns() {
  const box = $('signs'),
    shown = now.view === 'foot' && !now.flight && !now.sheet && !now.guest && $('talk').hidden && $('gift').hidden;
  box.hidden = !shown;
  if (!shown) return;
  const taken = [];
  for (const p of PLACES) {
    const e = signOf(p),
      t = game.things.find((q) => q.k === p.thing);
    e.hidden = true;
    if (!t) continue;
    const d = Math.hypot(t.x - player.x, t.z - player.z);
    pointB.set(t.x, t.y + Math.min(11, O.T_[t.k].h) + 1.5, t.z).project(camera);
    if (d > 130 || d < radiusOf(t) + 4 || pointB.z > 1 || Math.abs(pointB.x) > 1.1 || pointB.y < -0.4) continue;
    e.hidden = false;
    e.at = t;
    const name = p.name();
    if (e.dataset.n !== name) {
      e.dataset.n = name;
      e.innerHTML = svg(p.icon) + escapeText(name);
    }
    const top = parseFloat(getComputedStyle($('hud')).top) || 0,
      w = e.offsetWidth / 2,
      x = Math.max(w + 8, Math.min(innerWidth - w - 86, ((pointB.x + 1) / 2) * innerWidth));
    let y = Math.max(205, ((1 - pointB.y) / 2) * innerHeight - top);
    while (taken.some((q) => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < 48)) y += 50;
    taken.push([x, y, w]);
    e.style.opacity = d < 60 ? 1 : 0.75;
    e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%) scale(${d < 40 ? 1 : 0.86})`;
  }
}
