module.exports = {
  title: 'Living-cards-rules',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    const R = await q.evaluate(() => {
      const o = { lat: 43.3, lon: 5.4 },
        H = 36e5,
        now = Date.now(),
        G = Col.game(),
        D = Col.all('t'),
        V = Col.all('v'),
        r = {};
      ['t', 'p', 'a', 'v', 's'].forEach((k) => Object.keys(Col.all(k)).forEach((i) => delete Col.all(k)[i]));
      Object.keys(G).forEach((k) => delete G[k]);
      const P = (id, ty, t, d, alt) =>
        Col.plane({ id, type: ty, call: 'AFR1', reg: 'F-' + id, alt: alt || 9000, d: d == null ? 9 : d }, t);
      const noon = new Date(now - 864e5);
      noon.setHours(12, 0, 0, 0);
      const J = +noon;
      for (let i = 0; i < 6; i++) P('e' + i, 'A320', J + i * 1e3);
      G.q = [];
      Game.bilan();
      r.mute = Game.file().length;
      r.m1 = G.ev.tA320;
      for (let i = 0; i < 20; i++) P('f' + i, 'A320', J + 1e5 + i * 1e3);
      r.ev =
        [Game.bilan(), Game.bilan()].map((b) => b.filter((x) => /améliorée/.test(x)).join()) +
        '|' +
        G.ev.tA320 +
        '|' +
        Game.file().length;
      G.q = [];
      P('z1', 'A320', J + 3e5, 0.1);
      r.zen =
        Game.bilan()
          .filter((x) => /améliorée/.test(x))
          .join() +
        '|' +
        (G.eb.tA320 & 4) +
        '|' +
        Game.file().length;
      r.cur = Game.cur('t', 'A320').c;
      Game.chosen('t', 'A320', 0);
      r.choice = Game.cur('t', 'A320').n;
      /* sun, moon and weather: a full moon night in December, then an evening, a storm, snow */
      const real = Date.now;
      const T0 = Date.UTC(2026, 11, 24, 20, 0);
      Date.now = () => T0;
      G.me = { la: 43.3, lo: 5.4, t: T0 - 3 * 864e5 };
      G.q = [];
      let evening = Date.UTC(2026, 11, 24, 14, 0);
      while (Sky.sunPos(o, evening).alt > 1) evening += 6e4;
      const L = [
          ['B738', Date.UTC(2026, 11, 23, 23, 0)],
          ['A319', evening],
          ['EC35', Date.UTC(2026, 11, 24, 11, 10)],
          ['DR40', Date.UTC(2026, 11, 24, 12, 10)],
          ['C172', Date.UTC(2026, 11, 24, 13, 10)],
        ],
        T = {};
      L.forEach(([ty, t], i) => {
        P('w' + i, ty, t);
        T[Math.floor(t / H)] = [[0, 3, 95, 73, 61][i], 7];
      });
      Game.skies(o, T, {});
      r.bits = L.map(([ty]) => (D[ty].e || 0) & 120);
      r.mt = D.EC35.mt;
      const n1 = Game.skies(o, T, {});
      r.both = n1;
      P('x9', 'PC12', Date.UTC(2026, 11, 20, 2, 0));
      Game.skies(o, T, {});
      r.ailleurs = (D.PC12.e || 0) & 32;
      G.me = null;
      D.C172.e = 0;
      Game.skies({ lat: 48.8, lon: 2.3 }, { [Math.floor(L[4][1] / H)]: [95, 7] }, {});
      r.loin = (D.C172.e || 0) & 16;
      /* series of the month */
      ['A21N', 'A20N', 'E190', 'GLF6', 'C56X', 'B77W', 'H60'].forEach((ty, i) => P('s' + i, ty, T0 - H));
      G.sm = null;
      const S = Game.series();
      r.serie = S && S.L.length;
      r.uniq = S && new Set(S.L).size;
      G.q = [];
      Game.bilan();
      r.before = Object.keys(S.f).length;
      Date.now = () => T0 + 2 * H;
      P('n1', S.L[0], T0 + 2 * H);
      Game.bilan();
      Game.bilan();
      r.gagne = [
        Object.keys(S.f).length,
        Game.file().filter((x) => x.ed || x.ev).length,
        Game.vers('t', S.L[0]).some((v) => v.c === '2026-12'),
      ];
      Date.now = () => Date.UTC(2027, 0, 3, 12);
      const S2 = Game.series();
      r.suite = [S2.m, G.sh.length, Game.vers('t', S.L[0]).some((v) => v.c === '2026-12'), new Date(S2.t).getDate()];
      Date.now = real;
      return r;
    });
    ok(
      'living cards, rules ' + JSON.stringify(R),
      R.mute === 0 &&
        R.m1 === 1 &&
        R.ev === 'Carte améliorée : Airbus A320,|2|0' &&
        R.zen === 'Carte améliorée : Airbus A320|4|0' &&
        R.cur === 0 &&
        R.choice === 'Classique' &&
        R.bits.join() === '32,8,16,64,0' &&
        R.mt[0] === 95 &&
        R.both === 0 &&
        R.ailleurs === 0 &&
        R.loin === 0 &&
        R.serie === 8 &&
        R.uniq === 8 &&
        R.before === 0 &&
        R.gagne.join() === '1,0,true' &&
        R.suite.join() === '2027-01,1,true,1',
    );
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
