module.exports = {
  title: 'Nothing-removed',
  async run({ openPage, ok, snap }) {
    const q = await openPage({}, () => {
      if (localStorage.getItem('fait')) return;
      localStorage.setItem('fait', '1');
      localStorage.setItem(
        'col',
        JSON.stringify({
          r: 2,
          t: {},
          a: {},
          p: {},
          s: { 'sat:9': { n: 1, f: 5, l: 5, name: 'Étage de fusée SL-8', kind: 'fusee' } },
          v: {},
        }),
      );
      localStorage.setItem(
        'col-ancienne',
        JSON.stringify({
          t: { A319: { n: 1, f: 1, l: 1 }, B738: { n: 2, f: 1, l: 3 } },
          a: { VOE: { n: 1, f: 1, l: 1 } },
          p: { 'VOE-A319': { n: 1, f: 1, l: 1 } },
          s: {},
          v: { '39aaaa': { n: 1, l: 1, t: 1, type: 'A319', call: 'VOE60EZ', reg: 'EC-NDG' } },
        }),
      );
    });
    ok(
      'unlocked aircraft given back',
      await q.evaluate(
        () => Col.has('t', 'A319') && Col.get('t', 'B738').n === 2 && Col.has('a', 'VOE') && Col.has('s', 'sat:9'),
      ),
    );
    await q.reload();
    await q.waitForTimeout(900);
    ok('without counting twice', await q.evaluate(() => Col.get('t', 'B738').n === 2));
    await q.click('#hangar');
    await q.locator('[data-t=vus]').click();
    await q.waitForTimeout(300);
    ok('journal: aircraft and space', /Étage de fusée SL-8[\s\S]*Volotea/.test(await q.locator('#hl').innerText()));
    await snap(q, 'journal');
    await q.locator('[data-t=col]').click();
    await q.locator('[data-g=S]').click();
    await q.waitForTimeout(500);
    ok(
      'whole pictures in the cards',
      await q.evaluate(() =>
        [...document.querySelectorAll('.hr .nw img:not(.fl)')].every(
          (i) => i.getBoundingClientRect().height <= i.parentNode.getBoundingClientRect().height + 1,
        ),
      ),
    );
    await snap(q, 'espace');
    await q.close();
  },
};
