import * as O from './things.js';
import * as T from 'three';
import * as X from './gfx.js';
import { repair } from './accidents.js';
import { $, COL, TAU, escapeText, icon, pick, rand, toast } from './base.js';
import { cut, enterHall, player, stick, switchView } from './character.js';
import { race } from './circuits.js';
import { cap, deploy, styleOf } from './fleet.js';
import { takeoff } from './flight.js';
import { flightsClick } from './flights.js';
import { APP_PAGES } from './games.js';
import { select } from './gestures.js';
import { height } from './gfx.js';
import { brief, dayGift, happened, quest, today, todo } from './goals.js';
import { guestClick } from './guest.js';
import { button, svg } from './icons.js';
import { LEVELS, level } from './level.js';
import { hour } from './life.js';
import { company, livery } from './livery.js';
import { style } from './looks.js';
import { askMado } from './mado.js';
import { expose, look, place3, shown } from './models.js';
import { canFit, hang, mount } from './museum-work.js';
import { EXPO, PIECES, STYLES, swatch } from './museum.js';
import { myAircraftClick, search } from './my-aircraft.js';
import { now } from './now.js';
import { gift } from './parcels.js';
import { burst, puff } from './particles.js';
import { geo, groundOf, heavy, radiusOf, seat, sync } from './placed.js';
import { plantAll } from './plants.js';
import { quality } from './quality.js';
import { MILESTONES, choose, ownsStyle } from './rewards.js';
import { rivalsClick } from './rivals.js';
import { back, clock, durationText, send, unload } from './routes.js';
import { KEY, game, save } from './saved.js';
import { TOOLS, extend, keep, undo } from './shaping.js';
import { PANELS } from './sheets.js';
import { chime, playSound, sound } from './sounds.js';
import { eye, slope } from './stage.js';
import { begin } from './start.js';
import { leave } from './visit.js';
import { PRODUCES, works } from './works.js';

now.sheet = null;
export const thumbnails = {};
export const thumbnail = (k) => thumbnails[k] || '';
export function drawThumbnails() {
  const r = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    }),
    s = new T.Scene(),
    c = new T.PerspectiveCamera(24, 1, 0.1, 200),
    l = new T.DirectionalLight('#fff2dc', 3),
    n = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
  r.setSize(144, 144, false);
  l.position.set(3, 6, 5);
  s.add(l, new T.HemisphereLight('#fff', '#9fb4bd', 1.9));
  for (const k in O.T_) {
    const g = geo(k, k === 'sapling' ? 1 : 1),
      m = new T.Mesh(g, n);
    const b = g.boundingSphere;
    s.add(m);
    c.position.set(b.center.x + b.radius * 2.5, b.center.y + b.radius * 1.7, b.center.z + b.radius * 3.9);
    c.lookAt(b.center);
    r.render(s, c);
    thumbnails[k] = r.domElement.toDataURL('image/webp', 0.85);
    s.remove(m);
  }
  n.dispose();
  r.dispose();
  r.forceContextLoss();
}
export const cost = (f) =>
  Object.entries(f)
    .map(([k, n]) => `<span class="${(game.mat[k] || 0) >= n ? '' : 'no'}" ">${icon(k)}${n}</span>`)
    .join('');
export const can = (f) => Object.entries(f).every(([k, n]) => (game.mat[k] || 0) >= n);
export const pay = (f) => {
  for (const k in f) game.mat[k] -= f[k];
};
export const matbar = () =>
  `<div class="mb">${Object.entries(O.MATS)
    .map(([k, m]) => `<span>${icon(k)}${m[0]} <b>${game.mat[k] || 0}</b></span>`)
    .join('')}</div>`;
export const segments = (id, L, v) =>
  `<div class="seg" data-s="${id}">${L.map(([k, n]) => `<button data-v="${k}" class="${String(k) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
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
];
export const styleRows = (K) =>
  K.map(
    (k) =>
      `<h3>${STYLES[k][0]} <small>${STYLES[k][1][styleOf(k)][0]}</small></h3><div class="sl" data-sl="${k}">${STYLES[k][1].map((o, i) => (ownsStyle(k, i) ? `<button data-i="${i}" class="${styleOf(k) === i ? 'on' : ''}"><i style="background:${swatch(o[2])}"></i>${o[0]}</button>` : `<button data-i="${i}" class="lo"><i style="background:${swatch(o[2])}"><svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/></svg></i>${o[0]}<em style="color:${O.RC[o[1]]}">${O.RAR[o[1]]}</em></button>`)).join('')}</div>`,
  ).join('');
