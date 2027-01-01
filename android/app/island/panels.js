import * as O from './things.js';
import * as T from 'three';
import * as X from './gfx.js';
import { repair } from './accidents.js';
import { $, COL, icon, pick, placeMessage, rand, toast } from './base.js';
import { cut, enterHall, hud, leaveHall, player, stick, switchView } from './character.js';
import { extensionClick, race } from './circuits.js';
import { cap, deploy, styleOf } from './fleet.js';
import { takeoff } from './flight.js';
import { flightsClick } from './flights.js';
import { APP_PAGES } from './games.js';
import { allowed, half, select, withNeighbours } from './gestures.js';
import { height, limit } from './gfx.js';
import { brief, dayGift, happened, quest, today, todo } from './goals.js';
import { guestClick } from './guest.js';
import { button, svg } from './icons.js';
import { level } from './level.js';
import { hour } from './life.js';
import { company, livery } from './livery.js';
import { style } from './looks.js';
import { ask } from './mado.js';
import { mapClick } from './map.js';
import { expose, fetchExpo, look, place3, shown } from './models.js';
import { hang, makeStand, mount } from './museum-work.js';
import { EXPO, STYLES, swatch } from './museum.js';
import { myAircraftClick, search } from './my-aircraft.js';
import { now } from './now.js';
import { gift } from './parcels.js';
import { burst, puff } from './particles.js';
import { geo, groundOf, heavy, radiusOf, seat, sync } from './placed.js';
import { showcase } from './places.js';
import { plantAll } from './plants.js';
import { quality } from './quality.js';
import { MILESTONES, choose, ownsStyle } from './rewards.js';
import { rivalsClick } from './rivals.js';
import { clock, durationText, remindMe, send, unload } from './routes.js';
import { KEY, game, save } from './saved.js';
import { TOOLS, extend, keep, plots, snapshot, undo, undoUi } from './shaping.js';
import { PANELS } from './sheets.js';
import { bringIn, isInside, takeOut } from './shelter.js';
import { chime, playSound, sound } from './sounds.js';
import { spotFor } from './spots.js';
import { eye, slope } from './stage.js';
import { begin } from './start.js';
import { leave } from './visit.js';
import { PRODUCES, nextCost, works } from './works.js';

now.sheet = null;
export const thumbnails = {};
export const thumbnail = (k) => thumbnails[k] || cutOut(k);
/* All the objects are drawn at once on one large sheet, read back a single time: reading each one apart makes the phone wait for a whole frame of the island. */
const TILE = 144,
  ROW = 12;
let sheetOf = null;
/* Cut from the sheet the first time it is shown. */
function cutOut(k) {
  const i = sheetOf ? sheetOf.L.indexOf(k) : -1;
  if (i < 0) return '';
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  c.getContext('2d').drawImage(sheetOf.c, (i % ROW) * -TILE, ((i / ROW) | 0) * -TILE);
  return (thumbnails[k] = c.toDataURL('image/webp', 0.85));
}
export function drawThumbnails() {
  const L = Object.keys(O.T_),
    w = ROW * TILE,
    h = Math.ceil(L.length / ROW) * TILE,
    r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
    s = new T.Scene(),
    c = new T.PerspectiveCamera(24, 1, 0.1, 200),
    l = new T.DirectionalLight('#fff2dc', 3),
    n = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  r.setSize(w, h, false);
  r.setScissorTest(true);
  l.position.set(3, 6, 5);
  s.add(l, new T.HemisphereLight('#fff', '#9fb4bd', 1.9));
  L.forEach((k, i) => {
    const g = geo(k, 1),
      m = new T.Mesh(g, n),
      b = g.boundingSphere,
      at = [(i % ROW) * TILE, h - (((i / ROW) | 0) + 1) * TILE, TILE, TILE];
    s.add(m);
    c.position.set(b.center.x + b.radius * 2.5, b.center.y + b.radius * 1.7, b.center.z + b.radius * 3.9);
    c.lookAt(b.center);
    r.setViewport(...at);
    r.setScissor(...at);
    r.render(s, c);
    s.remove(m);
  });
  const copy = document.createElement('canvas');
  copy.width = w;
  copy.height = h;
  copy.getContext('2d', { willReadFrequently: true }).drawImage(r.domElement, 0, 0);
  sheetOf = { c: copy, L };
  n.dispose();
  r.dispose();
  r.forceContextLoss();
}
export const cost = (f) =>
  Object.entries(f)
    .map(
      ([k, n]) =>
        `<span class="${(game.mat[k] || 0) >= n ? '' : 'no'}">${icon(k)}<b>${n}</b>${(game.mat[k] || 0) >= n ? '' : `<small>${PHR('you have {0}', game.mat[k] || 0)}</small>`}</span>`,
    )
    .join('');
export const can = (f) => Object.entries(f).every(([k, n]) => (game.mat[k] || 0) >= n);
export const pay = (f) => {
  for (const k in f) game.mat[k] -= f[k];
};
export const matbar = () =>
  `<div class="wa one"><div class="mb">${Object.entries(O.MATS)
    .map(([k, m]) => `<span aria-label="${m[0]}">${icon(k)}<b>${game.mat[k] || 0}</b></span>`)
    .join('')}</div><button class="ho" data-ask="mats" aria-label="How do I get more?">${svg('help')}</button></div>`;
