module.exports = {
  title: 'Satellite-just-passed',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'affiche' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      let T = Date.now();
      window.__sun = 20;
      const i = setInterval(() => {
        if (!window.Sky || Sky.sat.k) return;
        clearInterval(i);
        const f = (s, o, t) => {
          const k = /25544/.test(s.id);
          return {
            az: 200,
            el: 60,
            range: 844,
            lat: k ? 43.3 + ((t - T + 12e3) / 6e4) * 3.8 : -40,
            lon: 5.4,
            h: 758,
            v: 26938,
            lit: true,
          };
        };
        f.k = 1;
        Sky.sat = f;
      }, 5);
    });
    await q.waitForSelector('#rc', { timeout: 15000 }).catch(() => {});
    if (await q.locator('#hg').isVisible()) await q.evaluate(() => Hangar.close());
    await q.waitForTimeout(700);
    const t = await q.locator('#info').innerText();
    ok(
      'satellite: consistent wording ' +
        (/Vient de passer, il y a/.test(t) &&
        /en plein jour/.test(t) &&
        /tours par jour/.test(t) &&
        !/844|En vue|Au-dessus de toi/.test(t)
          ? ''
          : t),
      /Vient de passer, il y a/.test(t) && /tours par jour/.test(t) && !/844|En vue|Au-dessus de toi/.test(t),
    );
    await snap(q, 'sat-haut');
    await q.evaluate(() => document.getElementById('im').click());
    await q.waitForSelector('#hv canvas', { timeout: 20000, state: 'attached' }).catch(() => {});
    ok('space detail page: 4 sceneries', (await q.locator('#hu button').count()) === 4);
    await q.evaluate(() => document.querySelector('#hu [data-l=sunrise]').click());
    await q.waitForTimeout(2500);
    ok('sunrise displayed', (await q.locator('#hv canvas').count()) === 1);
    await snap(q, 'sat-3d');
    await q.close();
  },
};
