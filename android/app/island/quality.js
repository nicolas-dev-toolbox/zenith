import { now } from './now.js';
import { plantAll } from './plants.js';
import { game } from './saved.js';
import { TIER, camera, renderer, sun } from './stage.js';

now.tier = 1;
now.pr = 1;
now.forced = 0;
export function quality(q) {
  now.tier = q;
  const c = TIER[q];
  now.pr = Math.min(devicePixelRatio || 1, c.pr);
  renderer.setPixelRatio(now.pr);
  sun.shadow.mapSize.set(c.sh, c.sh);
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
  renderer.shadowMap.needsUpdate = true;
  size();
  if (game.mat) plantAll();
}
export function size() {
  const w = innerWidth,
    h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = now.wantFov;
  camera.updateProjectionMatrix();
}
addEventListener('resize', size);

/* Plants */
