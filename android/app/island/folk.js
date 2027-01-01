/* The islanders: one request a day once the first goals are done, and things to say about what is going on. */
import * as O from './things.js';
import { pick, rand, toast } from './base.js';
import { inFlight } from './flights.js';
import { U } from './gfx.js';
import { GOALS, near, talk, today } from './goals.js';
import { now } from './now.js';
import { gift, roll, someMaterials } from './parcels.js';
import { game, save } from './saved.js';

/* An object they would like, and near what. */
const WISHES = [
  ['bench', 'cafe'],
  ['lamp', 'museum'],
  ['planter', 'office'],
  ['flag', 'tower'],
  ['bench', 'lighthouse'],
  ['barrel', 'workshop'],
  ['planter', 'house'],
  ['lamp', 'hangar'],
  ['signpost', 'museum'],
  ['fence', 'house'],
  ['flowers', 'cafe'],
  ['sapling', 'office'],
  ['container', 'hangar'],
  ['well', 'house'],
  ['terrace', 'cafe'],
  ['crate', 'workshop'],
  ['bench', 'pier'],
  ['lamp', 'house'],
  ['flag', 'office'],
  ['planter', 'museum'],
];
const WHO = ['Noah', 'Ines', 'Sami'];
const reach = (b) => O.T_[b].rad + 13;
const granted = ([a, b]) => near(a, b, reach(b));
/** A wish that can be granted today, and is not already. */
export function newWish() {
  if (game.ob < GOALS.length) return;
  const L = WISHES.filter((w) => O.T_[w[0]]?.f && O.T_[w[1]] && game.things.some((t) => t.k === w[1]) && !granted(w));
  game.ask = L.length ? { d: today(), who: pick(WHO), w: pick(L) } : null;
}
export const wish = () => (game.ask && !game.ask.ok ? game.ask : null);
export const wishTitle = () => wish() && PHR('For {0}: {1}', game.ask.who, O.T_[game.ask.w[0]].n);
export function tellWish() {
  const { who, w } = game.ask;
  talk(who, [
    'I have a small idea for the island. Could you build it?',
    PHR('The object: {0}. Near: {1}.', O.T_[w[0]].n, O.T_[w[1]].n),
  ]);
}
/* The thanks: something for the chest, and half of a mix that is not known yet. */
export function checkWish() {
  const a = wish();
  if (!a || !granted(a.w) || now.flight) return;
  a.ok = 1;
  game.xp += 10;
  save();
  const left = O.SECRETS.filter((s) => !game.found.includes(s[2]));
  setTimeout(() => {
    gift(PHR('{0} thanks you', a.who), { mats: someMaterials(4), item: roll(1.6) });
    if (left.length)
      setTimeout(
        () => toast(PHR('A secret: mix this with something else: {0}', O.T_[pick(pick(left).slice(0, 2))].n)),
        2500,
      );
  }, 500);
}
/** What an islander says, from the weather, the hour, the fleet. */
export function smallTalk() {
  const night = U.uNight.value > 0.6,
    away = inFlight(),
    L = [];
  const say = (ok, ...lines) => ok && L.push(...lines);
  say(game.w === 'rain', 'This rain is good for the trees.', 'I left my umbrella at the café.');
  say(game.w === 'storm', 'What a storm! Better stay on the ground.', 'Did you see that lightning?');
  say(game.w === 'mist', 'You cannot even see the lighthouse today.');
  say(game.w === 'wind', 'Mind the crosswind when you land!');
  say(
    night,
    'The runway lights are beautiful at night.',
    'Listen to the crickets.',
    'Flying at night, you only see the lights.',
  );
  say(!night, 'What a view!', 'It is good to be here.', 'The sea is beautiful today.');
  say(away.length, PHR('I hope the flight to {0} is going well.', away.length ? game.line[away[0]].to : ''));
  say(game.link.length > 2, PHR('You have linked {0} cities already!', game.link.length));
  say(game.fleet.length > 3, 'Your fleet is growing. We hear about it as far as the café.');
  say(!game.fleet.length, 'The runway is very quiet, without an aircraft.');
  say(game.mus.dr1 > 4, 'The triplane looks as good as new!');
  say(game.things.length > 40, 'So many things built here. I hardly recognise the island.');
  say(game.cl === 'snow', 'I love the sound of snow under my boots.');
  say(game.cl === 'tropics', 'Under the palm trees, I could stay for hours.');
  say(Object.keys(game.rec || {}).length, 'I watched you on the circuit. You were fast!');
  say(1, 'Will you take us flying one of these days?', 'Nice uniform!', 'I counted the balloons this morning: twelve!');
  return L[(rand() * L.length) | 0];
}
