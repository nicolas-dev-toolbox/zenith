// Rendering of the island: land, water, sky, plants. All share the same uniforms, so the same time and weather.
import * as T from 'three';

/* The world: 440 m wide at first, 220 m more each time the island needs it (resize). A point every 2.5 m. */
export const STEP = 2.5,
  WIDEST = 2;
export let SIZE = 440,
  N = 177,
  MS = 512;
export let H = new Float32Array(N * N); // height of the land
export let M = new Uint8Array(MS * MS * 4); // R runway, G path, B shadow at the foot of objects, A plants
/** How far one can go or build from the middle. */
export const limit = (margin = 4) => SIZE / 2 - margin;
export const U = {
  uT: { value: 0 },
  uNear: { value: 0 },
  uMe: { value: new T.Vector3() },
  uWind: { value: 0.5 },
  uNight: { value: 0 },
  uRain: { value: 0 },
  uCloud: { value: 0.35 },
  uSun: { value: new T.Vector3(0.4, 0.7, 0.3) },
  uSunCol: { value: new T.Color() },
  uTop: { value: new T.Color() },
  uHor: { value: new T.Color() },
  uLamps: { value: Array.from({ length: 12 }, () => new T.Vector4(0, -99, 0, 0)) },
  uNoise: { value: null },
  uSize: { value: 440 },
  uH: { value: null },
  uM: { value: null },
  uGrass: { value: new T.Color() },
  uGrass2: { value: new T.Color() },
  uRock: { value: new T.Color() },
  uRock2: { value: new T.Color() },
  uSand: { value: new T.Color() },
  uShal: { value: new T.Color() },
  uDeep: { value: new T.Color() },
  uRun: { value: new T.Color('#5c636e') },
  uStar: { value: 0 },
  uPlk: { value: 0 },
  uAur: { value: 0 },
  uSnow: { value: 0 },
  uLava: { value: 0 },
};
export const CLIMATES = {
  cove: {
    n: 'Rocky cove',
    g: ['#689a47', '#98b459'],
    r: ['#d9cdb8', '#a89a84'],
    s: '#dcc79c',
    w: ['#46b9b4', '#0d4f7c'],
    v: ['pine1', 'tree1', 'tree3'],
    snow: 0,
    lava: 0,
  },
  tropics: {
    n: 'Tropics',
    g: ['#4d8443', '#7fa552'],
    r: ['#83796c', '#5a524a'],
    s: '#efe0bd',
    w: ['#5fd6c6', '#0a7396'],
    v: ['palm1', 'palm2', 'palm3'],
    u: ['banana', 'fern', 'plant', 'banana', 'bush'],
    snow: 0,
    lava: 0,
  },
  snow: {
    n: 'Far North',
    g: ['#dfe9f2', '#f7fbff'],
    r: ['#7f8b98', '#525d6b'],
    s: '#c9d3da',
    w: ['#5fb0bd', '#123f5c'],
    v: ['pine2', 'pine3', 'pine2'],
    snow: 1,
    lava: 0,
  },
  volcano: {
    n: 'Volcano',
    g: ['#5d6b3c', '#7f7a45'],
    r: ['#4d4340', '#2a2425'],
    s: '#3b3536',
    w: ['#3fb5a8', '#0c3a56'],
    v: ['red1', 'red2', 'tree3'],
    snow: 0,
    lava: 1,
  },
};

