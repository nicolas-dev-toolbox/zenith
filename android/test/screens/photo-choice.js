module.exports = {
  title: 'Photo-choice',
  async run({ openPage, ok }) {
    const q = await openPage({ img: 'photo' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    const R = await q.evaluate(() => {
      const n = Date.now();
      [
        ['a1', 'B738', 'RYR1'],
        ['a2', 'DR40', ''],
      ].forEach((x, i) => {
        Col.plane({ id: x[0], type: x[1], call: x[2], alt: 3e3, d: 3 }, n - i * 9e3);
        Col.photo(x[1], 'https://x/y.jpg', 'c');
      });
      Hangar.open({ tab: 'col' });
      return [...document.querySelectorAll('.kc[data-go=type]')]
        .filter((b) => /B738|DR40/.test(b.dataset.v))
        .map((b) => (b.querySelector('img') || { getAttribute() {} }).getAttribute('src'));
    });
    ok('cards in 3D despite "Photo" on the Sky ' + R, R.length === 2 && R.every((s) => /^thumbnails/.test(s)));
    await q.close();
  },
};