Object.assign(PANELS, {
  menu: () => {
    const n = Object.keys(game.line).filter(back).length,
      out = Object.keys(game.line).length;
    return `<h2>${escapeText(game.name)}</h2>${matbar()}<div class="mt">${[
      [
        'airline',
        game.cn || 'My airline',
        n
          ? PHR(n > 1 ? '{0} aircraft back' : '{0} plane back', n)
          : out
            ? PHR('{0} in flight', out)
            : 'Fleet and routes',
        '<path d="M3 13l18-8-6 16-3-6z"/>',
        n,
      ],
      [
        'flights',
        'Flights',
        out ? PHR('{0} in flight', out - n) : 'Follow your aircraft on the map',
        '<path d="M5 19a2 2 0 1 0 0-.1M19 5a2 2 0 1 0 0-.1M7 18c6 0 3-11 10-12"/>',
        n,
      ],
      [
        'notebook',
        'Notebook',
        game.gift ? 'A gift to open' : 'Goals of the day',
        '<path d="M5 4h14v16H5zM9 4v16M12 9h4M12 13h4"/>',
        game.gift,
      ],
      [
        'museum',
        'Museum',
        game.mus.dr1 > 4 ? 'Machines to restore' : PHR('Triplane: {0} of 5', game.mus.dr1 || 0),
        '<path d="M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18"/>',
        PIECES.some(canFit),
      ],
      [
        'island',
        LEVELS[game.lv][1],
        game.pts
          ? PHR(game.pts > 1 ? '{0} extensions to place' : '{0} extension to place', game.pts)
          : 'Level and extensions',
        '<path d="M2 18c3-3 6-3 10-1s7 1 10-1M8 15c0-5 2-8 5-10M13 5c3-1 5 0 6 2M13 5c-3-1-5 0-6 2"/>',
        game.pts,
      ],
      [
        'look',
        'Style',
        'Water, runway, sky, climate',
        '<path d="M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3c2 0 3-1 3-3 0-5-4-9-9-9z"/>',
      ],
      ['mado', 'Ask Mado', 'What to do now, step by step', '<path d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5"/>'],
      [
        'guide',
        'How it works',
        'The guide of the island',
        '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700M12 16.500v.1"/>',
      ],
      [
        'settings',
        'Settings',
        'Sound, time, quality',
        '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
      ],
      ['quit', 'Leave the island', 'Back to the sky', '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'],
    ]
      .map(
        (t) =>
          `<button data-p="${t[0]}" class="${t[4] ? 'new' : ''}"><svg viewBox="0 0 24 24">${t[3]}</svg><b>${escapeText(t[1])}</b><small>${t[2]}</small></button>`,
      )
      .join('')}</div>`;
  },
  quit: () =>
    `<h2>Leave the island?</h2><p>Everything is saved: you will find it as you leave it.</p><div class="ac">${button('back', 'Leave¦the island', 'id="bye"')}${button('home', 'Stay', 'id="stay"', 'alt')}</div>`,
  build: () => {
    const cats = [...new Set(Object.values(O.T_).map((d) => d.g))];
    return `<h2>Build</h2>${segments(
      'go',
      [
        ['build', 'Objects'],
        ['terrain', 'Land'],
        ['mixes', 'Mixes'],
      ],
      'build',
    )}<div style="height:10px"></div>${matbar()}<div class="tabs" data-s="cat">${cats.map((c) => `<button data-v="${c}" class="${c === now.category ? 'on' : ''}">${c}</button>`).join('')}</div><div class="gr">${Object.entries(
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
    `<h2>Mixes</h2>${segments(
      'go',
      [
        ['build', 'Objects'],
        ['terrain', 'Land'],
        ['mixes', 'Mixes'],
      ],
      'mixes',
    )}<p style="margin-top:12px">Put two objects from your chest together. Some pairs make a new one, found nowhere else.</p><p>${PHR('{0} found of {1}.', game.found.length, O.SECRETS.length)}</p><div class="mx"><button data-m="0">${slot(0)}</button><span>+</span><button data-m="1">${slot(1)}</button><button class="btn" id="mgo" ${now.mixing[0] && now.mixing[1] ? '' : 'disabled'}>Mix</button></div><div class="ch">${Object.keys(
      game.inv,
    )
      .filter((k) => game.inv[k] > 0 && O.T_[k])
      .map((k) => `<button data-c="${k}"><img src="${thumbnail(k)}" alt="">${O.T_[k].n}</button>`)
      .join('')}</div>`,
  terrain: () =>
    `${segments(
      'go',
      [
        ['build', 'Objects'],
        ['terrain', 'Land'],
      ],
      'terrain',
    )}<div class="tl">${TOOLS.map((t) => `<button data-tool="${t[0]}" class="${now.tool === t[0] ? 'on' : ''}"><svg viewBox="0 0 24 24">${t[2]}</svg>${t[1]}</button>`).join('')}</div><div class="rw"><label for="bs">Size</label><input id="bs" type="range" min="5" max="34" value="${now.bsize}"></div>`,
  brand: () =>
    `<h2>${game.cn ? 'My livery' : 'Create your airline'}</h2><label class="nm">Its name<input id="cn" maxlength="14" autocomplete="off" placeholder="Your choice"></label>${['Fuselage', 'Tail', 'Stripe', 'Name'].map((n, i) => `<h3>${n}</h3><div class="sw" data-s="k${i}">${COL2.map((c, q) => `<button data-v="${q}" class="${c === game.co[i] ? 'on' : ''}" style="--c:${c}" aria-label="${PHR('Colour {0}', q + 1)}"></button>`).join('')}<label class="cp" style="--c:${COL2.includes(game.co[i]) ? 'conic-gradient(red,#ff0,lime,cyan,blue,magenta,red)' : game.co[i]}"><input type="color" data-k="${i}" value="${game.co[i]}" aria-label="Any colour"></label></div>`).join('')}<p class="nt">Your colours dress the fleet, your uniform, the hangar and the tower. You can change everything later.</p><button class="btn" id="cok">This is my airline</button>`,
  look: () =>
    `<h2>Island style</h2><p>One choice each. The rest is won in parcels, gifts and levels.</p>${styleRows(Object.keys(STYLES).filter((k) => k.slice(0, 2) !== 'p_'))}<h3>Climate</h3>${segments(
      'cl',
      Object.entries(X.CLIMATES).map(([k, c]) => [k, c.n]),
      game.cl,
    )}`,
  settings: () =>
    `<h2>Settings</h2><h3>Sound</h3>${segments(
      'son',
      [
        [1, 'On'],
        [0, 'Off'],
      ],
      now.mute ? 0 : 1,
    )}<h3>In flight, pushing the stick up</h3>${segments(
      'inv',
      [
        [0, 'climbs'],
        [1, 'goes down'],
      ],
      game.inv2 ? 1 : 0,
    )}<h3>Weather</h3>${segments(
      'w',
      [
        ['fine', 'Fine'],
        ['wind', 'Wind'],
        ['rain', game.cl === 'snow' ? 'Snow' : 'Rain'],
        ['storm', 'Storm'],
        ['mist', 'Mist'],
      ],
      game.w,
    )}<h3>Time <span id="hv"></span></h3><input id="hr" type="range" min="0" max="23.9" step=".1" value="${hour().toFixed(1)}" aria-label="Time"><button class="lk" id="hn">${game.h < 0 ? 'Follows the real time' : 'Back to the real time'}</button><h3>Quality</h3>${segments(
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
const SIDE_BY_SIDE = ['build', 'terrain', 'mixes'];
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
  if ((k === 'build' || k === 'terrain' || k === 'mixes') && now.view === 'foot') switchView('above');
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
    k === 'terrain' ? 'low' : ['cards', 'games', 'menu', 'circuits', 'routes', 'flights'].includes(k) ? 'tall' : '';
  $('sheet').scrollTop = 0;
  $('undo').hidden = k !== 'terrain';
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
  $('undo').hidden = true;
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
  if (s === 'inv') {
    game.inv2 = +v;
    save();
    return keepY();
  }
  if (s === 'son') {
    now.mute = v === '0';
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
    switchView('above');
    return toast('Tap an object, then drag it');
  }
  if (d.app) return leave(APP_PAGES[d.app]);
  if (d.p === 'guide') return Guides.show('island');
  if (d.p === 'mado') return (closeSheet(), askMado());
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
export function put(k) {
  const d0 = O.T_[k];
  if (!(game.inv[k] > 0)) {
    if (!d0.f) return toast('To find: parcels, cities or mixes');
    if (!can(d0.f)) return toast('You need more materials');
  }
  if (game.things.filter((t) => !t.pk).length >= cap('obj'))
    return toast('The island is full: put an object away, or enlarge it');
  if (game.inv[k] > 0) game.inv[k]--;
  else {
    pay(d0.f);
    happened('craft');
  }
  closeSheet();
  if (now.view === 'foot') switchView('above');
  const d = O.T_[k];
  let x = eye.tx,
    z = eye.tz;
  for (let i = 0; i < 160; i++) {
    const a = i * 0.7,
      r = i * 0.6,
      X1 = eye.tx + Math.cos(a) * r,
      Z1 = eye.tz + Math.sin(a) * r;
    if (Math.abs(X1) > 205 || Math.abs(Z1) > 205) continue;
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
  const t = {
    k,
    l: 1,
    x,
    z,
    r: rand() * TAU,
    c: ['pad', 'helipad'].includes(k)
      ? 0
      : ['hangar', 'tower', 'workshop', 'tanker', 'flag'].includes(k)
        ? 12
        : pick([14, 15, 16, 17, 12]),
    b: Date.now(),
  };
  if (PRODUCES[k]) t.p = clock();
  game.seen[k] = 1;
  game.things.push(t);
  if (heavy(t)) {
    keep();
    seat(t);
  }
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
export function place() {
  const t = now.sel;
  $('obj').hidden = !t;
  if (!t) return;
  const d = O.T_[t.k],
    up = d.max && (t.l || 1) < d.max;
  $('obj').innerHTML =
    `<div class="oh"><b>${d.n}${d.max ? ` <small>${PHR('Level {0}', t.l || 1)}</small>` : ''}</b><button class="btn" data-o="ok">Done</button></div>${swatches('c', COL, t.c || 0)}<div class="oa"><button data-o="l"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 1 3 6M4 20v-5h5"/></svg>Turn</button>${t.pk ? '<button data-o="av"><svg viewBox="0 0 24 24"><path d="M3 13l18-8-6 16-3-6z"/></svg>Aircraft</button>' : ''}<button data-o="in"><svg viewBox="0 0 24 24"><path d="M4 8h16v12H4zM4 8l2-4h12l2 4M10 12h4"/></svg>Put away</button>${t.k === 'sapling' && !t.w && (t.l || 1) < 3 ? '<button data-o="water"><svg viewBox="0 0 24 24"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/></svg>Water it</button>' : ''}${t.up ? `<button class="no"><b>${clock() >= t.up ? 'Go and open it' : PHR('{0} left', durationText(t.up - clock()))}</b></button>` : up ? `<button data-o="up" ${can(d.f) ? '' : 'class="no"'}><svg viewBox="0 0 24 24"><path d="M12 20V7M6 13l6-6 6 6M5 3h14"/></svg><span>Improve</span><span class="co">${cost(d.f)}</span></button>` : ''}${t.k === 'pad' && !t.pk ? `<button data-o="ex"><svg viewBox="0 0 24 24"><path d="M3 13l18-8-6 16-3-6z"/></svg>${t.e ? 'Change' : 'Display'}</button>` : ''}</div><small>${t.k === 'pad' ? (t.e ? EXPO[t.e].n : 'Choose what you want to show there.') : t.k === 'sapling' ? ((t.l || 1) > 2 ? 'Full-grown: it bears fruit.' : t.w ? 'Watered. It will have grown tomorrow.' : 'Water it so that it grows tomorrow.') : t.k === 'lamp' ? 'Two lamps close together are joined by a string of lights.' : t.k === 'lighthouse' ? 'At night, it draws rarer parcels.' : 'Drag the object to move it.'}</small>`;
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
  } else if (o === 'l') {
    t.r = (t.r || 0) + Math.PI / 8;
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

function flyClick(d) {
  if (d.go) {
    const k = d.go;
    if (!game.dmg?.[k]) {
      if (!game.fleet.includes(k) && !deploy(k)) return true;
      closeSheet();
      toast(PHR('{0} is getting ready', EXPO[k].n));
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
function airlineClick(d, b) {
  if (d.det) {
    now.current = d.det;
    look(now.current);
    panel('aircraft');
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
    $('nm').value = game.name;
    return true;
  }
  if (d.shape) {
    now.extension[1] = d.shape;
    keepY();
    return true;
  }
  if (b.id === 'exg') {
    if (!game.pts) return true;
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
  if (d.li) {
    now.current = d.li;
    now.destination = null;
    panel('routes');
    return true;
  }
  if (d.un) {
    unload(d.un);
    return true;
  }
  if (b.id === 'gol') {
    send(now.current, O.CITIES[now.destination]);
    return true;
  }
  if (flyClick(d)) return true;
  if (myAircraftClick(d, $('sheet')) || rivalsClick(d, race) || guestClick(d) || flightsClick(d)) return true;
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
      style();
      save();
      const L = b.closest('.sl').scrollLeft;
      keepY();
      $('sheet').querySelector(`[data-sl="${k}"]`).scrollLeft = L;
    }
  } else return false;
  return true;
}
