/* Mado looks at what is going on before she answers: what to do now, and where. */
import { $, toast } from './base.js';
import { player, switchView } from './character.js';
import { follow } from './flights.js';
import { GOALS, done, goalNow, nearest, nextOb, ride, talk, whenFree } from './goals.js';
import { svg } from './icons.js';
import { EXPO } from './museum.js';
import { CATEGORIES, roomIn, showCollection } from './my-aircraft.js';
import { now } from './now.js';
import { closeSheet, panel } from './panels.js';
import { drops } from './parcels.js';
import { away, back, clock, durationText } from './routes.js';
import { game, save } from './saved.js';
import { PANELS } from './sheets.js';

const choose = () => (showCollection(), panel('cards'));
/** The goal is to fly, and every aircraft is away. */
export const allAway = () => game.fleet.length > 0 && !ride();

/* Every aircraft is in the air: another one can come, or there is something else to do. */
function whileAway() {
  const k = Object.keys(game.line).sort((a, b) => game.line[a].t + game.line[a].d - game.line[b].t - game.line[b].d)[0],
    l = game.line[k],
    news = PHR(
      'Your {0} is on its way to {1}. It will be back in {2}.',
      EXPO[k].n,
      l.to,
      durationText(l.t + l.d - clock()),
    );
  return CATEGORIES.some((c) => roomIn(c) > 0)
    ? [[news, 'But you still have a free place! Choose another aircraft: it can fly right away.'], choose]
    : [[news, 'Until then, gather wood and stone: you will need them to build.'], () => follow(k)];
}
/* No goal left: what is worth doing today. */
function ideas() {
  const parcel = nearest(drops.filter((d) => !d.open));
  if (parcel) return [['A parcel is waiting for you. Look over there!'], null, parcel];
  if (game.gift) return [['Your gift of the day is waiting in the notebook.'], () => panel('notebook')];
  if (game.pts) return [['You can enlarge your island. Choose what you would like.'], () => panel('island')];
  if (ride()) return [['Your aircraft are ready. How about a circuit, or a flight to a city?'], () => panel('tower')];
  return Object.keys(game.line).length ? whileAway() : [['Bring in an aircraft, the runway is empty!'], choose];
}
/* Which aircraft, how far, and what then. */
function flying(g) {
  const at = ride(),
    t = game.things.find((q) => q.e && q.x === at.x && q.z === at.z),
    m = Math.round(Math.hypot(at.x - player.x, at.z - player.z));
  return [
    t.in
      ? PHR(
          'Your {0} is ready, in the hangar. Follow the yellow arrow, go in, walk up to it and press Fly.',
          EXPO[t.e].n,
        )
      : PHR(
          'Your {0} is ready, {1} m from here. Follow the yellow arrow, walk up to it and press Fly.',
          EXPO[t.e].n,
          m,
        ),
    g.e === 'ring'
      ? PHR('In the air, fly through the golden rings: {0} left.', Math.max(1, g.n - game.obn))
      : 'This time the goal is the landing. Pull the throttle back: blue rings lead down to the runway.',
  ];
}
/** What she says, the page that then opens, or the place to look at. */
function advice() {
  const g = goalNow(),
    home = Object.keys(game.line).find((k) => back(k) && EXPO[k]),
    broken = game.fleet.find((k) => game.dmg?.[k] && !away(k));
  if (home)
    return [
      [
        PHR(
          'Your {0} is back from {1}! Unload it: there is something on board for you.',
          EXPO[home].n,
          game.line[home].to,
        ),
      ],
      () => follow(home),
    ];
  if (!g) return ideas();
  if (g.e === 'ring') {
    if (!game.fleet.length) return [['You need an aircraft first. Choose one among your cards.'], choose];
    if (allAway()) return whileAway();
    if (broken && game.fleet.length === 1)
      return [['Your aircraft needs repairs before it can fly. Press Repair in your fleet.'], () => panel('cards')];
  }
  if (g.e === 'ring' || g.e === 'fly') return [flying(g), null, g.m()];
  /* What to do, and not the congratulations of the step before. */
  return [g.now || g.say, g.m ? null : g.go, g.m && g.m()];
}
/** The camera turns to a place, and the yellow arrow leads there. */
export function seek(place) {
  if (!place) return;
  now.sought = place;
  const x = player.x - place.x,
    z = player.z - place.z;
  player.cy = Math.atan2(x, z);
  player.free = 3;
  toast(PHR('Follow the yellow arrow: {0} m', Math.round(Math.hypot(x, z))));
}
/* She does not only talk: the page opens, or the camera turns to the place. */
const show = (go, place) => (go ? go() : seek(place));
/** Asked from the menu, from the goal on the screen or by talking to her. */
export function help(first) {
  const [say, go, place] = advice();
  talk(
    'Mado',
    first ? [first, ...say] : say,
    () => show(go, place),
    () => {
      game.quiet = 1;
      save();
    },
  );
}
/* What she can explain, whenever the player wants: in words, then by showing the place. */
const at = (k) => () => game.things.find((t) => t.k === k);
const TOPICS = {
  island: {
    t: 'What is this island for?',
    say: [
      'It is yours: an airline, a runway, and room to build. It grows with what really passes above your home.',
      'Six buildings hold everything there is to do. Walk in, or press Places: the map shows where they are.',
      'Start with one aircraft, fly it, and come back to see me. I always know what is next!',
    ],
  },
  fly: {
    t: 'How do I fly?',
    say: [
      'Your aircraft are in the hangar. Go in, walk up to one of them and press Fly.',
      'Push the throttle up, on the right. Once you are fast enough, push the stick up to take off. Left and right, you turn.',
      'To land, slow down, come down gently along the runway, then brake. A good landing earns metal.',
      'With a helicopter, the lever makes you climb or come down, the stick moves you. Let go of both: it stays where it is.',
      'The flaps make the wings wider, to fly slower without falling. They come out by themselves when you land.',
    ],
    place: () => ride(),
  },
  mats: {
    t: 'How do I get wood, stone and metal?',
    say: [
      'Wood: walk up to a tree and shake it. Stone: break the rocks. Each one gives again the next day.',
      'Metal: good landings, rings in flight, and aircraft back from a city.',
      'Parcels hold some too. And the workshop, the café or a mill make some while you are away.',
    ],
    place: () => nearest(now.trees.filter((v) => !done(v.id))),
  },
  points: {
    t: 'How do I enlarge my island?',
    say: [
      'With extension points. Each level of your island gives two, and each level won in the sky gives one.',
      'To go up a level: wave at the planes that pass, link cities, finish courses and circuits, enlarge your buildings.',
      'One point is one more aircraft, a crew, twenty objects or more land. You choose.',
    ],
    go: () => panel('island'),
  },
  cities: {
    t: 'What are flights to a city for?',
    say: [
      'In the hangar, press Send and choose a city. Your aircraft really leaves, for the time the trip takes.',
      'Follow it on the map of the control tower. It comes back with materials, and often a souvenir of the city.',
      'While it is away you cannot fly it: keep another one on the island!',
    ],
    go: () => panel('flights'),
  },
  parcels: {
    t: 'Where do the parcels come from?',
    say: [
      'Every aircraft that really passes above your home drops one here.',
      'Planes also cross the sky of the island: when the yellow button appears, wave at them.',
      'Inside: materials, objects, paints, and parts for the museum.',
    ],
    place: () => nearest(drops.filter((d) => !d.open)),
  },
  museum: {
    t: 'What is the museum?',
    say: [
      'Machines that nobody will see flying over again. Each one needs five parts.',
      'Parts are in parcels, gifts and missions. Fitting one costs 2 metal.',
      'Once restored, a machine can be painted, and it stands on your island for all to see.',
    ],
    place: at('museum'),
  },
  circuits: {
    t: 'How do circuits work?',
    say: [
      'Five circuits, against the clock. Go through every ring, in order.',
      'A light aircraft turns tight, a big one is faster in a straight line: each type has its own record.',
      'Your best flight comes back as a ghost, and your friends see your times.',
    ],
    place: at('tower'),
  },
  friends: {
    t: 'What can I do with my friends?',
    say: [
      'Visit their islands and walk around: nothing can be damaged there.',
      'You can leave them a present, materials or objects. Never cards: those are earned in the real sky.',
      'And challenge them on a circuit!',
    ],
    place: at('cafe'),
  },
};
PANELS.mado = () =>
  `<h2>${svg('talk')}Mado</h2><p>What would you like to know?</p><button class="go new1" data-ask="now">${svg('arrow')}<span><b>What should I do now?</b><small>She looks at where you are</small></span>${svg('next')}</button>${Object.entries(
    TOPICS,
  )
    .map(([k, q]) => `<button class="go" data-ask="${k}"><span><b>${q.t}</b></span>${svg('next')}</button>`)
    .join('')}`;
