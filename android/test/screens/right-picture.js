module.exports = {
  title: 'Right-picture',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      window.__u = [];
      const g0 = N.get.bind(N);
      N.get = (i, u) => {
        __u.push(u);
        const R = (j) => setTimeout(() => __cb(i, 200, JSON.stringify(j)), 5),
          f = (s, n) => ({
            photos: [
              {
                thumbnail_large: { src: 'https://t.plnspttrs.net/' + n + '.jpg' },
                link: 'https://www.planespotters.net/photo/1/' + s + '?utm_source=api',
                photographer: 'X',
              },
            ],
          });
        if (/planespotters/.test(u))
          return R(
            /3b7777/.test(u)
              ? { photos: [] }
              : /\/reg\/9$/.test(u)
                ? f('9-french-navy-dassault-rafale-m', 'rafale')
                : /39aaaa/.test(u)
                  ? f('f-hbnk-asl-airlines-france-boeing-737-8as', 'asl')
                  : /39bbbb/.test(u)
                    ? f('f-grhb-air-france-airbus-a319-111', 'a319')
                    : { photos: [] },
          );
        if (/api.github.com/.test(u))
          return R({
            tag_name: 'v9.99',
            assets: [{ name: 'zenith.apk', size: 3e7, digest: 'sha256:' + 'a'.repeat(64) }],
          });
        return g0(i, u);
      };
      window.__c = [];
      let ready = '';
      N.updateState = () => JSON.stringify({ v: '1.07', ready, allowed: true, wifi: true, pct: -1, fault: '' });
      N.updateDownload = (t, s) => {
        __c.push(t + ' ' + s.length);
        ready = '9.99';
      };
      N.updateInstall = () => __c.push('pose');
      N.updatePermission = () => {};
    });
    const R = await q.evaluate(async () => {
      const t = Date.now(),
        V = Col.all('v');
      ['t', 'p', 'a', 'v'].forEach((k) => Object.keys(Col.all(k)).forEach((i) => delete Col.all(k)[i]));
      const P = (id, type, call, reg) => Col.plane({ id, type, call, reg, alt: 3000, d: 5 }, t);
      P('3b7777', 'ATLA', 'FNY5627', '9');
      P('39aaaa', 'B738', 'FPO12A', 'F-HBNK');
      P('39bbbb', 'A320', 'ZZZ12', 'F-GRHB');
      const r = {};
      __dbg.ingest([
        {
          hex: '3b7777',
          flight: 'FNY5627',
          r: '9',
          t: 'ATLA',
          lat: 43.3,
          lon: 5.4,
          alt_geom: 9000,
          gs: 200,
          track: 90,
          seen_pos: 0,
        },
        {
          hex: '39bbbb',
          flight: 'ZZZ12',
          r: 'F-GRHB',
          t: 'A320',
          lat: 43.31,
          lon: 5.41,
          alt_geom: 9000,
          gs: 200,
          track: 90,
          seen_pos: 0,
        },
      ]);
      await new Promise((f) => setTimeout(f, 3500));
      r.atl = V['3b7777'].pic || '';
      r.a320 = V['39bbbb'].pic || '';
      r.reg9 = __u.some((u) => /\/reg\/9$/.test(u));
      r.asl = V['39aaaa'].pic || '';
      return r;
    });
    ok('photo of the right model ' + JSON.stringify(R), !R.atl && !R.a320 && !R.reg9);
    const N9 = await q.evaluate(() => {
      Col.pic(
        '39aaaa',
        'https://t.plnspttrs.net/asl.jpg',
        '© X, Planespotters',
        'https://www.planespotters.net/photo/1/f-hbnk-asl-airlines-france-boeing-737-8as',
      );
      return [neutral('B738', 'FPO'), neutral('B738', 'RYR'), neutral('ATLA', ''), neutral('C172', '')].join();
    });
    ok('airliner without a livery recognised ' + N9, N9 === 'true,false,false,false');
    await q.evaluate(() => Updates.check(true));
    await q.waitForTimeout(500);
    await q.click('#gear').catch(() => {});
    await q.waitForTimeout(400);
    const m = await q.evaluate(() => [
      document.querySelector('[data-pg=updates]') && document.querySelector('[data-pg=updates]').innerText,
      __c.join('|'),
    ]);
    ok('update seen and downloaded ' + JSON.stringify(m), /9\.99/.test(m[0] || '') && m[1] === 'v9.99 64');
    ok(
      'badge and banner of the update',
      await q.evaluate(
        () =>
          document.getElementById('gear').dataset.n === '1' &&
          /9\.99 est disponible/.test(document.querySelector('.notice.update').innerText),
      ),
    );
    await q.waitForTimeout(400);
    await snap(q, 'maj-reglages');
    await q.click('[data-pg=updates]');
    await q.waitForTimeout(300);
    await snap(q, 'maj');
    await q.evaluate(() => {
      document.getElementById('set').hidden = true;
      const t0 = N.takeTarget;
      N.takeTarget = () => 'maj';
      window.__target();
      N.takeTarget = t0;
    });
    await q.waitForTimeout(300);
    ok(
      'notification tapped: the update page opens',
      (await q.locator('#mjp').count()) === 1 && (await q.evaluate(() => !document.getElementById('set').hidden)),
    );
    await q.click('#mjp');
    ok(
      'installation requested',
      await q.evaluate(
        () =>
          __c.join('|').endsWith('pose') &&
          !Updates.plus('1.06', '1.07') &&
          Updates.plus('1.10', '1.9') &&
          Updates.plus('2.00', '1.99'),
      ),
    );
    await q.evaluate(() => {
      N.updateState = () => JSON.stringify({ v: '9.99', ready: '', allowed: false, wifi: false, pct: -1, fault: '' });
      window.__updated();
    });
    await q.click('#mjc');
    await q.waitForTimeout(500);
    ok(
      '"Check now" answers',
      /à jour/.test(
        await q.evaluate(() =>
          document.querySelector('#toast,.toast')
            ? document.querySelector('#toast,.toast').innerText
            : document.body.innerText,
        ),
      ),
    );
    await q.evaluate(() => {
      N.updateState = () => {
        throw Error('Java exception was raised');
      };
      window.__updated();
    });
    ok('silent phone: the page opens anyway', (await q.locator('#mjo').count()) === 1);
    await q.close();
  },
};
