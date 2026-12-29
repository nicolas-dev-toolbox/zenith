module.exports = {
  title: 'Straight-flight',
  async run({ openPage, ok }) {
    const q = await openPage();
    const r = await q.evaluate(async () => {
      const me = __dbg.s.me,
        R = 57.2958,
        dev = { in: 0, out: 0 },
        n = { in: 0, out: 0 },
        tr = 62,
        gs = 430,
        D0 = Date.now;
      let T = D0();
      Date.now = () => T;
      const a0 = me.lat - 0.13,
        o0 = me.lon - 0.3,
        s = (gs * 1.852) / 3600,
        real = (t) => Sky.move(a0, o0, gs, tr, t);
      for (let t = 0; t <= 300; t += 6) {
        T += 0;
        const lag = ((t / 6) * 7) % 5,
          p = real(t - lag);
        __dbg.ingest([
          {
            hex: 'dd0001',
            flight: 'TST1',
            t: 'A320',
            r: 'F-T',
            lat: p[0],
            lon: p[1],
            gs,
            track: tr,
            alt_geom: 30000,
            seen_pos: lag,
          },
        ]);
        for (let u = 0; u < 6; u += 1) {
          const z = __dbg.nowPos(__dbg.s.planes.dd0001),
            e = (z.lon - o0) * 111.32 * Math.cos(me.lat / R),
            k = (z.lat - a0) * 110.57,
            x = Math.abs(e * Math.cos(tr / R) - k * Math.sin(tr / R)) * 1000,
            d = Sky.km(me.lat, me.lon, z.lat, z.lon) <= 10 ? 'in' : 'out';
          dev[d] = Math.max(dev[d], x);
          n[d]++;
          T += 1000;
        }
      }
      const m = __dbg.P(me.lat, me.lon),
        W = __dbg.size()[0],
        k = (a, b) => {
          const p = __dbg.P(a, b);
          return Math.hypot(p[0] - m[0], p[1] - m[1]);
        },
        c = [0, 45, 90, 135, 180, 225, 270, 315].map((b) => {
          const z = Sky.move(me.lat, me.lon, (10 / 1.852) * 3600, b, 1);
          return k(z[0], z[1]);
        });
      Date.now = D0;
      return { dev, n, c };
    });
    ok(
      'straight flight: largest gap ' +
        r.dev.in.toFixed(0) +
        ' m inside the circle, ' +
        r.dev.out.toFixed(0) +
        ' m dehors (' +
        r.n.in +
        ' and ' +
        r.n.out +
        ' positions)',
      r.n.in > 40 && r.n.out > 40 && r.dev.in < 40 && r.dev.out < 60 && r.dev.in <= r.dev.out + 15,
    );
    ok('circle really round and to scale', (Math.max(...r.c) - Math.min(...r.c)) / r.c[0] < 0.012);
    await q.close();
  },
};