/** How to get more of what is missing: Mado explains it and shows the place. */
export const howTo = (topic) => `<button class="lk ho" data-ask="${topic}">${svg('help')}How do I get more?</button>`;
export const segments = (id, L, v) =>
  `<div class="seg" data-s="${id}">${L.map(([k, n]) => `<button data-v="${k}" class="${String(k) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
/** A setting that is on or off. */
export const toggle = (id, name, on, detail = '') =>
  `<div class="tg" data-s="${id}"><span><b>${name}</b>${detail ? `<small>${detail}</small>` : ''}</span><button role="switch" aria-checked="${on}" aria-label="${name}" data-v="${on ? 0 : 1}" class="${on ? 'on' : ''}"></button></div>`;
export const swatches = (id, L, v) =>
  `<div class="sw" data-s="${id}">${L.map((c, i) => `<button data-v="${i}" class="${i === v ? 'on' : ''}" style="--c:${c}" aria-label="${PHR('Colour {0}', i + 1)}"></button>`).join('')}</div>`;
now.category = 'Garden';
now.nameTimer = 0;
now.mixing = [null, null];
now.current = '';
export const COL2 = [
  '#0f4c81',
  '#123440',
  '#0e7c86',
  '#2f8f63',
  '#a9cf7a',
  '#ffd166',
  '#ff8a3d',
  '#e8513c',
  '#a8233a',
  '#f3a9c5',
  '#8b45c9',
  '#7cc3ea',
  '#ffffff',
  '#54616b',
  '#c9d3da',
  '#a9b4bb',
  '#f6f1e7',
  '#24305e',
];
/* Ready-made airlines: fuselage, tail, stripe, name. */
export const LIVERIES = [
  ['#ffffff', '#0f4c81', '#ffd166', '#0f4c81'],
  ['#f6f1e7', '#a8233a', '#123440', '#123440'],
  ['#ffffff', '#0e7c86', '#a9cf7a', '#0e7c86'],
  ['#ffd166', '#e8513c', '#ffffff', '#a8233a'],
  ['#24305e', '#ff8a3d', '#ffffff', '#ffffff'],
  ['#ffffff', '#8b45c9', '#f3a9c5', '#8b45c9'],
];
export const styleRows = (K) =>
  K.map(
    (k) =>
      `<h3>${STYLES[k][0]} <small>${STYLES[k][1][styleOf(k)][0]}</small></h3><div class="sl" data-sl="${k}">${STYLES[k][1].map((o, i) => (ownsStyle(k, i) ? `<button data-i="${i}" class="${styleOf(k) === i ? 'on' : ''}"><i style="background:${swatch(o[2])}"></i>${o[0]}</button>` : `<button data-i="${i}" class="lo"><i style="background:${swatch(o[2])}"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/></svg></i>${o[0]}<em style="color:${O.RT[o[1]]}">${O.RAR[o[1]]}</em></button>`)).join('')}</div>`,
  ).join('');
/* The four tables of the workshop. */
export const workshopTabs = (on) =>
  segments(
    'go',
    [
      ['build', 'Objects'],
      ['mixes', 'Mixes'],
      ['upgrades', 'Improve'],
      ['terrain', 'Land'],
    ],
    on,
  );
