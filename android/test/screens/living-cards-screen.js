module.exports = {
  title: 'Living-cards-screen',
  async run({ openPage, ok, bad, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      const t = Date.now(),
        G = Col.game();
      for (let i = 0; i < 104; i++)
        Col.plane(
          { id: 'k' + i, type: 'A320', call: 'AFR12AB', reg: 'F-HB' + i, alt: 9000, d: i ? 3 : 0.05 },
          t - i * 36e5 * 2 - 1e3,
        );
      Col.plane({ id: 'l1', type: 'A388', call: 'UAE73', reg: 'A6-EVB', alt: 9000, d: 2 }, t);
      for (let i = 0; i < 14; i++)
        Col.plane({ id: 'm' + i, type: 'EC45', call: '', reg: 'F-Z' + i, alt: 300, d: 1 }, t - i * 36e5 - 1e3);
      ['GLF6', 'C172', 'B738', 'DR40', 'A124', 'B77W', 'E190'].forEach((k, i) =>
        Col.plane({ id: 'o' + i, type: k, call: k === 'B738' ? 'RYR1' : '', reg: 'X' + i, alt: 3000, d: 2 }, t),
      );
      Col.space({ id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' }, t, 3);
      Col.trace(
        'A320',
        [
          [43.1, 5.2],
          [43.25, 5.33],
          [43.4, 5.5],
          [43.5, 5.62],
        ],
        { lat: 43.3, lon: 5.4 },
        t,
        'AFR1',
      );
      Col.all('t').A320.mt = [3, 8];
      Col.all('t').A320.e = 127;
      (G.se = G.se || {}).A320 = ['2026-12'];
      G.q = [];
      Game.bilan();
      G.q = [];
    }, catalogue());
    await q.evaluate(() => Hangar.open({ card: ['t', 'A320'] }));
    await q.waitForTimeout(800);
    const fits = () =>
      q.evaluate(() => {
        const W = innerWidth,
          H = innerHeight,
          B = (s) => document.querySelector(s).getBoundingClientRect(),
          a = B('.acr'),
          c = B('#rc'),
          r = B('#rn');
        return (
          c.bottom <= a.top + 2 &&
          a.bottom <= r.top &&
          r.bottom <= H &&
          [...document.querySelectorAll('.acr button')].every(
            (b) => b.scrollWidth <= b.clientWidth && b.offsetHeight >= 48,
          )
        );
      });
    ok('large card: buttons under the card, nothing sticks out', await fits());
    await snap(q, 'viv-face');
    const seen = [];
    for (let i = 0; i < 9; i++) {
      seen.push(await q.locator('#vve').innerText());
      await q.click('#vve');
      await q.waitForTimeout(60);
      if (!(await fits())) bad('version ' + i + ': it sticks out');
    }
    ok(
      'nine versions, then back to the first ' + seen.join(),
      new Set(seen).size === 9 && (await q.locator('#vve').innerText()) === seen[0],
    );
    await q.click('#vdo');
    await q.waitForTimeout(800);
    ok(
      'back: the meeting, no text cut',
      await q.evaluate(() => {
        const s = document.querySelector('.svb'),
          t = s.innerText,
          b = s.getBoundingClientRect();
        return (
          /Première rencontre/.test(t) &&
          /pile au-dessus/.test(t) &&
          /104/.test(t) &&
          /couvert, 8/.test(t) &&
          !!s.querySelector('.svc') &&
          s.scrollHeight <= s.clientHeight + 1 &&
          !/undefined|NaN/.test(t) &&
          b.width > 150
        );
      }),
    );
    await snap(q, 'viv-dos');
    await q.click('#vdo');
    await q.waitForTimeout(800);
    ok('gold card: it can be entered', (await q.locator('#v3d').innerText()) === 'Entrer');
    await q.click('#v3d');
    await q.waitForSelector('#imm.on canvas', { timeout: 60000 });
    await q.waitForTimeout(4200);
    await snap(q, 'viv-entre');
    ok('inside the card', await q.evaluate(() => getComputedStyle(document.getElementById('imm')).opacity > 0.95));
    await q.evaluate(() => Hangar.back());
    await q.waitForTimeout(900);
    ok(
      'back: the card, then the Hangar',
      await q.evaluate(
        () =>
          !document.getElementById('imm') &&
          !!document.getElementById('rc') &&
          getComputedStyle(document.getElementById('rc')).opacity === '1',
      ),
    );
    await q.click('#rn');
    /* pack */
    await q.evaluate(() => {
      Col.game().q = [
        { k: 't', id: 'A388' },
        { k: 't', id: 'A320' },
        { k: 't', id: 'EC45' },
        { k: 't', id: 'DR40' },
      ];
      Hangar.open({ rev: 1 });
    });
    await q.waitForTimeout(300);
    const pb = await q.locator('#pq').boundingBox();
    const gl = async (f) => {
      await q.mouse.move(pb.x + 12, pb.y + 16);
      await q.mouse.down();
      await q.mouse.move(pb.x + 12 + pb.width * f, pb.y + 20, { steps: 9 });
    };
    await gl(0.3);
    await snap(q, 'viv-dechire');
    await q.mouse.up();
    await q.waitForTimeout(200);
    ok(
      'tear released too early: the pack closes again',
      await q.evaluate(
        () =>
          !!document.getElementById('pq') && !document.querySelector('.pk.opening') && !document.querySelector('.dech'),
      ),
    );
    await gl(0.85);
    await q.mouse.up();
    await q.waitForTimeout(1100);
    ok('pack torn by finger', (await q.locator('#rc').count()) === 1);
    await q.click('#rc');
    const names = [];
    for (let i = 0; i < 4; i++) {
      await q.waitForFunction(() => !document.getElementById('rn').disabled, null, { timeout: 12000 });
      await q.waitForTimeout(500);
      names.push(
        await q.evaluate(
          () =>
            document.getElementById('rw').textContent +
            '/' +
            document.querySelector('.rn>small').textContent +
            '/' +
            document.querySelector('.rn em').textContent,
        ),
      );
      if (/Neige/.test(names[i])) await snap(q, 'viv-neige');
      await q.click('#rn');
      await q.waitForTimeout(450);
    }
    ok('four cards revealed ' + JSON.stringify(names), names.length === 4);
    ok(
      'end: four discoveries, or the level reached',
      /4 découvertes|Tu passes au niveau/.test(await q.locator('#hg').innerText()) &&
        (await q.evaluate(() => Game.file().length === 0)),
    );
    /* vitrine */
    await q.evaluate(() => Hangar.open({ tab: 'col' }));
    await q.waitForTimeout(400);
    await snap(q, 'viv-hangar');
    await q.evaluate(() => {
      Hangar.close();
      Friends.open();
    });
    await q.waitForTimeout(200);
    await q.click('.vac');
    await q.waitForTimeout(300);
    const vt = () => q.evaluate(() => Hangar.showcasePage());
    const v0 = await vt();
    ok('vitrine remplie', v0.filter(Boolean).length === 9);
    const bx = async (i) => q.locator('.vpl').nth(i).boundingBox();
    const a0 = await bx(0),
      a4 = await bx(4);
    await q.mouse.move(a0.x + 30, a0.y + 40);
    await q.mouse.down();
    await q.mouse.move(a4.x + 30, a4.y + 60, { steps: 8 });
    await q.mouse.up();
    await q.waitForTimeout(150);
    const v1 = await vt();
    ok('card moved by finger', v1[0] === v0[4] && v1[4] === v0[0]);
    await q.waitForTimeout(300);
    ok(
      'cards swapped without redrawing',
      await q.evaluate(() =>
        [...document.querySelectorAll('.vm .vpl')].every(
          (p, i) => p.firstElementChild.dataset.ca === Hangar.showcasePage()[i],
        ),
      ),
    );
    {
      const b7 = await bx(6);
      await q.mouse.move(b7.x + 30, b7.y + 40);
      await q.mouse.down();
      await q.mouse.move(b7.x + 60, b7.y - 120, { steps: 8 });
      await q.waitForTimeout(260);
      await snap(q, 'viv-glisse');
      await q.mouse.move(192, 656, { steps: 6 });
      await q.waitForTimeout(260);
      await snap(q, 'viv-retirer');
      await q.keyboard.press('Shift');
      await q.mouse.move(b7.x + 30, b7.y + 40, { steps: 6 });
      await q.mouse.up();
      await q.waitForTimeout(320);
      ok('put back in its place', (await vt()).join() === v1.join());
    }
    await snap(q, 'viv-vitrine');
    await q.locator('.vpl').nth(8).click();
    await q.click('[data-v9=remove]');
    ok('card removed', (await vt()).filter(Boolean).length === 8);
    await q.locator('.vvb').first().click();
    await q.waitForTimeout(200);
    await q.locator('#vli .kc').first().click();
    await q.waitForTimeout(200);
    ok('card removed then chosen', (await vt()).filter(Boolean).length === 9);
    await q.locator('.vpl').nth(2).click();
    await snap(q, 'viv-menu');
    await q.click('[data-v9=voir]');
    await q.waitForTimeout(400);
    ok('a card of the showcase opens', (await q.locator('#rc').count()) === 1);
    await q.click('#rn');
    await q.waitForTimeout(200);
    ok('and we come back to the showcase', (await q.locator('.vgr').count()) === 1);
    await q.click('#hb');
    await q.evaluate(() => {
      Col.game().sm = null;
      Hangar.open({ tab: 'defi' });
    });
    await q.evaluate(() => document.querySelector('[data-span=long]').click());
    await q.waitForTimeout(300);
    ok('series of the month in the challenges', /Série d/.test(await q.locator('#hg').innerText()));
    await q.evaluate(() => {
      const e = [...document.querySelectorAll('#hg h3')].find((e) => /^Série d/.test(e.textContent));
      e.scrollIntoView();
    });
    await snap(q, 'viv-serie');
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
