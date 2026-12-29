module.exports = {
  title: 'Approach countdown, old distances outside the circle removed',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'livree' }, '__m.air="empty";N.tracks=()=>"{}"');
    await q.evaluate(() => {
      Col.plane({ id: 'aa0001', type: 'A319', call: 'VOE60EZ', reg: 'EC-NDG', alt: 9000, d: 20.75 }, Date.now() - 9e5);
      Col.save();
      __dbg.ingest([
        {
          hex: 'bb0001',
          lat: 43.3 + 0.3,
          lon: 5.4,
          alt_geom: 36000,
          gs: 430,
          track: 180,
          seen_pos: 0,
          flight: 'AFR1',
          t: 'A320',
        },
      ]);
    });
    await q.waitForTimeout(1500);
    const t = await q.locator('#info').innerText();
    ok('approach: countdown', /Dans (1.min|\d+.s)/.test(t) && /A320 approche par le nord/.test(t));
    await snap(q, 'approche');
    await q.reload();
    await q.waitForTimeout(1200);
    ok(
      'old distance outside the circle removed, aircraft kept',
      await q.evaluate(
        () => Col.has('t', 'A319') && Col.get('t', 'A319').d == null && Col.get('v', 'aa0001').d == null,
      ),
    );
    await q.evaluate(() => Hangar.open({ tab: 'defi' }));
    ok('My missions opens the challenges', /Missions du jour/.test(await q.locator('#hg').innerText()));
    await q.close();
  },
};
