/* The aircraft of the player: every card of the collection that has a 3D model can live on the island. */
import { EXPO, STYLES } from './museum.js';
import { game } from './saved.js';

const CATEGORY = { L: 'liner', H: 'heli', G: 'light' },
  /* What is assumed when the figures of a type are unknown: speed in km/h, range in km. */
  USUAL = { liner: [830, 4500], heli: [240, 600], light: [210, 1000], special: [600, 2500] };

function categoryOf(type, length) {
  if (GLO[type]?.c === 'H') return 'heli';
  if (/^(CL2P|CL2T|AT8T|BE20)$/.test(type)) return 'special';
  return CATEGORY[RARE.t[type]?.u] || (length < 13 ? 'light' : 'special');
}
function engineOf(type, category) {
  if (category === 'heli') return 'heli';
  return { J: 'jet', T: 'turboprop' }[GLO[type]?.c] || 'piston';
}
function figures(type, category) {
  const [speed, range] = USUAL[category],
    known = window.SPEC[type] || [];
  return [+known[1] || speed, +known[2] || range];
}
/* The paints of the type in the app; the first two choices are the colours of the airline and the aircraft as it is. */
const paintsOf = (type) =>
  (window.STYLES[type] || []).map((s) => [
    LG === 'fr' ? s.fr || s.n : TD(s.n),
    0,
    `url(thumbnails/${type}_${s.k}.webp) center/135%`,
    type + '_' + s.k,
  ]);

/* An airline whose colours are known on this type, for the few without a white model. */
export const wornBy = (type) => Object.keys(FLEET).find((a) => FLEET[a].includes(type) && Hangar.thumbnailFor(type, a));
/** Its picture: plain, all white, or in the colours of an airline. */
export const pictureOf = (type) =>
  Hangar.thumbnailFor(type) || Hangar.thumbnailFor(type, 'BLC') || Hangar.thumbnailFor(type, wornBy(type) || 'BLC');
/** An aircraft that can fly here: known 3D model with its picture, real size, and an engine. */
export const canCome = (type) => !!(MODELS[type]?.real && GLO[type] && GLO[type].m !== '0' && pictureOf(type));

export function describe(type) {
  const length = MODELS[type].real[0],
    cat = categoryOf(type, length);
  return {
    n: Hangar.nameOf(type),
    /* A big one stays big without filling the island. */
    e: 1.48 * length ** 0.72,
    l: length,
    mine: 1,
    cat,
    heli: cat === 'heli' ? 1 : 0,
    jet: !MODELS[type].x,
    engine: engineOf(type, cat),
    trip: figures(type, cat),
    tanker: cat === 'heli' || /^(CL2P|CL2T|AT8T)$/.test(type),
    skims: /^CL2[PT]$/.test(type),
  };
}
/** Reads the collection again: a card won since the last visit is there. */
/** The aircraft placed are described even when their picture is not there yet; one that is not known at all waits aside. */
export function checkFleet() {
  readCards([]);
  for (const k of [...game.fleet, ...(game.later || [])]) if (!EXPO[k] && MODELS[k]?.real && GLO[k]) know(k);
  const all = [...new Set([...game.fleet, ...(game.later || [])])];
  game.fleet = all.filter((k) => EXPO[k]);
  game.later = all.filter((k) => !EXPO[k]);
}
export function readCards(fleet) {
  const types = new Set([...Object.keys(Col.all('t')), ...fleet].filter(canCome));
  for (const type of types) {
    if (EXPO[type]) continue;
    know(type);
  }
}
function know(type) {
  EXPO[type] = describe(type);
  STYLES['p_' + type] = [EXPO[type].n, [['My colours', 0, '#ffffff'], ['Original', 0, '#dfe7ea'], ...paintsOf(type)]];
}
/** Real passes since the last visit, the rarest first: each one comes to greet the island. */
export function passesSince(time) {
  const all = Col.all('v');
  return Object.keys(all)
    .filter((id) => all[id].l > time && canCome(all[id].type))
    .map((id) => ({ type: all[id].type, call: all[id].call || '', t: all[id].l, z: Game.r('t', all[id].type) }))
    .sort((a, b) => b.z - a.z || b.t - a.t);
}
export const levelOfApp = () => Game.level(Game.points()).n;
