import * as O from './things.js';
import { caught } from './balloons.js';
import { $, pick, pop, toast } from './base.js';
import { passesSince } from './cards.js';
import { player } from './character.js';
import { CIRCUITS } from './circuits.js';
import { findsHtml } from './finds.js';
import { checkWish, friendsHtml, newWish, tellWish, wish, wishTitle } from './folk.js';
import { height, limit } from './gfx.js';
import { svg } from './icons.js';
import { level } from './level.js';
import { washed } from './looks.js';
import { allAway, askMado, help, lead, seek } from './mado.js';
import { canFit } from './museum-work.js';
import { EXPO, PIECES } from './museum.js';
import { showCollection, view } from './my-aircraft.js';
import { now } from './now.js';
import { openAt } from './order.js';
import { can, closeSheet, panel } from './panels.js';
import { drops, gift, grounded, roll, someMaterials } from './parcels.js';
import { anyNews } from './places.js';
import { advance, newProject, projectHtml } from './project.js';
import { MILESTONES, choose, known, nextPart, nextSty } from './rewards.js';
import { away, back } from './routes.js';
import { game, save } from './saved.js';
import { PANELS } from './sheets.js';
import { chime, sound, tone } from './sounds.js';
import { reach } from './spots.js';
import { alt, slope } from './stage.js';
import { SURPRISES } from './surprises.js';
import { PRODUCES, nextCost } from './works.js';

/* Notebook: one goal at a time, always with an arrow, and what it brings */
export const near = (a, b) =>
  game.things.some(
    (x) => x.k === a && game.things.some((y) => y.k === b && Math.hypot(x.x - y.x, x.z - y.z) < reach(y)),
  );
export const countOf = (k) => game.things.filter((t) => t.k === k).length;
export const nearest = (L) => {
  let b = null,
    d = 1e9;
  for (const v of L) {
    const q = Math.hypot(v.x - player.x, v.z - player.z);
    if (q < d) {
      d = q;
      b = v;
    }
  }
  return (
    b && {
      x: b.x,
      z: b.z,
      y: b.y || 0,
    }
  );
};
export const whereIs = (f) => () => {
  const t = game.things.find(f);
  return t
    ? {
        x: t.x,
        z: t.z,
        y: t.y,
      }
    : null;
};
export const ride = () => nearest(game.things.filter((t) => t.e && EXPO[t.e].mine && !away(t.e)));
export const seaView = (t) =>
  [0, 1, 2, 3, 4, 5, 6, 7].some((i) => alt(t.x + Math.cos(i * 0.785) * 20, t.z + Math.sin(i * 0.785) * 20) < 0);
