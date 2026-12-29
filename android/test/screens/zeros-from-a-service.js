module.exports = {
  title: 'Zeros-from-a-service',
  async run({ openPage, ok }) {
    for (const testCase of ['secours', 'rien']) {
      const q = await openPage(
        {},
        '__m.air="empty";N.tracks=()=>"{}";window.__cas="' +
          testCase +
          '";window.__u=[];const g0=N.get.bind(N);N.get=(i,u)=>{const V=(z)=>[0,1,2,3].map(k=>Object.assign({hex:"4ca60"+k,lat:43.2+k*.05,lon:5.4+k*.03,alt_baro:9000,seen_pos:0},z?{gs:0,track:0,flight:"",baro_rate:0}:{gs:400,track:90,t:"B738",r:"EI-"+k,flight:"RYR1"+k}));const R=j=>setTimeout(()=>__cb(i,200,JSON.stringify(j)),5);if(/adsb.fi/.test(u)){__u.push(u);return R({ac:V(1)})}if(/api.adsb.lol/.test(u)){__u.push(u);return __cas==="rien"?R({ac:V(1)}):R({ac:V(0)})}if(/adsbdb.com.*aircraft/.test(u)&&__cas==="rien")return setTimeout(()=>__cb(i,404,""),5);return g0(i,u)}',
      );
      await q.waitForTimeout(2500);
      const R = await q.evaluate(() => {
        const P = Object.values(__dbg.planes);
        return {
          n: P.length,
          types: P.filter((p) => p.type === 'B738').length,
          blur: P.filter((p) => p.blur).length,
          v: P.map((p) => p.gs).join(),
          u: __u.length,
          fi: __u.filter((u) => /adsb.lol/.test(u)).length,
          txt: document.getElementById('info').innerText.replace(/\n/g, ' ').slice(0, 160),
        };
      });
      ok(
        'empty reading, ' + testCase + ' ' + JSON.stringify(R),
        R.n === 4 &&
          (testCase === 'secours'
            ? R.types === 4 && !R.blur && R.fi > 0
            : R.blur === 4 && !/\b0\D{0,2}km\/h/.test(R.txt)),
      );
      await q.close();
    }
  },
};