/* shared noise, computed once */
export const rnd = (
  (s) => () =>
    (s = (s * 16807) % 2147483647) / 2147483647
)(48271);
const NZ = 128,
  noise = new Float32Array(NZ * NZ);
{
  const g = [];
  for (let o = 0; o < 4; o++) {
    const n = 8 << o;
    g.push([n, Array.from({ length: n * n }, rnd)]);
  }
  for (let y = 0; y < NZ; y++)
    for (let x = 0; x < NZ; x++) {
      let v = 0,
        a = 0.5;
      for (const [n, L] of g) {
        const fx = (x / NZ) * n,
          fy = (y / NZ) * n,
          i = fx | 0,
          j = fy | 0,
          u = fx - i,
          w = fy - j,
          s = u * u * (3 - 2 * u),
          t = w * w * (3 - 2 * w),
          q = (p, r) => L[(p % n) + (r % n) * n];
        v += a * ((q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t);
        a *= 0.5;
      }
      noise[x + y * NZ] = v / 0.9375;
    }
}
export const nz = (x, y) => {
  x = (((x % 1) + 1) % 1) * NZ;
  y = (((y % 1) + 1) % 1) * NZ;
  const i = x | 0,
    j = y | 0,
    u = x - i,
    w = y - j,
    q = (a, b) => noise[(a % NZ) + (b % NZ) * NZ];
  return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w;
};
{
  const d = new Uint8Array(NZ * NZ * 4);
  for (let i = 0; i < NZ * NZ; i++) {
    const x = i % NZ,
      y = (i / NZ) | 0;
    d[i * 4] = noise[i] * 255;
    d[i * 4 + 1] = noise[((x + 37) % NZ) + ((y + 71) % NZ) * NZ] * 255;
    d[i * 4 + 2] = rnd() * 255;
    d[i * 4 + 3] = 255;
  }
  const t = (U.uNoise.value = new T.DataTexture(d, NZ, NZ));
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
}
const smooth = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
export { smooth };
const seg = (x, z, a, b, c, d) => {
  const u = c - a,
    v = d - b,
    t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
  return Math.hypot(x - a - u * t, z - b - v * t);
};
/* The first islet: a cove, a limestone cliff, a plateau. */
export function defaultLand() {
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = (i * STEP - SIZE / 2) / 1.9,
        z = (j * STEP - SIZE / 2) / 1.9,
        n = nz(x / 90 + 0.3, z / 90) - 0.5,
        n2 = nz(x / 30, z / 30 + 0.4) - 0.5;
      const r = Math.hypot(x / 90, z / 78) + n * 0.42;
      let h = -11 + (1 - smooth(0.62, 1.04, r)) * 15.5 + n2 * 1.6;
      const c = Math.exp(-(((x + 42) / 30) ** 2) - ((z + 26) / 30) ** 2),
        ridge = 1 - Math.abs(nz(x / 46, z / 46 + 0.2) - 0.5) * 3.2;
      h += c * (17 + 13 * ridge) * (r < 1.1 ? 1 : 0.4);
      h += 9 * Math.exp(-(((x - 8) / 16) ** 2) - ((z + 58) / 13) ** 2);
      const s = Math.min(seg(x, z, -4, 92, -10, 48), seg(x, z, -10, 48, -20, 26));
      h = h * smooth(9, 19, s + n2 * 7) + -5.5 * (1 - smooth(5, 19, s + n2 * 7));
      H[i + j * N] = Math.max(-13, h > 6 ? 6 + (h - 6) * 1.35 : h);
    }
  for (let i = 0; i < M.length; i += 4) {
    M[i] = M[i + 1] = M[i + 2] = 0;
    M[i + 3] = 150;
  }
}
export function height(x, z) {
  const u = Math.min(N - 1.001, Math.max(0, (x + SIZE / 2) / STEP)),
    v = Math.min(N - 1.001, Math.max(0, (z + SIZE / 2) / STEP)),
    i = u | 0,
    j = v | 0,
    a = u - i,
    b = v - j,
    k = i + j * N;
  return a + b < 1
    ? H[k] * (1 - a - b) + H[k + 1] * a + H[k + N] * b
    : H[k + N + 1] * (a + b - 1) + H[k + 1] * (1 - b) + H[k + N] * (1 - a);
}
export const mask = (x, z, c) => {
  const i = (((x + SIZE / 2) / SIZE) * MS) | 0,
    j = (((z + SIZE / 2) / SIZE) * MS) | 0;
  return i < 0 || j < 0 || i >= MS || j >= MS ? 0 : M[(i + j * MS) * 4 + c];
};
export function dab(x, z, r, c, v, soft = 0.4) {
  const k = MS / SIZE,
    X = (x + SIZE / 2) * k,
    Z = (z + SIZE / 2) * k,
    R = r * k;
  for (let j = Math.max(0, Math.floor(Z - R)); j <= Math.min(MS - 1, Z + R); j++)
    for (let i = Math.max(0, Math.floor(X - R)); i <= Math.min(MS - 1, X + R); i++) {
      const d = Math.hypot(i + 0.5 - X, j + 0.5 - Z) / R;
      if (d > 1) continue;
      const w = 1 - smooth(1 - soft, 1, d),
        p = (i + j * MS) * 4 + c;
      M[p] = v > M[p] ? Math.max(M[p], v * w) : M[p] + (v - M[p]) * w;
    }
}

