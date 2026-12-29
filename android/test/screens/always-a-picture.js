module.exports = {
  title: 'Always-a-picture',
  async run({ openPage, ok }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      N.tracks = () => '{}';
    });
    const r = await q.evaluate(async () => {
      const seenOnes = [],
        img = (n) => ({
          query: {
            pages: {
              1: {
                index: 1,
                title: 'File:' + n,
                imageinfo: [
                  {
                    thumburl: 'data:,x',
                    url: 'data:,x',
                    width: 1200,
                    height: 700,
                    descriptionurl: 'https://commons.wikimedia.org/x',
                    extmetadata: {
                      Categories: { value: 'Aircraft at air shows' },
                      Artist: { value: '<b>A</b>' },
                      LicenseShortName: { value: 'CC BY' },
                    },
                  },
                ],
              },
            },
          },
        });
      const f = N.get;
      N.get = (i, u) => {
        if (/commons/.test(u)) {
          seenOnes.push(decodeURIComponent(u));
          setTimeout(
            () =>
              __cb(
                i,
                200,
                JSON.stringify(
                  /titles=/.test(u)
                    ? img('ok.jpg')
                    : img(/Moose/.test(decodeURIComponent(u)) ? 'Murphy SR3500 Moose.jpg' : 'Piper PA-46 Malibu.jpg'),
                ),
              ),
            5,
          );
        } else f.call(N, i, u);
      };
      const a = await ZENITH.phototype('RV6', 'Même modèle').catch(() => 0),
        b = await ZENITH.exact('MR35', 'Même modèle').catch((e) => 0),
        c = await ZENITH.exact('P337', 'Même modèle').catch(() => 'refus');
      return { a, b, c, vus: seenOnes };
    });
    ok('checked photo of the RV-6', r.a && /A, CC BY/.test(r.a.cr) && /RV-6/.test(r.vus[0]));
    ok('rare model: exact photo', !!r.b);
    ok('neighbour refused', r.c === 'refus');
    await q.close();
  },
};
