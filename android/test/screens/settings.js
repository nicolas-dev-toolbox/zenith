module.exports = {
  title: 'Settings, themes, menu, sliding between aircraft',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ alerts: true });
    await q.click('#gear');
    await q.waitForTimeout(300);
    await snap(q, 'reglages');
    {
      const av = (i) =>
        q.evaluate((i) => {
          const r = document.getElementById('view').getBoundingClientRect();
          return (
            document.elementFromPoint(r.left + (r.width * (i + 0.5)) / 4, r.top + 30).closest('button').id +
            '/' +
            document.querySelector('#view .on').id
          );
        }, i);
      ok('menu visible in the settings', (await av(1)) === 'hangar/gear');
      await q.click('#hangar');
      await q.waitForTimeout(400);
      ok(
        'from the settings to the Hangar, menu visible',
        (await av(0)) === 'sky/hangar' && (await q.locator('#set').isHidden()),
      );
      await q.click('#sky');
      ok('back to the sky', (await q.locator('#hg').isHidden()) && (await av(3)) === 'gear/sky');
      await q.click('#gear');
      await q.waitForTimeout(300);
    }
    const T = () => q.locator('#set').innerText();
    ok('fixed circle: no setting', (await q.locator('[data-k=radius]').count()) === 0);
    for (const k of ['watch', 'models', 'help', 'sources']) {
      await q.click('[data-pg=' + k + ']');
      await q.waitForTimeout(120);
      ok(
        'page ' + k,
        (await q.locator('#sb').count()) === 1 &&
          (await q.evaluate(() => {
            const s = document.getElementById('set');
            return s.scrollWidth <= s.clientWidth;
          })),
      );
      await snap(q, 'reg-' + k);
      await q.click('#sb');
    }
    ok(
      'battery: real activity',
      /420 relevés, 9\s*min d.activité/.test(
        await q.evaluate(() => {
          const h = Math.floor(Date.now() / 36e5);
          N.watchStats = () => JSON.stringify({ [h - 5]: [200, 240000], [h]: [220, 300000] });
          document.getElementById('gear').click();
          document.querySelector('[data-pg=watch]').click();
          const z = document.getElementById('set').innerText;
          __back();
          return z;
        }),
      ),
    );
    for (const t of ['affiche', 'format', 'hublot', 'livree']) {
      await q.click('[data-th=' + t + ']');
      await q.waitForTimeout(500);
      ok(
        'theme ' + t,
        await q.evaluate((t) => document.body.classList.contains('t-' + t) && JSON.parse(__m.cfg).theme === t, t),
      );
      await snap(q, 'reg-' + t);
    }
    await q.click('#sky');
    await q.waitForTimeout(400);
    const a = await q.evaluate(() => __dbg.s.sel);
    await q.evaluate(() => {
      __dbg.s.cfg.radius = 10;
    });
    await q.waitForTimeout(1200);
    if (await q.locator('#next').isVisible()) {
      await q.click('#next');
      ok('next arrow', await q.evaluate((a) => __dbg.s.sel !== a, a));
    }
    const bx = await q.locator('#title').boundingBox(),
      b4 = await q.evaluate(() => __dbg.s.sel);
    await q.mouse.move(300, bx.y + 20);
    await q.mouse.down();
    await q.mouse.move(120, bx.y + 24, { steps: 5 });
    await q.mouse.up();
    ok(
      'sliding changes aircraft, without opening the detail page',
      await q.evaluate(
        (a) => (__dbg.items().length < 2 || __dbg.s.sel !== a) && document.getElementById('hg').hidden,
        b4,
      ),
    );
    await q.evaluate(() => ZENITH.select(__dbg.items().find((p) => /EJU/.test(p.call)).id));
    await q.waitForTimeout(2500);
    if (await q.locator('.d3 #tog').count()) {
      await q.click('#tog');
      await q.waitForTimeout(300);
    }
    ok('photo switch', await q.evaluate(() => /plnspttrs/.test(document.getElementById('im').src)));
    await snap(q, 'photo');
    const c = await q.locator('#cv').boundingBox();
    await q.mouse.move(c.x + 190, c.y + 60);
    await q.mouse.down();
    await q.mouse.move(c.x + 120, c.y + 80, { steps: 5 });
    await q.mouse.up();
    ok('free map, way back offered', /Recentrer/.test(await q.locator('#full').innerText()));
    await q.click('#full');
    ok('back to the circle', !/Recentrer/.test(await q.locator('#full').innerText()));
    await q.close();
  },
};
