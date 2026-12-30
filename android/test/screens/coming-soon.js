module.exports = {
  title:
    'An aircraft is about to enter: its own picture, a countdown that never freezes, names that do not cover each other',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel', radius: 25 }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    /* Two light aircraft side by side north of the circle, heading south, and an easyJet that passed earlier. */
    await q.evaluate(() => {
      const past = Col.all('v');
      past.abc001 = { type: 'A319', call: 'EJU12AB', n: 1, f: Date.now() - 4e5, l: Date.now() - 3e5, d: 1.1 };
      const { lat, lon } = __dbg.s.me,
        t0 = Date.now();
      window.__send = () => {
        const go = (Date.now() - t0) / 1000;
        __dbg.ingest(
          ['VIRU', 'G2CA'].map((t, i) => ({
            hex: 'fb000' + i,
            flight: '',
            t,
            lat: lat + 0.1 - (go * 110) / 216000,
            lon: lon - 0.03 + 0.05 * i,
            alt_geom: 3000,
            gs: 110,
            track: 180,
            seen_pos: 0,
          })),
        );
      };
      __send();
      __send();
      ZENITH.redraw();
      window.__names = [];
      const write = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (s, x, y) {
        if (/\d\u00a0km$/.test(s) && s.length > 6)
          __names.push([s, x, y, x + this.measureText(s).width, parseFloat(this.font.match(/(\d+)px/)[1])]);
        return write.apply(this, arguments);
      };
    });
    await q.waitForTimeout(1500);
    const read = () =>
      q.evaluate(() => ({
        title: document.getElementById('title').getAttribute('aria-label'),
        sub: document.getElementById('sub').textContent,
        picture: (document.getElementById('im').getAttribute('src') || '').slice(-60),
      }));
    const first = await read();
    await snap(q, 'coming');
    ok('announced: ' + JSON.stringify(first), /^Dans \d+/.test(first.title) && /Virus|Cabri/.test(first.sub));
    ok('its own picture, not the last pass', !/EZY|A319/.test(first.picture));
    const names = await q.evaluate(() => {
      __names.length = 0;
      ZENITH.redraw();
      return new Promise((done) => setTimeout(() => done(__names.slice()), 300));
    });
    const last = Object.values(Object.fromEntries(names.map((n) => [n[0], n]))),
      apart = (a, b) => a[1] > b[3] || b[1] > a[3] || Math.abs(a[2] - b[2]) >= Math.min(a[4], b[4]);
    ok('two names shown: ' + last.map((n) => n[0]), last.length === 2);
    ok('names apart ' + JSON.stringify(last), last.length < 2 || apart(last[0], last[1]));
    await q.waitForTimeout(4000);
    const later = await read(),
      seconds = (r) => +(r.title.match(/(\d+)\D*$/) || [])[1];
    ok('counts down: ' + first.title + ' then ' + later.title, seconds(later) < seconds(first));
    /* No news for a minute: nothing is announced any more. */
    await q.evaluate(() => {
      Object.values(__dbg.planes).forEach((p) => (p.t -= 60000));
      ZENITH.redraw();
    });
    await q.waitForTimeout(1300);
    const lost = await read();
    ok('signal lost, no countdown: ' + lost.title, !/^Dans/.test(lost.title));
    await q.close();
  },
};