const inSpot = (t, p) => p && Math.hypot(t.x - p.x, t.z - p.z) < 9;
/* The highest place where something can stand. */
function highest() {
  let best = null;
  for (let x = -limit(); x < limit(); x += 6)
    for (let z = -limit(); z < limit(); z += 6) {
      const h = height(x, z);
      if (h > (best?.h ?? 4) && slope(x, z) < 0.45) best = { x, z, h };
    }
  return best;
}
/* The nearest place from where the sea is seen. */
function shore() {
  for (let i = 1; i < 900; i++) {
    const x = player.x + Math.cos(i * 2.4) * Math.sqrt(i) * 5,
      z = player.z + Math.sin(i * 2.4) * Math.sqrt(i) * 5;
    if (height(x, z) > 1.8 && seaView({ x, z }) && openAt(x, z, 4)) return { x, z };
  }
  return null;
}
export const GOALS = [
  {
    t: 'Create your airline',
    e: 'co',
    now: ['Give your airline a name and colours. Your whole fleet will wear them.'],
    go: () => panel('brand'),
    then: 1,
    say: [
      'Welcome! I am Mado. This island is yours, and I will show you around.',
      'First you need an airline. The name, the colours: you decide everything, and your whole fleet will wear them.',
    ],
  },
  {
    t: 'Open the washed-up parcel',
    e: 'parcel',
    now: ['A parcel was washed up on the beach. Follow the yellow arrow, and open it.'],
    pre: () => drops.some((d) => !d.open) || washed(1, 'Washed up on the beach'),
    m: () => nearest(drops.filter((d) => !d.open)),
    say: [
      'Superb! Even your uniform matches.',
      'Look, the sea brought a parcel. Push the stick on the left to walk, follow the yellow arrow, and open it.',
    ],
  },
  {
    t: 'Choose your first aircraft',
    e: 'expo',
    now: [
      'Bring in an aircraft: every one you have seen in the real sky can live here. Press Add next to the one you like.',
    ],
    go: () => {
      showCollection();
      /* The first one is small: it is the easiest to fly. */
      if (!game.tot.expo && Object.values(EXPO).some((d) => d.mine && d.cat === 'light'))
        Object.assign(view, { only: 'light', sort: 'seen' });
      panel('cards');
    },
    then: 1,
    say: [
      'Now, an aircraft! Every one you have seen in the real sky can live here.',
      'Press Add next to the one you like. You will get more places as your island grows.',
    ],
  },
  {
    t: 'Fly it through the rings',
    e: 'ring',
    n: 4,
    m: () => ride(),
    alt: () => allAway() && 'Add another aircraft to fly',
    say: [
      'Magnificent, and in your colours! It is in the hangar: go in, walk up to it and press Fly.',
      'The lever on the right is the throttle: push it up. When you are fast enough, push the stick up to take off, then aim at the rings.',
      'Land gently on the runway: that is what makes the flight count.',
    ],
  },
  {
    t: 'Land on the runway',
    e: 'fly',
    m: () => ride(),
    alt: () => allAway() && 'Add another aircraft to fly',
    say: [
      'Four rings already! Now the landing.',
      'Pull the throttle back: blue rings appear, and lead down to the runway. Touch it gently, then brake.',
    ],
  },
  {
    t: 'Shake trees to find wood',
    e: 'wood',
    now: ['Gather some wood: walk up to a tree and shake it. The yellow arrow shows the nearest one.'],
    n: 3,
    m: () => nearest(now.trees.filter((v) => !done(v.id))),
    say: [
      'To build, you need wood, stone and a little metal.',
      'Wood falls from trees. Walk up to one and press the button.',
    ],
  },
  {
    t: 'Break rocks',
    e: 'stone',
    now: ['Gather some stone: walk up to a rock and break it. The yellow arrow shows the nearest one.'],
    n: 2,
    m: () => nearest(now.rocks.filter((v) => !done(v.id))),
    say: ['Good. And stone comes from the rocks.'],
  },
  {
    t: 'Build something',
    e: 'put',
    now: ['You have enough to build. Choose an object, then drag it where you want it.'],
    go: () => panel('build'),
    then: 1,
    say: ['You have enough to build!', 'Choose an object, then place it anywhere: you can always move it.'],
  },
  {
    t: 'Refit the engine of the old triplane',
    e: 'mount',
    now: ['The engine of the old triplane is found. Follow the arrow to the wreck, and fit it.'],
    pre: () => {
      if (!game.part.dr1) game.part.dr1 = 1;
      game.mat.metal = Math.max(2, game.mat.metal || 0);
    },
    m: whereIs((t) => t.e === 'dr1'),
    say: [
      'Did you see the rusty wreck in the museum? It is a triplane from 1917.',
      'I found its engine! Go and fit it.',
    ],
  },
  {
    t: 'Visit your hangar',
    e: 'hall',
    now: ['Go and see your fleet inside the hangar. The yellow arrow leads to its door.'],
    m: whereIs((t) => t.k === 'hangar'),
    say: ['What a pilot! Your whole fleet is waiting in the hangar.'],
  },
  {
    t: 'Wave to a passing plane',
    e: 'signal',
    now: ['When a plane passes over the island, a yellow button appears: wave, and it drops a parcel.'],
    say: [
      'When a plane passes over the island, a yellow button appears.',
      'Wave to it: it will drop a parcel, and you will earn points.',
    ],
  },
  {
    t: 'Open your gift of the day',
    e: 'day',
    now: ['Your gift of the day is in the notebook. Open it!'],
    go: () => panel('notebook'),
    say: ['There is a gift every day, in the notebook. Missing a day loses nothing.'],
  },
  {
    t: 'Enlarge your island',
    e: 'up',
    now: ['You have an extension point: choose what you want more of, aircraft, objects or land.'],
    pre: () => {
      if (!game.pts) game.pts = 1;
    },
    go: () => panel('island'),
    say: [
      'The island has already changed a lot! Here is what you need to enlarge it.',
      'One more plane, a helicopter, more objects or land: you choose.',
    ],
  },
  {
    t: 'Put a lamp near the pier',
    who: 'Mado',
    by: ['lamp', 'pier'],
    ok: () => near('lamp', 'pier'),
    go: () => panel('build'),
    r: 'mill',
    say: ['A lamp near the pier would be reassuring in the evening.'],
  },
  {
    t: 'Plant a flag up high',
    who: 'Noah',
    what: 'flag',
    place: highest,
    ok: () => game.things.some((t) => t.k === 'flag' && (height(t.x, t.z) > 18 || inSpot(t, highest()))),
    go: () => panel('build'),
    r: 'fountain',
    say: ['A flag at the very top would be seen from afar!'],
  },
  {
    t: 'Finish the 1917 triplane',
    ok: () => game.mus.dr1 > 4,
    go: () => panel('museum'),
    r: 'pergola',
    say: ['How about finishing that triplane?', 'Parts are found in parcels, gifts and missions.'],
  },
  {
    t: 'Put a bench facing the sea',
    who: 'Ines',
    what: 'bench',
    place: shore,
    ok: () => game.things.some((t) => t.k === 'bench' && seaView(t)),
    go: () => panel('build'),
    r: 'lighthouse',
    say: ['A bench facing the sea, to watch the planes go by?'],
  },
  {
    t: 'Join two lamps with a string of lights',
    who: 'Sami',
    ok: () => now.bulbs.count > 0,
    go: () => panel('build'),
    r: 'balloon',
    say: ['Bring two lamps close together and a string of lights appears.'],
  },
];
/* During a flight: what is asked, in one line. */
function flightLine() {
  const f = now.flight,
    c = now.courseInfo,
    e = now.surprise;
  if (f.kind === 'timed') return `${CIRCUITS[f.race.n]}, ${PHR('{0} of {1}', f.got, c.n)}`;
  if (f.kind === 'done') return 'Mission done. Land or go back';
  if (f.kind === 'mission') return !e ? 'Land or go back' : e.ph ? SURPRISES[e.k].back : SURPRISES[e.k].t;
  if (f.kind === 'fire')
    return !now.fire
      ? 'Fire out. Land or go back'
      : f.tank < 1 && $('act').disabled
        ? 'Skim the sea to fill up'
        : 'Drop when the circle is green';
  if (!c) return '';
  if (f.got === c.n || !now.rings.length) return 'Land on the runway';
  return f.done ? 'Brake and stop' : PHR('{0}: {1}', c.name, PHR('{0} of {1}', f.got, c.n));
}
export const goalNow = () => GOALS[game.ob] || null;
export function todo() {
  if (now.guest) {
    $('todo').innerHTML = '';
    return;
  }
  const g = goalNow();
  let t = '',
    k = 'ob',
    hot = 0;
  if (g) t = g.alt?.() || g.t + (g.n ? ` <b>${PHR('{0} of {1}', game.obn, g.n)}</b>` : '');
  if ((now.fire || now.surprise) && !now.flight) {
    t = now.fire ? 'A fire! Take a helicopter or a water bomber' : SURPRISES[now.surprise.k].call;
    hot = 1;
    k = 'ev';
  } else if (!g && wish()) {
    t = wishTitle();
    k = 'wish';
  } else if (!g) {
    const n = drops.filter((d) => !d.open).length;
    t = game.gift
      ? 'Your gift of the day is waiting'
      : n
        ? 'A parcel to open'
        : game.mis.some((m) => m.n < IDEAS[m.i][1])
          ? 'Three ideas for today'
          : '';
    k = 'notebook';
  }
  $('todo').innerHTML = now.flight
    ? `<button>${flightLine()}</button>`
    : t
      ? `<button data-t="${k}" class="${hot ? 'hot' : ''}">${t}</button>`
      : '';
  const out = Object.keys(game.line),
    home = out.filter(back).length;
  if (out.length && !now.flight)
    $('todo').innerHTML +=
      `<button data-t="flights">${svg('send')}${home ? PHR(home > 1 ? '{0} aircraft back' : '{0} plane back', home) : PHR('{0} in flight', out.length)}</button>`;
  const fallen = grounded();
  if (fallen.length && !now.flight)
    $('todo').innerHTML +=
      `<button data-t="parcel">${svg('present')}${PHR(fallen.length > 1 ? '{0} parcels on the ground' : '{0} parcel on the ground', fallen.length)}</button>`;
  /* The first steps are shown one by one: no dot calls elsewhere until then. */
  const begun = game.ob > 5;
  $('mn').classList.toggle('dot', !!game.gift && (begun || g?.e === 'day'));
  $('ca').classList.toggle('dot', begun && anyNews());
  $('lvl').classList.toggle('dot', begun && game.pts > 0);
}
for (const [id, name] of [
  ['ca', 'places'],
  ['md', 'mado'],
])
  $(id).onclick = () => {
    sound();
    panel(name);
  };
