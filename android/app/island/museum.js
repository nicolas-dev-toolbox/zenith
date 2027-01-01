// What is displayed and what is chosen: aircraft of the island, machines to restore, styles to unlock.
import * as T from 'three';
import { FADE, LAMPS, U } from './gfx.js';

/* The aircraft of the player are added by cards.js. type: code in the app, e: length on the island, r: rarity, q: parts to find, t: what is read once restored */
export const EXPO = {
  dr1: {
    type: 'DR1',
    n: 'Fokker Dr.I',
    e: 5.4,
    l: 5.8,
    r: 1,
    a: '1917',
    q: ['Rotary engine', 'Wooden propeller', 'Three wings', 'Fabric', 'Red paint'],
    t: 'The triplane of 1917. No original is left: all those you see are replicas.',
  },
  spit: {
    type: 'SPIT',
    n: 'Spitfire',
    e: 7.4,
    l: 9.5,
    r: 1,
    a: '1936',
    q: ['Merlin engine', 'Propeller', 'Elliptical wing', 'Canopy', 'Roundels'],
    t: 'The fighter of 1936, known by its elliptical wings.',
  },
  coni: {
    type: 'CONI',
    n: 'Constellation',
    e: 21,
    l: 34.6,
    r: 2,
    a: '1950',
    q: ['Four engines', 'Triple tail', 'Nose gear', 'Cabin', 'Polished metal'],
    t: 'The “Connie” and its triple tail flew the great routes after the war.',
  },
  f14: {
    type: 'F14',
    n: 'F-14 Tomcat',
    e: 13,
    l: 19.1,
    r: 2,
    a: '1970',
    q: ['Two jet engines', 'Moving wings', 'Radar', 'Arrester hook', 'Paint'],
    t: 'Its wings swept back in flight. The US Navy retired it in 2006.',
  },
  sputnik: {
    n: 'Sputnik 1',
    e: 4,
    l: 3,
    r: 3,
    a: '1957',
    q: ['Polished sphere', 'Radio transmitter', 'Antennas', 'Batteries', 'Seal'],
    t: 'The first satellite in history: 58 cm across, three months in orbit.',
  },
  a225: {
    type: 'A225',
    n: 'Antonov An-225',
    e: 31,
    l: 48,
    r: 3,
    a: '1988',
    q: ['Six jet engines', 'Thirty-two wheels', 'Twin tail', 'Opening nose', 'Paint'],
    t: 'Only one ever flew. It was destroyed in 2022, at Hostomel.',
  },
};
/* What the island can hold: at first, then after each extension. */
export const CAPS = {
  liner: ['Airliners', 1, 1],
  light: ['Light aircraft', 1, 1],
  heli: ['Helicopters', 1, 1],
  special: ['Special aircraft', 1, 1],
  obj: ['Large objects', 35, 20],
  crew: ['Building crews', 1, 1],
  land: ['New land around the island', 1, 1],
};
export const PIECES = Object.keys(EXPO).filter((k) => !EXPO[k].mine);

