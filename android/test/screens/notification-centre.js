module.exports = {
  title: 'Notification-centre',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ alerts: true, issAlerts: true, onlyNew: false, quiet: true, ver: 33 });
    const C = () => q.evaluate(() => JSON.parse(__m.cfg).n || __dbg.s.cfg.n);
    const n0 = await q.evaluate(() => __dbg.s.cfg.n);
    ok(
      'notifications: new ones only at first, 9 am to 8 pm',
      n0.on && n0.neuf && !n0.rare && !n0.prox && n0.de === 9 && n0.a === 20,
    );
    ok(
      'same rules as Alerts.java',
      await q.evaluate(() => {
        const j = new Date(2026, 11, 23, 12).getTime(),
          n = new Date(2026, 11, 23, 23).getTime(),
          D = (o) =>
            Object.assign(
              {
                on: true,
                neuf: true,
                rare: 0,
                prox: 0,
                cat: 'LMHAG',
                esp: 1,
                de: 9,
                a: 20,
                jours: '1234567',
                fort: false,
              },
              o,
            ),
          V = Alerts.wants;
        return (
          V(D(), j, true, 1, 20, 'L') === 2 &&
          V(D(), j, false, 6, 0, 'L') === 0 &&
          V(D({ rare: 3 }), j, false, 3, 20, 'L') === 1 &&
          V(D({ prox: 4 }), j, false, 1, 4.1, 'L') === 0 &&
          V(D({ prox: 4 }), j, false, 1, 3, 'L') === 1 &&
          V(D({ cat: 'MH' }), j, true, 1, 1, 'L') === 0 &&
          V(D({ cat: 'H' }), j, true, 1, 1, 'MH') === 2 &&
          V(D({ rare: 3, prox: 7 }), n, true, 6, 0, 'L') === 0 &&
          V(D({ fort: true }), n, false, 5, 9, 'L') === 2 &&
          V(D({ jours: '67' }), j, true, 1, 0, 'L') === 0
        );
      }),
    );
    await q.evaluate(() => {
      const t = Date.now(),
        V = Col.all('v');
      for (let i = 0; i < 9; i++) V['x' + i] = { n: 1, l: t - 36e5 * (i + 1), t: t, type: 'A320', d: i };
      Col.all('t').A320 = { n: 9, f: t - 9e8, l: t, d: 0 };
    });
    await q.click('#gear');
    await q.waitForTimeout(300);
    await snap(q, 'reg');
    await q.click('[data-pg=notif]');
    await snap(q, 'notif1');
    const T = () => q.locator('#set').innerText();
    ok(
      'settings replayed on the last 24 h',
      /(Environ \d+|Aucune) notifications? ces dernières 24 h[\s\S]*pour \d+ appareils passés/.test(await T()),
    );
    await q.click('[data-np="2"]');
    ok('everything that passes', (await C()).prox === 7);
    await q.click('[data-pg=custom]');
    ok('detail opened', /Quoi[\s\S]*Quand[\s\S]*Combien[\s\S]*Comment/.test(await T()));
    await q.selectOption('[data-ns=rare]', '5');
    await q.click('[data-nm=jours][data-nv="7"]');
    await q.click('[data-nm=cat][data-nv=G]');
    await q.selectOption('[data-ns=a]', '23');
    await q.selectOption('[data-ns=max]', '10');
    const c = await C();
    ok('choices kept', c.rare === 5 && c.jours === '123456' && c.cat === 'LMHA' && c.a === 23 && c.max === 10);
    ok(
      'nothing sticks out',
      await q.evaluate(() => {
        const s = document.getElementById('set');
        return (
          s.scrollWidth <= s.clientWidth &&
          [...s.querySelectorAll('.opt button,.ln,.ln b')].every(
            (b) => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= s.clientWidth + 1,
          )
        );
      }),
    );
    await snap(q, 'notif2');
    await q.evaluate(() => {
      const s = document.getElementById('set');
      s.scrollTop += 640;
    });
    await snap(q, 'notif3');
    await q.evaluate(() => __back());
    ok('back to the notifications page', (await q.locator('#npre').count()) === 1);
    await q.click('[data-nb=on]');
    ok(
      'everything off in one gesture',
      !(await C()).on &&
        (await q.evaluate(() => {
          const c = JSON.parse(__m.cfg);
          return !c.alerts && !c.issAlerts;
        })) &&
        (await q.locator('#npre').count()) === 0,
    );
    await q.close();
  },
};