$('todo').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || now.flight) return;
  if (b.dataset.t === 'flights') return panel('flights');
  if (b.dataset.t === 'wish') return tellWish();
  if (b.dataset.t === 'parcel') return seek(nearest(grounded()));
  if (now.fire || now.surprise) return toast('Follow the arrow to your aircraft');
  const g = goalNow();
  if (!g) return panel('notebook');
  if (g.go && !g.alt) g.go();
  else help();
};
/* The next one is announced once everything is calm. */
/* What has already been done counts: it is never asked again. */
export const was = (g) => g && ((g.e && (game.tot[g.e] || 0) >= (g.n || 1)) || (g.ok && g.ok()));
export function brief() {
  while (goalNow() && goalNow().e && was(goalNow())) {
    game.ob++;
    game.obn = 0;
    game.pre = 0;
  }
  const g = goalNow();
  if (!g) return todo();
  if (g.ok && g.ok()) return nextOb();
  if (g.pre && !game.pre) {
    game.pre = 1;
    g.pre();
  }
  todo();
  if (game.told !== game.ob && !game.quiet && g.say) whenFree(() => explain(g));
  save();
}
/* Mado explains each step once, when nothing else is on the screen; the page it is about then opens by itself.
   A step counts as explained when its last sentence was read: leaving before that brings it back the next time. */
