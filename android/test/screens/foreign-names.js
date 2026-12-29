module.exports = {
  title: 'Foreign-names',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel' }, () => {
      __m.air = 'empty';
      N.tracks = () => '{}';
    });
    const R = await q
      .evaluate(async () => {
        const m = (s) => unescape(encodeURIComponent(s)),
          L = [
            'Kraków',
            'Málaga',
            'Iași',
            'Łódź',
            'São Paulo',
            'Košice',
            'İzmir',
            'Tromsø',
            'Genève',
            'Besançon',
            'Âge',
            'ÎLE À VACHE',
            'Château',
            'Québec – Montréal',
            'Zürich',
          ],
          wrongOnes = [];
        for (const s of L) {
          if (clean(s) !== s) wrongOnes.push('abîmé ' + s);
          if (clean(m(s)) !== s) wrongOnes.push('non réparé ' + s + ' ' + clean(m(s)));
          if (clean(m(m(s))) !== s) wrongOnes.push('double ' + s);
        }
        const w = new TextDecoder('windows-1252').decode(new TextEncoder().encode('Łódź'));
        if (clean(w) !== 'Łódź') wrongOnes.push('1252 ' + clean(w));
        if (city('M\ufffdlaga', 'AGP') !== 'Málaga' && city('M\ufffdlaga', 'AGP').indexOf('\ufffd') >= 0)
          wrongOnes.push('AGP ' + city('M\ufffdlaga', 'AGP'));
        if (city('Warsaw', 'WAW') !== 'Varsovie') wrongOnes.push('WAW');
        if (/Ã|Â[^a-z]|&amp;/.test(JSON.stringify(AIRLINES))) wrongOnes.push('compagnies');
        await document.fonts.ready;
        const F = [...document.fonts].filter((f) => f.unicodeRange !== 'U+0-10FFFF');
        for (const f of F) await f.load().catch((e) => wrongOnes.push(f.family + ' ' + e));
        const c = document.createElement('canvas').getContext('2d');
        for (const f of ['Anybody', 'B612', 'Schibsted', 'Spartan', 'Mona', 'Archivo', 'Hanken'])
          for (const ch of 'łčşőěİșżğđ') {
            c.font = '40px ' + f + ',monospace';
            const a = c.measureText(ch).width;
            c.font = '40px ' + f + ',serif';
            if (a !== c.measureText(ch).width) wrongOnes.push(f + ' sans ' + ch);
          }
        document.body.insertAdjacentHTML(
          'beforeend',
          '<div style="position:fixed;inset:0;z-index:99;background:#fff;color:#000;padding:16px">' +
            ['Anybody', 'B612', 'Schibsted', 'Spartan', 'Mona', 'Archivo', 'Hanken']
              .map((f) => '<p style="font:700 27px ' + f + ';margin:0 0 14px">Kraków Łódź Iași Košice İzmir Győr</p>')
              .join('') +
            '</div>',
        );
        return wrongOnes;
      })
      .catch((e) => [String(e)]);
    ok('foreign names well written ' + R.join(' ; '), !R.length);
    await snap(q, 'accents');
    await q.close();
  },
};
