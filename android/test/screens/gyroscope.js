module.exports = {
  title: 'Gyroscope',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
      window.__a = [0, 0];
      window.__cap = [];
      N.sensors = (v) => __cap.push(v);
      N.rot = () => {
        const [x, y] = __a.map((v) => v / 57.3),
          b = 1.1,
          c = Math.cos,
          s = Math.sin,
          multiplier = (A, B) =>
            [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));
        return (
          multiplier(
            multiplier(
              [
                [1, 0, 0],
                [0, c(b), -s(b)],
                [0, s(b), c(b)],
              ],
              [
                [c(y), 0, s(y)],
                [0, 1, 0],
                [-s(y), 0, c(y)],
              ],
            ),
            [
              [1, 0, 0],
              [0, c(x), -s(x)],
              [0, s(x), c(x)],
            ],
          )
            .flat()
            .join(',') + ',3'
        );
      };
    });
    await q.evaluate(() => {
      Col.plane({ id: 'g1', type: 'GLF6', call: '', reg: 'X', alt: 3000, d: 2 }, Date.now());
      Col.game().q = [];
      Hangar.open({ card: ['t', 'GLF6'] });
    });
    await q.waitForTimeout(700);
    const L = () =>
      q.evaluate(() => {
        const t = document.getElementById('rc').style.transform.match(/-?[\d.]+/g) || [0, 180];
        return {
          x: +t[0],
          y: t[1] - 180,
          hs: document.querySelector('.ho').style.getPropertyValue('--hs'),
          lum: getComputedStyle(document.querySelector('.ho'), ':before').transform,
        };
      });
    const z = await L();
    await q.evaluate(() => (__a = [0, 14]));
    await q.waitForTimeout(500);
    const d = await L();
    await q.evaluate(() => (__a = [14, 0]));
    await q.waitForTimeout(500);
    const h = await L();
    await snap(q, 'gyro');
    await q.evaluate(() => (__a = [0, 0]));
    await q.waitForTimeout(700);
    const f = await L();
    await q.evaluate(() => document.getElementById('rn').click());
    await q.waitForTimeout(300);
    const cap = await q.evaluate(() => __cap);
    ok(
      'gyroscope ' + JSON.stringify([z, d, h, f, cap]),
      d.y > 4 &&
        Math.abs(d.x) < 2 &&
        h.x < -3 &&
        Math.abs(h.y) < 3 &&
        d.lum !== z.lum &&
        Math.abs(f.x) < 2 &&
        Math.abs(f.y) < 2 &&
        cap[0] === true &&
        cap.at(-1) === false,
    );
    await q.close();
  },
};
