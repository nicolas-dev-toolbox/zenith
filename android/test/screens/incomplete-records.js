module.exports = {
  title: 'Incomplete-records',
  async run({ openPage, ok }) {
    const q = await openPage({});
    const R = await q.evaluate(async () => {
      const { ingest, collect, planes } = __dbg;
      ingest([{ hex: '4ca7b2', lat: 43.2, lon: 5.55, alt_geom: 35000 }]);
      const keep = { t: planes['4ca7b2'].type, c: planes['4ca7b2'].call, g: planes['4ca7b2'].gs };
      ingest([{ hex: '4d2222', lat: 43.3, lon: 5.4, alt_geom: 37000, seen_pos: 30 }]);
      const p = planes['4d2222'],
        f0 = p.blur;
      ingest([{ hex: '4d2222', lat: 43.27, lon: 5.36, alt_geom: 37000, seen_pos: 0 }]);
      collect();
      for (let i = 0; i < 40 && !p.type; i++) await new Promise((z) => setTimeout(z, 50));
      collect();
      return {
        keep,
        f0,
        f1: p.blur,
        v: p.gs,
        c: p.track,
        type: p.type,
        reg: p.reg,
        has: Col.has('t', 'B38M'),
        vt: (Col.get('v', '4d2222') || {}).type,
        op: p.op,
      };
    });
    ok(
      'empty record: known type, flight and speed are kept',
      R.keep.t === 'B738' && R.keep.c === 'RYR9XY' && R.keep.g > 300,
    );
    ok(
      'heading and speed computed from the path ' + Math.round(R.v) + ' ' + Math.round(R.c),
      R.f0 && !R.f1 && R.v > 250 && R.v < 340 && R.c > 220 && R.c < 227,
    );
    ok(
      'aircraft identified by its address, card unlocked',
      R.type === 'B38M' && R.reg === 'EI-HGV' && R.has && R.vt === 'B38M' && R.op === 'RYR',
    );
    const E = await q.evaluate(async () => {
      Col.all('v')['4d3333'] = { n: 1, t: Date.now() - 5e3, l: Date.now() - 5e3, type: '', call: '', reg: '', d: 3 };
      delete Col.all('t').A388;
      __dbg.repair();
      for (let i = 0; i < 40 && !Col.has('t', 'A388'); i++) await new Promise((z) => setTimeout(z, 50));
      return Col.all('v')['4d3333'].type === 'A388' && Col.has('t', 'A388') && Col.get('t', 'A388').d === 3;
    });
    ok('old pass without a type: repaired', E);
    await q.close();
  },
};