/* Materials: sixteen free photos (ambientCG) in one array, brought to an average grey; the colour comes from the object. Land, buildings, objects and hangar share this array, the same palette and the same light. */
U.uMat = { value: new T.DataArrayTexture(new Uint8Array(4 * 16).fill(118), 1, 1, 16) };
U.uMat.value.needsUpdate = true;
U.uHall = { value: 0 };
/* Some of the pictures are not as high as the square they are in: the empty part showed as black bands. They are stretched. */
function fillSquares(im, x, s) {
  for (let l = 0; l < 16; l++) {
    const p = x.getImageData(s >> 1, l * s, 1, s).data;
    let high = s;
    while (high > 1 && p[high * 4 - 4] + p[high * 4 - 3] + p[high * 4 - 2] < 24) high--;
    if (high < s - 4 && high > s / 4) x.drawImage(im, 0, l * s, s, high - 4, 0, l * s, s, s);
  }
}
export async function materials() {
  const im = await new T.ImageLoader().loadAsync('x3d/island_materials.webp'),
    s = im.width,
    c = document.createElement('canvas'),
    x = c.getContext('2d', { willReadFrequently: true });
  c.width = s;
  c.height = im.height;
  x.drawImage(im, 0, 0);
  fillSquares(im, x, s);
  const t = new T.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, s, im.height).data.buffer), s, s, 16);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  U.uMat.value = t;
}
const MATS = `uniform highp sampler2DArray uMat;float gH=0.,gK=0.;vec3 mt(float l,vec2 u){return texture(uMat,vec3(u,l)).rgb*2.16;}
vec3 bumped(vec3 N,vec3 p,float h,float k){vec3 a=dFdx(p),b=dFdy(p),r=cross(b,N),s=cross(N,a);float d=dot(a,r);return normalize(abs(d)*N-sign(d)*(dFdx(h)*r+dFdy(h)*s)*k);}`;
/* light of the lamps, common to every material */
const LAMP =
  'uniform vec4 uLamps[12];uniform float uNight,uHall;varying float vL;float lampes(vec3 p){float s=0.;for(int i=0;i<12;i++){float d=distance(p,uLamps[i].xyz);s+=uLamps[i].w*pow(max(0.,1.-d/17.),2.);}return s*max(uNight,uHall);}';
/* What stands between the camera and the character fades into dots. */
export const LAMPS = LAMP;
export const FADE = `{vec3 a=cameraPosition,b=uMe-a;float t=dot(vW-a,b)/max(.01,dot(b,b)),d=length(vW-a-b*t),h=.5;if(uNear>0.&&vW.y>uMe.y-.35&&((t>-.1&&t<.86&&h<smoothstep(3.2,1.6,d)*.9)||h>smoothstep(uNear*.25,uNear,length(vW-a))))discard;}`;
function lit(m, vertexCode, frag, head = '', fhead = '') {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader =
      LAMP +
      'uniform float uT,uWind;varying vec3 vW;' +
      head +
      '\n' +
      s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertexCode)
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nq=modelMatrix*q;vW=q.xyz;vL=lampes(vW);}',
        );
    s.fragmentShader =
      'uniform float uT,uNight,uHall,uRain,uCloud,uSnow,uNear;uniform vec3 uMe;uniform sampler2D uNoise;varying vec3 vW;varying float vL;' +
      MATS +
      fhead +
      '\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (m.solid ? '' : FADE) + frag)
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nif(gK>0.)normal=bumped(normal,-vViewPosition,gH,gK);',
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight+=diffuseColor.rgb*vL*vec3(1.5,.86,.36);\n#include <opaque_fragment>',
        );
  };
  return m;
}
export const lamb = (o, v = '', f = '', h = '', fh = '') => lit(new T.MeshLambertMaterial(o), v, f, h, fh);

const solid = (o, v, f, h, fh) => {
  const m = new T.MeshLambertMaterial(o);
  m.solid = 1;
  return lit(m, v, f, h, fh);
};
/* land */
/* The land is cut in tiles of 110 m. Far away a tile keeps one point out of two, then out of four; its rim keeps them all,
   so that two neighbours always meet. Out of sight, or deep under the sea, it is not drawn. */
const SPAN = 44,
  tiles = [];
