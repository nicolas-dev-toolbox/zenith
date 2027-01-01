/* What makes a flight a game: a boost to earn and to spend, figures, and a chain of feats that is banked by landing well. */
import { $, onPress, pop, rand, smooth1, toast } from './base.js';
import { stick } from './character.js';
import { big } from './circuits.js';
import { perf } from './courses.js';
import { homeward, threshold } from './hints.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { puff } from './particles.js';
import { helped } from './pilot.js';
import { tone } from './sounds.js';
import { alt } from './stage.js';

/* Seconds left to add to the chain before it ends. */
const CHAIN = 7;
/* What each feat is worth, and how much of the boost it gives back. */
const FEATS = {
  ring: [20, 0.15],
  centre: [35, 0.35],
  balloon: [20, 0.25],
  near: [25, 0.25],
  roll: [20, 0.15],
  loop: [35, 0.2],
  spin: [20, 0.15],
  skim: [10, 0.1],
};
const canTurnOver = (f) => EXPO[f.k].cat !== 'liner';

/** Passing very close to a rock, once in a while. */
export function graze(f) {
  if (f.t - (f.nearAt || -9) < 3) return;
  f.nearAt = f.t;
  feat('near');
}
/** Something well done in the air. */
export function feat(what) {
  const f = now.flight;
  if (!f || f.race || f.kind === 'fire') return;
  /* The same figure again and again is worth less and less: 100, 50, 20, 0 per cent. */
  const last = ((f.done3 ||= {})[what] ||= { n: 0, t: -99 }),
    figure = ['roll', 'loop', 'spin'].includes(what);
  last.n = figure && f.t - last.t < 20 ? last.n + 1 : 0;
  last.t = f.t;
  const worth = figure ? [1, 0.5, 0.2, 0][Math.min(3, last.n)] : 1,
    [points, boost] = FEATS[what].map((v) => v * worth);
  if (!worth) return toast('Seen already! Try something else');
  f.chain = f.left > 0 ? Math.min(8, (f.chain || 1) + (what === 'skim' ? 0 : 1)) : 1;
  f.left = CHAIN;
  f.style = Math.round((f.style || 0) + points * f.chain);
  if (what === 'centre') big('Centre!');
  if (what === 'near') big('Close!');
  f.boost = Math.min(1, (f.boost ?? 0.5) + boost);
  if (f.chain > 1 && !['skim', 'centre', 'near'].includes(what)) {
    tone(300 + f.chain * 60, 0, 0.18, 0.06, 'triangle');
    big('x' + f.chain);
  }
}
function trick() {
  const f = now.flight;
  if (!f || !f.air || f.trick || f.crash || !canTurnOver(f)) return;
  const side = Math.abs(stick.x) > 0.3;
  if (!f.heli && !side && f.v < (f.vs || 12) * 1.35) return toast('Too slow for a loop: speed up first');
  f.trick = { what: f.heli ? 'spin' : side ? 'roll' : 'loop', t: 0, way: stick.x < 0 ? 1 : -1 };
  f.trick.last = { spin: 1, roll: 0.95, loop: 2.1 }[f.trick.what] * (1 + EXPO[f.k].l / 60);
  tone(180, 0, 0.5, 0.05, 'sawtooth');
}
onPress('trk', trick);
$('bst').addEventListener('pointerdown', (e) => {
  $('bst').setPointerCapture(e.pointerId);
  if (now.flight) now.flight.push = 1;
});
for (const k of ['pointerup', 'pointercancel']) $('bst').addEventListener(k, () => now.flight && (now.flight.push = 0));

