module.exports = {
  title: 'Nothing-owned-twice',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    const R = await q.evaluate(() => {
      const t = Date.now(),
        G = Col.game();
      ['t', 's', 'v'].forEach((k) => Object.keys(Col.all(k)).forEach((i) => delete Col.all(k)[i]));
      G.q = [];
      const P = (id, type) => Col.plane({ id, type, call: '', reg: id, alt: 3000, d: 5 }, t);
      P('a', 'E75L');
      P('b', 'E75S');
      P('c', 'B737');
      P('d', 'E737');
      const r = { t: Object.keys(Col.all('t')).join(), n: Col.get('t', 'E75L').n, file: Game.file().length };
      G.q.push({ k: 't', id: 'B737', ed: 4 }, { k: 't', id: 'B737', ev: 2 });
      r.vieux = Game.file().length;
      return r;
    });
    ok(
      'never the same card twice ' + JSON.stringify(R),
      R.t === 'E75L,B737,E737' && R.n === 2 && R.file === 3 && R.vieux === 3,
    );
    const S = await q.evaluate(() => {
      Col.space({ id: 'sat:1', name: 'A', raw: 'A' }, Date.now(), 3);
      return __dbg
        .unseen(
          [
            ['sat:1', 1],
            ['sat:2', 2],
            ['sat:2', 3],
            ['sat:3', 4],
            ['sat:2', 5],
          ].map((x) => ({ id: x[0], name: x[0], t: Date.now() + x[1] * 36e5 })),
        )
        .map((p) => +p.nu)
        .join('');
    });
    ok('space object: announced as new only once ' + S, S === '01010');
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
