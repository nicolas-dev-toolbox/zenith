// Finds what turns in a model, whoever made it: blades of propellers and rotors, from their shape only.
/* The model cut into connected pieces, each with its box. */
function pieces(p, nose) {
  const n = (p.length / 9) | 0,
    ids = new Map(),
    at = new Int32Array(n * 3),
    par = [],
    find = (i) => {
      while (par[i] !== i) i = par[i] = par[par[i]];
      return i;
    };
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < p.length; i++) {
    const k = i % 3;
    if (p[i] < lo[k]) lo[k] = p[i];
    if (p[i] > hi[k]) hi[k] = p[i];
  }
  const L = hi[nose] - lo[nose],
    q = 4000 / L;
  for (let i = 0; i < n * 3; i++) {
    const k = Math.round(p[i * 3] * q) + ',' + Math.round(p[i * 3 + 1] * q) + ',' + Math.round(p[i * 3 + 2] * q);
    let e = ids.get(k);
    if (e === undefined) {
      e = par.length;
      par.push(e);
      ids.set(k, e);
    }
    at[i] = e;
  }
  for (let i = 0; i < n; i++) {
    const a = find(at[i * 3]);
    par[find(at[i * 3 + 1])] = a;
    par[find(at[i * 3 + 2])] = a;
  }
  const C = new Map();
  for (let i = 0; i < n; i++) {
    const r = find(at[i * 3]);
    let c = C.get(r);
    if (!c) C.set(r, (c = { t: [], a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9] }));
    c.t.push(i);
    for (let k = 0; k < 9; k++) {
      const v = p[i * 9 + k],
        d = k % 3;
      if (v < c.a[d]) c.a[d] = v;
      if (v > c.b[d]) c.b[d] = v;
    }
  }
  const all = [...C.values()];
  for (const c of all) {
    c.m = [0, 1, 2].map((k) => (c.a[k] + c.b[k]) / 2);
    c.s = [0, 1, 2].map((k) => c.b[k] - c.a[k]);
  }
  return { n, lo, hi, L, all };
}
/* Long thin pieces, flat in the plane of rotation. */
function findBlades(all, ax, thin, L, ok, u, v, p, min, max) {
  const B = [];
  for (const c of all) {
    if (c.used || c.s[ax] > thin * L || !ok(c)) continue;
    let xx = 0,
      yy = 0,
      xy = 0,
      N = 0;
    const mu = c.m[u],
      mv = c.m[v];
    for (const t of c.t)
      for (let k = 0; k < 3; k++) {
        const a = p[t * 9 + k * 3 + u] - mu,
          b = p[t * 9 + k * 3 + v] - mv;
        xx += a * a;
        yy += b * b;
        xy += a * b;
        N++;
      }
    const w = Math.atan2(2 * xy, xx - yy) / 2,
      d = [Math.cos(w), Math.sin(w)];
    let l0 = 1e9,
      l1 = -1e9,
      w0 = 1e9,
      w1 = -1e9;
    for (const t of c.t)
      for (let k = 0; k < 3; k++) {
        const a = p[t * 9 + k * 3 + u] - mu,
          b = p[t * 9 + k * 3 + v] - mv,
          l = a * d[0] + b * d[1],
          e = b * d[0] - a * d[1];
        if (l < l0) l0 = l;
        if (l > l1) l1 = l;
        if (e < w0) w0 = e;
        if (e > w1) w1 = e;
      }
    const len = l1 - l0;
    if (len < min * L || len > max * L || (w1 - w0) * 3.2 > len) continue;
    B.push({
      c,
      len,
      e: [
        [mu + d[0] * l0, mv + d[1] * l0],
        [mu + d[0] * l1, mv + d[1] * l1],
      ],
      z: c.m[ax],
    });
  }
  return B;
}
/* Blades whose ends meet turn around the same hub. */
function groupBlades(B, thin, L, ax, nose, hi, side, lo) {
  const G = [];
  const left = new Set(B);
  while (left.size) {
    let best = null;
    for (const b of left) {
      for (const e of b.e) {
        const g = [...left].filter(
          (o) =>
            Math.abs(o.z - b.z) < thin * L * 0.9 &&
            Math.abs(o.len - b.len) < b.len * 0.35 &&
            o.e.some((f) => Math.hypot(f[0] - e[0], f[1] - e[1]) < b.len * 0.62),
        );
        if (!best || g.length > best.length) best = g;
      }
    }
    if (best.length < 2) break;
    for (const b of best) left.delete(b);
    G.push(best);
  }
  /* A propeller in one piece: only if it is centred, at the tip of the nose. */
  for (const b of left) {
    const c = b.c;
    if (
      ax === nose
        ? c.m[ax] > hi[nose] - 0.13 * L && Math.abs(c.m[side] - (lo[side] + hi[side]) / 2) < 0.02 * L
        : b.len > 0.5 * L
    )
      G.push([b]);
  }
  return G;
}
function hubOf(g, u, v) {
  let mu = 0,
    mv = 0;
  if (g.length > 1) {
    const a = Math.min(...g.map((b) => b.c.a[u])),
      b = Math.max(...g.map((b) => b.c.b[u])),
      c = Math.min(...g.map((b) => b.c.a[v])),
      d = Math.max(...g.map((b) => b.c.b[v]));
    if (g.length % 2) {
      let sx = 0,
        sy = 0;
      for (const o of g) {
        sx += o.c.m[u];
        sy += o.c.m[v];
      }
      mu = sx / g.length;
      mv = sy / g.length;
    } else {
      mu = (a + b) / 2;
      mv = (c + d) / 2;
    }
  } else {
    mu = g[0].c.m[u];
    mv = g[0].c.m[v];
  }
  return { mu, mv };
}
/* p: vertices (x,y,z) by triangles, not indexed; nose: 0 if the nose points to x, 2 to z. Returns [{ c, axis, r, tris }]. */
export function rotors(p, nose, heli) {
  const { n, lo, hi, L, all } = pieces(p, nose);
  const out = [],
    side = nose === 0 ? 2 : 0;
  const search = (ax, u, v, thin, min, max, ok) => {
    const B = findBlades(all, ax, thin, L, ok, u, v, p, min, max);
    const G = groupBlades(B, thin, L, ax, nose, hi, side, lo);
    for (const g of G) {
      const { mu, mv } = hubOf(g, u, v);
      const z = g.reduce((s, b) => s + b.z, 0) / g.length,
        r = Math.max(...g.flatMap((b) => b.e.map((e) => Math.hypot(e[0] - mu, e[1] - mv))));
      const tris = [];
      for (const b of g) {
        b.c.used = 1;
        tris.push(...b.c.t);
      }
      for (const c of all)
        if (
          !c.used &&
          Math.abs(c.m[ax] - z) < thin * L * 1.4 &&
          c.s[ax] < thin * L * 2.2 &&
          Math.hypot(c.m[u] - mu, c.m[v] - mv) < r * 0.12 &&
          Math.max(c.s[u], c.s[v]) < r * 0.5
        ) {
          c.used = 1;
          tris.push(...c.t);
        }
      const o = [0, 0, 0];
      o[ax] = z;
      o[u] = mu;
      o[v] = mv;
      if (ax === nose) {
        let front = 0,
          back = 0;
        const mine = new Set(tris);
        for (let i = 0; i < n; i++) {
          if (mine.has(i)) continue;
          const a = (p[i * 9 + u] + p[i * 9 + 3 + u] + p[i * 9 + 6 + u]) / 3 - mu,
            b = (p[i * 9 + v] + p[i * 9 + 3 + v] + p[i * 9 + 6 + v]) / 3 - mv,
            d = Math.hypot(a, b),
            e = (p[i * 9 + ax] + p[i * 9 + 3 + ax] + p[i * 9 + 6 + ax]) / 3 - z;
          if (d < r * 0.92 && d > r * 0.4) {
            if (e > thin * L * 0.5) front++;
            if (e < -thin * L * 0.5) back++;
          }
        }
        if (front > 2 && !(g.length > 2 && back < 3)) {
          for (const b of g) b.c.used = 0;
          continue;
        }
      }
      out.push({ c: o, axis: ax, r, tris, n: g.length });
    }
  };
  if (heli) {
    search(1, side, nose, 0.05, 0.25, 1.2, (c) => c.m[1] > lo[1] + (hi[1] - lo[1]) * 0.6);
    out.sort((a, b) => b.r - a.r);
    if (out.length > 2) out.length = 2;
    search(side, 1, nose, 0.04, 0.05, 0.25, (c) => c.m[nose] < lo[nose] + L * 0.3);
  } else search(nose, side, 1, 0.05, 0.05, 0.42, (c) => c.m[nose] > lo[nose] + L * 0.05);
  /* Landing gear and skids: small pieces under the belly, near the axis. They keep their material when the aircraft is painted. */
  const hull = all.reduce(
    (a, c) => (c.s[0] * c.s[1] * c.s[2] > a.s[0] * a.s[1] * a.s[2] && c.s[nose] > L * 0.3 ? c : a),
    { s: [0, 0, 0], a: [0, -1e9, 0], m: [0, 0, 0] },
  );
  out.gear = new Set();
  for (const c of all)
    if (
      !c.used &&
      c.m[1] < hull.a[1] + hull.s[1] * 0.16 &&
      c.a[1] < hull.a[1] + hull.s[1] * 0.04 &&
      c.s[nose] < L * 0.36 &&
      c.s[1] < L * 0.16 &&
      Math.abs(c.m[side] - (lo[side] + hi[side]) / 2) < L * 0.2
    )
      for (const t of c.t) out.gear.add(t);
  return out;
}
