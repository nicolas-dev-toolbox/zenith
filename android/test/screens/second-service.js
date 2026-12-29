module.exports = {
  title: 'Second-service',
  async run({ openPage, ok }) {
    const q = await openPage(
      {},
      '__m.air="empty";N.tracks=()=>"{}";const g0=N.get.bind(N);N.get=(i,u)=>{const V=(h,la)=>({hex:h,lat:la,lon:5.44,alt_baro:30000,gs:450,track:90,t:"A320",flight:"X1",seen_pos:0}),R=L=>setTimeout(()=>__cb(i,200,JSON.stringify({ac:L})),5);if(/adsb.fi/.test(u))return R([V("4cb700",43.26)]);if(/flyitaly|adsb.one/.test(u))return R([V("4cb700",43.4),V("4cb701",43.3)]);if(/adsb.lol|opensky|avioadsb/.test(u))return setTimeout(()=>__cb(i,500,""),5);return g0(i,u)}',
    );
    await q.waitForTimeout(2500);
    const n = () =>
      q.evaluate(() => [Object.keys(__dbg.planes).sort().join(), Math.round((__dbg.planes['4cb700'] || {}).lat * 100)]);
    const a = await n();
    await q.waitForTimeout(24000);
    const b = await n();
    const age = await q.evaluate(() => Date.now() - __dbg.planes['4cb701'].seen);
    ok(
      'second service ' + JSON.stringify([a, b, age]),
      a[0] === '4cb700,4cb701' && b[0] === a[0] && b[1] === 4326 && age < 23e3,
    );
    await q.close();
  },
};
