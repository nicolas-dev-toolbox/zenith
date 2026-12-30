module.exports = {
  title: 'Online catalogue: missing, then new models without reinstalling',
  async run({ openPage, ok }) {
    const q = await openPage({}, () => {
      const M = {
        v: 2,
        date: '2026-12-22',
        types: { RFAL: { x: 'gazl', real: [15.3, 10.9] } },
        liveries: { b738: { TRA: '1' } },
        fleet: { TRA: ['B738'] },
        spec: { RFAL: ['1 to 2', 1900, 3700, 1986] },
        space: [
          {
            re: 'SL-16',
            k: 'rocketstage',
            n: 'Zenit',
            s: 'Stage',
            w: 'Zenit',
            spec: [['11 m', 'length']],
            rot: [0, 0, 0],
          },
        ],
        files: { 'x3d/gazl.glb': { sha: '0', n: 1 }, 'thumbnails/TRA-B738.webp': { sha: '0', n: 1 } },
      };
      /* The list received the day before: only what comes after it is announced. */
      const before = JSON.stringify({ ...M, types: {}, liveries: {}, fleet: {}, spec: {}, space: [], files: {} });
      let got = before;
      N.getModels = () => got;
      window.__r = 'http-404';
      N.syncModels = () =>
        setTimeout(() => {
          if (__r !== 'ok') return __models(__r);
          const openPage = got === before;
          got = JSON.stringify(M);
          __models(openPage ? 'new' : 'ok');
        }, 60);
      let pk = '',
        pd = '';
      N.hasKey = () => !!(pk && pd);
      N.setPerso = (d, k) => {
        pd = d;
        pk = k;
        return true;
      };
      N.custom = () =>
        setTimeout(() => __perso(/BAD/.test(pk) ? 'http-401' : '{"2026-12-22":{"ref":[0,0],"p":[]}}'), 40);
    });
    for (let i = 0; i < 2; i++) {
      await q.evaluate(() => {
        const r = document.getElementById('rs');
        if (r) r.click();
      });
      await q.waitForTimeout(700);
    }
    await q.click('#gear');
    await q.click('[data-pg=models]');
    const T = () => q.locator('#set').innerText();
    await q.waitForTimeout(200);
    ok(
      'online catalogue missing: said, no key asked',
      /n.est pas disponible/.test(await T()) && !/[Cc]lé/.test(await T()),
    );
    await q.evaluate(() => {
      __r = 'ok';
    });
    await q.click('#lvc');
    await q
      .waitForFunction(() => /3D : /.test(document.getElementById('toast').innerText), null, { timeout: 12000 })
      .catch(() => {});
    ok(
      'new ones announced',
      /3 nouveautés 3D : Dassault Rafale, livrée Transavia, Zenit/.test(await q.locator('#toast').innerText()),
    );
    ok(
      'models added without reinstalling',
      await q.evaluate(
        () =>
          MODELS.RFAL.x === 'gazl' &&
          model3d('B738', 'TRA1').file === 'TRA-1.webp' &&
          Col.kind({ name: 'z', raw: 'SL-16 R/B' }) === 'rocketstage',
      ),
    );
    await q.close();
  },
};
