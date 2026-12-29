// Large pack of cards, processor throttled 6 times: frames per second and longest freeze, card by card.
//   PASSAGES=<file of real passes> node tools/card-fluidity.js ['more css']
const { launch, session } = require('../test/app/harness');
(async () => {
  const browser = await launch(),
    { openPage, ctx, catalogue, close } = await session(
      browser,
      (name, passed) => passed || console.log('FAILED ' + name),
    );
  const q = await openPage({ alerts: true });
  await q.evaluate((c) => {
    Live.apply(c);
    const H = Live.hist(),
      o = Object.values(H)[0].ref;
    Object.assign(__dbg.s.cfg, { radius: 25 });
    window.__radius = 25;
    Col.histo(H, { lat: o[0], lon: o[1] });
    Col.news();
  }, catalogue());
  if (process.argv[2]) await q.addStyleTag({ content: process.argv[2] });
  const cd = await ctx.newCDPSession(q);
  await cd.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await cd.send('Performance.enable');
  const M = async () =>
    Object.fromEntries((await cd.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  await q.evaluate(() => {
    window.__f = [];
    let l = performance.now();
    (function f(t) {
      __f.push(t - l);
      l = t;
      requestAnimationFrame(f);
    })(l);
    setInterval(() => {
      const g = Math.random() * 20;
      const y = Math.sin(performance.now() / 300) / 4;
      N.sensors = () => {};
      N.rot = () => [Math.cos(y), 0, Math.sin(y), 0, 1, 0, -Math.sin(y), 0, Math.cos(y), 3].join();
    }, 16);
    Hangar.open({ rev: 1 });
  });
  await q.waitForTimeout(900);
  await q.evaluate(() => document.getElementById('pq').click());
  await q.waitForTimeout(1500);
  for (let i = 0; i < 10; i++) {
    const a = await M();
    await q.evaluate((i) => {
      __f.length = 0;
      if (!i) document.getElementById('rc').click();
    }, i);
    await q.waitForTimeout(i ? 2500 : 3500);
    const r = await q.evaluate(() => {
        const F = __f.slice(1),
          s = F.reduce((a, b) => a + b, 0);
        return {
          fps: +((F.length / s) * 1000).toFixed(1),
          pire: Math.round(Math.max(...F)),
          z: (document.querySelector('.rv') || {}).className,
          n: document.querySelectorAll('#hg *').length,
        };
      }),
      b2 = await M();
    console.log(
      i,
      JSON.stringify(r),
      'script',
      (b2.ScriptDuration - a.ScriptDuration).toFixed(2),
      'style',
      (b2.RecalcStyleDuration - a.RecalcStyleDuration).toFixed(2),
      'layout',
      (b2.LayoutDuration - a.LayoutDuration).toFixed(2),
      'total',
      (b2.TaskDuration - a.TaskDuration).toFixed(2),
    );
    const t0 = Date.now();
    await q.evaluate(() => {
      const b = document.getElementById('rn');
      if (b) {
        const t = performance.now();
        b.click();
        window.__c = performance.now() - t;
      }
    });
    await q.waitForTimeout(400);
  }
  await close();
  await browser.close();
})();
