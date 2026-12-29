module.exports = {
  title: 'Wrong-picture',
  async run({ openPage, ok, snap, catalogue }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    const px = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    await q.evaluate(
      ([c, px]) => {
        Live.apply(c);
        const f = N.get;
        N.get = (i, u) => {
          if (/commons.wikimedia/.test(u)) {
            const n = /titles=/.test(u) ? 'un' : 'deux';
            setTimeout(
              () =>
                __cb(
                  i,
                  200,
                  JSON.stringify({
                    query: {
                      pages: {
                        1: {
                          index: 1,
                          title: 'File:Piper PA-28R Arrow.jpg',
                          imageinfo: [
                            {
                              thumburl: px + '#/' + n + '.jpg',
                              url: px,
                              width: 1200,
                              height: 700,
                              descriptionurl: 'https://commons.wikimedia.org/x',
                              extmetadata: {
                                Categories: { value: 'Piper aircraft' },
                                Artist: { value: 'A' },
                                LicenseShortName: { value: 'CC BY' },
                              },
                            },
                          ],
                        },
                      },
                    },
                  }),
                ),
              5,
            );
          } else if (/wikipedia|planespotters/.test(u)) setTimeout(() => __cb(i, 404, ''), 5);
          else f.call(N, i, u);
        };
        const t = Date.now();
        Col.plane({ id: '3c0001', type: 'P28R', call: '', reg: 'F-GABC', alt: 900, d: 2 }, t);
        Col.plane({ id: '3c0002', type: 'C172', call: '', reg: 'F-GABD', alt: 900, d: 2 }, t);
        Col.game().q = [];
        Hangar.open({ plane: { id: '3c0001', type: 'P28R', call: '', reg: 'F-GABC', track: 90 } });
      },
      [catalogue(), px],
    );
    await q.waitForSelector('#hv img');
    await q.waitForSelector('#hfx:not([hidden])');
    await snap(q, 'signaler');
    const im = () => q.evaluate(() => (document.querySelector('#hv img') || {}).src || '');
    const a = await im();
    await q.click('#hfx');
    await q
      .waitForFunction(
        (a) => {
          const i = document.querySelector('#hv img');
          return i && i.src !== a;
        },
        a,
        { timeout: 4000 },
      )
      .catch(() => 0);
    const b = await im();
    ok('reported photo replaced ' + a.slice(-7) + ' > ' + b.slice(-8), /un\.jpg/.test(a) && /deux\.jpg/.test(b));
    await q.evaluate(() => {
      Hangar.close();
      Hangar.open({ plane: { id: '3c0002', type: 'C172', call: '', reg: 'F-GABD', track: 90 } });
    });
    await q.waitForTimeout(500);
    await q.evaluate(() => document.getElementById('hfx').click());
    await q.waitForTimeout(500);
    ok(
      'reported 3D model removed, even after a catalogue update',
      await q.evaluate((c) => {
        const x = !MODELS.C172 && !document.getElementById('hp');
        Live.apply(c);
        return x && !MODELS.C172 && Rejected.n() === 2;
      }, catalogue()),
    );
    ok('card still there', await q.evaluate(() => Col.has('t', 'C172') && Col.has('t', 'P28R')));
    await q.close();
  },
};
