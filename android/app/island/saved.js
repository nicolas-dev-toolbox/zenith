import { H, M, MS, N, resize } from './gfx.js';
import { now } from './now.js';

/* State */
export const KEY = 'zenith.island';
export const game = {};
export const refill = (o) => {
  for (const k of Object.keys(game)) delete game[k];
  Object.assign(game, o);
};
export const fresh = () => ({
  t: Date.now(),
  mat: {
    wood: 2,
    stone: 2,
    metal: 6,
  },
  line: {},
  link: [],
  seen: {},
  did: {},
  ob: 0,
  obn: 0,
  pal: 0,
  told: -1,
  guide: 4,
  pre: 0,
  inv: {
    lamp: 1,
    flowers: 1,
    sapling: 1,
  },
  things: [],
  run: [6, -62, 104, 52],
  cl: 'cove',
  w: 'auto',
  h: -1,
  plane: 3,
  found: [],
  n: 0,
  tip: 0,
  q: 0,
  name: 'My island',
  lv: 0,
  mus: {
    dr1: 0,
  },
  part: {},
  got: {},
  on: {},
  day: 0,
  gift: 1,
  date: '',
  mis: [],
  bonus: 0,
  tuto: -1,
  xp: 0,
  pts: 0,
  cap: {},
  fleet: [],
  tot: {},
  cn: '',
  co: ['#ffffff', '#0f4c81', '#ffd166', '#0f4c81'],
});
export const toBase64 = (a) => {
  let s = '';
  const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
};
export const unbase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export function pack() {
  const h = new Int16Array(N * N),
    side = MS / 4,
    m = new Uint8Array(side * side * 4);
  for (let i = 0; i < h.length; i++) h[i] = H[i] * 100;
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++)
      for (let c = 0; c < 4; c++) m[(i + j * side) * 4 + c] = M[(i * 4 + j * 4 * MS) * 4 + c];
  return {
    ...game,
    t: Date.now(),
    H: toBase64(h),
    M: toBase64(m),
  };
}
export function unpack(d) {
  const { H: h, M: q, ...r } = d;
  refill({
    ...fresh(),
    ...r,
  });
  /* The first steps changed order: those already done are skipped, the others are explained. */
  if (!(r.guide >= 2)) Object.assign(game, { ob: 0, obn: 0 });
  /* Until 1.53, a step was marked as explained as soon as Mado began to speak. */
  if (!(r.guide >= 3)) Object.assign(game, { told: -1, quiet: 0 });
  /* 1.58: landing became a step of its own, after the rings. */
  if (!(r.guide >= 4) && game.ob > 3) {
    game.ob++;
    if (game.told > 3) game.told++;
  }
  game.guide = 4;
  const a = new Int16Array(unbase64(h).buffer),
    b = unbase64(q);
  resize(game.wide);
  const side = MS / 4;
  for (let i = 0; i < a.length; i++) H[i] = a[i] / 100;
  for (let j = 0; j < MS; j++)
    for (let i = 0; i < MS; i++)
      for (let c = 0; c < 4; c++) M[(i + j * MS) * 4 + c] = b[((i >> 2) + (j >> 2) * side) * 4 + c];
}
now.dirty = 0;
export const save = () => {
  now.dirty = 1;
};
/** Written every few seconds when something changed, and when the island is left. */
export function write() {
  /* What is under the feet belongs to a friend. */
  if (now.guest || !now.dirty) return;
  now.dirty = 0;
  try {
    localStorage.setItem(KEY, JSON.stringify(pack()));
  } catch (e) {
    /* Storage refused: the island lives as long as the page. */
  }
}

/* Icons: the same picture everywhere, in the costs, the gains and what flies up */