/* The path of a figure. true: the aircraft is not flown by hand meanwhile. */
function turnOver(f, o, dt) {
  const q = f.trick;
  if (!q) return false;
  q.t += dt;
  const u = Math.min(1, q.t / q.last),
    ease = u * u * (3 - 2 * u),
    turn = ease * Math.PI * 2;
  f.extra = { roll: 0, pitch: 0, yaw: 0 };
  if (q.what === 'roll') {
    f.extra.roll = turn * q.way;
    /* A dodge: the aircraft slides to that side while it rolls. */
    o.x -= Math.cos(f.yaw) * q.way * 11 * Math.sin(u * Math.PI) * dt;
    o.z += Math.sin(f.yaw) * q.way * 11 * Math.sin(u * Math.PI) * dt;
  } else if (q.what === 'spin') f.extra.yaw = turn * q.way;
  else {
    /* A real circle: up, over the back, and out at the same height. */
    const r = (f.v * q.last) / (Math.PI * 2),
      before = q.at || 0,
      step = (a) => [Math.sin(a) * r, (1 - Math.cos(a)) * r];
    const [x0, y0] = step(before),
      [x1, y1] = step(turn);
    q.at = turn;
    o.x += Math.sin(f.hd) * (x1 - x0);
    o.z += Math.cos(f.hd) * (x1 - x0);
    o.y += y1 - y0;
    f.extra.pitch = turn;
    f.roll = smooth1(f.roll, 0, 5, dt);
  }
  if (rand() < 0.8) puff(o.x, o.y, o.z, 0, 0, 0, '#ffffff', 0.9, 1.6, 0, 0.5, 0.6);
  if (u >= 1) {
    f.trick = f.extra = null;
    if (q.what === 'loop') f.v *= 0.78;
    feat(q.what);
  }
  return q.what === 'loop';
}
function pushOn(f, o, dt) {
  const on = f.push && f.air && (f.boost ?? 0.5) > 0;
  f.hot = smooth1(f.hot || 0, on ? 1 : 0, 5, dt);
  $('wind').style.opacity = f.hot < 0.03 ? 0 : f.hot * 0.5;
  if (!on) return;
  /* Three seconds from a full gauge. */
  f.boost = Math.max(0, (f.boost ?? 0.5) - dt * 0.33);
  if (f.heli) {
    f.vx += Math.sin(f.yaw) * 26 * dt;
    f.vz += Math.cos(f.yaw) * 26 * dt;
  } else f.v += (perf(f.k).v * 2.6 - f.v) * Math.min(1, 3.2 * dt);
  for (const s of [-1, 1])
    puff(
      o.x - Math.sin(f.yaw) * f.e * 0.5 + Math.cos(f.yaw) * s * f.e * 0.2,
      o.y,
      o.z - Math.cos(f.yaw) * f.e * 0.5 - Math.sin(f.yaw) * s * f.e * 0.2,
      0,
      0,
      0,
      '#ffd28a',
      0.8,
      0.5,
      0,
      0.7,
      0.8,
    );
}
/* Very low and fast: dangerous, so it pays. */
function skim(f, o, dt) {
  const h = o.y - Math.max(0, alt(o.x, o.z)),
    fast = f.heli ? Math.hypot(f.vx, f.vz) > 11 : f.v > perf(f.k).v * 0.75;
  if (!f.air || homeward(f) || !fast || h > 5 + f.e * 0.45 || f.t < 12) return (f.low = 0);
  f.low = (f.low || 0) + dt;
  if (f.low < 0.8) return;
  f.low = 0;
  feat('skim');
}
/* Low, slow, and the runway just ahead: flaps and brakes take the place of the rest. */
export function onFinal(f, o) {
  if (f.heli || !homeward(f)) return false;
  const e = threshold(o);
  return f.thr < 0.5 && Math.hypot(o.x - e.x, o.z - e.z) < 280 && o.y - e.y < 70;
}
/** Every frame of a free flight, before the aircraft moves. true: a figure is moving it. */
export function stunts(f, o, dt) {
  const game1 = f.kind !== 'fire' && !f.race && !f.crash,
    landing = !f.air || onFinal(f, o);
  $('bst').hidden = !game1 || landing;
  $('trk').hidden = !game1 || landing || !canTurnOver(f);
  /* With help, the flaps look after themselves. */
  $('fl').hidden = f.heli || helped() || (game1 && !landing);
  $('br').hidden = f.heli || (game1 && !landing);
  if (!game1) return false;
  f.left = Math.max(0, (f.left || 0) - dt);
  const score = $('style');
  score.hidden = !f.style;
  score.textContent = f.left > 0 && f.chain > 1 ? `${f.style}  x${f.chain}` : f.style || '';
  score.style.setProperty('--left', f.left / CHAIN);
  $('bst').style.setProperty('--v', f.boost ?? 0.5);
  pushOn(f, o, dt);
  skim(f, o, dt);
  return turnOver(f, o, dt);
}
/** What the style of a flight is worth, once landed. */
export function bankStyle(f) {
  const n = Math.min(10, Math.floor((f.style || 0) / 80));
  if (n) pop('metal', '+' + n);
  return n;
}
export function endStunts() {
  for (const k of ['bst', 'trk', 'style']) $(k).hidden = true;
  $('wind').style.opacity = 0;
}
