/* From a type of aircraft to its model on the island. */
import * as T from 'three';
import { wornBy } from './cards.js';
import { model } from './models.js';
import { EXPO, sputnik } from './museum.js';

const textures = new T.TextureLoader();
/* The app keeps only its last models: one at a time, copied before the next one is asked for. */
let queue = Promise.resolve();

async function airliner(type, call) {
  const found =
    (call && model3d(type, call)) ||
    whiteModel(type) ||
    model3d(type, 'XXX1') ||
    model3d(type, (wornBy(type) || 'XXX') + '1');
  const def = found ? found.def : MODELS[type];
  let tex;
  if (found && found.file) {
    tex = await textures.loadAsync('airliners/' + def.m + '/liv/' + found.file);
    tex.flipY = false;
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
  }
  return { file: (await Plane.modelOf(def)).o, turned: 1, tex };
}
function sputnikModel(length) {
  const s = sputnik(),
    b = new T.Box3().setFromObject(s),
    q = length / (b.max.z - b.min.z),
    g = new T.Group();
  s.scale.setScalar(q);
  s.position.y = -b.min.y * q * 0.4;
  g.add(s);
  return g;
}
/** type: ICAO code; call: the callsign seen in the sky, for the colours of its airline. */
export function readModel(type, length, call, file) {
  const read = async () => {
    /* A museum machine has its own file, known without the catalogue. */
    const def = file ? { x: file } : MODELS[type],
      heli = GLO[type]?.c === 'H';
    if (def.x) return model('x3d/' + def.x + '.glb', length, { heli });
    const { file: scene, ...how } = await airliner(type, call);
    return model(scene, length, how);
  };
  return (queue = queue.then(read, read));
}
export const readMachine = (k) => {
  const d = EXPO[k];
  return k === 'sputnik' ? sputnikModel(d.e) : readModel(d.type || k, d.e, '', d.mine ? '' : k);
};