Object.assign(PANELS, {
  menu: () =>
    `<h2>${svg('menu')}Menu</h2>${[
      ['notebook', 'book', 'Notebook', game.gift ? 'A gift to open' : 'Goals of the day', game.gift],
      ['settings', 'gear', 'Settings', 'Sound, time, quality'],
      ['quit', 'exit', 'Leave the island', 'Back to the sky'],
    ]
      .map(
        ([page, icon, name, text, dot]) =>
          `<button class="go ${dot ? 'new' : ''}" data-p="${page}">${svg(icon)}<span><b>${name}</b><small>${text}</small></span>${svg('next')}</button>`,
      )
      .join('')}`,
  quit: () =>
    `<h2>Leave the island?</h2><p>Everything is saved: you will find it as you leave it.</p><div class="ac">${button('back', 'Leave¦the island', 'id="bye"')}${button('home', 'Stay', 'id="stay"', 'alt')}</div>`,
  build: () => {
    const cats = [...new Set(Object.values(O.T_).map((d) => d.g))];
    return `<h2>${svg('build')}Workshop</h2>${workshopTabs('build')}${matbar()}<div class="tabs" data-s="cat">${cats.map((c) => `<button data-v="${c}" class="${c === now.category ? 'on' : ''}">${c}</button>`).join('')}</div><div class="gr">${Object.entries(
      O.T_,
    )
      .filter(([k, d]) => d.g === now.category && (d.f || game.inv[k] > 0 || game.seen[k]))
      .sort((a, b) => (game.inv[b[0]] || 0) - (game.inv[a[0]] || 0) || a[1].r - b[1].r)
      .map(([k, d]) => {
        const n = game.inv[k] || 0;
        return `<button class="it ${n || (d.f && can(d.f)) ? '' : 'poor'}" data-put="${k}" style="--r:${O.RC[d.r]}"><img src="${thumbnail(k)}" alt=""><b>${d.n}</b>${n ? `<i>${n}</i>` : d.f ? `<span class="co">${cost(d.f)}</span>` : '<small>To find</small>'}</button>`;
      })
      .join('')}</div><p class="nt">Some objects cannot be built: they come from cities, parcels and mixes.</p>${
      game.things.some((t) => !t.pk) ? `<button class="btn alt" id="mv">${svg('above')}Move my objects</button>` : ''
    }`;
  },
  mixes: () =>
    `<h2>${svg('build')}Workshop</h2>${workshopTabs('mixes')}<p style="margin-top:12px">Put two objects from your chest together. Some pairs make a new one.</p><p>${PHR('{0} found of {1}.', game.found.length, O.SECRETS.length)}</p><div class="mx"><button data-m="0">${slot(0)}</button><span>+</span><button data-m="1">${slot(1)}</button><button class="btn" id="mgo" ${now.mixing[0] && now.mixing[1] ? '' : 'disabled'}>Mix</button></div>${(
      game.hints || []
    )
      .filter((h) => !game.found.includes(h[0]))
      .map((h) => `<p class="nt">${PHR('A tip you were given: {0} + ?', O.T_[h[1]].n)}</p>`)
      .join('')}<div class="ch">${Object.keys(game.inv)
      .filter((k) => game.inv[k] > 0 && O.T_[k])
      .map((k) => `<button data-c="${k}"><img src="${thumbnail(k)}" alt="">${O.T_[k].n}</button>`)
      .join('')}</div>`,
  terrain: () =>
    `${workshopTabs('terrain')}<div class="tl">${TOOLS.filter((t) => t[0] !== 'run')
      .map(
        (t) =>
          `<button data-tool="${t[0]}" class="${now.tool === t[0] ? 'on' : ''}"><svg viewBox="0 0 24 24">${t[2]}</svg>${t[1]}</button>`,
      )
      .join(
        '',
      )}</div><div class="rw"><label for="bs">Size</label><input id="bs" type="range" min="5" max="34" value="${now.bsize}"></div>`,
  brand: () =>
    `<h2>${game.cn ? 'My livery' : 'Create your airline'}</h2><label class="nm">Its name<input id="cn" maxlength="14" autocomplete="off" placeholder="Your choice"></label><h3>Ready-made</h3><div class="rm">${LIVERIES.map((c, i) => `<button data-co="${i}" class="${c.join() === game.co.join() ? 'on' : ''}" aria-label="${PHR('Colours {0}', i + 1)}">${c.map((q) => `<i style="background:${q}"></i>`).join('')}</button>`).join('')}</div><button class="btn alt ic" id="any">${svg('paint')}Surprise me</button>${!game.tot.co && !now.allColours ? '<button class="lk" id="allc">Choose each colour</button>' : ['Fuselage', 'Tail', 'Stripe', 'Name'].map((n, i) => `<h3>${n}</h3><div class="sw" data-s="k${i}">${COL2.map((c, q) => `<button data-v="${q}" class="${c === game.co[i] ? 'on' : ''}" style="--c:${c}" aria-label="${PHR('Colour {0}', q + 1)}"></button>`).join('')}<label class="cp" style="--c:${COL2.includes(game.co[i]) ? 'conic-gradient(red,#ff0,lime,cyan,blue,magenta,red)' : game.co[i]}"><input type="color" data-k="${i}" value="${game.co[i]}" aria-label="Any colour"></label></div>`).join('')}<p class="nt">Your colours dress the fleet, your uniform, the hangar and the tower. You can change everything later.</p><button class="btn" id="cok">This is my airline</button>`,
  settings: () =>
    `<h2>${svg('gear')}Settings</h2>${toggle('son', 'Sound', !now.mute)}${toggle('song', 'Music', game.song !== 0)}${toggle('inv', 'Stick reversed in flight', !!game.inv2, 'Pushing up makes the aircraft go down')}${toggle('help', 'Help in flight', !game.alone, 'It never stalls, leans towards the next ring, and pulls up above the water')}<h3>Weather</h3>${segments(
      'w',
      [
        ['auto', 'By itself'],
        ['fine', 'Fine'],
        ['wind', 'Wind'],
        ['rain', game.cl === 'snow' ? 'Snow' : 'Rain'],
        ['storm', 'Storm'],
        ['mist', 'Mist'],
      ],
      game.w,
    )}<h3>Time <span id="ht"></span></h3><input id="hr" type="range" min="0" max="23.9" step=".1" value="${hour().toFixed(1)}" aria-label="Time"><button class="lk" id="hn">${game.h < 0 ? 'Follows the real time' : 'Back to the real time'}</button><h3>Quality</h3>${segments(
      'ql',
      [
        [-1, 'Auto'],
        [0, 'Light'],
        [1, 'Normal'],
        [2, 'Beautiful'],
      ],
      now.forced ? now.tier : -1,
    )}<small id="fps"></small><h3>Credits</h3><p>Aircraft and engine sounds: FlightGear and their authors, GPL licence. Nature: Quaternius. Characters: Kayque Rotondo. Textures: ambientCG (public domain). Flying inspired by Sketchbook (MIT).</p><button class="lk" id="rs">Start over</button>`,
});
export const slot = (i) => {
  const k = now.mixing[i];
  return !k ? '?' : O.MATS[k] ? `<i style="background:${O.MATS[k][1]}"></i>` : `<img src="${thumbnail(k)}" alt="">`;
};
/* The panels gone through to reach this one: the arrow goes back to the one before. */
let trail = [];
const SIDE_BY_SIDE = ['build', 'terrain', 'mixes', 'upgrades'];
function remember(k) {
  const from = now.sheet;
  if (!from) trail = [];
  else if (from !== k && !(SIDE_BY_SIDE.includes(from) && SIDE_BY_SIDE.includes(k)))
    trail.push({ k: from, y: $('sheet').scrollTop, current: now.current });
}
/** Back to the panel before. false: this one was the first. */
export function up() {
  const p = trail.pop();
  if (!p) return false;
  const rest = [...trail];
  now.current = p.current;
  panel(p.k);
  trail = rest;
  draw();
  $('sheet').scrollTop = p.y;
  return true;
}
export function panel(k) {
  if (now.sheet === k && !['airline', 'routes', 'aircraft'].includes(k)) return closeSheet();
  remember(k);
  if (now.sel) select(null);
  if (!now.wasOrb) cut();
  now.sheet = k;
  stick.x = stick.y = 0;
  player.goal = null;
  /* What is done on the island is done while seeing it, never from a room. */
  if (['terrain', 'extend'].includes(k) && now.view === 'hall') leaveHall(1);
  if (SIDE_BY_SIDE.includes(k) && now.view === 'foot') switchView('above');
  if (k === 'brand') {
    expose();
    const r = game.run,
      t = {
        x: r[0] + (r[2] - r[0]) * 0.3,
        z: r[1] + (r[3] - r[1]) * 0.3,
        r: Math.atan2(r[2] - r[0], r[3] - r[1]),
      };
    if (t && now.view === 'foot') {
      eye.tx = eye.x = t.x;
      eye.tz = eye.z = t.z;
      eye.td = 40;
      eye.d = 60;
      eye.tp = 0.24;
      eye.ty = eye.yaw = (t.r || 0) + 1.25;
    }
  }
  const show = showcase(k) && (now.view === 'hall' && leaveHall(1), showcase(k));
  if (show) {
    now.view = 'foot';
    hud();
    eye.tx = eye.x = show.at[0];
    eye.tz = eye.z = show.at[1];
    eye.td = eye.d = show.d;
    eye.tp = eye.pit = show.tilt;
    eye.ty = eye.yaw = show.turn;
  }
  if (k === 'aircraft' && now.view === 'foot') look(now.current);
  if (k !== 'terrain') now.tool = null;
  else now.tool = now.tool || 'up';
  try {
    draw();
  } catch (e) {
    /* Never a button that does nothing: say it, and leave the way free for the next one. */
    console.error('island: ' + k, e);
    trail = [];
    closeSheet();
    return toast('This page cannot open for now');
  }
  $('sheet').hidden = false;
  if (k === 'brand') $('cn').value = game.cn;
  if (k === 'island') $('nm').value = game.name;
  $('sheet').className =
    k === 'terrain'
      ? 'low'
      : ['build', 'mixes', 'upgrades', 'brand', 'quit', 'aircraft', 'surface', 'crew', 'scenery', 'stand'].includes(k)
        ? ''
        : 'tall';
  $('sheet').scrollTop = 0;
  placeMessage();
  undoUi();
  todo();
}
export function draw() {
  $('sheet').innerHTML =
    `<button class="x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>` +
    (trail.length ? `<button class="x up" aria-label="Back¦go back">${svg('back')}</button>` : '') +
    PANELS[now.sheet]();
}
now.redraw = draw;
export function closeSheet() {
  const cr = now.sheet === 'brand';
  if (now.sheet && (now.sheet === 'brand' || now.sheet === 'aircraft')) cut();
  now.sheet = null;
  if (cr) expose();
  now.tool = null;
  $('sheet').hidden = true;
  placeMessage();
  undoUi();
  if (game.mat) todo();
}
$('undo').onclick = () => undo();
function chestClick(d) {
  if (d.f) {
    const r = O.T_[d.f].f;
    if (!can(r)) return true;
    pay(r);
    game.inv[d.f] = (game.inv[d.f] || 0) + 1;
    save();
    happened('craft');
    playSound('craft');
    toast(PHR('{0} goes to your chest', O.T_[d.f].n));
    const y = $('sheet').scrollTop;
    draw();
    $('sheet').scrollTop = y;
    return true;
  }
  if (d.m) {
    now.mixing[+d.m] = null;
    {
      keepY();
      return true;
    }
  }
  if (d.c) {
    const i = now.mixing[0] ? 1 : 0;
    if (now.mixing[1] && now.mixing[0]) now.mixing = [d.c, null];
    else now.mixing[i] = d.c;
    {
      keepY();
      return true;
    }
  }
  return false;
}
/* Asked twice before everything is erased. */
function startOver(b) {
  if (b.id === 'rs') {
    if (b.dataset.sure) {
      try {
        localStorage.removeItem(KEY);
      } catch (e) {
        /* nothing to do */
      }
      now.dirty = 0;
      begin(1);
      closeSheet();
      brief();
    } else {
      b.dataset.sure = 1;
      b.textContent = 'Erase everything?';
    }
    return true;
  }
  return false;
}
/* A choice among several: segments, tabs. */
function choiceClick(d, g) {
  const v = d.v,
    s = g.dataset.s;
  if (s === 'go') {
    if (v !== now.sheet) panel(v);
    return undefined;
  }
  if (s === 'cat') {
    now.category = v;
    const l = g.scrollLeft;
    draw();
    $('sheet').querySelector('.tabs').scrollLeft = l;
    return undefined;
  }
  if (s === 'exs') {
    now.extension[0] = +v;
    return keepY();
  }
  if (s === 'help') {
    game.alone = +v ? 0 : 1;
    save();
    return keepY();
  }
  if (s === 'inv') {
    game.inv2 = +v;
    save();
    return keepY();
  }
  if (s === 'bell') {
    game.bell = +v;
    if (game.bell) window.N.askNotif?.();
    save();
    remindMe();
    draw();
    return;
  }
  if (s === 'song') {
    game.song = +v;
    save();
    draw();
    return;
  }
  if (s === 'son') {
    now.mute = v === '0';
    game.mute = now.mute ? 1 : 0;
    save();
    if (now.audio) now.mute ? now.audio.suspend() : now.audio.resume();
    else sound();
    return keepY();
  }
  if (s === 'cl') {
    game.cl = v;
    X.climate(v);
    style();
    plantAll();
  } else if (s === 'w') game.w = v;
  else if (s[0] === 'k') {
    game.co[+s[1]] = COL2[+v];
    company();
  } else if (s === 'ql') {
    now.forced = +v >= 0;
    game.ql = +v;
    save();
    if (now.forced) quality(+v);
  }
  save();
  keepY();
}
$('sheet').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (plusClick(b, d)) return;
  if (b.className === 'x up') return up();
  if (b.id === 'bye') return leave();
  if (b.id === 'stay') return closeSheet();
  if (b.className === 'x') {
    closeSheet();
    if (now.view === 'above' && !now.sel) switchView('foot');
    return;
  }
  if (b.id === 'mv') {
    closeSheet();
    if (now.view === 'hall') leaveHall();
    switchView('above');
    return toast('Tap an object, then drag it');
  }
  if (d.app) return leave(APP_PAGES[d.app]);
  if (d.ask) return ask(d.ask);
  if (d.p) return panel(d.p);
  if (d.put) return put(d.put);
  if (d.tool) {
    now.tool = d.tool;
    draw();
    return;
  }
  if (chestClick(d)) return;
  if (b.id === 'mgo') return blend();
  if (b.id === 'hn') {
    game.h = -1;
    save();
    return draw();
  }
  if (startOver(b)) return;
  const g = b.closest('[data-s]');
  if (g) {
    return choiceClick(d, g);
  }
};
$('sheet').addEventListener('click', (e) => {
  const g = e.target.closest('[data-ci]');
  if (g) {
    now.destination = +g.dataset.ci;
    const y = $('sheet').scrollTop;
    draw();
    $('sheet').scrollTop = y;
  }
});
$('sheet').oninput = (e) => {
  if (e.target.id === 'mq') return search(e.target);
  if (e.target.id === 'cn') {
    game.cn = e.target.value.trim().slice(0, 14);
    save();
    clearTimeout(now.nameTimer);
    now.nameTimer = setTimeout(company, 250);
  }
  if (e.target.dataset.k) {
    game.co[+e.target.dataset.k] = e.target.value;
    e.target.parentElement.style.setProperty('--c', e.target.value);
    save();
    clearTimeout(now.nameTimer);
    now.nameTimer = setTimeout(company, 120);
  }
  if (e.target.id === 'nm') {
    game.name = e.target.value.slice(0, 18) || 'My island';
    save();
    level();
  }
  if (e.target.id === 'bs') now.bsize = +e.target.value;
  if (e.target.id === 'hr') {
    game.h = +e.target.value;
    save();
    $('hn').textContent = 'Back to the real time';
  }
};
export const keepY = () => {
  const y = $('sheet').scrollTop,
    sl = [...$('sheet').querySelectorAll('.sw')].map((q) => q.scrollLeft);
  draw();
  if ($('cn')) $('cn').value = game.cn;
  $('sheet')
    .querySelectorAll('.sw')
    .forEach((q, i) => {
      q.scrollLeft = sl[i] || 0;
    });
  $('sheet').scrollTop = y;
};
export function blend() {
  const [a, b] = now.mixing,
    has = (k) => (O.MATS[k] ? game.mat[k] : game.inv[k] || 0);
  if (a === b ? has(a) < 2 : !has(a) || !has(b)) {
    now.mixing = [null, null];
    toast('You are missing one');
    return keepY();
  }
  const r = O.SECRETS.find((s) => (s[0] === a && s[1] === b) || (s[0] === b && s[1] === a));
  if (!r) {
    const h = O.SECRETS.some((s) => s.slice(0, 2).includes(a) || s.slice(0, 2).includes(b));
    playSound('thud');
    toast(h ? 'Almost! One of the two goes with something else' : 'Nothing happens. You keep everything');
    now.mixing = [null, null];
    return keepY();
  }
  for (const k of [a, b]) O.MATS[k] ? game.mat[k]-- : game.inv[k]--;
  const first = !game.found.includes(r[2]);
  if (first) game.found.push(r[2]);
  now.mixing = [null, null];
  closeSheet();
  chime(3);
  gift(first ? 'Mix discovered' : 'Mix done', {
    mats: {},
    item: r[2],
  });
}
/** near: a place to start from, with the angle and the colour of the one just placed. */
export function put(k, near) {
  const d0 = O.T_[k];
  if (!(game.inv[k] > 0)) {
    if (!d0.f) return toast('To find: parcels, cities or mixes');
    if (!can(d0.f)) return toast('You need more materials');
  }
  /* The small ones have their own limit: a fence does not take the place of a house. */
  const large = (q) => O.T_[q].rad >= 3,
    same = game.things.filter((t) => !t.pk && large(t.k) === large(k)).length;
  if (same >= (large(k) ? cap('obj') : 150)) return toast('The island is full: put an object away, or enlarge it');
  const before = snapshot(d0.rad > 3);
  if (game.inv[k] > 0) game.inv[k]--;
  else {
    before.paid = d0.f;
    pay(d0.f);
    happened('craft');
  }
  closeSheet();
  if (now.view === 'hall') leaveHall();
  if (now.view === 'foot') switchView('above');
  /* What is asked for goes where it is asked: nothing to guess. */
  near ||= spotFor(k);
  const d = O.T_[k];
  let x = eye.tx,
    z = eye.tz;
  for (let i = 0; i < 900; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i) * 4.5,
      X1 = eye.tx + Math.cos(a) * r,
      Z1 = eye.tz + Math.sin(a) * r;
    if (Math.abs(X1) > limit(15) || Math.abs(Z1) > limit(15)) continue;
    const h = height(X1, Z1),
      clear = !game.things.some((t) => Math.hypot(t.x - X1, t.z - Z1) < radiusOf(t) + d.rad);
    if (
      clear &&
      (d.water ? h < -1.2 : d.shore ? h > 0.2 && h < 1.8 : h > 1.6 && slope(X1, Z1) < 0.5 && X.mask(X1, Z1, 0) < 20)
    ) {
      x = X1;
      z = Z1;
      break;
    }
  }
  if (near) [x, z] = [near.x, near.z];
  const t = {
    k,
    l: 1,
    x: half(x),
    z: half(z),
    /* Straight in front of the camera: two of them can be lined up. */
    r: near ? near.r : Math.round(eye.yaw / EIGHTH) * EIGHTH,
    c: near
      ? near.c
      : ['pad', 'helipad'].includes(k)
        ? 0
        : ['hangar', 'tower', 'workshop', 'tanker', 'flag'].includes(k)
          ? 12
          : pick([14, 15, 16, 17, 12]),
    b: Date.now(),
  };
  if (PRODUCES[k]) t.p = clock();
  game.seen[k] = 1;
  game.things.push(t);
  keep(before);
  if (heavy(t)) seat(t);
  sync();
  plantAll();
  select(t);
  playSound('put');
  burst(x, groundOf(t) + 1, z, 16, ['#fff', '#ffd24a'], 7);
  save();
  happened('put');
  level();
  setTimeout(quest, 400);
}
const EIGHTH = Math.PI / 4;
/* One more beside the one just placed, in the same line; or the next free spot. */
function another(t) {
  const size = geo(t.k, t.l || 1).boundingBox,
    w = size ? size.max.x - size.min.x : O.T_[t.k].rad * 2;
  for (const s of [1, -1]) {
    const q = { ...t, b: 0, x: half(t.x + Math.cos(t.r) * w * s), z: half(t.z - Math.sin(t.r) * w * s) };
    if (allowed(q)) return put(t.k, q);
  }
  put(t.k);
}
export function place() {
  const t = now.sel;
  $('obj').hidden = !t;
  if (!t) return;
  const d = O.T_[t.k],
    up = d.max && (t.l || 1) < d.max;
  $('obj').innerHTML =
    `<div class="oh"><b>${d.n}${d.max ? ` <small>${PHR('Level {0}', t.l || 1)}</small>` : ''}</b><span class="ac">${!t.pk && !t.e && (can(d.f || { wood: 1e9 }) || game.inv[t.k] > 0) ? '<button class="btn alt" data-o="more">Another</button>' : ''}<button class="btn" data-o="ok">Done</button></span></div>${now.colouring ? swatches('c', COL, t.c || 0) : ''}<div class="oa"><button data-o="col" class="${now.colouring ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10zM7.500 12v.1M9.500 8v.1M14.500 8v.1"/></svg>Colour</button><button data-o="l"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 1 3 6M4 20v-5h5"/></svg>Turn</button>${t.pk ? '<button data-o="av"><svg viewBox="0 0 24 24"><path d="M3 13l18-8-6 16-3-6z"/></svg>Aircraft</button>' : ''}${!t.pk && !t.e ? `<button data-o="gr" class="${now.group ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 14h6v6h-6zM14 4h6v6h-6zM4 14h6v6H4z"/></svg>Move the group</button>` : ''}<button data-o="in"><svg viewBox="0 0 24 24"><path d="M4 8h16v12H4zM4 8l2-4h12l2 4M10 12h4"/></svg>Put away</button>${t.k === 'sapling' && !t.w && (t.l || 1) < 3 ? '<button data-o="water"><svg viewBox="0 0 24 24"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/></svg>Water it</button>' : ''}${t.up ? `<button class="no"><b>${clock() >= t.up ? 'Go and open it' : PHR('{0} left', durationText(t.up - clock()))}</b></button>` : up ? `<button data-o="up" ${can(nextCost(t)) ? '' : 'class="no"'}><svg viewBox="0 0 24 24"><path d="M12 20V7M6 13l6-6 6 6M5 3h14"/></svg><span>Improve</span><span class="co">${cost(nextCost(t))}</span></button>` : ''}${t.k === 'pad' && !t.pk ? `<button data-o="ex"><svg viewBox="0 0 24 24"><path d="M3 13l18-8-6 16-3-6z"/></svg>${t.e ? 'Change' : 'Display'}</button>` : ''}</div><small>${t.k === 'pad' ? (t.e ? EXPO[t.e].n : 'Choose what you want to show there.') : t.k === 'sapling' ? ((t.l || 1) > 2 ? 'Full-grown: it bears fruit.' : t.w ? 'Watered. It will have grown tomorrow.' : 'Water it so that it grows tomorrow.') : t.k === 'lamp' ? 'Two lamps close together are joined by a string of lights.' : t.k === 'lighthouse' ? 'At night, it draws rarer parcels.' : 'Drag the object to move it.'}</small>`;
}
$('obj').onclick = (e) => {
  const b = e.target.closest('button'),
    t = now.sel;
  if (!b || !t) return;
  if (b.dataset.v) {
    t.c = +b.dataset.v;
    sync(false);
    place();
    save();
    return;
  }
  const o = b.dataset.o;
  if (o === 'ok') {
    select(null);
    quest();
    if (now.view === 'above' && $('talk').hidden) panel('build');
  } else if (o === 'water') {
    t.w = today();
    for (let i = 0; i < 40; i++)
      puff(
        t.x + rand() * 3 - 1.5,
        groundOf(t) + 6 + rand() * 2,
        t.z + rand() * 3 - 1.5,
        0,
        -3,
        0,
        '#7cc3ea',
        0.5,
        1.1,
        -9,
      );
    playSound('put');
    place();
    save();
    happened('water');
  } else if (o === 'ex') {
    now.spot = t;
    select(null);
    panel('display');
  } else if (o === 'more') {
    another(t);
  } else if (o === 'col') {
    now.colouring = !now.colouring;
    place();
  } else if (o === 'gr') {
    const n = withNeighbours(t);
    if (now.group) toast(n ? PHR('{0} objects around move with it', n) : 'Nothing small around it');
    if (!n) now.group = null;
    place();
  } else if (o === 'l') {
    keep(snapshot());
    t.r = (Math.round((t.r || 0) / EIGHTH) + 1) * EIGHTH;
    sync(false);
    save();
  } else if (o === 'av') {
    now.current = t.e;
    select(null);
    panel('aircraft');
  } else if (o === 'in' && t.pk) {
    select(null);
    deploy(t.e);
  } else if (o === 'in') {
    keep(snapshot());
    t.e = null;
    game.things.splice(game.things.indexOf(t), 1);
    game.inv[t.k] = (game.inv[t.k] || 0) + 1;
    select(null);
    sync();
    plantAll();
    save();
    toast('Put away in your chest');
  } else if (o === 'up') {
    works(t);
    place();
  }
};

