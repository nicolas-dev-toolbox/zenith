/* My island for my friends: what they need to walk on it, small enough for a relay. The land travels as what differs from the first one. */
import { H, M, MS, N, defaultLand, resize } from './gfx.js';
import { game, toBase64, unbase64 } from './saved.js';

/* What a visitor sees; goals, materials and times stay at home. */
const SEEN = ['name', 'cn', 'co', 'cl', 'w', 'wide', 'on', 'lv', 'run', 'fleet', 'mus'],
  MOST_THINGS = 400;

async function through(stream, bytes) {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}
const squeeze = async (bytes) => toBase64(await through(new CompressionStream('deflate-raw'), bytes)),
  expand = async (text) => through(new DecompressionStream('deflate-raw'), unbase64(text));

/* Heights in quarters of a metre, one point out of two; paint of the ground, one out of four. */
function landDifference() {
  const h = H.slice(),
    m = M.slice(),
    half = (N + 1) >> 1,
    SIDE = MS / 4,
    out = new Int8Array(half * half + SIDE * SIDE * 4);
  defaultLand();
  for (let j = 0; j < half; j++)
    for (let i = 0; i < half; i++) {
      const k = i * 2 + j * 2 * N;
      out[i + j * half] = Math.max(-127, Math.min(127, Math.round((h[k] - H[k]) * 4)));
    }
  for (let j = 0; j < SIDE; j++)
    for (let i = 0; i < SIDE; i++)
      for (let c = 0; c < 4; c++) {
        const k = (i * 4 + j * 4 * MS) * 4 + c;
        out[half * half + (i + j * SIDE) * 4 + c] = (m[k] - M[k]) >> 3;
      }
  H.set(h);
  M.set(m);
  return new Uint8Array(out.buffer);
}
export async function sharedIsland() {
  const o = { v: 1 };
  for (const k of SEEN) o[k] = game[k];
  o.things = game.things
    .filter((t) => !t.in)
    .slice(0, MOST_THINGS)
    .map((t) => [
      t.k,
      +t.x.toFixed(1),
      +t.z.toFixed(1),
      +(t.r || 0).toFixed(2),
      t.c || 0,
      t.l || 1,
      t.e || 0,
      t.pk || 0,
    ]);
  o.land = await squeeze(landDifference());
  return o;
}
/** Puts the land of a friend under the feet. */
export async function layLand(land, wide) {
  resize(wide);
  const d = new Int8Array((await expand(land)).buffer),
    half = (N + 1) >> 1,
    SIDE = MS / 4,
    at = (i, j) => d[Math.min(half - 1, i) + Math.min(half - 1, j) * half] / 4;
  if (d.length !== half * half + SIDE * SIDE * 4) throw new Error('land');
  defaultLand();
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const u = i >> 1,
        v = j >> 1,
        a = (i & 1) / 2,
        b = (j & 1) / 2;
      H[i + j * N] +=
        (at(u, v) * (1 - a) + at(u + 1, v) * a) * (1 - b) + (at(u, v + 1) * (1 - a) + at(u + 1, v + 1) * a) * b;
    }
  for (let j = 0; j < MS; j++)
    for (let i = 0; i < MS; i++)
      for (let c = 0; c < 4; c++) {
        const k = (i + j * MS) * 4 + c;
        M[k] = Math.max(0, Math.min(255, M[k] + d[half * half + ((i >> 2) + (j >> 2) * SIDE) * 4 + c] * 8));
      }
}