function explain(g) {
  if (g !== goalNow() || game.told === game.ob) return;
  const heard = () => {
    game.told = game.ob;
    game.met = 1;
    save();
    lead(g);
  };
  /* What she planned to say does not fit what is going on. */
  if (g.alt?.()) return askMado();
  talk(g.who || 'Mado', game.met || g === GOALS[0] ? g.say : [GOALS[0].say[0], ...g.say], heard, () => {
    game.quiet = 1;
    save();
  });
}
let waiting = 0;
export function whenFree(f) {
  clearInterval(waiting);
  waiting = setInterval(() => {
    const free =
      $('gift').hidden &&
      $('talk').hidden &&
      $('boot').hidden &&
      !now.sheet &&
      !now.flight &&
      !now.sel &&
      !(now.boarding > Date.now());
    if (!now.running || now.guest || !free || now.view === 'hall') return;
    clearInterval(waiting);
    f();
  }, 400);
}
export function nextOb() {
  const g = goalNow();
  game.ob++;
  game.obn = 0;
  game.pre = 0;
  save();
  chime(2);
  if (g.r)
    setTimeout(
      () =>
        gift(PHR('{0} thanks you', g.who || 'Mado'), {
          mats: someMaterials(3),
          item: g.r,
        }),
      500,
    );
  brief();
}
export function learn(k) {
  const g = goalNow();
  if (!g || g.e !== k) return;
  game.obn++;
  if (game.obn >= (g.n || 1)) nextOb();
  else todo();
}
export function quest() {
  const g = goalNow();
  checkWish();
  if (g && g.ok && g.ok()) nextOb();
  else todo();
}
/* Someone speaks: one sentence at a time, tap to go on. */
now.talkId = 0;
/* skip: what to do when the player would rather explore alone. */
export function talk(who, L, then, skip) {
  let i = 0;
  const id = ++now.talkId,
    box = $('talk'),
    show = () => {
      const s = L[i];
      let n = 0;
      box.innerHTML =
        '<b></b><p></p><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>' +
        (skip ? '<button class="lk" id="alone">Explore alone</button>' : '');
      box.firstChild.textContent = who;
      const p = box.children[1];
      const run = () => {
        if (id !== now.talkId || L[i] !== s || p.dataset.all) return;
        n += 1;
        p.textContent = s.slice(0, n);
        if (n % 3 === 1)
          tone(380 + ((who.charCodeAt(0) * 7 + s.charCodeAt(n - 1) * 13) % 260), 0, 0.07, 0.03, 'triangle');
        if (n < s.length) setTimeout(run, 26);
        else p.dataset.all = 1;
      };
      run();
      box.onclick = (e) => {
        if (e.target.id === 'alone') {
          skip();
          i = L.length;
          p.dataset.all = 1;
          then = null;
        }
        if (!p.dataset.all) {
          p.dataset.all = 1;
          p.textContent = s;
          return;
        }
        if (++i < L.length) show();
        else {
          box.hidden = true;
          now.quietUntil = performance.now() + 450;
          $('hud').classList.remove('tk');
          if (then) then();
        }
      };
    };
  if (now.view !== 'above') closeSheet();
  box.hidden = false;
  $('hud').classList.add('tk');
  show();
}
/* Interface */
/* Every day */
export const today = () => {
  const d = new Date(Date.now());
  return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
};
export const IDEAS = [
  ['signal', 2, 'Wave to 2 planes'],
  ['fly', 1, 'Make a good landing'],
  ['route', 1, 'Send a plane to a city'],
  ['put', 2, 'Place 2 objects'],
  ['wood', 4, 'Shake 4 trees'],
  ['collect', 1, 'Collect from the workshop or the mill'],
  ['ring', 8, 'Fly through 8 rings'],
  ['perfect', 1, 'Land perfectly'],
  ['timed', 1, 'Fly a circuit'],
  ['mount', 1, 'Fit a part at the museum'],
  ['up', 1, 'Improve a building'],
  ['expo', 1, 'Change what you display'],
  ['stone', 3, 'Break 3 rocks'],
  ['parcel', 2, 'Open 2 parcels'],
  ['balloon', 5, 'Catch 5 balloons in flight'],
];
export const WEEK = ['Materials', 'Style', 'Part', 'Object', 'Style', 'Part', 'Your pick'];
/* One idea in the air, one to build, one on foot: never three of the same, never one that cannot be done. */
const KINDS = [
  [0, 1, 2, 6, 7, 8, 14],
  [3, 5, 9, 10, 11],
  [4, 12, 13],
];
const possible = (k) =>
  ({
    signal: () => passesSince(Date.now() - 864e5).length > 1,
    route: () => game.fleet.length > 1,
    fly: () => !!ride(),
    ring: () => !!ride(),
    balloon: () => !!ride() && caught().length < 8,
    perfect: () => (game.tot.fly || 0) > 3 && !!ride(),
    timed: () => (game.tot.fly || 0) > 1 && !!ride(),
    collect: () => game.things.some((t) => PRODUCES[t.k]),
    mount: () => PIECES.some(canFit),
    up: () => game.things.some((t) => !t.up && O.T_[t.k].max > (t.l || 1) && O.T_[t.k].f && can(nextCost(t))),
    expo: () => game.fleet.length > 0,
    parcel: () => drops.filter((d) => !d.open).length > 1 || passesSince(Date.now() - 864e5).length > 2,
  })[k]?.() ?? true;
