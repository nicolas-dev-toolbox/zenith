module.exports = {
  title: 'Airline-and-type',
  async run({ openPage, ok, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    const R = await q.evaluate((c) => {
      Live.apply(c);
      ['t', 'p', 'a', 'v'].forEach((k) => Object.keys(Col.all(k)).forEach((i) => delete Col.all(k)[i]));
      const t = Date.now(),
        r = {};
      r.testCase =
        'EJU DA42,EJU A320,AFR EC45,AFR GLF6,RYR LJ45,RYR C172,LOG BN2P,KAP C402,GRL EC25,DLH A400,FDX C208,TVF B738,WIA DHC6,AUR C172'
          .split(',')
          .map((z) => {
            const [a, b] = z.split(' ');
            return sureAirline(b, a) ? 1 : 0;
          })
          .join('');
      r.refus = [];
      Object.keys(FLEET).forEach((a) =>
        FLEET[a].forEach((b) => {
          if (!sureAirline(b, a)) r.refus.push(a + ' ' + b);
        }),
      );
      Col.plane({ id: 'aa1', type: 'DA42', call: 'EJU12AB', reg: 'F-X', alt: 900, d: 3 }, t);
      r.eju = Col.has('a', 'EJU') || Col.has('p', 'EJU-DA42');
      r.da = Col.has('t', 'DA42');
      Col.plane({ id: 'aa2', type: 'A320', call: 'EJU12AC', reg: 'OE-X', alt: 9000, d: 3 }, t);
      r.ok = Col.has('a', 'EJU') && Col.has('p', 'EJU-A320');
      __dbg.ingest([
        {
          hex: 'aa3',
          flight: 'EJU99',
          r: 'OE-Y',
          t: 'DA42',
          lat: 43.3,
          lon: 5.4,
          alt_geom: 37000,
          gs: 450,
          track: 90,
          seen_pos: 0,
        },
        {
          hex: 'aa4',
          flight: 'FABCD',
          r: 'F-Z',
          t: 'DA42',
          lat: 43.3,
          lon: 5.4,
          alt_geom: 5000,
          gs: 140,
          track: 90,
          seen_pos: 0,
        },
      ]);
      r.t = ['aa3', 'aa4'].map((i) => i + ':' + __dbg.planes[i].type).join();
      return r;
    }, catalogue());
    ok(
      'airline and model go together ' + JSON.stringify(R),
      R.testCase === '01001011101110' && !R.refus.length && !R.eju && R.da && R.ok,
    );
    ok('model impossible at this speed: set aside ' + R.t, !/aa3:DA42/.test(R.t) && /aa4:DA42/.test(R.t));
    await q.evaluate(() => localStorage.removeItem('col'));
    ok(
      'unknown model flying too fast: looked up by its address; a high balloon keeps its name',
      await q.evaluate(
        () => !typePossible('ZZZZ', 450, 11000) && typePossible('ZZZZ', 110, 900) && typePossible('RS41', 60, 28000),
      ),
    );
    await q.close();
  },
};