export function ask(k) {
  closeSheet();
  if (now.view === 'above') switchView('foot');
  if (k === 'now') return askMado();
  const q = TOPICS[k];
  talk('Mado', q.say, () => show(q.go, q.place?.()));
}
/** The explanation of a goal is over: shows where it happens. */
export const lead = (g) => show(g.then && g.go, g.m && g.m());

/* A minute on the same goal without getting anywhere: she offers a hand, once. */
let step = '',
  since = 0;
const offered = new Set();
setInterval(() => {
  const free =
    $('talk').hidden && $('gift').hidden && $('boot').hidden && !now.sheet && !now.flight && now.view === 'foot';
  if (!now.running || now.guest || !free || !goalNow()) return;
  const here = game.ob + ':' + game.obn;
  if (here !== step) [step, since] = [here, 0];
  since += 5;
  /* Nothing passes above for now: the next steps do not wait for it, she will explain when it comes. */
  if (goalNow().e === 'signal' && since >= 60 && !now.visitor) {
    game.owed = 1;
    return nextOb();
  }
  if (game.quiet || game.told !== game.ob || since < 60 || offered.has(game.ob)) return;
  offered.add(game.ob);
  help('Need a hand?');
}, 5000);
/** A plane comes over, and the goal had been left for later. */
export function firstPlane() {
  if (!game.owed) return;
  game.owed = 0;
  save();
  whenFree(() => talk('Mado', GOALS.find((g) => g.e === 'signal').say));
}
/** From the menu: she also goes on with the next steps. */
export function askMado() {
  game.quiet = 0;
  game.told = game.ob;
  game.met = 1;
  save();
  help();
}
