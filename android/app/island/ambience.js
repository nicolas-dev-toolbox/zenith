/* What is heard on foot: birds by day, crickets at night, steps that change with the ground, and a little music. */
import { pick, rand } from './base.js';
import { floorAt, player } from './character.js';
import { U, height, mask } from './gfx.js';
import { weatherNow } from './life.js';
import { now } from './now.js';
import { game } from './saved.js';
import { tone } from './sounds.js';

let bird = 4,
  cricket = 1,
  phrase = 3;
function chirp() {
  const base = 2300 + rand() * 1500,
    n = 2 + ((rand() * 4) | 0),
    far = 0.006 + rand() * 0.01,
    way = pick([1, -1, 0]);
  for (let i = 0; i < n; i++) tone(base * (1 + way * i * 0.07 + (i % 2) * 0.05), i * (0.08 + rand() * 0.03), 0.07, far);
}
/* Five notes that always agree, slowly, with long silences. Lower at night. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
function play(night) {
  const root = night ? 196 : 262,
    at = (rand() * 4) | 0,
    n = 4 + ((rand() * 4) | 0);
  let t = 0;
  for (let i = 0; i < n; i++) {
    const s = SCALE[Math.max(0, Math.min(7, at + pick([-1, 0, 1, 2, 3])))];
    tone(root * 2 ** (s / 12), t, 2.4, 0.02, 'sine');
    tone(root * 2 ** (s / 12) * 2, t, 1.2, 0.005, 'triangle');
    t += pick([0.45, 0.45, 0.9]);
  }
  tone(root / 2, 0, t + 2, 0.016, 'sine');
  return t;
}
export function ambience(dt) {
  if (!now.audio || now.mute || now.flight) return;
  const night = U.uNight.value > 0.6,
    wet = weatherNow() === 'rain' || weatherNow() === 'storm',
    out = now.view !== 'hall';
  if (out && !night && !wet && (bird -= dt) < 0) {
    bird = 2.5 + rand() * 6;
    chirp();
  }
  if (out && night && !wet && (cricket -= dt) < 0) {
    cricket = 0.9 + rand() * 1.1;
    for (let i = 0; i < 4; i++) tone(4300, i * 0.055, 0.035, 0.006);
  }
  if (game.song !== 0 && (phrase -= dt) < 0) phrase = play(night) + 5 + rand() * 7;
}
/** One step: wood on the pier, runway and paths, sand, or grass. */
export function footstep() {
  const h = height(player.x, player.z),
    v = 0.9 + rand() * 0.25;
  if (now.view === 'hall' || mask(player.x, player.z, 0) > 90) return tone(190 * v, 0, 0.045, 0.02, 'triangle');
  if (floorAt(player.x, player.z) > h + 0.2) return tone(150 * v, 0, 0.09, 0.03, 'triangle');
  if (h < 2.4) return tone(75 * v, 0, 0.07, 0.022, 'sine');
  tone(105 * v, 0, 0.05, 0.017, 'sine');
  tone(820 * v, 0, 0.018, 0.003, 'triangle');
}
