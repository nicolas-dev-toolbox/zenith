/* Seen with your own eyes: keep an aircraft of the circle in the ring of the viewfinder for a moment, and the ring confirms it by itself. */
import { ctx, formatNumber, native, toast } from './base.js';
import { state } from './state.js';
import { displayName } from './targets.js';
import { ACCENT, LABEL_HALO } from './themes.js';
import { WEATHER, sunNow } from './weather.js';

const HOLD_MS = 1500,
  RADIUS = 58,
  /* Degrees around the centre: easy to enter, and a trembling hand does not lose it. */
  ENTER = 7,
  LEAVE = 11;
/* gained: time held (ms). It runs back slowly outside the ring instead of starting again from zero. */
let held = { id: '', gained: 0, at: 0, done: false };

/* The one held in the ring among [{p, off, look}]: the same as before while it stays near the centre. */
export function centredOne(candidates) {
  const same = candidates.find((c) => c.p.id === held.id && c.off < LEAVE);
  if (same && held.gained) return same;
  return candidates.filter((c) => c.off < ENTER).sort((a, b) => a.off - b.off)[0] || null;
}

/* Light received by the phone (lux), -1 when it cannot measure it. */
function lightHere() {
  return native.light ? +native.light() : -1;
}

/* Raised to the sky, the sensor of the phone looks down: it receives about a sixth of the daylight.
   Outdoors that is still far above a lit room, and at night far below. At dusk it proves nothing. */
export function indoors(lux, sun) {
  if (lux < 0) return false;
  if (sun > 10) return lux < 400;
  if (sun > 3) return lux < 150;
  return sun < -6 && lux > 40;
}

/* Wingspan or length, in metres. */
function sizeOf(type) {
  const real = MODELS[type] && MODELS[type].real;
  return real ? Math.max(real[0], real[1]) : 12;
}

/* Why it cannot be seen from here, in words; '' when it can. */
export function hiddenBecause(target, look, alt) {
  if (look.el < 5) return 'Too low on the horizon to be seen';
  if (look.range > Math.max(4, sizeOf(target.type) * 0.9)) return 'Too far to be seen with the naked eye';
  if ((WEATHER.low >= 95 && alt > 3000) || (WEATHER.middle >= 95 && alt > 8000)) return 'Hidden above the clouds';
  if (indoors(lightHere(), sunNow().alt)) return 'Go outside or to a window: only what you really see counts';
  return '';
}

/* Progress from 0 to 1, 1 once it is confirmed; why: what prevents it, in words. */
export function holdOn(centred) {
  const now = Date.now(),
    step = Math.min(200, now - held.at);
  held.at = now;
  if (!state.camOn || state.aligned || state.demoMode) return { progress: 0, why: '' };
  if (!centred) {
    if (!held.done) held.gained = Math.max(0, held.gained - step);
    else if (now - held.last > 2000) held = { id: '', gained: 0, at: now, done: false };
    return { progress: held.done ? 0 : held.gained / HOLD_MS, why: '' };
  }
  const target = centred.p;
  if (held.id !== target.id) held = { id: target.id, gained: 0, at: now, done: false };
  held.last = now;
  if (held.done) return { progress: 1, why: '' };
  const why = hiddenBecause(target, centred.look, centred.alt);
  if (why) {
    held.gained = 0;
    return { progress: 0, why };
  }
  held.gained = Math.min(HOLD_MS, held.gained + step);
  if (held.gained < HOLD_MS) return { progress: held.gained / HOLD_MS, why: '' };
  held.done = true;
  confirmed.push(target);
  native.buzz();
  creditConfirmed();
  return { progress: 1, why: '' };
}

/* Confirmed at once; the points come with the card, which may arrive with a later reading, even once the finder is closed. */
let confirmed = [];
export function creditConfirmed() {
  confirmed = confirmed.filter((target) => {
    const type = target.type;
    if (!type || !Col.has('t', type)) return !!state.planes[target.id];
    if (Play.witness(target.id, type))
      toast(PHR('Seen with your own eyes: {0}', displayName(target)) + ', +' + formatNumber(Play.SEEN) + ' points');
    return false;
  });
}

export function drawHold(progress) {
  if (!progress) return;
  const x = state.canvasWidth / 2,
    y = state.canvasHeight / 2;
  ctx.lineCap = 'round';
  [
    [LABEL_HALO, 10],
    [progress === 1 ? '#5df0a6' : ACCENT, 6],
  ].forEach(([color, width]) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, RADIUS, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
    if (progress < 1) return;
    /* Tick at the foot of the ring. */
    ctx.beginPath();
    ctx.moveTo(x - 11, y + RADIUS + 20);
    ctx.lineTo(x - 3, y + RADIUS + 28);
    ctx.lineTo(x + 12, y + RADIUS + 12);
    ctx.stroke();
  });
}
