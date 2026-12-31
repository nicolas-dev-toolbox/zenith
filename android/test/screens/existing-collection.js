const filledCollection = require('../app/filled-collection.js');

module.exports = {
  title: 'Update over a collection already filled, as on a phone that has been watching for weeks',
  async run({ openPage, ok }) {
    const init = new Function(
      `__m.air = 'empty'; localStorage.setItem('col', JSON.stringify((${filledCollection})()));`,
    );
    const q = await openPage({}, init);
    await q.waitForTimeout(800);
    const seen = await q.evaluate(() => ({
      ready: !!(window.Hangar && window.Friends && typeof Col === 'object'),
      types: Object.keys(Col.all('t')).length,
      aircraft: Object.keys(Col.all('v')).length,
      months: Object.keys(Col.months()),
      passes: Object.values(Col.months()).reduce((n, m) => n + m.n, 0),
    }));
    ok(
      'everything is loaded, nothing lost ' + JSON.stringify(seen),
      seen.ready && seen.types === 5 && seen.aircraft === 121,
    );
    ok('past months counted once', seen.months.every((m) => /^20\d\d-\d\d$/.test(m)) && seen.months.length >= 2);
    ok('passes of the past: ' + seen.passes, seen.passes === 241);
    const before = seen.passes;
    await q.evaluate(() => Col.plane({ id: 'new1', type: 'A320', call: 'EZY1', reg: 'X', d: 4 }, Date.now()));
    ok(
      'one more pass counts for one',
      (await q.evaluate(() => Object.values(Col.months()).reduce((n, m) => n + m.n, 0))) === before + 1,
    );
    for (const [button, page] of [
      ['#hangar', '#hg'],
      ['#friends', '#po'],
    ]) {
      if (!(await q.locator(button).count())) continue;
      await q.click(button);
      await q.waitForTimeout(500);
      ok(button + ' opens', (await q.locator(page).innerText()).length > 40);
      await q.evaluate(() => __back());
    }
    await q.close();
  },
};