/* One place, several choices: [name, rarity, colour(s) of the swatch, setting]; the first one is free. */
export const STYLES = {
  water: [
    'Water',
    [
      ['From the climate', 0, '#49d3cf,#0b5c93'],
      ['Emerald', 0, '#7ff0b4,#0c7a5a'],
      ['Mint', 1, '#d2fff0,#3ab7b0'],
      ['Sunset', 2, '#ffb7a8,#8d4a8f'],
      ['Ink', 2, '#5d7bd8,#141a4a'],
      ['Plankton', 3, '#3dfff0,#06283d'],
    ],
  ],
  runway: [
    'Runway',
    [
      ['Tarmac', 0, '#5c636e'],
      ['Dirt', 0, '#c98a5a'],
      ['Meadow', 1, '#86a94a'],
      ['Brick', 1, '#b4543f'],
      ['Lagoon', 2, '#2f9fb0'],
      ['Starry night', 3, '#2b2b63'],
    ],
  ],
  lights: [
    'Runway lights',
    [
      ['Warm', 0, '#ffe9a8'],
      ['Blue¦lights', 0, '#7cc3ff'],
      ['Pink', 1, '#ff8fc0'],
      ['Green¦lights', 1, '#7dffb0'],
      ['Rainbow', 3, '#ff6f61,#f6c445,#3fa7d6'],
    ],
  ],
  air: [
    'In the air',
    [
      ['Nothing', 0, '#dfe7ea'],
      ['Pollen', 0, '#fff2a8'],
      ['Petals', 1, '#f7b7cf'],
      ['Fireflies', 1, '#d8ff7a,#284a2a'],
      ['Bubbles', 2, '#c9f2ff'],
      ['Aurora', 3, '#5dffb8,#6a4bd8'],
      ['Fireworks', 3, '#ff6f61,#ffd24a,#24305e'],
    ],
  ],
  smoke: [
    'Smoke',
    [
      ['White', 0, '#ffffff'],
      ['Red', 0, '#ff6f61'],
      ['Blue', 0, '#3fa7d6'],
      ['Yellow', 0, '#f6c445'],
      ['Green', 1, '#5cbf7a'],
      ['Purple', 1, '#a879d8'],
      ['Rainbow', 3, '#ff6f61,#f6c445,#5cbf7a,#3fa7d6'],
    ],
  ],
  uniform: [
    'Pilot uniform',
    [
      ['Airline colours', 0, '#dfe7ea'],
      ['Captain', 0, '#24305e'],
      ['Desert', 0, '#b98d55'],
      ['Rescue', 1, '#f08a2e'],
      ['Aerobatics', 1, '#c8322b'],
      ['Night flight', 2, '#23272e'],
      ['Gold', 3, '#e0a93a'],
    ],
  ],
  outfit: [
    'Islanders',
    [
      ['Village', 0, '#e8604c,#58b0a6'],
      ['Sailors', 1, '#ffffff,#24457a'],
      ['Mechanics', 1, '#f08a2e,#54616b'],
      ['Pastel', 2, '#f3a9c5,#bfe3f7'],
      ['Golden', 3, '#ffd24a,#c98a1a'],
    ],
  ],
};
/* Paints of the machines, to unlock; those of the museum wait for the end of the restoration. */
const P = (n, L) => [n, [['Original', 0, '#dfe7ea'], ...L]];
Object.assign(STYLES, {
  p_dr1: P('Fokker Dr.I', [
    ['Blue', 2, '#3a6fb0,#fff', 'DR1_blue'],
    ['Yellow', 2, '#f0c030,#333', 'DR1_yellow'],
  ]),
  p_spit: P('Spitfire', [
    ['Desert', 2, '#c9a46a,#7a6a3a', 'SPIT_desert'],
    ['Splinter', 2, '#5f7360,#9aa7a0', 'SPIT_splinter'],
  ]),
  p_coni: P('Constellation', [
    ['Green', 2, '#2f8f63,#dfe7ea', 'CONI_green'],
    ['Red', 2, '#c23a28,#dfe7ea', 'CONI_red'],
  ]),
  p_f14: P('F-14', [
    ['Desert', 3, '#c9a46a,#8a6a3a', 'F14_desert'],
    ['Grey', 2, '#8a949c,#5a646c', 'F14_grey'],
  ]),
  p_a225: P('An-225', [
    ['Silver', 3, '#cfd9df,#8a949c', 'A225_silver'],
    ['Yellow', 3, '#f6c445,#3f77b8', 'A225_yellow'],
  ]),
});
STYLES.outfit[1].push(['Crew', 0, '']);
export const swatch = (c) => (c.includes(',') ? `linear-gradient(135deg,${c})` : c);

/* Dressing of a model: a paint projected in three bands (left side, right side, top), then the rust. Everything beyond uFix (0 at the nose, 1 at the tail) still waits for its restoration. ax: axis of the nose. */
const loader = new T.TextureLoader(),
  blank = new T.DataTexture(new Uint8Array(4), 1, 1);
