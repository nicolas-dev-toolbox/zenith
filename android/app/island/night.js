/* The lights of the aircraft: red and green at the wing tips, white at the tail, a red beacon, and a landing light in flight. */
import * as T from 'three';
import { U } from './gfx.js';
import { shown } from './models.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { scene } from './stage.js';

const MOST = 90,
  spots = new T.BufferGeometry(),
  place = new T.BufferAttribute(new Float32Array(MOST * 3), 3),
  tint = new T.BufferAttribute(new Float32Array(MOST * 4), 4);
spots.setAttribute('position', place);
spots.setAttribute('c', tint);
const points = new T.Points(
  spots,
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { k: { value: 600 } },
    vertexShader:
      'attribute vec4 c;uniform float k;varying vec3 q;void main(){q=c.rgb;vec4 m=modelViewMatrix*vec4(position,1.);m.z+=.6;gl_Position=projectionMatrix*m;gl_PointSize=clamp(c.a*k/max(.6,-m.z),5.,260.);}',
    fragmentShader:
      'varying vec3 q;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)*.8+smoothstep(.24,.0,r);a*=smoothstep(1.,.8,r);gl_FragColor=vec4(q*a,a);}',
  }),
);
points.frustumCulled = false;
points.renderOrder = 6;
scene.add(points);

/* Where they are on a model: the ends of its wings, its tail, its nose, its top. Looked for once. */
const v = new T.Vector3(),
  toModel = new T.Matrix4();
function ends(g) {
  if (g.userData.ends) return g.userData.ends;
  const E = {};
  g.updateMatrixWorld(true);
  const inverse = new T.Matrix4().copy(g.matrixWorld).invert();
  const keep = (k, better) => {
    if (!E[k] || better(v, E[k])) E[k] = v.clone();
  };
  g.traverse((o) => {
    if (!o.isMesh || o.material?.name === 'prop' || !o.geometry?.attributes.position) return;
    const p = o.geometry.attributes.position,
      step = Math.max(1, Math.floor(p.count / 3000));
    toModel.multiplyMatrices(inverse, o.matrixWorld);
    for (let i = 0; i < p.count; i += step) {
      v.fromBufferAttribute(p, i).applyMatrix4(toModel);
      keep('left', (a, b) => a.x > b.x);
      keep('right', (a, b) => a.x < b.x);
      keep('tail', (a, b) => a.z < b.z);
      keep('nose', (a, b) => a.z > b.z);
      keep('top', (a, b) => a.y > b.y);
    }
  });
  return (g.userData.ends = E);
}
let n = 0;
function light(g, at, r, gr, b, size) {
  if (n >= MOST || !at) return;
  v.copy(at).applyMatrix4(g.matrixWorld);
  place.setXYZ(n, v.x, v.y, v.z);
  tint.setXYZW(n++, r, gr, b, size);
}
function dress(g, t, phase, flying, night) {
  /* In a figure the aircraft has turned since the last picture. */
  if (flying) g.updateWorldMatrix(true, false);
  const E = ends(g),
    on = Math.max(night, flying ? 0.55 : 0),
    flash = (t + phase) % 1.3;
  light(g, E.left, on, 0.06 * on, 0.04 * on, 0.9);
  light(g, E.right, 0.05 * on, on, 0.25 * on, 0.9);
  light(g, E.tail, 0.8 * on, 0.8 * on, 0.75 * on, 0.7);
  if (flash < 0.16) light(g, E.top, on, 0.1 * on, 0.06 * on, 1.7);
  if (!flying) return;
  if ((flash > 0.5 && flash < 0.56) || (flash > 0.66 && flash < 0.72))
    for (const e of [E.left, E.right]) light(g, e, on, on, on, 2);
  light(g, E.nose, night, 0.93 * night, 0.78 * night, 3.2);
}
/* The landing light of the aircraft flown also lights the ground and the sea. */
let borrowed = null;
function beam(m, night) {
  const last = U.uLamps.value[11];
  if (!m || night < 0.2) {
    if (borrowed) last.copy(borrowed);
    borrowed = null;
    return;
  }
  borrowed ||= last.clone();
  last.set(m.position.x + Math.sin(m.rotation.y) * 9, m.position.y - 3, m.position.z + Math.cos(m.rotation.y) * 9, 1.1);
}
export function aircraftLights(t) {
  const night = Math.min(1, U.uNight.value * 1.3),
    flown = now.flight?.p.m;
  n = 0;
  points.visible = now.view !== 'hall' && (night > 0.1 || !!flown);
  if (!points.visible) return;
  let phase = 0;
  for (const k in shown) {
    const g = shown[k];
    phase += 0.37;
    if (!g.visible || !g.parent || k === 'sputnik' || (!EXPO[k]?.mine && g !== flown)) continue;
    dress(g, t, phase, g === flown, night);
  }
  beam(flown, night);
  spots.setDrawRange(0, n);
  place.needsUpdate = tint.needsUpdate = true;
  points.material.uniforms.k.value = innerHeight * now.pr;
}
