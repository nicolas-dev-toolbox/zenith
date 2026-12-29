// A year of passes above an ordinary place: how fast the levels of the game go by. node tools/level-simulation.js
const { launch, session } = require('../test/app/harness');
(async () => {
  const browser = await launch(),
    { openPage, close } = await session(browser, (name, passed) => passed || console.log('FAILED ' + name));
  const q = await openPage({ alerts: true });
  const R = await q.evaluate((FL) => {
    const N0 = N.setCol;
    N.setCol = () => {};
    localStorage.setItem = () => {};
    let sd = 7;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
      A = Object.keys(FL).filter((a) => RARE.a[a] && RARE.a[a].r < 6),
      cum = [];
    let c = 0;
    A.forEach((a) => {
      c += FL[a];
      cum.push(c);
    });
    const T = [0, 1, 2, 3, 4, 5].map((z) =>
      Object.keys(RARE.t)
        .filter((t) => RARE.t[t].r === z && /[LAGMH]/.test(RARE.t[t].u) && (z < 3 || RARE.t[t].n))
        .sort((a, b) => RARE.t[b].n - RARE.t[a].n),
    );
    const LN = ['A320', 'A20N', 'A321', 'B738', 'A319', 'A21N', 'B38M', 'A320', 'B738'];
    const o = [],
      t0 = Date.now() - 400 * 864e5;
    let seen = 0;
    for (let d = 0; d < 365; d++) {
      const n = 25 + Math.floor(rnd() * 40);
      const av = [Col.count('t'), Col.count('a')];
      for (let i = 0; i < n; i++) {
        let call = '',
          type = '';
        if (rnd() < 0.78) {
          const x = rnd() * c;
          let k = cum.findIndex((v) => v > x);
          if (rnd() < 0.012) k = -1;
          let a = k < 0 ? Object.keys(RARE.a)[Math.floor(rnd() * 5900)] : A[k];
          if (RARE.a[a].r > 5) a = 'EZY';
          call = a + '12';
          const F = FLEET[a];
          type = F && rnd() < 0.9 ? F[Math.floor(rnd() * F.length)] : LN[Math.floor(rnd() * 9)];
        } else {
          const u = rnd(),
            z = u < 0.62 ? 1 : u < 0.9 ? 2 : u < 0.98 ? 3 : u < 0.997 ? 4 : 5;
          type = T[z][Math.floor(rnd() * rnd() * T[z].length)];
        }
        Col.plane({ id: 's' + seen++, type, call, reg: 'X' }, t0 + d * 864e5 + i * 9e5 + 3.2e7);
      }
      const G = Col.game();
      G.q = [];
      Game.bilan();
      if ([0, 2, 6, 13, 29, 59, 89, 179, 364].includes(d)) {
        const v = Game.level(Game.points()),
          Z = [1, 2, 3, 4, 5, 6].map((z) =>
            ['t'].reduce((s, k) => s + Object.keys(Col.all(k)).filter((i) => Game.r(k, i) === z).length, 0),
          );
        o.push(
          'jour ' +
            (d + 1) +
            ' : niveau ' +
            v.n +
            ' ' +
            v.rank +
            ', ' +
            v.p +
            ' pts, types ' +
            Col.count('t') +
            ', cies ' +
            Col.count('a') +
            ', by rarity ' +
            Z +
            ', trophies ' +
            Game.CHALLENGES.map((e) => Game.isDone(e)).join('') +
            ', sets ' +
            Object.keys(G.set || {}).length,
        );
      }
    }
    return o;
  }, require('../test/feeds.json'));
  console.log(R.join('\n'));
  await q.close();
  await close();
  await browser.close();
})();
