/* A month and a half of passes, as the online catalogue may carry them: [address, time, distance, altitude, flight, type, registration]. */
function history() {
  const days = {},
    types = ['A320', 'B738', 'A20N', 'A319', 'E190', 'EC35', 'C172', 'B77W', 'A333', 'DA42'],
    airlines = ['EZY', 'RYR', 'AFR', 'VLG', 'DLH'];
  for (let d = 0; d < 45; d++) {
    const start = Date.now() - (d + 1) * 864e5,
      passes = [];
    for (let i = 0; i < 400; i++) {
      const n = (d * 37 + i * 7) % 3000;
      passes.push([
        (0x390000 + n).toString(16),
        start + i * 1.5e5,
        (i % 240) / 10,
        900 + ((i * 97) % 11000),
        airlines[n % 5] + (100 + (i % 800)),
        types[n % 10],
        'F-' + n,
      ]);
    }
    days[new Date(start).toISOString().slice(0, 10)] = { ref: [43.3, 5.4], p: passes };
  }
  return days;
}

module.exports = {
  title: 'Large history, processor throttled 6 times: nothing freezes the opening',
  async run({ openPage, ok, catalogue, ctx }) {
    const q = await openPage({}, () => {
      __m.air = 'empty';
    });
    const all = JSON.stringify({ ...JSON.parse(catalogue()), hist: history() });
    await q.evaluate((all) => {
      Live.apply(all);
      Object.assign(__dbg.s.cfg, { radius: 25 });
      window.__radius = 25;
      Col.histo(Live.hist(), { lat: 43.3, lon: 5.4 });
      Col.save();
      localStorage.setItem('__c', all);
    }, all);
    ok('the history is in the collection', await q.evaluate(() => Object.keys(Col.all('v')).length > 1000));
    await q.addInitScript(() => {
      const all = localStorage.getItem('__c');
      N.getModels = () => all;
      window.__long = [];
      new PerformanceObserver((list) => list.getEntries().forEach((e) => __long.push(Math.round(e.duration)))).observe({
        type: 'longtask',
        buffered: true,
      });
    });
    const cdp = await ctx.newCDPSession(q);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    await q.reload();
    await q.waitForTimeout(12000);
    const worst = await q.evaluate(() => Math.max(0, ...__long));
    ok('longest freeze at the opening: ' + worst + ' ms', worst < 4000);
    await q.close();
  },
};
