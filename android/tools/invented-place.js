// For the published images: a relief that exists nowhere, seen from the sky (a map tile as a BMP), and a route far from the one of the checks.
const h = (x, y) => {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  },
  vn = (x, y) => {
    const a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b,
      s = u * u * (3 - 2 * u),
      t = v * v * (3 - 2 * v);
    return (h(a, b) * (1 - s) + h(a + 1, b) * s) * (1 - t) + (h(a, b + 1) * (1 - s) + h(a + 1, b + 1) * s) * t;
  },
  f = (x, y, o) => {
    let s = 0,
      a = 0.5;
    for (let i = 0; i < o; i++) {
      s += a * vn(x, y);
      x = x * 2.03 + 17;
      y = y * 2.03 + 31;
      a *= 0.5;
    }
    return s;
  };
const relief = (p) => {
  const m = /tile\/(\d+)\/(\d+)\/(\d+)/.exec(p),
    z = +m[1],
    Y = +m[2],
    X = +m[3],
    B = Buffer.alloc(54 + 256 * 256 * 3);
  B.write('BM');
  B.writeUInt32LE(B.length, 2);
  B.writeUInt32LE(54, 10);
  B.writeUInt32LE(40, 14);
  B.writeInt32LE(256, 18);
  B.writeInt32LE(-256, 22);
  B.writeUInt16LE(1, 26);
  B.writeUInt16LE(24, 28);
  const k = 2 ** (12 - z) / 256;
  const mx = ((5.4 + 180) / 360) * 4096,
    my = ((1 - Math.asinh(Math.tan((43.3 * Math.PI) / 180)) / Math.PI) / 2) * 4096;
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 256; i++) {
      const x = X * 2 ** (12 - z) + i * k - mx,
        y = Y * 2 ** (12 - z) + j * k - my,
        e = f(x * 1.6 + 50, y * 1.6 + 50, 7),
        r = (f((x + 0.004) * 1.6 + 50, (y + 0.004) * 1.6 + 50, 7) - e) * 1500 * 1,
        w = e - 0.44 - (y * 0.1 - x * 0.05) * 1.1;
      let c;
      if (w < 0) {
        const d = Math.min(1, -w * 7);
        c = [22 - 8 * d, 62 - 30 * d, 84 - 34 * d];
      } else {
        const v = f(x * 7 + 9, y * 7 + 4, 5),
          u = f(x * 30, y * 30, 3);
        c =
          v > 0.52 && w < 0.2
            ? [128 + u * 60, 120 + u * 55, 108 + u * 50]
            : [62 + v * 62 + u * 20, 84 + v * 40 + u * 18, 48 + v * 30];
        c = c.map((q) => q * (1 - Math.max(-0.5, Math.min(0.5, r * 0.09))));
      }
      const o = 54 + (j * 256 + i) * 3;
      for (let q = 0; q < 3; q++) B[o + q] = Math.max(0, Math.min(255, c[2 - q]));
    }
  return B;
};

/* Runs in the page, before the app. */
function neutralRoute() {
  let f0;
  Object.defineProperty(window, '__cb', {
    configurable: true,
    set(f) {
      f0 = f;
    },
    get() {
      return (
        f0 &&
        ((i, c, t) =>
          f0(
            i,
            c,
            typeof t === 'string'
              ? t
                  .replace(/"MRS"/g, '"LIS"')
                  .replace(/"NTE"/g, '"EDI"')
                  .replace(/"Marseille[^"]*"/g, '"Lisbon"')
                  .replace(/"Nantes[^"]*"/g, '"Edinburgh"')
              : t,
          ))
      );
    },
  });
}

module.exports = { relief, neutralRoute };
