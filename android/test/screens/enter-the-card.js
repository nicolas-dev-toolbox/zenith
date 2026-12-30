module.exports = {
  title: 'Enter-the-card',
  async run({ openPage, ok, bad, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      ['t', 'p', 'a', 'v', 's'].forEach((k) => Object.keys(Col.all(k)).forEach((i) => delete Col.all(k)[i]));
      const t = Date.now();
      Col.space({ id: 'sat:25544', name: 'ISS', raw: 'ISS (ZARYA)' }, t, 3);
      for (let i = 0; i < 120; i++) {
        Col.plane({ id: 'h' + i, type: 'EC35', call: '', reg: 'F-H' + i, alt: 900, d: 3 }, t - i * 4e6);
        Col.plane(
          { id: 'a' + i, type: 'A320', call: i % 2 ? 'EZY12' : 'AFR12', reg: 'F-A' + i, alt: 9000, d: 3 },
          t - i * 4e6,
        );
      }
      Col.game().q = [];
    }, catalogue());
    const visibleOnes = () =>
      q.evaluate(() => {
        const n = document.querySelector('.rt>.nw'),
          i = n.querySelector('img');
        return (
          !document.getElementById('imm') &&
          (!!n.querySelector('canvas') || (!!i && +getComputedStyle(i).opacity > 0.95 && i.naturalWidth > 0))
        );
      });
    for (const [k, i, ch] of [
      ['s', 'sat:25544', ['iml=aurora']],
      ['t', 'EC35', ['imp=', 'iml=sunset']],
      ['t', 'A320', ['ima=EZY', 'iml=night']],
    ]) {
      await q.evaluate(([k, i]) => Hangar.open({ card: [k, i] }), [k, i]);
      await q.waitForTimeout(900);
      const im0 = await q.evaluate(() => document.querySelector('.rt>.nw img').src);
      await q.evaluate(() => document.getElementById('rc').click());
      await q.waitForSelector('.rt .nw canvas', { timeout: 20000 }).catch(() => bad('live card ' + i));
      if ((await q.locator('#v3d').innerText()) !== 'Entrer') {
        bad('Enter missing ' + i);
        continue;
      }
      await q.evaluate(() => document.getElementById('v3d').click());
      await q.waitForSelector('#imm.on .imv canvas', { timeout: 60000 });
      await q.waitForTimeout(3300);
      for (const c of ch) {
        const [a, v] = c.split('=');
        await q.evaluate(
          ([a, v]) => {
            const L = [...document.querySelectorAll('#imm [data-' + a + ']')];
            (v ? L.find((b) => b.dataset[a] === v) : L.find((b) => !b.classList.contains('on'))).click();
          },
          [a, v],
        );
        const black = await q.evaluate(() => !!document.querySelector('.imv canvas'));
        await q.waitForFunction(
          () => document.querySelector('.imv>canvas:not(.imf)') && !document.querySelector('.imf'),
          null,
          { timeout: 60000 },
        );
        ok('choix ' + c + ' ' + i, black);
      }
      await q.waitForTimeout(500);
      await snap(q, 'entre-' + i.replace(/\W/g, ''));
      ok(
        'choices: large enough, inside the screen ' + i,
        await q.evaluate(
          () =>
            [...document.querySelectorAll('.imc .chp button')].every((b) => b.offsetHeight >= 44) &&
            document.querySelector('.imc').getBoundingClientRect().bottom <= innerHeight,
        ),
      );
      await q.evaluate(() => Hangar.back());
      await q.waitForTimeout(1300);
      ok('back: the aircraft is on the card ' + i, await visibleOnes());
      if (i === 'EC35')
        ok(
          'the card wears the chosen paint',
          await q.evaluate((s) => document.querySelector('.rt>.nw img').src !== s, im0),
        );
      await snap(q, 'retour-' + i.replace(/\W/g, ''));
      await q.evaluate(() => document.getElementById('rc').click());
      await q.waitForSelector('.rt .nw canvas', { timeout: 20000 }).then(
        () => ok('the card comes alive again ' + i, true),
        () => bad('the card comes alive again ' + i),
      );
    }
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