blank.needsUpdate = true;
/* The paint is projected by the shader of each material. */
function paintable(group, ax, rust, u, nose, L, w) {
  group.traverse((o) => {
    if (!o.isMesh || o.material.isShaderMaterial) return;
    const m = o.material,
      skin = !m.transparent && !/verre|transparent|disc|prop|pneu|metal|chrome|gear/.test(m.name) ? 1 : 0;
    m.customProgramCacheKey = () => ax + skin + (rust ? 'r' : '');
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, { uNear: U.uNear, uMe: U.uMe, uLamps: U.uLamps, uNight: U.uNight, uHall: U.uHall });
      s.vertexShader =
        LAMPS +
        '\nvarying vec3 vO,vW;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvO=position;vW=(modelMatrix*vec4(position,1.)).xyz;vL=lampes(vW);',
        );
      s.fragmentShader =
        `varying float vL;varying vec3 vO,vW;uniform vec3 uMe;uniform float uNear,uFix,pOn,uFly,uKeep,uHalf;uniform vec3 uA,uB;uniform sampler2D pT;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
` +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
${FADE.replace('uNear>0.', 'uFly<.5&&uNear>0.')}{vec3 q=(vO-uA)/uB;q=${nose};${skin ? `float X=1.-q.x,Y=clamp(1.-q.y,.004,.996),e=q.z,l=uHalf>0.?uHalf:min(.5,${L}*.052/${w});vec2 t=abs(e)>l?vec2(X,(2.+clamp(abs(e)*2.,.004,.996))/3.):e<0.?vec2(X,Y/3.):vec2(1.-X,(1.+Y)/3.);vec4 p=texture2D(pT,t);float b=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));diffuseColor.rgb=mix(diffuseColor.rgb,p.rgb*mix(.9+.1*min(1.,b*1.6),min(1.,b/.55),uKeep),pOn*p.a*mix(1.,smoothstep(.02,.16,b),uKeep));` : ''}
${
  rust
    ? `vec3 z=vO/${L};float n=n3(z*22.)*.6+n3(z*60.)*.4,e2=smoothstep(-.015,.015,1.-q.x+(n-.5)*.12-uFix*1.14+.07);
float g=dot(diffuseColor.rgb,vec3(.3,.6,.1));vec3 ru=mix(vec3(.27,.12,.06),vec3(.62,.29,.12),smoothstep(.3,.7,n));ru=mix(ru,vec3(.42,.45,.43),smoothstep(.62,.75,n3(z*13.+4.))*.8);diffuseColor.rgb=mix(diffuseColor.rgb,ru*(.75+.5*g),e2);`
    : ''
}}`,
          )
          .replace(
            '#include <opaque_fragment>',
            'outgoingLight+=diffuseColor.rgb*vL*vec3(1.2,.72,.34);\n#include <opaque_fragment>',
          );
    };
    m.needsUpdate = true;
  });
}
export function dress(group, ax, rust) {
  const box = new T.Box3(),
    u = {
      uFly: { value: 0 },
      uKeep: { value: 1 },
      uHalf: { value: 0 },
      uFix: { value: 1.2 },
      uA: { value: box.min },
      uB: { value: new T.Vector3() },
      pT: { value: blank },
      pOn: { value: 0 },
    };
  if (group.userData.box) box.copy(group.userData.box);
  else
    group.traverse((o) => {
      if (o.isMesh) box.union(o.geometry.boundingBox);
    });
  box.getSize(u.uB.value);
  const nose = ax === 'z' ? 'vec3(q.z,q.y,.5-q.x)' : 'vec3(q.x,q.y,q.z-.5)',
    w = ax === 'z' ? 'uB.x' : 'uB.z',
    L = ax === 'z' ? 'uB.z' : 'uB.x';
  paintable(group, ax, rust, u, nose, L, w);
  const set = (t) => {
    t.flipY = false;
    t.colorSpace = T.SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = T.LinearFilter;
    u.pT.value = t;
    u.pOn.value = 1;
  };
  return {
    fix: u.uFix,
    fly(v) {
      u.uFly.value = v;
    },
    keep(v, h = 0) {
      u.uKeep.value = v;
      u.uHalf.value = h;
    },
    set,
    off() {
      u.pOn.value = 0;
    },
    paint(f) {
      if (!f) u.pOn.value = 0;
      else loader.load('x3d/' + f + '.webp', set);
    },
  };
}

/* Sputnik: a 58 cm sphere and four antennas of 2.4 to 2.9 m, tilted 35° backwards */
export function sputnik() {
  const g = new T.Group(),
    steel = new T.MeshStandardMaterial({ color: '#e4ebf0', metalness: 0.55, roughness: 0.24 }),
    dark = new T.MeshStandardMaterial({ color: '#b8c2c9', metalness: 0.5, roughness: 0.4 });
  const add = (q, m) => {
    q.computeBoundingBox();
    const o = new T.Mesh(q, m);
    o.castShadow = true;
    g.add(o);
  };
  add(new T.SphereGeometry(0.29, 40, 24), steel);
  add(new T.TorusGeometry(0.292, 0.012, 8, 48), dark);
  for (let i = 0; i < 4; i++) {
    const l = i % 2 ? 2.9 : 2.4,
      a = Math.PI / 4 + (i * Math.PI) / 2,
      d = new T.Vector3(Math.cos(a) * Math.sin(0.61), Math.sin(a) * Math.sin(0.61), -Math.cos(0.61)),
      o = new T.Vector3(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.12),
      q = new T.CylinderGeometry(0.012, 0.02, l, 8);
    q.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d));
    q.translate(o.x + (d.x * l) / 2, o.y + (d.y * l) / 2, o.z + (d.z * l) / 2);
    add(q, steel);
    const b = new T.SphereGeometry(0.045, 12, 8);
    b.translate(o.x, o.y, o.z);
    add(b, dark);
  }
  return g;
}
