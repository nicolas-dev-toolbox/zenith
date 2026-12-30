/* Seen with your own eyes: keep an aircraft of the circle in the ring of the viewfinder for a moment, and the ring confirms it by itself. */
import { ctx, formatNumber, native, toast } from './base.js';
import { state } from './state.js';
import { displayName } from './targets.js';
import { ACCENT, LABEL_HALO } from './themes.js';

const HOLD_MS = 1500,
  RADIUS = 58;
let held = { id: '', since: 0, done: false };

/* Progress from 0 to 1; 1 once it is confirmed. */
export function holdOn(target) {
  if (!target || !state.camOn || state.aligned || state.accuracy < 1 || state.demoMode) {
    held = { id: '', since: 0, done: false };
    return 0;
  }
  if (held.id !== target.id) held = { id: target.id, since: Date.now(), done: false };
  if (held.done) return 1;
  const progress = Math.min(1, (Date.now() - held.since) / HOLD_MS);
  /* Its card arrives with the next reading: wait for it. */
  if (progress === 1) {
    if (!Col.has('t', target.type)) return 0.98;
    held.done = true;
    if (Play.witness(target.id, target.type)) {
      native.buzz();
      toast(PHR('Seen with your own eyes: {0}', displayName(target)) + ', +' + formatNumber(Play.SEEN) + ' points');
    }
  }
  return progress;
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
