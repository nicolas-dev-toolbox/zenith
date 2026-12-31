import * as T from 'three';
import { TAU, pick, rand } from './base.js';
import { U } from './gfx.js';
import { scene, tint2 } from './stage.js';

/* Particles */
export const PARTICLES = 1100;
export const particles = {
  p: new Float32Array(PARTICLES * 3),
  v: new Float32Array(PARTICLES * 3),
  c: new Float32Array(PARTICLES * 4),
  s: new Float32Array(PARTICLES),
  l: new Float32Array(PARTICLES),
  m: new Float32Array(PARTICLES),
  g: new Float32Array(PARTICLES),
  z: new Float32Array(PARTICLES),
  i: 0,
};
export const particleShape = new T.BufferGeometry();
particleShape.setAttribute('position', new T.BufferAttribute(particles.p, 3));
particleShape.setAttribute('c', new T.BufferAttribute(particles.c, 4));
particles.e = Float32Array.from(
  {
    length: PARTICLES,
  },
  () => rand(),
);
particleShape.setAttribute('e', new T.BufferAttribute(particles.e, 1));
particleShape.setAttribute('s', new T.BufferAttribute(particles.s, 1));
export const particleMaterial = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    k: {
      value: 600,
    },
    uNight: U.uNight,
    uNoise: U.uNoise,
    uSunCol: U.uSunCol,
    uHor: U.uHor,
    uT: U.uT,
  },
  vertexShader:
    'attribute vec4 c;attribute float s,e;uniform float k;varying vec4 q;varying float vE,vS;void main(){q=c;vE=e;vS=s;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(420.,s*k/max(.6,-m.z));}',
  fragmentShader: `varying vec4 q;varying float vE,vS;uniform float uNight,uT;uniform sampler2D uNoise;uniform vec3 uSunCol,uHor;
void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;if(r>1.)discard;float big=smoothstep(1.1,2.2,vS),a;vec3 c=q.rgb;
if(big>0.){float w=vE*6.28+uT*.05;mat2 R2=mat2(cos(w),-sin(w),sin(w),cos(w));vec2 u=R2*p*.42+vE*7.;float n=texture2D(uNoise,u).r*.65+texture2D(uNoise,u*2.3+.3).g*.35;a=smoothstep(1.,.15,r+(n-.5)*1.15)*smoothstep(1.,.7,r);float li=clamp(.62-p.y*.75+(n-.5)*.7,0.,1.);vec3 sh=mix(c*mix(vec3(.52,.58,.68),uHor,.35),c*mix(vec3(1.),uSunCol,.35),li);c=mix(c,sh*mix(1.,.3,uNight),big);a*=.62;}else a=smoothstep(1.,.3,r);
a=mix(smoothstep(1.,.3,r),a,big)*q.a;if(a<.012)discard;gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}`,
});
export const particlePoints = new T.Points(particleShape, particleMaterial);
particlePoints.frustumCulled = false;
particlePoints.renderOrder = 4;
scene.add(particlePoints);
export function puff(x, y, z, vx, vy, vz, c, s, life, g = 0, a = 1, grow = 0) {
  const i = (particles.i = (particles.i + 1) % PARTICLES);
  tint2.set(c);
  particles.p.set([x, y, z], i * 3);
  particles.v.set([vx, vy, vz], i * 3);
  particles.c.set([tint2.r, tint2.g, tint2.b, a], i * 4);
  particles.m[i] = particles.l[i] = life;
  particles.g[i] = g;
  particles.s[i] = s;
  particles.z[i] = grow;
  particles['a' + i] = a;
}
export const burst = (x, y, z, n, cs, v = 9, s = 1.1) => {
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU,
      u = rand();
    puff(
      x,
      y,
      z,
      Math.cos(a) * v * u,
      v * (0.5 + rand()),
      Math.sin(a) * v * u,
      pick(cs),
      s * (0.5 + rand()),
      0.9 + rand() * 0.7,
      -16,
    );
  }
};
export function parts(dt) {
  for (let i = 0; i < PARTICLES; i++) {
    if (particles.l[i] <= 0) {
      if (particles.c[i * 4 + 3]) particles.c[i * 4 + 3] = 0;
      continue;
    }
    particles.l[i] -= dt;
    const j = i * 3;
    particles.v[j + 1] += particles.g[i] * dt;
    particles.p[j] += particles.v[j] * dt;
    particles.p[j + 1] += particles.v[j + 1] * dt;
    particles.p[j + 2] += particles.v[j + 2] * dt;
    particles.s[i] += particles.z[i] * dt;
    particles.c[i * 4 + 3] =
      Math.max(0, Math.min(1, (particles.l[i] / particles.m[i]) * 1.6)) * (particles['a' + i] || 1);
  }
  particleShape.attributes.position.needsUpdate =
    particleShape.attributes.c.needsUpdate =
    particleShape.attributes.s.needsUpdate =
      true;
}
/* Rain, snow, clouds, gulls, islanders */