function corners(i0, j0, step) {
  const L = [],
    at = (i, j) => i0 + i + (j0 + j) * N;
  for (let j = 0; j < SPAN; j += step)
    for (let i = 0; i < SPAN; i += step) {
      const e = i + step,
        f = j + step,
        rim = [j === 0, e === SPAN, f === SPAN, i === 0];
      if (step === 1 || !rim.some(Boolean)) {
        L.push(at(i, j), at(i, f), at(e, j), at(i, f), at(e, f), at(e, j));
        continue;
      }
      /* Around the cell, every point of the sides that are on the rim; all joined to its middle. */
      const round = [];
      for (let k = 0; k < step; k++) if (!k || rim[0]) round.push(at(i + k, j));
      for (let k = 0; k < step; k++) if (!k || rim[1]) round.push(at(e, j + k));
      for (let k = 0; k < step; k++) if (!k || rim[2]) round.push(at(e - k, f));
      for (let k = 0; k < step; k++) if (!k || rim[3]) round.push(at(i, f - k));
      const mid = at(i + step / 2, j + step / 2);
      round.forEach((a, k) => L.push(mid, round[(k + 1) % round.length], a));
    }
  return new T.BufferAttribute(new Uint32Array(L), 1);
}
function layTiles() {
  for (const t of tiles) for (const g of t.fine) g?.dispose();
  tiles.length = 0;
  land.clear();
  for (let j = 0; j < N - 1; j += SPAN)
    for (let i = 0; i < N - 1; i += SPAN) {
      const t = new T.Mesh(new T.BufferGeometry(), landMaterial);
      t.receiveShadow = t.castShadow = true;
      Object.assign(t, { i0: i, j0: j, fine: [], ball: new T.Sphere() });
      tiles.push(t);
      land.add(t);
    }
}
/* How detailed each tile is, from where the camera is. */
export function detailLand(from) {
  for (const t of tiles) {
    if (!t.visible) continue;
    const d = from.distanceTo(t.ball.center) - t.ball.radius,
      n = d < 90 ? 0 : d < 260 ? 1 : 2;
    if (!t.fine[n]) {
      const g = (t.fine[n] = new T.BufferGeometry());
      for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, landGeo.attributes[k]);
      g.setIndex(corners(t.i0, t.j0, 1 << n));
      g.boundingSphere = t.ball;
    }
    t.geometry = t.fine[n];
  }
}
function measureTiles() {
  for (const t of tiles) {
    let lo = 99,
      hi = -99;
    for (let j = 0; j <= SPAN; j++)
      for (let i = 0; i <= SPAN; i++) {
        const h = H[t.i0 + i + (t.j0 + j) * N];
        if (h < lo) lo = h;
        if (h > hi) hi = h;
      }
    const half = (SPAN * STEP) / 2;
    t.visible = hi > -7;
    t.ball.center.set(t.i0 * STEP - SIZE / 2 + half, (lo + hi) / 2, t.j0 * STEP - SIZE / 2 + half);
    t.ball.radius = Math.hypot(half, half, (hi - lo) / 2);
  }
}
let landGeo, hB, texHB, texM;
function surfaces() {
  for (const q of [landGeo, texHB, texM]) q?.dispose();
  landGeo = new T.PlaneGeometry(SIZE, SIZE, N - 1, N - 1).rotateX(-Math.PI / 2);
  hB = new Uint8Array(N * N * 4);
  U.uH.value = texHB = new T.DataTexture(hB, N, N);
  U.uM.value = texM = new T.DataTexture(M, MS, MS);
  for (const q of [texHB, texM]) q.magFilter = q.minFilter = T.LinearFilter;
  U.uSize.value = SIZE;
}
surfaces();
/** More sea around the same land, which stays where it is. wide: 0, 1 or 2. */
export function resize(wide) {
  const size = 440 + 220 * Math.max(0, Math.min(WIDEST, wide || 0));
  if (size === SIZE) return;
  const was = { H, M, N, MS };
  SIZE = size;
  N = SIZE / STEP + 1;
  MS = (SIZE * 512) / 440;
  H = new Float32Array(N * N).fill(-11);
  M = new Uint8Array(MS * MS * 4);
  for (let i = 3; i < M.length; i += 4) M[i] = 150;
  const copy = (from, to, a, b, k) => {
    const c = (b - a) / 2,
      n = Math.min(a, b);
    for (let j = 0; j < n; j++) {
      const row = (Math.max(0, -c) + j) * a + Math.max(0, -c);
      to.set(from.subarray(row * k, (row + n) * k), ((Math.max(0, c) + j) * b + Math.max(0, c)) * k);
    }
  };
  copy(was.H, H, was.N, N, 1);
  copy(was.M, M, was.MS, MS, 4);
  surfaces();
  layTiles();
  touchLand();
  touchMask();
}
export function touchLand(normals = true) {
  const p = landGeo.attributes.position,
    n = landGeo.attributes.normal;
  for (let i = 0; i < N * N; i++) {
    p.array[i * 3 + 1] = H[i];
    hB[i * 4] = Math.max(0, Math.min(255, (H[i] + 12) * 16));
    hB[i * 4 + 3] = 255;
  }
  if (normals)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const a = H[Math.max(0, i - 1) + j * N] - H[Math.min(N - 1, i + 1) + j * N],
          b = H[i + Math.max(0, j - 1) * N] - H[i + Math.min(N - 1, j + 1) * N],
          l = Math.hypot(a, 2 * STEP, b),
          k = (i + j * N) * 3;
        n.array[k] = a / l;
        n.array[k + 1] = (2 * STEP) / l;
        n.array[k + 2] = b / l;
      }
  p.needsUpdate = n.needsUpdate = texHB.needsUpdate = true;
  measureTiles();
}
export const touchMask = () => (texM.needsUpdate = true);
export const land = new T.Group();
const landMaterial = solid(
  { color: '#fff' },
  'vN=normal;',
  `
  vec2 q=vW.xz;vec4 n1=texture2D(uNoise,q*.031),n2=texture2D(uNoise,q*.15),n3=texture2D(uNoise,q*.61);
  float h=vW.y,sl=1.-normalize(vN).y;vec4 mk=texture2D(uM,q/uSize+.5);
  float nr=1.-smoothstep(25.,190.,distance(cameraPosition,vW));vec3 dg=mix(mt(7.,q*.052),mt(7.,q*.31),.55*nr),dh=mt(8.,q*.047);vec3 gr=mix(uGrass,uGrass2,smoothstep(.3,.7,n1.r*.6+n2.g*.4));gr*=mix(vec3(.92),mix(dg,dh,smoothstep(.45,.7,n1.g)*.6),.45);
  float st=texture2D(uNoise,vec2(h*.055+n1.g*.25,q.x*.011+q.y*.007)).r;
  vec3 an=pow(abs(normalize(vN)),vec3(3.));an/=an.x+an.y+an.z;vec3 rt=mt(9.,vW.zy*.085)*an.x+mt(9.,q*.085)*an.y+mt(9.,vW.xy*.085)*an.z,rf=mt(9.,vW.zy*.33)*an.x+mt(9.,q*.33)*an.y+mt(9.,vW.xy*.33)*an.z;rt=mix(rt,rt*rf,nr*.6);vec3 ro=mix(uRock2,uRock,smoothstep(.32,.66,st*.72+n3.g*.3))*rt;
  float cr=texture2D(uNoise,vec2(h*.02,(q.x+q.y)*.09)).g;ro*=.78+.22*smoothstep(.3,.45,cr);
  vec3 ds=mt(10.,q*.16);vec3 sa=uSand*mix(ds,ds*mt(10.,q*.53),nr*.5);sa=mix(sa,sa*vec3(.72,.66,.6),smoothstep(1.,.15,h));
  float rk=smoothstep(.15,.3,sl+(n2.r-.5)*.14),sd=smoothstep(2.5,1.5,h+(n2.g-.5)*1.6);
  vec3 c=mix(gr,sa,sd);c=mix(c,ro,rk*(1.-sd*.6));
  c=mix(c,mix(vec3(.93,.96,1.),vec3(1.),n3.r),uSnow*smoothstep(.55,.2,sl)*smoothstep(.4,1.6,h));
  float gv=smoothstep(.35,.6,mk.g+(n3.r-.5)*.3);vec3 dp=mt(11.,q*.17);c=mix(c,uSand*vec3(.74,.64,.52)*dp,gv);
  float bd=smoothstep(.2,.36,mk.g)*(1.-gv);c*=1.-.12*bd;
  float as=smoothstep(.42,.52,mk.r);vec3 da=mt(6.,q*.13);c=mix(c,uRun*da*.92,as);vStar=as*uStar*step(.9,texture2D(uNoise,q*.23).b)*smoothstep(.55,.62,n3.g);
  c=mix(c,vec3(.93),smoothstep(.42,.47,mk.r)*(1.-smoothstep(.62,.7,mk.r)));
  float lv=uLava*smoothstep(.5,.62,n1.r)*smoothstep(14.,24.,h)*smoothstep(.53,.5,abs(n2.g-.5)+.46);
  c*=1.-mk.b*.5;c*=mix(1.,.72,uRain*(1.-sd));
  float cs=texture2D(uNoise,q*.0042+vec2(uT*.0035,uT*.0016)).r;c*=1.-uCloud*.5*smoothstep(.48,.62,cs);
  if(h<0.)c*=mix(1.,.62,min(1.,-h*.16));
  diffuseColor.rgb=c;vLv=lv;gH=dot(mix(mix(mix(dg,ds,sd),rt,rk*(1.-sd*.6)),da,as),vec3(.33));gK=nr*mix(.03,.11,rk);`,
  'varying vec3 vN;',
  `varying vec3 vN;uniform float uSize;uniform sampler2D uM;uniform vec3 uGrass,uGrass2,uRock,uRock2,uSand;uniform vec3 uRun;uniform float uLava,uStar;float vLv=0.,vStar=0.;`,
);
{
  const m = landMaterial,
    f = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    f(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=vec3(.9,.95,1.4)*vStar*(.7+.3*sin(uT*3.+vW.x*4.));outgoingLight+=vec3(2.6,.55,.08)*vLv*(.7+.3*sin(uT*1.3+vW.y));\n#include <opaque_fragment>',
    );
  };
}
layTiles();

