// Close-up of the nose and windows (3 angles): shows the holes the sheet hides.
//   node tools/nose.js <output.jpg> <file.glb> [other.glb ...]     4 at most per image advised
const path = require('path'),
  { openModelPage, writeImage } = require('./model-page');
const [out, ...G] = process.argv.slice(2);
(async () => {
  const file = (address) => {
      const model = /^\/x3d\/g(\d+)\.glb$/.exec(address);
      return model && G[+model[1]];
    },
    { page: p, close } = await openModelPage({ file });
  const u = await p.evaluate(
    async (G) => {
      const T = Plane.T,
        W = 560,
        H = 420,
        K = document.createElement('canvas');
      K.width = W * 3;
      K.height = H * G.length;
      const x = K.getContext('2d');
      const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      R.setSize(W, H);
      R.setClearColor('#bcd');
      for (let i = 0; i < G.length; i++) {
        const M = await Plane.modelOf({ x: 'g' + i });
        const s = new T.Scene();
        s.add(M.o);
        s.add(new T.HemisphereLight('#fff', '#778', 2.2));
        const d = new T.DirectionalLight('#fff', 2.5);
        d.position.set(3, 6, 4);
        s.add(d);
        const z = M.box.getSize(new T.Vector3()),
          c = M.box.getCenter(new T.Vector3());
        let n = 0;
        const e = Math.min(z.x, z.z * 1.2);
        for (const [v, a] of [
          [[1, 0.25, 0.75], 0.62],
          [[0.7, 0.5, -1], 0.55],
          [[1, 0.1, 0.05], 0.62],
        ]) {
          const cam = new T.PerspectiveCamera(24, W / H, 0.1, 900),
            t = new T.Vector3(c.x + z.x * 0.32, M.box.min.y + z.y * 0.45, 0);
          cam.position.copy(new T.Vector3(...v).normalize().multiplyScalar(e * a * 2.0)).add(t);
          cam.lookAt(t);
          R.render(s, cam);
          x.drawImage(R.domElement, n++ * W, i * H);
        }
        x.fillText(G[i], 5, i * H + 12);
        s.remove(M.o);
      }
      return K.toDataURL('image/jpeg', 0.85);
    },
    G.map((f) => path.basename(f)),
  );
  writeImage(out, u);
  await close();
})();
