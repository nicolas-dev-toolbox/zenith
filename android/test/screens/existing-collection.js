module.exports = {
  title: 'Update over a collection already filled, as on a phone that has been watching for weeks',
  async run({ openPage, ok }) {
    const init = () => {
      __m.air = 'empty';
      const now = Date.now(),
        day = 864e5,
        col = { r: 3, t: {}, a: {}, p: {}, s: {}, v: {}, g: { med: 3, q: [] }, f: {} },
        met = [
          ['A320', 'EZY12AB', 'EZY'],
          ['B738', 'RYR45CD', 'RYR'],
          ['A21N', 'AFR67EF', 'AFR'],
          ['EC45', 'SAMU13', ''],
          ['', '', ''],
        ],
        add = (kind, id, t, more) => {
          const e = (col[kind][id] = col[kind][id] || { n: 0, f: t, l: t, ...more });
          e.n++;
          e.f = Math.min(e.f, t);
          e.l = Math.max(e.l, t);
        };
      for (let i = 0; i < 120; i++) {
        const [type, call, airline] = met[i % met.length],
          t = now - i * 0.6 * day;
        col.v['4b' + i] = {
          type,
          call,
          reg: 'X-' + i,
          n: 1 + (i % 3),
          f: t,
          l: t,
          d: i % 7 ? (i % 24) + 0.4 : undefined,
        };
        if (type) add('t', type, t, { d: 3 });
        if (airline) add('a', airline, t, { d: 3 });
        if (airline) add('p', airline + '-' + type, t);
      }
      add('s', '25544', now - 40 * day, { name: 'ISS', kind: 'station' });
      /* Entries as very old versions left them. */
      col.v.old = { type: 'A320', call: '', n: 1 };
      col.t.C172 = { n: 1 };
      localStorage.setItem('col', JSON.stringify(col));
    };
    const q = await openPage({}, init);
    await q.waitForTimeout(800);
    const seen = await q.evaluate(() => ({
      ready: !!(window.Hangar && window.Friends && typeof Col === 'object'),
      types: Object.keys(Col.all('t')).length,
      aircraft: Object.keys(Col.all('v')).length,
      months: Object.keys(Col.months()),
      passes: Object.values(Col.months()).reduce((n, m) => n + m.n, 0),
    }));
    ok(
      'everything is loaded, nothing lost ' + JSON.stringify(seen),
      seen.ready && seen.types === 5 && seen.aircraft === 121,
    );
    ok('past months counted once', seen.months.every((m) => /^20\d\d-\d\d$/.test(m)) && seen.months.length >= 2);
    ok('passes of the past: ' + seen.passes, seen.passes === 241);
    const before = seen.passes;
    await q.evaluate(() => Col.plane({ id: 'new1', type: 'A320', call: 'EZY1', reg: 'X', d: 4 }, Date.now()));
    ok(
      'one more pass counts for one',
      (await q.evaluate(() => Object.values(Col.months()).reduce((n, m) => n + m.n, 0))) === before + 1,
    );
    for (const [button, page] of [
      ['#hangar', '#hg'],
      ['#friends', '#po'],
    ]) {
      if (!(await q.locator(button).count())) continue;
      await q.click(button);
      await q.waitForTimeout(500);
      ok(button + ' opens', (await q.locator(page).innerText()).length > 40);
      await q.evaluate(() => __back());
    }
    await q.close();
  },
};