/* water: turquoise shallows, foam on the shore, glitter of the sun */
export const water = new T.Mesh(
  new T.PlaneGeometry(5200, 5200, 1, 1).rotateX(-Math.PI / 2),
  new T.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform float uSize,uT,uWind,uNight,uRain,uCloud,uPlk;uniform vec3 uSun,uSunCol,uTop,uHor,uShal,uDeep;uniform sampler2D uNoise,uH;uniform vec4 uLamps[12];varying vec3 w;
  void main(){vec2 uv=w.xz/uSize+.5;float e=max(abs(uv.x-.5),abs(uv.y-.5));float g=texture2D(uH,uv).r*255./16.-12.;g=mix(g,-12.,smoothstep(.46,.5,e));float d=-g;
  vec3 V=normalize(cameraPosition-w);float far=smoothstep(150.,1200.,distance(cameraPosition,w));
  vec2 a=texture2D(uNoise,w.xz*.028+vec2(uT*.014,uT*.009)).rg,b=texture2D(uNoise,w.xz*.09-vec2(uT*.021,-uT*.017)).rg,c2=texture2D(uNoise,w.xz*.31+vec2(uT*.05,-uT*.04)).rg;
  vec2 s=((a-.5)*.7+(b-.5)*.55+(c2-.5)*.3*(1.+uRain*2.))*(.35+uWind*.5)*(1.-far*.8);vec3 n=normalize(vec3(s.x,1.,s.y));
  float dd=d+(b.r-.5)*1.1;vec3 col=mix(uShal,uDeep,1.-exp(-max(dd,0.)*.27));
  float ca=smoothstep(.06,.0,abs(b.r-c2.g*.5-.25))*exp(-max(d,0.)*.5);col+=ca*.16;
  float day=1.-uNight*.86;col*=(.28+.8*max(uSun.y,.12))*day*mix(vec3(1.),uSunCol,.35);
  float fr=pow(1.-max(dot(n,V),0.),4.);vec3 R=reflect(-V,n);vec3 sk=mix(uHor,uTop,clamp(R.y*1.4,0.,1.));col=mix(col,sk,clamp(fr*.85+.06,0.,.92));
  float sp=pow(max(dot(R,uSun),0.),180.)*2.4+pow(max(dot(R,uSun),0.),24.)*.14;col+=uSunCol*sp*(1.-uCloud*.6);
  float f=sin(d*3.1-uT*1.15+a.r*9.);float fo=smoothstep(.5,.95,f)*smoothstep(1.9,.2,d)*smoothstep(-.3,.1,d)*step(.36,b.r+c2.g*.3);fo+=smoothstep(.42,.05,d+(b.g-.5)*.5);
  col=mix(col,vec3(1.)*(1.-uNight*.7),clamp(fo,0.,1.)*.85*(1.-far));
  float la=0.;for(int i=0;i<12;i++){vec2 v=w.xz-uLamps[i].xz;la+=uLamps[i].w*pow(max(0.,1.-length(v+s*9.)/22.),3.);}col+=vec3(1.,.6,.25)*la*uNight*.75;
  col+=vec3(.08,.95,.85)*uPlk*uNight*(clamp(fo,0.,1.)*1.1+smoothstep(.52,.72,b.g)*smoothstep(.45,.6,c2.r)*exp(-max(d,0.)*.16)*.9)*(1.-far);
  col=mix(col,uHor,smoothstep(500.,1900.,distance(cameraPosition,w)));
  gl_FragColor=vec4(col,clamp(.62+d*.3+fr,0.,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`,
  }),
);
water.renderOrder = 1;
water.frustumCulled = false;

/* sky */
export const sky = new T.Mesh(
  new T.SphereGeometry(2300, 24, 14),
  new T.ShaderMaterial({
    uniforms: U,
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
    vertexShader:
      'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader: `uniform float uT,uNight,uCloud,uAur;uniform vec3 uSun,uSunCol,uTop,uHor;uniform sampler2D uNoise;varying vec3 d;
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uHor,uTop,pow(y,.55));
  float s=max(dot(v,uSun),0.);c+=uSunCol*(pow(s,900.)*4.+pow(s,14.)*.22)*(1.-uCloud*.55);
  vec2 p=v.xz/(y+.16);float n=texture2D(uNoise,p*.055+uT*.0012).r*.65+texture2D(uNoise,p*.19-uT*.0009).g*.35;
  float k=smoothstep(.62-uCloud*.3,.86-uCloud*.25,n)*smoothstep(.02,.22,v.y);c=mix(c,mix(vec3(1.),uSunCol,.25)*(1.-uNight*.86)*(1.-uCloud*.25),k*.75);
  vec2 g=v.xz/(y+.35)*26.;float h=fract(sin(dot(floor(g),vec2(12.9,78.2)))*43758.5);c+=step(.972,h)*smoothstep(.16,.0,length(fract(g)-.5))*uNight*(1.-k)*(.6+.4*sin(uT*2.+h*90.))*smoothstep(.02,.2,v.y);
  if(uAur*uNight>.01){float w=atan(v.x,v.z),r=0.;for(int i=0;i<3;i++){float f=float(i);float l=.16+.09*f+.09*texture2D(uNoise,vec2(w*.32+f*.3,uT*.004+f*.2)).r;float q=(v.y-l);r+=smoothstep(0.,.012,q)*exp(-max(q,0.)*9.)*(.45+.55*texture2D(uNoise,vec2(w*2.6+f,uT*.012)).g);}c+=mix(vec3(.1,.95,.5),vec3(.5,.25,.95),smoothstep(.2,.6,v.y))*r*uAur*uNight*.5;}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`,
  }),
);
sky.renderOrder = -10;
sky.frustumCulled = false;

/* Objects and buildings: colour by vertex, material aL, chosen colour (aK.x), windows (aK.y), rotation (aK.z), wave (aK.w). */
const ROUGH =
  'float RO[16]=float[16](.92,.72,.74,.95,.62,.38,.95,.9,.95,.95,.95,.95,.42,.5,.9,.55);float ME[16]=float[16](0.,0.,0.,0.,0.,.55,0.,0.,0.,0.,0.,0.,.5,0.,0.,0.);float TS[16]=float[16](.28,.4,.46,.42,.2,.35,.2,.3,.3,.2,.3,.3,.42,.3,.45,.6);float BU[16]=float[16](.02,.09,.04,.1,.012,.01,.03,0.,0.,.1,0.,0.,.08,0.,.05,.01);';
export const thingMat = lit(
  new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 0.85 }),
  `
  if(aK.z!=0.){float a=uT*aK.z*(.35+uWind);vec2 q=transformed.xy-aP.xy;transformed.xy=aP.xy+mat2(cos(a),sin(a),-sin(a),cos(a))*q;}
  if(aK.w!=0.){transformed.z+=sin(uT*5.5+position.x*2.6)*.22*aK.w*(position.x-aP.x)*(.4+uWind);}
  vG=aK.y;vO=position;vNo=normal;vM=aL;`,
  `int mi=int(vM+.5);vec3 an=abs(vNo);bool pent=mi==1||mi==12;vec2 uq;if(pent&&an.y<.97&&an.y>.15)uq=(an.x>an.z?vec2(vO.z,vO.y/sqrt(1.-an.y*an.y)):vec2(vO.x,vO.y/sqrt(1.-an.y*an.y)));else uq=an.y>.7?vO.xz:an.x>an.z?vO.zy:vO.xy;
  float fl=max(uNear,1.);vec3 mx=mi==13?vec3(1.):mt(vM,uq*TS[mi]);diffuseColor.rgb*=mx;gH=dot(mx,vec3(.33));gK=mi==13?0.:BU[mi]*(1.-smoothstep(30.,120.,distance(cameraPosition,vW)));
  diffuseColor.rgb*=1.-uRain*.14;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.97,1.),uSnow*smoothstep(.72,.95,normalize(cross(dFdx(vW),dFdy(vW))).y)*.75);`,
  'attribute vec4 aK;attribute vec3 aP;attribute float aL;varying float vG,vM;varying vec3 vO,vNo;',
  ROUGH + 'varying float vG,vM;varying vec3 vO,vNo;',
);
{
  const f = thingMat.onBeforeCompile;
  thingMat.onBeforeCompile = (s) => {
    f(s);
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      'vColor=color.rgb;\n#ifdef USE_INSTANCING_COLOR\nvColor=mix(vColor,vColor*instanceColor.rgb*1.06,aK.x);\n#endif',
    );
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vG>0.?.1:clamp(RO[mi]-uRain*.4,.08,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vG>0.?.35:ME[mi];')
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight+=vG*(max(uNight,uHall)*vec3(1.9,1.15,.45)+step(1.5,vG)*vec3(.12,.5,.62)*(1.2+.5*sin(uT*2.)));\n#include <opaque_fragment>',
      );
  };
}
/* Painted leaves: the edge of the images is cut out, the wind moves them, light goes through a little. */
export const leaf = (o) => {
  const M = lit(
      new T.MeshLambertMaterial(o),
      `
  #ifdef USE_INSTANCING
  float ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;float bw=position.y*position.y*.0016*(.35+uWind*1.5);transformed.x+=sin(uT*1.3+ph)*bw+sin(uT*3.1+position.y*2.+ph)*.02*uWind;transformed.z+=cos(uT*1.05+ph)*bw*.7;
  #endif
  vNl=normal;`,
      'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.98,1.),uSnow*smoothstep(.2,.9,vNl.y)*.8);diffuseColor.rgb*=1.-uRain*.12;',
      'varying vec3 vNl;',
      'varying vec3 vNl;',
    ),
    f = M.onBeforeCompile;
  M.onBeforeCompile = (s) => {
    f(s);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal);');
  };
  return M;
};
export const leafMat = lamb(
  { vertexColors: true },
  `
  #ifdef USE_INSTANCING
  float ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;float bw=position.y*position.y*.0035*(.35+uWind*1.5);transformed.x+=sin(uT*1.5+ph)*bw;transformed.z+=cos(uT*1.15+ph)*bw*.7;
  #endif`,
  'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.98,1.),uSnow*smoothstep(.35,.9,normalize(cross(dFdx(vW),dFdy(vW))).y)*.85);',
);
export const grassMat = lamb(
  { vertexColors: true, side: T.DoubleSide },
  `
  #ifdef USE_INSTANCING
  float gp=instanceMatrix[3].x*.13+instanceMatrix[3].z*.09;float gb=position.y*(.18+uWind*.55);transformed.x+=(sin(uT*2.3+gp*3.)*.5+.5*sin(uT*.8+gp))*gb;transformed.z+=sin(uT*1.9+gp*2.)*gb*.4;
  #endif`,
);
export const cloudMat = lamb({
  color: '#fff',
  emissive: '#8fa6bd',
  emissiveIntensity: 0.35,
  transparent: true,
  opacity: 0.93,
});

