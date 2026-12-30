/* Runs in a Worker, after satellite.min.js and sky.js: passes of each satellite, without holding up the screen. Started by main/passes.js. */
onmessage = function (e) {
  var asked = e.data,
    found = [];
  asked.s.forEach(function (rec) {
    try {
      Sky.overflights(rec, asked.o, asked.a, asked.b, asked.r).forEach(function (pass) {
        found.push([rec.id, pass]);
      });
    } catch (x) {}
  });
  postMessage({ n: asked.n, R: found });
};
