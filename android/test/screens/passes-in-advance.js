module.exports = {
  title: 'Passes of the satellites computed in advance, in a Worker: the same as on the main thread',
  async run({ openPage, ok }) {
    const q = await openPage({}, () => {
      __m.air = 'empty';
      /* Within 25 km, the Station may not pass for days. */
      window.__radius = 400;
      window.__started = 0;
      const Real = Worker;
      window.Worker = class extends Real {
        constructor(...a) {
          super(...a);
          window.__started++;
        }
      };
    });
    await q.waitForFunction(() => __dbg.s.passes.length > 0, null, { timeout: 20000 }).catch(() => {});
    const r = await q.evaluate(() => {
      const { passes, sats, me } = __dbg.s,
        iss = sats.find((s) => /25544/.test(s.id)),
        now = Date.now(),
        expected = Sky.overflights(
          iss,
          { lat: me.lat, lon: me.lon, alt: me.alt },
          now,
          now + 4 * 864e5,
          __dbg.s.cfg.radius,
        );
      return {
        started: __started,
        passes: passes.length,
        sameTime: expected.every((e) => passes.some((p) => p.id === iss.id && Math.abs(p.t - e.t) < 2000)),
        expected: expected.length,
      };
    });
    ok('the Worker is used', r.started === 1);
    ok('passes found ' + JSON.stringify(r), r.passes > 0 && r.expected > 0 && r.sameTime);
    await q.close();
  },
};
