// Where to write the name of the company: the flank is drawn small, windows and edges are ruled out, and the largest free rectangle is kept.
const W = 300,
  Hh = 110;
/* parts: [{ p, n, u, glass, img }] corners by triangles; box: box of the model; nose: 0 (x) or 2 (z); ratio: width of the text over its height */
export function flanks(parts, box, nose) {
  const side = nose === 0 ? 2 : 0,
    lo = [box.min.x, box.min.y, box.min.z],
    sz = [box.max.x - lo[0], box.max.y - lo[1], box.max.z - lo[2]],
    L = sz[nose],
    mid = lo[side] + sz[side] / 2,
    out = [];
  /* Half width of the fuselage: where the surfaces turned sideways are. */
  const S0 = [];
  for (const { p, n } of parts)
    for (let i = 0; i < p.length; i += 9) {
      const nn = Math.abs(n[i + side] + n[i + 3 + side] + n[i + 6 + side]) / 3,
        e = Math.abs((p[i + side] + p[i + 3 + side] + p[i + 6 + side]) / 3 - mid);
      if (nn < 0.75 || e > L * 0.11) continue;
      const ax = p[i + 3 + nose] - p[i + nose],
        ay = p[i + 4] - p[i + 1],
        bx = p[i + 6 + nose] - p[i + nose],
        by = p[i + 7] - p[i + 1];
      S0.push([e, Math.abs(ax * by - ay * bx)]);
    }
  S0.sort((a, b) => a[0] - b[0]);
  let tot = 0,
    acc = 0,
    half = L * 0.052;
  for (const q of S0) tot += q[1];
  for (const q of S0)
    if ((acc += q[1]) > tot * 0.94) {
      half = Math.max(half, Math.min(L * 0.1, q[0] * 1.06));
      break;
    }
  half = Math.min(half, sz[side] / 2);
  out.half = half / sz[side];
  for (const s of [-1, 1]) {
    const deep = new Float32Array(W * Hh).fill(-1),
      ok = new Uint8Array(W * Hh),
      sg = nose === 0 ? -s : s;
    for (const q of parts) {
      const { p, n, u, img } = q;
      for (let t = 0; t < p.length / 9; t++) {
        const i = t * 9,
          e = ((p[i + side] + p[i + 3 + side] + p[i + 6 + side]) / 3 - mid) * sg;
        if (e < -0.02 * L || e > half) continue;
        const nn = ((n[i + side] + n[i + 3 + side] + n[i + 6 + side]) / 3) * sg,
          X = [0, 1, 2].map((k) => (1 - (p[i + k * 3 + nose] - lo[nose]) / L) * W),
          Y = [0, 1, 2].map((k) => (1 - (p[i + k * 3 + 1] - lo[1]) / sz[1]) * Hh),
          x0 = Math.max(0, Math.floor(Math.min(...X))),
          x1 = Math.min(W - 1, Math.ceil(Math.max(...X))),
          y0 = Math.max(0, Math.floor(Math.min(...Y))),
          y1 = Math.min(Hh - 1, Math.ceil(Math.max(...Y))),
          d = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]);
        if (Math.abs(d) < 1e-9) continue;
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const a = ((Y[1] - Y[2]) * (x + 0.5 - X[2]) + (X[2] - X[1]) * (y + 0.5 - Y[2])) / d,
              b = ((Y[2] - Y[0]) * (x + 0.5 - X[2]) + (X[0] - X[2]) * (y + 0.5 - Y[2])) / d,
              c = 1 - a - b;
            if (a < -0.02 || b < -0.02 || c < -0.02) continue;
            const z = (a * p[i + side] + b * p[i + 3 + side] + c * p[i + 6 + side] - mid) * sg,
              k = x + y * W;
            if (z <= deep[k]) continue;
            deep[k] = z;
            let free = !q.glass && nn > 0.55;
            if (free && img && q.dark) {
              const U = a * u[t * 6] + b * u[t * 6 + 2] + c * u[t * 6 + 4],
                V = a * u[t * 6 + 1] + b * u[t * 6 + 3] + c * u[t * 6 + 5],
                ix = ((Math.floor(U * img.width) % img.width) + img.width) % img.width,
                iy = ((Math.floor(V * img.height) % img.height) + img.height) % img.height,
                w = (ix + iy * img.width) * 4;
              if (Math.max(img.data[w], img.data[w + 1], img.data[w + 2]) < 200) free = false;
            }
            ok[k] = free ? 1 : 0;
          }
      }
    }
    out.push({ ok, s });
  }
  return out;
}
/* The largest text that fits, rather forward and high. Gives [x0, x1, y0, y1] from 0 to 1. */
export function room({ ok }, ratio, asp, end = 0.6) {
  const I = new Int32Array((W + 1) * (Hh + 1));
  for (let y = 0; y < Hh; y++)
    for (let x = 0; x < W; x++)
      I[x + 1 + (y + 1) * (W + 1)] =
        ok[x + y * W] + I[x + (y + 1) * (W + 1)] + I[x + 1 + y * (W + 1)] - I[x + y * (W + 1)];
  const sum = (x, y, w, h) =>
    I[x + w + (y + h) * (W + 1)] - I[x + (y + h) * (W + 1)] - I[x + w + y * (W + 1)] + I[x + y * (W + 1)];
  for (const need of [0.985, 0.95, 0.88]) {
    let best = null,
      bv = 0;
    for (let h = 26; h > 3; h--) {
      const w = Math.round((((h / Hh) * ratio) / asp) * W);
      if (w < 7 || w > W * 0.45) continue;
      for (let y = 1; y < Hh - h - 1; y++)
        for (let x = Math.round(W * 0.06); x < W * end - w; x++) {
          const q = sum(x - 1, y - 1, w + 2, h + 2) / ((w + 2) * (h + 2));
          if (q < need) continue;
          const v = h * (1.15 - 0.35 * Math.abs((x + w / 2) / W - 0.36));
          if (v > bv) {
            bv = v;
            best = [x / W, (x + w) / W, y / Hh, (y + h) / Hh];
          }
        }
      if (best && h < bv * 0.75) break;
    }
    if (best) return best;
  }
  return null;
}