export function flyClick(d) {
  if (d.go) {
    if (now.view === 'hall') leaveHall();
    const k = d.go;
    if (!game.dmg?.[k]) {
      /* Nobody speaks between the tap and the runway. */
      now.boarding = Date.now() + 25000;
      if (!game.fleet.includes(k) && !deploy(k)) return true;
      closeSheet();
      toast(PHR('{0} is getting ready', EXPO[k].n));
      /* In the hangar, its model may not have been read yet. */
      if (!shown[k]) fetchExpo(k);
      const go = (n) =>
        shown[k]
          ? now.flight ||
            takeoff(
              {
                m: shown[k],
                k,
                heli: !!shown[k].heli,
              },
              'free',
            )
          : n && setTimeout(() => go(n - 1), 150);
      setTimeout(() => go(200), 50);
      return true;
    }
    if (!place3(k)) {
      if (!deploy(k)) return true;
      toast('Here it is! Press Fly again');
      return true;
    }
    {
      if (!game.things.some((t) => t.e === k)) {
        hang(k);
        return true;
      }
      if (!shown[k]) toast('The aircraft is coming, one moment');
      else
        takeoff(
          {
            m: shown[k],
            k,
            heli: !!shown[k].heli,
          },
          'free',
        );
    }
    return true;
  }
  return false;
}
/* Colours drawn at random, with a name that stays readable on the fuselage. */
function surprise() {
  const hull = pick(['#ffffff', '#f6f1e7', '#ffd166', '#7cc3ea', '#24305e', '#123440']),
    dark = ['#24305e', '#123440'].includes(hull),
    others = COL2.filter((c) => c !== hull);
  return [hull, pick(others), pick(others), dark ? '#ffffff' : pick(['#123440', '#0f4c81', '#a8233a'])];
}
function airlineClick(d, b) {
  if (d.det) {
    now.current = d.det;
    look(now.current);
    panel('aircraft');
    return true;
  }
  if (b.id === 'mst') {
    makeStand();
    return true;
  }
  if (b.id === 'mw') {
    enterHall('museum');
    return true;
  }
  if (b.id === 'hl') {
    enterHall();
    return true;
  }
  if (b.id === 'lv') {
    panel('brand');
    return true;
  }
  if (d.co || b.id === 'any') {
    game.co = d.co ? [...LIVERIES[d.co]] : surprise();
    company();
    save();
    keepY();
    return true;
  }
  if (b.id === 'allc') {
    now.allColours = 1;
    keepY();
    return true;
  }
  if (b.id === 'cok') {
    if (!game.cn) {
      toast('Give it a name');
      $('cn').focus();
      return true;
    }
    closeSheet();
    chime(3);
    happened('co');
    brief();
    return true;
  }
  if (b.id === 'pv' || b.id === 'pr') {
    switchView('above');
    const r = game.run;
    eye.tx = (r[0] + r[2]) / 2;
    eye.tz = (r[1] + r[3]) / 2;
    eye.td = 230;
    eye.tp = 1;
    if (b.id === 'pr') {
      panel('terrain');
      now.tool = 'run';
      draw();
      toast('Drag from one end of your runway to the other');
    } else closeSheet();
    return true;
  }
  return false;
}
function islandClick(d, b) {
  if (d.bu) {
    works(game.things[+d.bu]);
    keepY();
    return true;
  }
  if (extensionClick(d)) {
    keepY();
    return true;
  }
  if (b.id === 'exg') {
    if (!game.pts || !plots(now.extension[1])[now.extension[0]]) return true;
    game.pts--;
    game.cap.land = (game.cap.land || 0) + 1;
    happened('up');
    level();
    extend(now.extension);
    return true;
  }
  if (d.up === 'land') {
    if (game.pts) panel('extend');
    return true;
  }
  if (d.up) {
    if (game.pts) {
      game.pts--;
      game.cap[d.up] = (game.cap[d.up] || 0) + 1;
      save();
      chime(1);
      level();
      happened('up');
      {
        keepY();
        $('nm').value = game.name;
      }
    }
    return true;
  }
  return false;
}
/* In the hangar or outside, and the cities of the control tower. */
function placeClick(d) {
  if (d.sh) {
    isInside(d.sh) ? takeOut(d.sh) : bringIn(d.sh);
    toast(
      isInside(d.sh)
        ? PHR(EXPO[d.sh].mine ? '{0} is in your hangar' : '{0} is in the museum', EXPO[d.sh].n)
        : PHR('{0} is parked by the runway', EXPO[d.sh].n),
    );
    keepY();
    return true;
  }
  if (d.li) {
    now.current = d.li;
    now.destination = null;
    panel('routes');
    return true;
  }
  return false;
}
/* Stands: an aircraft of the player or a museum machine, only one of each */
export function plusClick(b, d) {
  if (d.sw) {
    deploy(d.sw);
    keepY();
    return true;
  }
  if (b.id === 'pal') {
    game.pal++;
    save();
    closeSheet();
    choose('Catalogue milestone', PHR('{0} objects known', MILESTONES[game.pal - 1]), 2);
    return true;
  }
  if (d.un) {
    unload(d.un);
    return true;
  }
  if (placeClick(d)) return true;
  if (b.id === 'gol') {
    send(now.current, O.CITIES[now.destination]);
    return true;
  }
  if (flyClick(d)) return true;
  if (myAircraftClick(d, $('sheet')) || rivalsClick(d, race) || guestClick(d) || flightsClick(d) || mapClick(d))
    return true;
  if (d.fx) {
    repair(d.fx);
    return true;
  }
  if (d.cx) {
    now.current = d.cx;
    keepY();
    return true;
  }
  if (d.ra) {
    race(now.current, +d.ra);
    return true;
  }
  if (airlineClick(d, b)) return true;
  if (islandClick(d, b)) return true;
  if (d.fit) {
    mount(d.fit);
  } else if (d.ex) hang(d.ex);
  else if (d.see) {
    now.current = d.see;
    panel('aircraft');
  } else if (b.id === 'dg') dayGift();
  else if (b.id === 'db') {
    game.bonus = 1;
    closeSheet();
    choose('The three ideas are done', 'Well done', 2);
  } else if (b.id === 'off') {
    now.spot.e = null;
    now.spot = null;
    closeSheet();
    sync();
    plantAll();
    save();
  } else if (b.closest('[data-sl]')) {
    const k = b.closest('[data-sl]').dataset.sl,
      i = +d.i;
    if (!ownsStyle(k, i)) toast('To win: parcels, daily gifts, levels');
    else {
      game.on[k] = i;
      if (k.slice(0, 2) === 'p_') livery(k.slice(2));
      if (k === 'uniform') company();
      style();
      save();
      const L = b.closest('.sl').scrollLeft;
      keepY();
      $('sheet').querySelector(`[data-sl="${k}"]`).scrollLeft = L;
    }
  } else return false;
  return true;
}
