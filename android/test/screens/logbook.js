const shapes = require('fs').readFileSync(require('path').join(__dirname, '../json/shapes-sample.json'), 'utf8');
module.exports = {
  title: 'Logbook: the map fills with the regions found, a stamp shows its region and takes there',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((shapes) => {
      const get = N.get;
      window.__asked = [];
      N.get = (i, u) =>
        __asked.push(u) && /sky\/shapes\/(FR|DZ)\.json$/.test(u)
          ? setTimeout(() => __cb(i, 200, shapes), 10)
          : get.call(N, i, u);
      Play.stamp({ i: 'FR-13', c: 'FR', name: 'Bouches-du-Rhône' }, 12, 'A320');
      Hangar.open({ tab: 'defi' });
      document.querySelector('[data-page=places]').click();
    }, shapes);
    await q.waitForTimeout(1200);
    const caption = () => q.evaluate(() => document.getElementById('wmt').textContent),
      /* Share of the map in the colours of a region found. */
      lit = () =>
        q.evaluate(() => {
          const c = document.getElementById('wmc'),
            d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i] > 240 && d[i + 2] < 120) n++;
          return (n / d.length) * 400;
        });
    ok('the whole world: ' + (await caption()), /^1 sur 4.\d{3} régions$/.test(await caption()));
    const far = await lit();
    await q.click('[data-stamp="0"]');
    await q.waitForTimeout(1000);
    const near = await lit();
    await snap(q, 'logbook');
    ok('the stamp takes to its region: ' + far + ' then ' + near, far > 0 && near > 4 && near > far * 5);
    const s = await q.evaluate(() => [
      document.querySelectorAll('.stp image').length,
      document.querySelectorAll('.stp .edge').length,
      [...document.querySelectorAll('.stp image')].every((i) =>
        /World_Imagery\/MapServer\/tile\/\d+\/\d+\/\d+$/.test(i.getAttribute('href')),
      ),
    ]);
    ok('satellite picture of the stamp ' + s, s[0] >= 2 && s[0] <= 16 && s[1] === 1 && s[2]);
    /* A tap on the map names the region; the neighbour is not found yet. */
    const box = await q.locator('#wmc').boundingBox();
    await q.mouse.click(box.x + box.width / 2, box.y + box.height / 2 - 20);
    ok('named: ' + (await caption()), /Bouches-du-Rhône/.test(await caption()));
    await q.mouse.click(box.x + box.width / 2 + 95, box.y + box.height / 2 + 5);
    ok('neighbour: ' + (await caption()), /^Var, pas encore$/.test(await caption()));
    /* Dragging moves it, without naming anything. */
    await q.mouse.move(box.x + 100, box.y + 100);
    await q.mouse.down();
    await q.mouse.move(box.x + 300, box.y + 100, { steps: 5 });
    await q.mouse.up();
    ok('moved by hand', (await lit()) < near * 0.8 && /^Var/.test(await caption()));
    await q.click('[data-land="*"]');
    await q.waitForTimeout(1000);
    ok('back to the world', (await lit()) < near / 5);
    /* A country without any find: a tap goes there, and its regions are asked for. */
    const world = await q.evaluate(() => {
      const r = document.getElementById('wmc').getBoundingClientRect();
      return [r.left + r.width * (183 / 360), r.top + r.height / 2];
    });
    let named = '';
    for (let y = -40; y < 40 && !/Algérie/.test(named); y += 6) {
      await q.click('[data-land="*"]');
      await q.waitForTimeout(800);
      await q.mouse.click(world[0], world[1] + y);
      named = await caption();
    }
    await q.waitForTimeout(1100);
    await snap(q, 'logbook-country');
    ok('country tapped: ' + named, /^Algérie, 0 sur \d+ régions$/.test(named));
    ok('its regions were asked for', await q.evaluate(() => __asked.some((u) => /shapes\/DZ\.json$/.test(u))));
    await q.close();
  },
};
