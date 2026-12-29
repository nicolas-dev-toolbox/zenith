module.exports = {
  title: 'Opening-silent-source',
  async run({ openPage, ok, snap }) {
    const q = await openPage({}, () => {
      __m.air = 'empty';
      const n = Date.now();
      const T = (la, lo, dl, dn) => [4, 3, 2, 1, 0].map((i) => [la - i * dl, lo - i * dn, 9000, n - i * 12e3 - 3e3]);
      N.tracks = () => JSON.stringify({ '4ca701': T(43.25, 5.4, 0, 0.03), '4ca702': [[43.3, 5.5, 9000, n - 4e3]] });
      N.knownTypes = () => JSON.stringify({ '4ca701': ['B738', 'RYR77', 'EI-Z'] });
      window.__t0 = performance.now();
      const g0 = N.get.bind(N);
      N.get = (i, u) => {
        if (/adsb.fi/.test(u)) return;
        if (/api.adsb.lol/.test(u)) {
          window.__t2 = performance.now();
          return setTimeout(
            () =>
              __cb(
                i,
                200,
                JSON.stringify({
                  ac: [1, 2, 3].map((k) => ({
                    hex: '4ca70' + k,
                    lat: 43.25 + k * 0.02,
                    lon: 5.42,
                    alt_baro: 30000,
                    gs: 450,
                    track: 90,
                    t: 'A320',
                    flight: 'X' + k,
                    seen_pos: 0,
                  })),
                }),
              ),
            300,
          );
        }
        return g0(i, u);
      };
    });
    const A = await q.evaluate(() => {
      const p = __dbg.planes,
        a = p['4ca701'],
        b = p['4ca702'];
      return {
        cap: Math.round(a.track),
        v: Math.round(a.gs),
        t: a.type,
        blur: !!b.blur,
        updating: /mise à jour/i.test(document.getElementById('info').innerText),
      };
    });
    ok(
      'opening, before the first reading ' + JSON.stringify(A),
      Math.abs(A.cap - 90) < 3 && A.v > 200 && A.t === 'B738' && A.blur && A.updating,
    );
    await snap(q, 'ouv');
    await q.waitForTimeout(2600);
    const B = await q.evaluate(() => ({
      n: Object.keys(__dbg.planes).length,
      ok: Object.values(__dbg.planes).every((p) => p.type && p.gs > 400),
      t: Math.round(__t2 - __t0),
      src: JSON.parse(localStorage.getItem('src2') || '[0]')[0],
      updating: /mise à jour/i.test(document.getElementById('info').innerText),
    }));
    ok(
      'opening, silent source bypassed ' + JSON.stringify(B),
      B.n === 3 && B.ok && B.t < 4500 && B.src === 2 && !B.updating,
    );
    await q.close();
  },
};
