module.exports = {
  title: 'Empty-list',
  async run({ openPage, ok, snap }) {
    for (const testCase of ['autre', 'tous', 'seul', 'partiel']) {
      const q = await openPage(
        {},
        '__m.air="empty";N.tracks=()=>"{}";window.__cas="' +
          testCase +
          '";const g0=N.get.bind(N);N.get=(i,u)=>{const V=n=>JSON.stringify({ac:Array.from({length:n},(_,k)=>({hex:"4cb70"+k,lat:43.26+k*.01,lon:5.44,alt_baro:30000,gs:450,track:90,t:"A320",flight:"X"+k,seen_pos:0}))}),R=(c,b)=>setTimeout(()=>__cb(i,c,b),5);if(/adsb.fi/.test(u))return R(200,V(__cas==="partiel"?1:0));if(/adsb.lol.v2/.test(u))return __cas==="seul"?R(500,""):R(200,V(__cas==="autre"?4:__cas==="partiel"?8:0));if(/avioadsb/.test(u))return __cas==="seul"?R(-1,""):R(200,V(__cas==="partiel"?8:0));if(/adsb.one/.test(u)&&__cas==="partiel")return R(200,V(8));return g0(i,u)}',
      );
      await q.waitForTimeout(1500);
      if (testCase === 'partiel') {
        await q.evaluate(() => {
          const d = Date.now;
          Date.now = () => d() + 7e4 * 5;
        });
        await q.waitForTimeout(7500);
      }
      const R = await q.evaluate(() => ({
        n: Object.keys(__dbg.planes).length,
        src: JSON.parse(localStorage.getItem('src2') || '[0]')[0],
        t: document.getElementById('info').innerText.replace(/\s+/g, ' ').slice(0, 150),
      }));
      ok(
        'empty list, ' + testCase + ' ' + JSON.stringify(R),
        testCase === 'autre'
          ? R.n === 4 && R.src === 2
          : testCase === 'partiel'
            ? R.n === 8 && R.src > 0
            : R.n === 0 && (testCase === 'tous' ? /vérifié sur 3 services/ : /un seul service/).test(R.t),
      );
      if (testCase === 'tous') await snap(q, 'vide');
      await q.close();
    }
  },
};
