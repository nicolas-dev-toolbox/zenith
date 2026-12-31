import * as T from 'three';
import * as X from './gfx.js';
import { $ } from './base.js';
import { height } from './gfx.js';
import { now } from './now.js';

/* Rendering */
export const canvas = $('cv');
export const renderer = new T.WebGLRenderer({
  canvas: canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
export const scene = new T.Scene();
export const camera = new T.PerspectiveCamera(50, 1, 0.3, 4800);
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
export const sun = new T.DirectionalLight('#fff', 3);
export const ambient = new T.HemisphereLight('#fff', '#998', 1.2);
scene.fog = new T.Fog('#cde', 420, 1900);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -60,
  right: 60,
  top: 60,
  bottom: -60,
  near: 20,
  far: 520,
});
sun.shadow.bias = -0.0012;
sun.shadow.normalBias = 0.5;
scene.add(sun, sun.target, ambient, X.sky, X.land, X.water);
export const TIER = [
  {
    pr: 1,
    grass: 900,
    sh: 1024,
    ev: 4,
  },
  {
    pr: 1.5,
    grass: 3200,
    sh: 1536,
    ev: 3,
  },
  {
    pr: 2,
    grass: 7000,
    sh: 2048,
    ev: 2,
  },
];
/* Plants */
export const dummy = new T.Object3D();
export const tint = new T.Color();
export const tint2 = new T.Color();
export const inst = (g, m, n, sh = true) => {
  const i = new T.InstancedMesh(g, m, n);
  i.castShadow = sh;
  i.receiveShadow = true;
  i.frustumCulled = false;
  scene.add(i);
  return i;
};
export const slope = (x, z) =>
  Math.hypot(height(x + 1.4, z) - height(x - 1.4, z), height(x, z + 1.4) - height(x, z - 1.4)) / 2.8;
/* Gestures */
export const eye = {
  yaw: 0.75,
  pit: 0.5,
  d: 185,
  x: 2,
  z: 4,
  y: 4,
  ty: 0.75,
  tp: 0.5,
  td: 165,
  tx: 2,
  tz: 4,
};
export const pointA = new T.Vector3();
export const pointB = new T.Vector3();
export const chasePoint = new T.Vector3();
export const lim = (x, z) => [Math.max(-218, Math.min(218, x)), Math.max(-218, Math.min(218, z))];
export const alt = (x, z) => (Math.abs(x) < 219 && Math.abs(z) < 219 ? height(x, z) : -9);
now.wantFov = 60;
export const fovs = () => (innerWidth < innerHeight ? [64, 46] : [50, 36]);