/* time of day */
const K = [
  [0, '#0a1430', '#23375f', '#8fb2ff', 0.55, '#4d6396', 0.66],
  [5, '#15224a', '#4a5480', '#9fb0ff', 0.45, '#536296', 0.64],
  [6.4, '#4a79b8', '#ffb48a', '#ffb07a', 1.5, '#b99a9c', 1.0],
  [8.5, '#3f93dc', '#c9e6f5', '#ffe6bd', 2.7, '#a9c4dc', 1.3],
  [13, '#2f86d8', '#bfe3f7', '#fff4e0', 3.2, '#a8c8e4', 1.45],
  [17, '#3a86cc', '#f3dcb6', '#ffdca6', 2.8, '#b4bccb', 1.25],
  [19.2, '#3c5f9e', '#ff9e6e', '#ff9a5c', 1.7, '#a8879b', 0.95],
  [20.6, '#1b2a57', '#7a5f86', '#a9a6ff', 0.5, '#4d5480', 0.65],
  [24, '#0a1430', '#23375f', '#8fb2ff', 0.55, '#4d6396', 0.66],
];
const cA = new T.Color(),
  cB = new T.Color(),
  GREY = new T.Color('#8c99a6');
export function daylight(h, w, sun, amb, fog) {
  let i = 0;
  while (i < K.length - 2 && K[i + 1][0] <= h) i++;
  const a = K[i],
    b = K[i + 1],
    t = (h - a[0]) / (b[0] - a[0]),
    mix = (k, out) => out.copy(cA.set(a[k]).lerp(cB.set(b[k]), t));
  mix(1, U.uTop.value);
  mix(2, U.uHor.value);
  mix(3, U.uSunCol.value);
  mix(5, amb.color);
  U.uNight.value = 1 - smooth(5.6, 7, h) + smooth(18.8, 20.3, h);
  const day = h > 5.7 && h < 20.1,
    p = day ? (h - 5.7) / 14.4 : ((h + 3.9) % 24) / 9.6,
    el = Math.sin(p * Math.PI) * (day ? 1.02 : 0.8) + 0.07,
    az = -1.25 + p * 2.5;
  U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * 0.8 + 0.12).normalize();
  const g = w.c;
  U.uTop.value.lerp(cA.copy(GREY).multiplyScalar(1 - U.uNight.value * 0.85), g * 0.75);
  U.uHor.value.lerp(cA.copy(GREY).multiplyScalar(1.15 - U.uNight.value * 0.9), g * 0.6);
  sun.color.copy(U.uSunCol.value);
  sun.intensity = (1 + U.uNight.value * 0.9) * (a[4] + (b[4] - a[4]) * t) * (1 - g * 0.55);
  amb.intensity = (1.35 + U.uNight.value * 2.3) * (a[6] + (b[6] - a[6]) * t) * (1 + g * 0.25);
  amb.groundColor
    .copy(U.uGrass.value)
    .lerp(U.uSand.value, 0.5)
    .multiplyScalar(0.55 - U.uNight.value * 0.3)
    .lerp(cA.set('#2c4470'), 0.6 * U.uNight.value);
  fog.color.copy(U.uHor.value);
}
export function climate(k) {
  const c = CLIMATES[k];
  U.uGrass.value.set(c.g[0]);
  U.uGrass2.value.set(c.g[1]);
  U.uRock.value.set(c.r[0]);
  U.uRock2.value.set(c.r[1]);
  U.uSand.value.set(c.s);
  U.uShal.value.set(c.w[0]);
  U.uDeep.value.set(c.w[1]);
  U.uSnow.value = c.snow;
  U.uLava.value = c.lava;
}
