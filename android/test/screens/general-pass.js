/* Words of another language than the one being checked. */
module.exports = {
  title: 'Every screen opens, without an error, a broken text or a word of another language',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
        N.tracks = () => '{}';
      }),
      sound = async (n) => {
        const x = await q.evaluate(() => document.body.innerText);
        const m = x.match(/.{0,30}(undefined|NaN|\[object|null m).{0,20}/);
        ok(n + (m ? ' : ' + m[0] : ''), !m);
        if (process.env.APP_LANG) {
          if (process.env.SHOW) console.log('== ' + n + ' ::' + x.replace(/\s*\n\s*/g, ' ¦ '));
          const F = x
            .split('\n')
            .filter((l) => l.trim() !== 'Português')
            .filter((l) =>
              process.env.APP_LANG !== 'en'
                ? /(^|[ ,.:’'])(les|une|dans|pour|avec|sont|croisé|croisée|aux|points|cartes|aucune?|chez|tes)(?=[ ,.:!]|$)/.test(
                    l,
                  )
                : /(^|[ ,.:’'])(le|la|les|du|des|une|et|ou|dans|sur|pour|par|avec|ton|tes|est|sont|croisé|croisée|passe|vers|à|au|aux|en)(?=[ ,.:!]|$)/.test(
                    l,
                  ) || /[éèêœç]/.test(l.replace(/Zénith|Français|Géoplateforme|Dassault|Écureuil|Genève/g, '')),
            );
          ok(
            n + ' in the right language' + (F.length ? ' : ' + [...new Set(F)].slice(0, 12).join(' ¦ ') : ''),
            !F.length,
          );
        }
      };
    await q.evaluate(() => {
      const t = Date.now();
      [
        ['A320', 'EZY1'],
        ['B738', 'RYR2'],
        ['EC35', ''],
        ['GLF6', ''],
      ].forEach((v, i) =>
        Col.plane(
          { id: 'ab000' + i, type: v[0], call: v[1], reg: 'F-T' + i, alt: 3000 + i, d: i * 0.6 + 0.05 },
          t - i * 6e4,
        ),
      );
      Col.space({ id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' }, t, 3);
      Col.game().q = [];
    });
    for (const th of ['ciel', 'affiche', 'format', 'livree', 'hublot']) {
      await q.evaluate((th) => {
        document.querySelectorAll('.page').forEach((p) => (p.hidden = true));
        const s = __dbg.s;
        s.cfg.theme = th;
      }, th);
      await sound('ciel ' + th);
    }
    await q.evaluate(() => Hangar.open({}));
    await q.waitForTimeout(500);
    for (const o of await q.evaluate(() => [...document.querySelectorAll('#hg [data-t]')].map((b) => b.textContent))) {
      await q.evaluate((o) => {
        const b = [...document.querySelectorAll('#hg [data-t]')].find((b) => b.textContent === o);
        if (b) b.click();
      }, o);
      await q.waitForTimeout(250);
      await sound('hangar ' + o.trim());
    }
    await snap(q, 'r-hangar');
    await q.evaluate(() => Hangar.open({ type: 'B738' }));
    await q.waitForTimeout(1500);
    await sound('aircraft page');
    await snap(q, 'r-fiche');
    await q.evaluate(() => Hangar.open({ sat: { id: 'sat:25544' } })).catch(() => {});
    await q.waitForTimeout(600);
    await sound('space page');
    await q.evaluate(() => Hangar.open({ card: ['t', 'A320'] }));
    await q.waitForTimeout(1500);
    await sound('carte');
    await snap(q, 'r-carte');
    await q.evaluate(() => {
      Hangar.close();
      document.getElementById('gear').click();
    });
    await sound('settings');
    for (const p of ['notif', 'custom', 'watch', 'models', 'help', 'services', 'sources', 'life', 'language']) {
      await q.evaluate((p) => {
        const b = document.querySelector('#set [data-pg="' + p + '"]');
        if (b) b.click();
      }, p);
      await q.waitForTimeout(120);
      await sound('settings ' + p);
      if (/sources|language|life/.test(p)) await snap(q, 'r-' + p);
      if (p !== 'notif')
        await q.evaluate(() => {
          document.getElementById('gear').click();
        });
    }
  },
};
