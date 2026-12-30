module.exports = {
  title: 'Slow phone: the map is drawn before the Hangar is loaded, and a failed image never stops it',
  async run({ ctx, openPage, ok }) {
    /* The scripts that come after app.js arrive three seconds late. */
    await ctx.route(/\/hangar\.js$/, async (route) => {
      await new Promise((done) => setTimeout(done, 3000));
      await route.fallback();
    });
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      const now = Date.now(),
        track = (lat) => [0, 1, 2, 3].map((i) => [lat, 5.4 + i * 0.01, 3000, now - (3 - i) * 8000]);
      N.tracks = () => JSON.stringify({ aa0001: track(43.31), aa0002: track(43.33) });
      N.knownTypes = () => JSON.stringify({ aa0001: ['EC35', 'SAMU13', 'F-HX'], aa0002: ['RFAL', '', ''] });
    });
    /* Images and shapes painted on the map during half a second. */
    const drawn = () =>
      q.evaluate(async () => {
        const map = document.getElementById('cv').getContext('2d');
        let count = 0;
        ['drawImage', 'fill'].forEach((name) => {
          map[name] = function (...a) {
            count++;
            return CanvasRenderingContext2D.prototype[name].apply(this, a);
          };
        });
        await new Promise((done) => setTimeout(done, 500));
        delete map.drawImage;
        delete map.fill;
        return count;
      });
    await q.waitForFunction(() => window.Hangar, null, { timeout: 20000 });
    await q.waitForTimeout(1200);
    const first = await drawn();
    ok('map drawn after a slow start: ' + first, first > 20);
    await q.evaluate(() => {
      const ctx = document.getElementById('cv').getContext('2d'),
        real = ctx.arc;
      let left = 3;
      ctx.arc = function (...a) {
        if (left-- > 0) throw new Error('drawing refused');
        return real.apply(this, a);
      };
    });
    await q.waitForTimeout(900);
    const second = await drawn();
    ok('drawn again after a failure: ' + second, second > 20);
    await q.close();
  },
};
