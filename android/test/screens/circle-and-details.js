module.exports = {
  title: 'The circle, detail pages, livery missing, search, notification',
  async run({ openPage, ok, snap }) {
    const q = await openPage();
    const N = () => q.evaluate(() => __dbg.items().map((p) => p.call || p.name));
    /* the circle: nothing else is shown or counted */
    ok('only what is in the circle', (await N()).length >= 1);
    ok('outside the circle: invisible', !(await N()).includes('WZZ374'));
    ok(
      'outside the circle: not counted',
      await q.evaluate(() => !Col.has('a', 'WZZ') && !Col.has('a', 'RYR') && Col.has('t', 'A20N')),
    );
    ok('counter only from two', (await N()).length > 1 === /\d sur \d/.test(await q.locator('#count').textContent()));
    ok(
      'high in the sky but outside the circle: refused',
      await q.evaluate(() => !Col.over(10.1, 10) && Col.over(10, 10)),
    );
    ok(
      'my circle full frame, centred on me',
      await q.evaluate(() => {
        const z = __dbg.P(43.3, 5.4),
          e = __dbg.P(43.3, 5.4 + 10 / (111.32 * Math.cos(43.3 / 57.2958))),
          r = document.getElementById('cv').getBoundingClientRect();
        return Math.abs(z[0] - r.width / 2) < 4 && e[0] <= r.width && e[0] - z[0] > 60;
      }),
    );
    /* absurd route */
    await q.evaluate(() => {
      const p = __dbg.s.planes['471f2a'];
      p.lat = 43.29;
      p.lon = 5.41;
      p.t = Date.now();
      __collect();
      ZENITH.select('471f2a');
    });
    await q.waitForTimeout(700);
    const t = await q.locator('#info').innerText();
    ok('Warsaw-London never displayed', !/Varsovie|Warsaw|Londres|London|Cologne|Tuzla/.test(t));
    ok(
      'airline, aircraft, flight, direction',
      /Wizz Air[\s\S]*Airbus A321neo, vol W6374[\s\S]*Trajet inconnu\. Il va vers le sud-ouest/.test(t),
    );
    {
      const z = await q.evaluate(() => {
        const S = __dbg.s,
          p = S.planes['471f2a'],
          k = (v) => v / 111.32 / Math.cos(S.me.lat / 57.2958);
        const T = (e, n, tr) => {
          p.lat = S.me.lat + n / 111.2;
          p.lon = S.me.lon + k(e);
          p.track = tr;
          p.gs = 400;
          p.vs = 0;
          p.fix = null;
          p.t = Date.now();
          delete Col.all('v')['471f2a'].d;
          ZENITH.redraw();
          return document.getElementById('zns').textContent.replace(/\s/g, ' ');
        };
        return [T(-5, 0.8, 90), T(3, 0.8, 90), T(-4, 0.05, 90)];
      });
      ok(
        'distance to the side ' + z.join(' | '),
        /^Passera (79|80|81)0 m à côté de toi dans \d+ s$/.test(z[0]) &&
          /^Passé 3.[12]\d0 m à côté de toi/.test(z[1]) &&
          /^Passera pile au-dessus de toi/.test(z[2]),
      );
    }
    ok('announcement', /Nouveau dans ta collection : .*Airbus A321neo/.test(await q.locator('#toast').innerText()));
    /* detail page, 3D */
    await q.evaluate(() => {
      if (!document.getElementById('hg').hidden) Hangar.close();
    });
    await q.click('#im');
    await q.waitForFunction(() => window.Plane && Plane.state() && document.querySelector('#hv canvas'), null, {
      timeout: 30000,
    });
    await q.waitForTimeout(2500);
    const T = () => q.locator('#hg').innerText();
    ok('aircraft detail page', /Airbus A321neo[\s\S]*Wizz Air, HA-LVX/.test(await T()));
    await snap(q, 'fiche');
    const y0 = await q.evaluate(() => Plane.state());
    await q.mouse.move(190, 200);
    await q.mouse.down();
    await q.mouse.move(290, 230, { steps: 5 });
    await q.mouse.up();
    ok('the 3D turns', Math.abs((await q.evaluate(() => Plane.state())).yaw - y0.yaw) > 0.3);
    for (const l of ['rain', 'night']) {
      await q.locator('[data-l=' + l + ']').click();
      await q.waitForTimeout(1200);
    }
    await q.locator('[data-m=photo]').click();
    await q.waitForTimeout(500);
    ok('photo in the detail page', (await q.locator('#hv>img').count()) === 1);
    await q.click('#hb');
    ok('back to the map', await q.locator('#hg').isHidden());
    await q.evaluate(() => {
      const p = __dbg.s.planes['471f2a'];
      p.lat = 43.29;
      p.lon = 5.41;
      p.t = Date.now();
      ZENITH.select('471f2a');
    });
    await q.evaluate(() => Hangar.open({ cie: 'WZZ' }));
    await q.waitForTimeout(300);
    ok('airline: information and fleet, no card to unlock', /Wizz Air/.test(await T()) && !/Débloqué/.test(await T()));
    await snap(q, 'cie');
    await q.locator('#hg .btn.main').click();
    ok('official site', await q.evaluate(() => __m.open === 'https://www.wizzair.com'));
    await q.locator('.hr.lk0').first().click();
    await q.waitForTimeout(300);
    ok(
      'not met: preview only',
      /Pas encore croisé/.test(await T()) && (await q.locator('#hv canvas,#hp,.sp').count()) === 0,
    );
    await snap(q, 'clos');
    await q.click('#hb');
    await q.click('#hb');
    /* livery missing in 3D: never the colours of another airline */
    await q.evaluate(() => {
      const t = Date.now() - 9e6;
      Col.plane({ id: 'v1', type: 'A319', call: 'VOE60EZ', reg: 'EC-NDG' }, t);
      Col.pic('v1', 'https://t.plnspttrs.net/x.jpg', '© C', 'https://x');
      Col.plane({ id: 'x2', type: 'GLF6', call: '', reg: 'N650GA' }, t);
      Col.space({ id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' }, t);
      Col.space({ id: 'sat:999', name: 'Étage de fusée SL-16', raw: 'SL-16 R/B' }, t);
      Col.news();
    });
    await q.click('#hangar');
    await q.waitForTimeout(500);
    ok(
      'A319 of Volotea: its photo, not Air France',
      await q.evaluate(() => /plnspttrs/.test(document.querySelector('[data-go=type][data-v=A319] img').src)),
    );
    await snap(q, 'hangar');
    await q.locator('[data-go=type][data-v=A319]').click();
    await q.waitForTimeout(500);
    ok(
      'its detail page opens on the photo',
      (await q.locator('#hv canvas').count()) === 0 &&
        (!!(await q.evaluate(() => model3d('A319', 'VOE1'))) || /Pas encore de 3D fidèle aux couleurs/.test(await T())),
    );
    await q.click('#hb');
    ok(
      'all types and airlines',
      await q.evaluate(() => Hangar.all.length === Object.keys(GLO).length && Hangar.airlines.length > 5800),
    );
    await q.click('[data-t=todo]');
    const n0 = await q.locator('.hr').count();
    await q.evaluate(() => {
      hg.scrollTop = hg.scrollHeight;
    });
    await q.waitForFunction((n) => document.querySelectorAll('.hr').length > n, n0, { timeout: 5000 }).catch(() => {});
    ok('endless scrolling', (await q.locator('.hr').count()) > n0);
    await q.evaluate(() => {
      hg.scrollTop = 0;
    });
    await q.click('#hft');
    await q.waitForTimeout(200);
    await snap(q, 'filtres');
    await q.locator('#fs [data-fk=r][data-fv="3"]').click();
    ok('number of results', /Voir les \d+ résultats/.test(await q.locator('[data-fok]').innerText()));
    await q.click('[data-fok]');
    await q.click('[data-g=H]');
    await q.waitForTimeout(200);
    ok(
      'helicopters',
      (await q.evaluate(() => [...document.querySelectorAll('#hr .hr')].every((b) => Game.cat(b.dataset.v, 'H')))) &&
        (await q.locator('[data-v=A320]').count()) === 0 &&
        /Filtrer/.test(await q.locator('#hft').innerText()),
    );
    await snap(q, 'filtre-helico');
    await q.click('[data-g=""]');
    await q.click('[data-t=col]');
    ok('Hangar: no "app closed" block', !/appli fermée/i.test(await q.locator('#hg').innerText()));
    const S = async (t) => {
      await q.fill('#hq', t);
      await q.waitForTimeout(150);
      return q.locator('#hl').innerText();
    };
    ok(
      'searches',
      /A321neo[\s\S]*Wizz Air/.test(await S('HA-LVX')) &&
        /Aucun résultat/.test(await S('qqxx')) &&
        /Rafale/.test(await S('rafale')) &&
        /^\s*Espace[\s\S]{0,18}Station spatiale/.test(await S('iss')),
    );
    await q.locator('.hr').first().click();
    await q.waitForTimeout(5000);
    ok('ISS en 3D', await q.evaluate(() => !!Plane.state()));
    await q.click('#hb');
    await S('fusee');
    await q.locator('.hr').first().click();
    await q.waitForTimeout(2000);
    ok('rocket in 3D', /SL-16/.test(await T()) && (await q.evaluate(() => !!Plane.state())));
    await q.click('#hb');
    await S('tiangong');
    await q.locator('.hr').first().click();
    await q.waitForTimeout(200);
    ok('Tiangong not met', /Pas encore croisé/.test(await T()));
    await q.click('#hb');
    await S('G650');
    await q.locator('.hr').first().click();
    await q.waitForTimeout(500);
    ok('type without 3D', /Gulfstream G650[\s\S]*2 réacteurs/.test(await T()));
    await q.click('#hb');
    await q.fill('#hq', '');
    for (const k of ['defi', 'vus', 'todo', 'col']) {
      await q.locator('[data-t=' + k + ']').click();
      await q.waitForTimeout(350);
      await snap(q, 'h-' + k);
    }
    await q.locator('[data-t=vus]').click();
    await q.waitForTimeout(200);
    ok('journal', (await q.locator('.hr').count()) >= 4);
    await q.click('#sky');
    /* notification tapped, reading with the app closed, preservation */
    await q.evaluate(() => {
      const t = Date.now() - 2e7;
      N.takeCaught = () => JSON.stringify([{ id: 'zz2', type: 'A388', call: 'UAE73', reg: 'A6-EVB', t }]);
      N.takeTarget = () => 'vu:zz2';
      __target();
    });
    await q.waitForTimeout(500);
    ok('the notification opens the detail page of the aircraft', /Airbus A380[\s\S]*Emirates/.test(await T()));
    await q.click('#hb');
    await q.reload();
    await q.waitForTimeout(900);
    ok('collection kept', await q.evaluate(() => Col.has('t', 'A388') && Col.has('s', 'sat:25544')));
    await q.close();
  },
};
