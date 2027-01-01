/* The name of each building, painted above its door. */
import * as T from 'three';
import * as O from './things.js';
import { paint } from './hall.js';
import { PLACES } from './places.js';
import { game } from './saved.js';
import { scene } from './stage.js';

/* Width, height of the board, and where it is on the building: sideways, up, in front. */
const ON = {
  office: [6.4, 1.15, 0, 7.95, 3.3],
  hangar: [9, 1.5, 0, 7.5, 12.35],
  tower: [5.2, 0.9, 3.6, 4.25, 3.2],
  workshop: [4.8, 0.8, -1.6, 3.8, 4.22],
  museum: [7.4, 0.72, 0, 5.68, 4.78],
  cafe: [4.6, 0.8, 0, 4.4, 2.2],
};
const boards = {};
function make(k, name) {
  const [w, h] = ON[k],
    back = game.co[1] === '#ffffff' ? '#123440' : game.co[1],
    map = paint(1024, Math.round((1024 * h) / w), (x, W, H) => {
      x.fillStyle = back;
      x.fillRect(0, 0, W, H);
      x.fillStyle = game.co[2] === back ? '#ffffff' : game.co[2];
      x.fillRect(0, H * 0.9, W, H * 0.1);
      let f = H * 0.68;
      const font = () => (x.font = `800 ${f}px Gabarito,sans-serif`);
      font();
      while (x.measureText(name).width > W * 0.92 && f > 20) ((f -= 4), font());
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = light(back) ? '#123440' : '#fffaf0';
      x.fillText(name, W / 2, H * 0.48);
    });
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4 }),
  );
}
export const light = (c) => {
  const n = parseInt(c.slice(1), 16);
  return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150;
};
/** After a move, a new name or new colours. */
export function hangBoards() {
  for (const p of PLACES) {
    const t = game.things.find((q) => q.k === p.thing),
      name = p.name(),
      key = name + game.co.join();
    let b = boards[p.thing];
    if (b && (!t || b.key !== key)) {
      scene.remove(b.m);
      b.m.geometry.dispose();
      b.m.material.map.dispose();
      b.m.material.dispose();
      b = boards[p.thing] = null;
    }
    if (!t) continue;
    if (!b) {
      b = boards[p.thing] = { key, m: make(p.thing, name) };
      scene.add(b.m);
    }
    const [, , x, y, z] = ON[p.thing],
      s = O.T_[t.k].gr ? 1 + ((t.l || 1) - 1) * 0.16 : 1,
      c = Math.cos(t.r || 0),
      q = Math.sin(t.r || 0);
    b.m.scale.setScalar(s);
    b.m.position.set(t.x + (x * c + z * q) * s, t.y + y * s, t.z + (z * c - x * q) * s);
    b.m.rotation.y = t.r || 0;
  }
}