export function newDay() {
  game.date = today();
  game.gift = 1;
  game.bonus = 0;
  /* What was gathered yesterday can be gathered again: nothing to remember. */
  game.did = {};
  const before = game.mis.map((m) => m.i);
  game.mis = [];
  for (const kind of KINDS) {
    const free = (L) => L.filter((i) => possible(IDEAS[i][0]) && !game.mis.some((m) => m.i === i)),
      /* No aircraft yet, nothing to fly: something else takes its place. */
      able = free(kind).length ? free(kind) : free(IDEAS.map((_, i) => i)),
      fresh = able.filter((i) => !before.includes(i));
    game.mis.push({ i: pick(fresh.length ? fresh : able), n: 0 });
  }
  newWish();
  newProject();
  save();
}
export function happened(k) {
  game.tot[k] = (game.tot[k] || 0) + 1;
  learn(k);
  advance(k);
  for (const m of game.mis) {
    const d = IDEAS[m.i];
    if (d?.[0] === k && m.n < d[1]) {
      m.n++;
      save();
      if (m.n === d[1]) {
        game.mat.metal += 2;
        game.mat.stone += 1;
        game.mat.wood += 1;
        setTimeout(() => {
          toast(PHR('Done: {0}', d[2]));
          pop('metal', '+2');
          pop('stone', '+1');
          pop('wood', '+1');
        }, 600);
      }
    }
  }
}
export function dayGift() {
  if (!game.gift) return;
  game.gift = 0;
  happened('day');
  const i = game.day++ % 7;
  closeSheet();
  const t = PHR('Gift of day {0}', i + 1);
  if (i === 6) choose(t, 'Golden chest', 3);
  else if (i === 1 || i === 4) {
    const s = nextSty(i ? 1.5 : 1);
    gift(t, {
      mats: {
        metal: 2,
      },
      sty: s,
      item: s ? null : roll(2),
    });
  } else if (i === 2 || i === 5) {
    const p = nextPart();
    gift(t, {
      mats: {
        metal: 2,
      },
      part: p,
      item: p ? null : roll(2),
    });
  } else if (i === 3)
    gift(t, {
      mats: {
        wood: 2,
      },
      item: roll(1.5),
    });
  else
    gift(t, {
      mats: {
        wood: 4,
        stone: 4,
        metal: 4,
      },
    });
  level();
}
PANELS.notebook = () =>
  `<h2>${svg('book')}Notebook</h2>${goalNow() ? `<div class="rc hot2"><span><b>${goalNow().t}</b><small>${goalNow().n ? PHR('{0} of {1}', game.obn, goalNow().n) + '. ' : ''}${PHR('Goal {0} of {1}', game.ob + 1, GOALS.length)}</small></span></div>` : ''}${MILESTONES[game.pal] && known() >= MILESTONES[game.pal] ? '<button class="btn" id="pal">Open the milestone</button>' : ''}<h3>Gift of the day</h3><div class="wk">${WEEK.map(
    (w, i) => {
      const c = game.day % 7,
        st = i < c || (!game.gift && i === c && false) ? 'ok' : i === c && game.gift ? 'now' : '';
      return `<span class="${st}"><i>${st === 'ok' ? '✓' : i + 1}</i>${w}</span>`;
    },
  ).join(
    '',
  )}</div>${game.gift ? '<button class="btn" id="dg">Open the gift</button>' : '<p>The next gift comes tomorrow.</p>'}<p class="nt">Missing a day loses nothing: you carry on where you were.</p>${wish() ? `<h3>${wishTitle()}</h3><p>The arrow on the island shows the place.</p>` : ''}<h3>Three ideas for today</h3>${game.mis
    .map((m) => {
      const d = IDEAS[m.i],
        k = m.n >= d[1];
      return `<div class="mi ${k ? 'ok' : ''}"><i>${k ? '✓' : ''}</i><span>${d[2]}</span><b>${m.n}/${d[1]}</b></div>`;
    })
    .join(
      '',
    )}${game.mis.every((m) => m.n >= IDEAS[m.i][1]) ? (game.bonus ? '<p>All done, see you tomorrow.</p>' : '<button class="btn" id="db">Choose my reward</button>') : '<p class="nt">All three done: a reward of your choice.</p>'}${projectHtml()}${friendsHtml()}${findsHtml()}<button class="go" data-p="catalogue">${svg('book')}<span><b>Catalogue</b><small>${PHR('{0} objects of {1}', known(), Object.keys(O.T_).length)}${MILESTONES[game.pal] ? '. ' + PHR('Milestone at {0}', MILESTONES[game.pal]) : ''}</small></span>${svg('next')}</button>`;
export const done = (k) => (game.did ||= {})[k] === today();
