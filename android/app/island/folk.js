/* The islanders: one request a day once the first goals are done, and things to say about what is going on. */
import * as O from './things.js';
import { pick, rand } from './base.js';
import { inFlight } from './flights.js';
import { U } from './gfx.js';
import { GOALS, near, talk, today } from './goals.js';
import { weatherNow } from './life.js';
import { now } from './now.js';
import { panel } from './panels.js';
import { gift, roll, someMaterials } from './parcels.js';
import { choose } from './rewards.js';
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
export const wishTitle = () =>
  wish() && PHR('{0}: {1}, near: {2}', game.ask.who, O.T_[game.ask.w[0]].n, O.T_[game.ask.w[1]].n);
export function tellWish() {
  const { who, w } = game.ask;
  talk(
    who,
    [
      'I have a small idea for the island. Could you build it?',
      PHR('The object: {0}. Near: {1}.', O.T_[w[0]].n, O.T_[w[1]].n),
    ],
    () => {
      now.category = O.T_[w[0]].g;
      panel('build');
    },
  );
}
/* The thanks: something for the chest, and half of a mix that is not known yet. */
export function checkWish() {
  const a = wish();
  if (!a || !granted(a.w) || now.flight) return;
  a.ok = 1;
  game.xp += 10;
  save();
  game.fr = game.fr || {};
  game.fr[a.who] = (game.fr[a.who] || 0) + 1;
  const left = O.SECRETS.filter((s) => !game.found.includes(s[2]) && !(game.hints || []).some((h) => h[0] === s[2]));
  let hint = '';
  if (left.length) {
    const s = pick(left),
      half = pick(s.slice(0, 2));
    (game.hints ||= []).push([s[2], half]);
    hint = PHR('A secret: mix this with something else: {0}', O.T_[half].n);
  }
  setTimeout(() => gift(PHR('{0} thanks you', a.who), { mats: someMaterials(4), item: roll(1.6), hint }), 500);
}
/* A friendship grows with every wish granted, and never goes down. */
const STEPS = [2, 5, 10],
  OWN = { Noah: 'signpost', Ines: 'pergola', Sami: 'well' };
export function friendReward(calm) {
  if (!calm) return false;
  for (const who of WHO) {
    const n = game.fr?.[who] || 0,
      got = (game.frg ||= {})[who] || 0;
    if (got >= STEPS.length || n < STEPS[got]) continue;
    game.frg[who] = got + 1;
    save();
    if (got === 0) gift(PHR('{0} is now a friend', who), { mats: someMaterials(3), item: OWN[who] });
    else
      choose(PHR('{0} is now a friend', who), got === 1 ? 'A present from the heart' : 'Friends for life', got + 1.5);
    return true;
  }
  return false;
}
export const friendsHtml = () =>
  Object.keys(game.fr || {}).length
    ? `<h3>Friendships</h3>${WHO.map((w) => {
        const n = game.fr[w] || 0;
        return `<div class="mi"><span>${w}</span><b class="fr5">${[2, 4, 6, 8, 10].map((q) => `<i class="${n >= q ? 'on' : ''}"></i>`).join('')}</b></div>`;
      }).join('')}<p class="nt">Each wish you grant brings you closer.</p>`
    : '';
/** What an islander says, from the weather, the hour, the fleet. */
export function smallTalk() {
  const night = U.uNight.value > 0.6,
    away = inFlight(),
    L = [];
  const say = (ok, ...lines) => ok && L.push(...lines);
  say(weatherNow() === 'rain', 'This rain is good for the trees.', 'I left my umbrella at the café.');
  say(weatherNow() === 'storm', 'What a storm! Better stay on the ground.', 'Did you see that lightning?');
  say(weatherNow() === 'mist', 'You cannot even see the lighthouse today.');
  say(weatherNow() === 'wind', 'Mind the crosswind when you land!');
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
