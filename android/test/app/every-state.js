/* One file per theme in screens/ (layout-…): they run side by side. */
module.exports = (...themes) => ({
  title: 'Theme ' + themes + ', every state: separate blocks, no text on a picture, no name twice',
  async run({ openPage, ok, snap, layoutFaults }) {
    for (const th of themes)
      for (const [w, h] of [
        [384, 780],
        [360, 692],
      ]) {
        const q = await openPage({ theme: th });
        await q.setViewportSize({ width: w, height: h });
        await q.waitForTimeout(w === 384 ? 4500 : 900);
        let e = await layoutFaults(q);
        ok(th + ' ' + w + ' known route ' + e.join(' ; '), !e.length);
        {
          const z = await q.locator('#info').innerText();
          ok(
            th + ' cities and airline ' + w + ' ' + (/Airbus A320neo/.test(z) && /Nantes/.test(z) ? '' : z),
            /Nantes[\s\S]*Marseille[\s\S]*easyJet Europe, Airbus A320neo/.test(z),
          );
        }
        if (w === 384) await snap(q, th + '-1');
        const small = th === 'affiche';
        if (small) {
          ok(
            'small map: beside the figures, never over them',
            await q.evaluate(() => {
              const s = document.getElementById('stage').getBoundingClientRect();
              return [...document.querySelectorAll('#nums *,#znt,#sub')].every((e) => {
                const g = document.createRange();
                g.selectNodeContents(e);
                const r = g.getBoundingClientRect();
                return !r.width || r.right < s.left || r.bottom < s.top - 4;
              });
            }),
          );
          await q.click('#grow');
          await q.waitForTimeout(500);
        }
        await q.click('#full');
        await q.waitForTimeout(1500);
        e = await layoutFaults(q);
        ok(
          th + ' whole route visible ' + e,
          !e.length &&
            (await q.evaluate(() =>
              [
                [47.153, -1.61],
                [43.437, 5.215],
              ].every((a) => {
                const z = __dbg.P(a[0], a[1]),
                  c = document.getElementById('cv').getBoundingClientRect();
                return z[0] > 0 && z[0] < c.width && z[1] > 0 && z[1] < c.height;
              }),
            )),
        );
        if (w === 384) await snap(q, th + '-2');
        await q.click('#full');
        await q.click('#grow');
        await q.waitForTimeout(400);
        if (await q.locator('#next').isVisible()) await q.click('#next');
        await q.waitForTimeout(900);
        e = await layoutFaults(q);
        ok(th + ' without a route ' + e, !e.length);
        await q.click(small ? '#zn' : '#vis');
        await q.waitForTimeout(700);
        e = await layoutFaults(q);
        ok(
          th + ' viewfinder ' + e,
          !e.length && /à droite|à gauche|plus haut|plus bas|Droit/.test(await q.locator('#cue').innerText()),
        );
        if (w === 384) await snap(q, th + '-3');
        await q.click('#vis');
        await q.click('#grow');
        await q.waitForTimeout(700);
        await q.evaluate(() => ZENITH.select(__dbg.items().find((p) => /EJU/.test(p.call)).id));
        await q.waitForTimeout(900);
        e = await layoutFaults(q);
        ok(
          th + ' map enlarged: the picture leaves its place to the map ' + w + ' ' + e,
          !e.length &&
            !(await q.locator('#im').isVisible()) &&
            /Réduire/.test(await q.evaluate(() => getComputedStyle(document.getElementById('grow'), ':after').content)),
        );
        if (w === 384) await snap(q, th + '-5');
        if (w === 384) {
          await q.click('#hangar');
          await q.waitForTimeout(500);
          ok(th + ' Hangar', await q.evaluate(() => hg.scrollWidth <= innerWidth));
          await snap(q, 'hgt-' + th);
          await q.click('#sky');
        }
        await q.click('#grow');
        await q.evaluate(() => {
          __dbg.s.cfg.radius = 2;
        });
        await q.waitForTimeout(1300);
        e = await layoutFaults(q);
        ok(
          th + ' empty sky ' + e,
          !e.length &&
            /Ciel dégagé|Dans \d/.test(await q.locator('#info').innerText()) &&
            /aujourd.hui[\s\S]*missions/.test(await q.locator('#info').innerText()) &&
            (await q.locator('#im').isVisible()) &&
            ((await q.locator('#im').getAttribute('src')) || '').length > 9,
        );
        if (w === 384) await snap(q, th + '-4');
        await q.close();
      }
  },
});
