module.exports = {
  title: '3d-everywhere',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    const R = await q.evaluate(async (c) => {
      Live.apply(c);
      __dbg.ingest([
        {
          hex: '4d0001',
          lat: 43.31,
          lon: 5.42,
          alt_geom: 30000,
          gs: 440,
          track: 90,
          t: 'B38M',
          flight: 'AAB123',
          r: 'T-1',
        },
      ]);
      ZENITH.select('4d0001');
      ZENITH.paint();
      const g = () => ({
        d3: document.getElementById('ph').className,
        src: (document.getElementById('im').src || document.querySelector('#ph img').src || '').slice(0, 22),
      });
      for (let i = 0; i < 80 && !/^data:image/.test(g().src); i++) await new Promise((r) => setTimeout(r, 250));
      const skyPage = g();
      Col.plane({ id: '4d0001', type: 'B38M', call: 'AAB123', reg: 'T-1', alt: 9000, d: 2 }, Date.now());
      Col.pic('4d0001', 'https://t.plnspttrs.net/x.jpg', 'C', 'https://x');
      Col.game().q = [];
      return skyPage;
    }, catalogue());
    await snap(q, 'ciel3d');
    await q.evaluate(() => {
      Hangar.open({});
      const b = [...document.querySelectorAll('#hs button')].find((b) => /Journal/.test(b.textContent));
      b.click();
    });
    await q.waitForTimeout(500);
    const J = await q.evaluate(() => [...document.querySelectorAll('#hg .hr img')].map((i) => i.src).join());
    await snap(q, 'journal3d');
    ok('3D partout ' + JSON.stringify([R, J.slice(0, 120)]), /d3/.test(R.d3) && /BLC-B38M/.test(J));
    await q.close();
  },
};
