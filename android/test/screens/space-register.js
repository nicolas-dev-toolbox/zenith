module.exports = {
  title: 'Space-register',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      localStorage.removeItem('satcat');
      N.tracks = () => '{}';
      const g0 = N.get.bind(N);
      __m.rc = [];
      N.get = (i, u) => {
        const R = (c, b) => setTimeout(() => __cb(i, c, b), 5);
        if (/satcat.records/.test(u)) {
          __m.rc.push(u);
          const V = (n, id, y, o, s, st, e) => ({
            OBJECT_NAME: n,
            NORAD_CAT_ID: id,
            OBJECT_TYPE: y,
            OWNER: o,
            LAUNCH_SITE: s,
            OPS_STATUS_CODE: st,
            LAUNCH_DATE: e,
            PERIOD: 101.9,
            APOGEE: 848,
            PERIGEE: 827,
          });
          return R(
            200,
            JSON.stringify(
              /GROUP/.test(u)
                ? [V('SL-16 R/B', 22220, 'R/B', 'CIS', 'TYMSC', '', '1992-11-17')]
                : [V('ERS-1', 21574, 'PAY', 'ESA', 'FRGUI', '-', '1991-07-17')],
            ),
          );
        }
        if (/satnogs/.test(u)) return R(200, JSON.stringify([{ norad_cat_id: 21574, operator: 'ESA' }]));
        return g0(i, u);
      };
    });
    const F = async (s) => {
      await q.evaluate((s) => {
        Col.space(s, Date.now(), 3);
        Col.game().q = [];
        Hangar.open({ sat: s });
      }, s);
      await q.waitForTimeout(1500);
      return q.locator('#hg').innerText();
    };
    const a = await F({ id: 'sat:22220', name: 'Étage de fusée SL-16', raw: 'SL-16 R/B' });
    await snap(q, 'reg-fusee');
    ok(
      'rocket: its true launch',
      /Zenit-2/.test(a) &&
        /17 novembre 1992/.test(a) &&
        /Baïkonour/.test(a) &&
        /en orbite/.test(a) &&
        !/1959|7,9 m|Hors service/.test(a),
    );
    const bd = await q.evaluate(async () => {
      document.documentElement.style.setProperty('--top', '32px');
      const h = document.getElementById('hg');
      h.scrollTop = 520;
      await new Promise((r) => setTimeout(r, 300));
      const e = document.elementFromPoint(120, 12);
      return { ft: e.className, sub: h.querySelector('.su').textContent };
    });
    await snap(q, 'reg-bande');
    ok(
      'scrolled detail page: nothing under the clock ' + JSON.stringify(bd),
      bd.ft === 'ft' && /^Croisé une fois/.test(bd.sub),
    );
    const c = await F({ id: 'sat:21574', name: 'ERS-1', raw: 'ERS-1' });
    await snap(q, 'reg-sat');
    ok(
      'satellite outside the list: asked for alone',
      /17 juillet 1991/.test(c) &&
        /Kourou/.test(c) &&
        /Hors service/.test(c) &&
        /Opérateur : ESA/.test(c) &&
        !/510 kg/.test(c) &&
        (await q.evaluate(() => __m.rc.filter((u) => /CATNR=21574/.test(u)).length)) === 1,
    );
    const K = await q.evaluate((c) => {
      const a = Col.get('s', 'sat:22220').kind;
      Live.apply(c);
      Col.regroup(Satcat.rawText);
      return [a, Col.get('s', 'sat:22220').kind, Col.get('s', 'sat:21574').kind, Game.r('s', 'sat:22220')];
    }, catalogue());
    ok('objects already met: their true model ' + K, K.join() === 'rocketstage,roczenit,ers,1');
    const z = await F({ id: 'sat:22220', name: 'Étage de fusée SL-16', raw: 'SL-16 R/B' });
    await q.waitForTimeout(4000);
    await snap(q, 'reg-zenit');
    ok(
      'Zenit stage: registry and true size',
      /17 novembre 1992/.test(z) && /11 m/.test(z) && /reconstitué/.test(z) && !/Agena/.test(z),
    );
    const y = await F({ id: 'sat:21574', name: 'ERS-1', raw: 'ERS-1' });
    await q.waitForTimeout(4000);
    await snap(q, 'reg-ers');
    ok('ERS-1: its model', /antenne radar/.test(y) && !/Jason/.test(y));
    await q.evaluate(() => Hangar.open({ card: ['s', 'sat:22220'] }));
    await q.waitForTimeout(1500);
    await snap(q, 'reg-carte');
    ok(
      'card: true figures',
      await q.evaluate(() => {
        const t = document.getElementById('hg').textContent;
        return /1992/.test(t) && /840 km/.test(t) && !/1959/.test(t);
      }),
    );
    await q.close();
  },
};
