module.exports = {
  title: 'Space-notification',
  async run({ openPage, ok, snap }) {
    const q = await openPage({ theme: 'ciel', withCards: 1 }, '__m.air="empty";N.tracks=()=>"{}"');
    await q.waitForTimeout(900);
    for (const [dt, name] of [
      [240, 'dans 4 min'],
      [-300, 'il y a 5 min'],
      [-7200, 'il y a 2 h'],
    ]) {
      const R = await q.evaluate(async (dt) => {
        const D = __dbg,
          s = D.s.sats.find((z) => /R\/B|DEB/.test(z.raw || '')) || D.s.sats[0],
          o = { lat: 0, lon: 0, alt: 50 },
          g = Sky.sat(s, o, Date.now() + dt * 1e3);
        __loc({ lat: g.lat, lon: g.lon, alt: 50 });
        localStorage.setItem('satVu', Date.now());
        N.takeTarget = () => s.id;
        __target();
        await new Promise((z) => setTimeout(z, 900));
        return {
          nom: s.name,
          hg: !document.getElementById('hg').hidden,
          h2: document.getElementById('hg').innerText.slice(0, 60),
          t: document.getElementById('toast').textContent,
          i: document.getElementById('info').innerText.replace(/\n/g, ' ').slice(0, 230),
        };
      }, dt);
      ok(
        'space alert ' + name + ' ' + JSON.stringify(R),
        dt > -900 ? !R.hg && R.i.includes(R.nom) && /dans 4|il y a 5|il y a 4/.test(R.i) : R.hg && /passé/.test(R.t),
      );
      await snap(q, 'esp' + dt);
    }
    await q.close();
  },
};
