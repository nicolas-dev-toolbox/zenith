module.exports = {
  title: 'Empty sky, no internet, silent service, fallback',
  async run({ openPage, ok }) {
    for (const [m, t] of [
      ['empty', /Ciel dégagé[\s\S]*missions/],
      ['off', /Pas d.internet/],
      ['service', /Relevé en attente[\s\S]*ne répond pas/],
      ['fallback', /A320neo/],
    ]) {
      const q = await openPage({}, '__m.air="' + m + '";N.tracks=()=>"{}"');
      if (m === 'off' || m === 'service') await q.waitForTimeout(13500);
      ok('state ' + m, t.test(await q.locator('#info').innerText()));
      await q.close();
    }
  },
};
