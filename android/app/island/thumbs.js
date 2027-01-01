/* Pictures of the objects, drawn without the 3D engine: each one the first time it is shown, in a few thousandths of a second. */
import { now } from './now.js';
import { geo } from './placed.js';

/* Drawn twice as large, then reduced: smooth edges. */
const SIZE = 288,
  OUT = 144,
  done = {};
const norm = (v) => {
    const l = Math.hypot(...v) || 1;
    return v.map((q) => q / l);
  },
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* Looked at from the right, a little above. */
const BACK = norm([2.5, 1.7, 3.9]),
  RIGHT = norm(cross([0, 1, 0], BACK)),
  UP = cross(BACK, RIGHT),
  SUN = norm([3, 6, 5]),
  FAR = Math.hypot(2.5, 1.7, 3.9),
  LENS = 1 / Math.tan((12 * Math.PI) / 180);
const shown = (v) => Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));

/* One triangle: every point of it that is nearer than what is already there. */
function fill(p, rgb, image, depth) {
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = p,
    area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 1e-6) return;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))),
    x1 = Math.min(SIZE - 1, Math.ceil(Math.max(ax, bx, cx))),
    y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))),
    y1 = Math.min(SIZE - 1, Math.ceil(Math.max(ay, by, cy)));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area,
        v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area,
        w = 1 - u - v;
      if (u < -0.001 || v < -0.001 || w < -0.001) continue;
      const z = u * az + v * bz + w * cz,
        k = x + y * SIZE;
      if (z >= depth[k]) continue;
      depth[k] = z;
      image[k * 4] = rgb[0];
      image[k * 4 + 1] = rgb[1];
      image[k * 4 + 2] = rgb[2];
      image[k * 4 + 3] = 255;
    }
}
function draw(k) {
  const g = geo(k, 1),
    P = g.attributes.position.array,
    Q = g.attributes.normal.array,
    C = g.attributes.color.array,
    b = g.boundingSphere,
    image = new ImageData(SIZE, SIZE),
    depth = new Float32Array(SIZE * SIZE).fill(1e9),
    p = new Float32Array(9);
  for (let t = 0; t < P.length; t += 9) {
    for (let q = 0; q < 3; q++) {
      const v = [P[t + q * 3] - b.center.x, P[t + q * 3 + 1] - b.center.y, P[t + q * 3 + 2] - b.center.z],
        z = FAR * b.radius - dot(v, BACK);
      p[q * 3] = (1 + (dot(v, RIGHT) / z) * LENS) * (SIZE / 2);
      p[q * 3 + 1] = (1 - (dot(v, UP) / z) * LENS) * (SIZE / 2);
      p[q * 3 + 2] = z;
    }
    const mean = (A, c) => (A[t + c] + A[t + 3 + c] + A[t + 6 + c]) / 3;
    let n = norm([mean(Q, 0), mean(Q, 1), mean(Q, 2)]);
    if (dot(n, BACK) < 0) n = n.map((q) => -q);
    const light = 0.95 * Math.max(0, dot(n, SUN)) + 0.43 + 0.17 * n[1];
    fill(
      p,
      [0, 1, 2].map((c) => shown(mean(C, c) * light)),
      image.data,
      depth,
    );
  }
  const big = document.createElement('canvas'),
    out = document.createElement('canvas');
  big.width = big.height = SIZE;
  out.width = out.height = OUT;
  big.getContext('2d', { willReadFrequently: true }).putImageData(image, 0, 0);
  const x = out.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(big, 0, 0, OUT, OUT);
  return out.toDataURL('image/webp', 0.85);
}
export const thumbnail = (k) => (done[k] ||= draw(k));
/** Those not asked for yet, one at a time between two frames. */
export function drawAhead(list) {
  const left = list.filter((k) => !done[k]);
  const next = () => {
    if (!left.length) return;
    if (!now.flight) thumbnail(left.shift());
    setTimeout(next, 120);
  };
  setTimeout(next, 4000);
}
