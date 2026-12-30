module.exports = {
  title: 'Seen with your own eyes: the ring confirms with a trembling hand, and refuses what cannot be seen',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      __m.el = 40;
      __m.az = 0;
    });
    const send = (type, km, alt) =>
      q.evaluate(
        ([type, km, alt]) => {
          Object.keys(__dbg.planes).forEach((i) => delete __dbg.planes[i]);
          const { lat, lon } = __dbg.s.me;
          clearInterval(window.__feed);
          window.__hex = 'fc' + Math.random().toString(16).slice(2, 6);
          const one = () =>
            __dbg.ingest([
              {
                hex: __hex,
                flight: '',
                t: type,
                lat: lat + km / 111.2,
                lon,
                alt_geom: alt / 0.3048,
                gs: 40,
                track: 90,
                seen_pos: 0,
              },
            ]);
          one();
          one();
          __dbg.collect();
          window.__feed = setInterval(() => (one(), __dbg.collect()), 1000);
        },
        [type, km, alt],
      );
    /* Points the phone at the aircraft, off by some degrees that change all the time. */
    const follow = (shake) =>
      q.evaluate((shake) => {
        clearInterval(window.__aim);
        window.__aim = setInterval(() => {
          const p = __dbg.planes[__hex];
          if (!p) return;
          const n = __dbg.nowPos(p),
            l = Sky.look(__dbg.s.me, n.lat, n.lon, n.alt),
            off = (Date.now() / 250) % 2 < 1 ? shake : 1;
          __m.az = l.az - 2.5 + off;
          __m.el = l.el;
        }, 30);
      }, shake);
    const count = () => q.evaluate(() => Col.game().wn || 0);
    const hint = () => q.evaluate(() => document.getElementById('hint').textContent);
    const attempt = async (name, type, km, alt, sun, lux, counted, words, shake = 0) => {
      await q.evaluate(([sun, lux]) => ((window.__sun = sun), (__m.lux = lux)), [sun, lux]);
      const before = await count();
      await send(type, km, alt);
      await follow(shake);
      await q.waitForTimeout(3600);
      const got = (await count()) - before,
        said = await hint();
      ok(name + ': ' + got + ' ' + said, got === (counted ? 1 : 0) && (!words || words.test(said)));
    };
    await q.click('#vis');
    await q.waitForTimeout(900);
    await attempt('outside, by day', 'A320', 5, 3000, 30, 5000, true);
    await snap(q, 'seen-yes');
    await attempt('trembling hand', 'B738', 5, 3000, 30, 5000, true, null, 9);
    await attempt('in a room, by day', 'A321', 5, 3000, 30, 80, false, /Sors ou va/);
    await snap(q, 'seen-no');
    await attempt('lit room, at night', 'A319', 5, 3000, -20, 120, false, /Sors ou va/);
    await attempt('outside, at night', 'A332', 5, 3000, -20, 4, true);
    await attempt('no light sensor', 'E190', 5, 3000, 30, -1, true);
    await attempt('small and too far', 'C172', 9.6, 6000, 30, 5000, false, /Trop loin/);
    await attempt('on the horizon', 'A20N', 9.6, 400, 30, 5000, false, /Trop bas/);
    await q.close();
  },
};
