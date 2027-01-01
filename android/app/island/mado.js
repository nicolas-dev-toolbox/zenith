/* Mado looks at what is going on before she answers: what to do now, and where. */
import { $, toast } from './base.js';
import { player } from './character.js';
import { follow } from './flights.js';
import { goalNow, nearest, ride, talk } from './goals.js';
import { EXPO } from './museum.js';
import { CATEGORIES, roomIn, showCollection } from './my-aircraft.js';
import { now } from './now.js';
import { panel } from './panels.js';
import { drops } from './parcels.js';
import { away, back, clock, durationText } from './routes.js';
import { game, save } from './saved.js';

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
  if (ride()) return [['Your aircraft are ready. How about a circuit, or a flight to a city?'], () => panel('games')];
  return Object.keys(game.line).length ? whileAway() : [['Bring in an aircraft, the runway is empty!'], choose];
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
  return [g.say, g.m ? null : g.go, g.m && g.m()];
}
/* She does not only talk: the page opens, or the camera turns to the place. */
function show(go, place) {
  if (go) return go();
  if (!place) return;
  const x = player.x - place.x,
    z = player.z - place.z;
  player.cy = Math.atan2(x, z);
  player.free = 3;
  toast(PHR('Follow the yellow arrow: {0} m', Math.round(Math.hypot(x, z))));
}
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
/** The explanation of a goal is over: shows where it happens. */
export const lead = (g) => show(g.then && g.go, g.m && g.m());

/* A minute on the same goal without getting anywhere: she offers a hand, once. */
let at = '',
  since = 0;
const offered = new Set();
setInterval(() => {
  const free =
    $('talk').hidden && $('gift').hidden && $('boot').hidden && !now.sheet && !now.flight && now.view === 'foot';
  if (!now.running || now.guest || game.quiet || !free || !goalNow() || game.told !== game.ob) return;
  const here = game.ob + ':' + game.obn;
  if (here !== at) [at, since] = [here, 0];
  since += 5;
  if (since < 60 || offered.has(game.ob)) return;
  offered.add(game.ob);
  help('Need a hand?');
}, 5000);
/** From the menu: she also goes on with the next steps. */
export function askMado() {
  game.quiet = 0;
  game.told = game.ob;
  game.met = 1;
  save();
  help();
}
