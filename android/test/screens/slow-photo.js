module.exports = {
  title: 'Slow-photo',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    await q.evaluate((c) => {
      Live.apply(c);
      const t = Date.now();
      Col.plane({ id: '39d4', type: 'DA42', call: 'EJU12AB', reg: 'F-HDAF', alt: 900, d: 3 }, t);
      Col.game().q = [];
      window.__g = N.get;
      N.get = () => {};
      (Hangar.open({ plane: { id: '', type: 'DA42', call: 'EJU12AB', reg: '', track: 90 } }),
        setTimeout(() => document.querySelector('#hp [data-m=photo]').click(), 30));
    }, catalogue());
    await q.waitForTimeout(400);
    ok(
      'waiting: picture of the model, no wheel or text',
      await q.evaluate(() => {
        const a = document.querySelector('.hat'),
          i = a && a.querySelector('img');
        return !!i && i.naturalWidth > 0 && !a.querySelector('i') && document.getElementById('hm').textContent === '';
      }),
    );
    await snap(q, 'attente-photo');
    ok(
      'a small aircraft is never "easyJet"',
      await q.evaluate(
        () =>
          !/easyJet/i.test(document.querySelector('.ft').innerText) &&
          sureAirline('A320', 'EJU') === 'EJU' &&
          sureAirline('DA42', 'EJU') === '',
      ),
    );
    await q.waitForTimeout(6300);
    ok(
      'long wait: the model in clear, the search goes on',
      await q.evaluate(
        () => !!document.querySelector('.hat img') && /en attendant/.test(document.getElementById('hm').textContent),
      ),
    );
    await q.evaluate(() => {
      N.get = __g;
      Hangar.close();
    });
    await q.waitForTimeout(200);
    await q.evaluate(() => {
      const G = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      ZENITH.phototype = () => new Promise((r) => setTimeout(() => r({ src: G, cr: 'Test' }), 7500));
      Object.keys(Col.all('v')).forEach((i) => delete Col.all('v')[i]);
      (Hangar.open({ plane: { id: '', type: 'DA42', call: 'EJU12AB', reg: '', track: 90 } }),
        setTimeout(() => document.querySelector('#hp [data-m=photo]').click(), 30));
    });
    await q.waitForTimeout(8300);
    ok(
      'photo arrived late: it replaces the wait',
      await q.evaluate(
        () =>
          !!document.querySelector('#hv>img') &&
          !document.querySelector('.hat') &&
          document.getElementById('hm').textContent === '',
      ),
    );
    await q.evaluate(() => {
      Object.keys(localStorage)
        .filter((k) => /^(ph|w4|w5|cm4|ex2):/.test(k))
        .forEach((k) => localStorage.removeItem(k));
      N.get = (i) => setTimeout(() => __cb(i, 500, ''), 5);
      ZENITH.phototype = () => Promise.reject();
      (Hangar.open({ plane: { id: '', type: 'DA42', call: 'EJU12AB', reg: '', track: 90 } }),
        setTimeout(() => document.querySelector('#hp [data-m=photo]').click(), 30));
    });
    await q
      .waitForFunction(
        () => {
          const b = document.querySelector('#hp .on');
          return b && b.dataset.m === '3d' && /Pas de photo/.test(document.getElementById('toast').textContent);
        },
        null,
        { timeout: 12000 },
      )
      .catch(() => {});
    {
      const f = await q.evaluate(() =>
        [
          document.querySelector('#hp .on').dataset.m,
          document.getElementById('hm').textContent,
          document.getElementById('toast').textContent,
          !!document.querySelector('#hv>img'),
        ].join(),
      );
      ok('every source failed: the 3D model ' + f, /^3d/.test(f));
    }
    await q.evaluate(() => localStorage.removeItem('col'));
    await q.close();
  },
};
