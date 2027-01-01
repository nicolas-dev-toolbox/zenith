/* The gestures of the characters: written here as a few poses each, on the skeleton of the model, with the tool in the hand. */
import * as T from 'three';
import { COL, pick, rand } from './base.js';
import { CLIPS, CLIP_NAMES, hero, play } from './character.js';
import { burst, puff } from './particles.js';
import { playSound } from './sounds.js';

const RAD = Math.PI / 180;
/* Bones, by the names they have in the model, without their capital; from the hips outwards: a parent always comes before its children. R is the right side, L the left. */
const BONES = {
  hips: 'quadril',
  spine: 'coluna',
  chest: 'peito',
  neck: 'pescoco',
  head: 'cabeca',
  shoulderL: 'ombro_E',
  armL: 'braco_E',
  foreL: 'antebraco_E',
  handL: 'mao_E',
  shoulderR: 'ombro_D',
  armR: 'braco_D',
  foreR: 'antebraco_D',
  handR: 'mao_D',
  thighL: 'coxa_E',
  shinL: 'canela_E',
  footL: 'pe_E',
  thighR: 'coxa_D',
  shinR: 'canela_D',
  footR: 'pe_D',
};
for (const k in BONES) BONES[k] = BONES[k][0].toUpperCase() + BONES[k].slice(1);
/* Knees bent, feet flat. 1: almost sitting on the heels. */
const crouch = (k) => ({
  low: -0.37 * k,
  thighL: [-62 * k, 0, 6 * k],
  thighR: [-62 * k, 0, -6 * k],
  shinL: [112 * k, 0, 0],
  shinR: [112 * k, 0, 0],
  footL: [-50 * k, 0, 0],
  footR: [-50 * k, 0, 0],
});
/* Each pose turns bones from their rest, in degrees, around the axes of the body: x leans forward, y turns left, z leans left.
   An arm hangs down, so a negative x raises it in front. at: seconds. hits: when something is struck. */
const MOVES = {
  strike: {
    tool: 'pick',
    hits: [0.42, 0.95],
    poses: [
      [0, {}],
      [
        0.24,
        {
          ...crouch(0.12),
          chest: [-14, -14, 0],
          armR: [-158, 0, 12],
          foreR: [-40, 0, 0],
          armL: [-120, 0, -28],
          foreL: [-62, 0, 0],
        },
      ],
      [
        0.42,
        {
          ...crouch(0.42),
          spine: [26, 0, 0],
          chest: [14, 10, 0],
          armR: [-48, 0, 14],
          foreR: [-8, 0, 0],
          handR: [34, 0, 0],
          armL: [-52, 0, -26],
          foreL: [-24, 0, 0],
        },
      ],
      [
        0.52,
        {
          ...crouch(0.4),
          spine: [24, 0, 0],
          chest: [12, 8, 0],
          armR: [-52, 0, 14],
          foreR: [-10, 0, 0],
          handR: [30, 0, 0],
          armL: [-54, 0, -26],
          foreL: [-26, 0, 0],
        },
      ],
      [
        0.77,
        {
          ...crouch(0.12),
          chest: [-14, -14, 0],
          armR: [-158, 0, 12],
          foreR: [-40, 0, 0],
          armL: [-120, 0, -28],
          foreL: [-62, 0, 0],
        },
      ],
      [
        0.95,
        {
          ...crouch(0.46),
          spine: [28, 0, 0],
          chest: [16, 10, 0],
          armR: [-46, 0, 14],
          foreR: [-6, 0, 0],
          handR: [36, 0, 0],
          armL: [-50, 0, -26],
          foreL: [-22, 0, 0],
        },
      ],
      [1.3, {}],
    ],
  },
  shake: {
    hits: [0.36, 0.6, 0.84],
    poses: [
      [0, {}],
      [
        0.22,
        {
          ...crouch(0.2),
          spine: [10, 0, 0],
          armR: [-84, 0, 8],
          armL: [-84, 0, -8],
          foreR: [-16, 0, 0],
          foreL: [-16, 0, 0],
          handR: [-40, 0, 0],
          handL: [-40, 0, 0],
        },
      ],
      [
        0.36,
        {
          ...crouch(0.22),
          spine: [20, 0, 9],
          armR: [-92, 0, 8],
          armL: [-92, 0, -8],
          handR: [-40, 0, 0],
          handL: [-40, 0, 0],
          head: [-12, 0, 0],
        },
      ],
      [
        0.48,
        {
          ...crouch(0.26),
          spine: [-4, 0, -9],
          armR: [-72, 0, 8],
          armL: [-72, 0, -8],
          foreR: [-34, 0, 0],
          foreL: [-34, 0, 0],
          handR: [-40, 0, 0],
          handL: [-40, 0, 0],
          head: [-16, 0, 0],
        },
      ],
      [
        0.6,
        {
          ...crouch(0.22),
          spine: [20, 0, 9],
          armR: [-92, 0, 8],
          armL: [-92, 0, -8],
          handR: [-40, 0, 0],
          handL: [-40, 0, 0],
          head: [-16, 0, 0],
        },
      ],
      [
        0.72,
        {
          ...crouch(0.26),
          spine: [-4, 0, -9],
          armR: [-72, 0, 8],
          armL: [-72, 0, -8],
          foreR: [-34, 0, 0],
          foreL: [-34, 0, 0],
          handR: [-40, 0, 0],
          handL: [-40, 0, 0],
          head: [-20, 0, 0],
        },
      ],
      [
        0.84,
        {
          ...crouch(0.2),
          spine: [18, 0, 6],
          armR: [-92, 0, 8],
          armL: [-92, 0, -8],
          handR: [-40, 0, 0],
          handL: [-40, 0, 0],
          head: [-26, 0, 0],
        },
      ],
      [1.15, {}],
    ],
  },
  open: {
    hits: [0.72],
    poses: [
      [0, {}],
      [
        0.34,
        {
          ...crouch(0.85),
          spine: [26, 0, 0],
          armR: [-52, 0, 10],
          armL: [-52, 0, -10],
          foreR: [-20, 0, 0],
          foreL: [-20, 0, 0],
          head: [8, 0, 0],
        },
      ],
      [
        0.52,
        {
          ...crouch(0.9),
          spine: [30, 0, 0],
          armR: [-46, 0, 16],
          armL: [-46, 0, -16],
          foreR: [-14, 0, 0],
          foreL: [-14, 0, 0],
          head: [10, 0, 0],
        },
      ],
      [
        0.76,
        {
          ...crouch(0.55),
          spine: [4, 0, 0],
          armR: [-122, 0, -18],
          armL: [-122, 0, 18],
          foreR: [-30, 0, 0],
          foreL: [-30, 0, 0],
          head: [6, 0, 0],
        },
      ],
      [
        1,
        {
          ...crouch(0.3),
          armR: [-96, 0, -34],
          armL: [-96, 0, 34],
          foreR: [-34, 0, 0],
          foreL: [-34, 0, 0],
          head: [12, 0, 0],
        },
      ],
      [1.3, {}],
    ],
  },
  gather: {
    hits: [0.45],
    poses: [
      [0, {}],
      [
        0.42,
        {
          ...crouch(0.6),
          spine: [40, 0, 0],
          chest: [14, 0, 0],
          armR: [-38, 0, 8],
          armL: [-38, 0, -8],
          head: [-14, 0, 0],
        },
      ],
      [
        0.58,
        {
          ...crouch(0.6),
          spine: [38, 0, 0],
          chest: [14, 0, 0],
          armR: [-34, 0, 14],
          armL: [-34, 0, -14],
          head: [-12, 0, 0],
        },
      ],
      [0.86, { spine: [-6, 0, 0], armR: [-42, 0, 16], armL: [-42, 0, -16], foreR: [-88, 0, 18], foreL: [-88, 0, -18] }],
      [1.2, {}],
    ],
  },
  hammer: {
    tool: 'hammer',
    hits: [0.36, 0.66, 0.96],
    poses: [
      [0, {}],
      [
        0.22,
        {
          ...crouch(0.22),
          spine: [10, 0, 0],
          armR: [-66, 0, 6],
          foreR: [-96, 0, 0],
          armL: [-64, 0, -12],
          foreL: [-38, 0, 0],
          head: [12, 0, 0],
        },
      ],
      [
        0.36,
        {
          ...crouch(0.26),
          spine: [14, 0, 0],
          armR: [-60, 0, 8],
          foreR: [-26, 0, 0],
          handR: [18, 0, 0],
          armL: [-64, 0, -12],
          foreL: [-38, 0, 0],
          head: [14, 0, 0],
        },
      ],
      [
        0.52,
        {
          ...crouch(0.22),
          spine: [10, 0, 0],
          armR: [-66, 0, 6],
          foreR: [-96, 0, 0],
          armL: [-64, 0, -12],
          foreL: [-38, 0, 0],
          head: [12, 0, 0],
        },
      ],
      [
        0.66,
        {
          ...crouch(0.26),
          spine: [14, 0, 0],
          armR: [-60, 0, 8],
          foreR: [-26, 0, 0],
          handR: [18, 0, 0],
          armL: [-64, 0, -12],
          foreL: [-38, 0, 0],
          head: [14, 0, 0],
        },
      ],
      [
        0.82,
        {
          ...crouch(0.22),
          spine: [10, 0, 0],
          armR: [-66, 0, 6],
          foreR: [-96, 0, 0],
          armL: [-64, 0, -12],
          foreL: [-38, 0, 0],
          head: [12, 0, 0],
        },
      ],
      [
        0.96,
        {
          ...crouch(0.26),
          spine: [14, 0, 0],
          armR: [-60, 0, 8],
          foreR: [-26, 0, 0],
          handR: [18, 0, 0],
          armL: [-64, 0, -12],
          foreL: [-38, 0, 0],
          head: [14, 0, 0],
        },
      ],
      [1.25, {}],
    ],
  },
  water: {
    tool: 'can',
    hits: [0.5],
    poses: [
      [0, {}],
      [0.34, { spine: [8, 0, 0], armR: [-58, 0, 6], foreR: [-24, 0, 0], head: [12, 0, 0] }],
      [0.5, { spine: [14, 0, 0], armR: [-66, 0, 6], foreR: [-14, 0, 0], handR: [42, 0, 0], head: [16, 0, 0] }],
      [1, { spine: [14, -10, 0], armR: [-66, 0, 14], foreR: [-14, 0, 0], handR: [46, 0, 0], head: [16, 0, 0] }],
      [1.35, {}],
    ],
  },
  door: {
    hits: [0.34],
    poses: [
      [0, {}],
      [0.24, { spine: [6, 0, 0], armR: [-62, 0, 4], foreR: [-22, 0, 0] }],
      [0.36, { spine: [6, 8, 0], armR: [-60, 0, 10], foreR: [-26, 0, 0], handR: [0, 0, 24] }],
      [0.62, { spine: [2, -12, 0], armR: [-44, 0, -14], foreR: [-54, 0, 0] }],
      [0.85, {}],
    ],
  },
  /* Something good in the parcel: held up, looked at. */
  show: {
    poses: [
      [0, {}],
      [
        0.34,
        {
          chest: [-8, 0, 0],
          armR: [-146, 0, 14],
          armL: [-146, 0, -14],
          foreR: [-28, 0, 0],
          foreL: [-28, 0, 0],
          head: [-22, 0, 0],
        },
      ],
      [
        0.7,
        {
          chest: [-10, 0, 4],
          armR: [-152, 0, 14],
          armL: [-152, 0, -14],
          foreR: [-22, 0, 0],
          foreL: [-22, 0, 0],
          head: [-24, 0, 0],
        },
      ],
      [
        1.1,
        {
          chest: [-8, 0, -4],
          armR: [-146, 0, 14],
          armL: [-146, 0, -14],
          foreR: [-28, 0, 0],
          foreL: [-28, 0, 0],
          head: [-22, 0, 0],
        },
      ],
      [1.5, {}],
    ],
  },
  /* Telling something: one hand, then the other. */
  tell: {
    poses: [
      [0, {}],
      [0.3, { armR: [-28, 0, -10], foreR: [-78, 0, -12], head: [4, 6, 0] }],
      [0.6, { armR: [-34, 0, -18], foreR: [-62, 0, -22], head: [-4, 0, 0] }],
      [0.95, { armR: [-16, 0, -6], foreR: [-40, 0, 0], armL: [-28, 0, 10], foreL: [-78, 0, 12], head: [4, -6, 0] }],
      [1.3, { armL: [-34, 0, 18], foreL: [-62, 0, 22], head: [-3, 0, 3] }],
      [1.9, {}],
    ],
  },
};
/* A pose, in the axes of each bone: parents first, so that an arm follows the back that leans. */
function solve(rest, pose) {
  const out = {},
    world = {};
  for (const [k, name] of Object.entries(BONES)) {
    const b = rest[name];
    if (!b) continue;
    const up = world[b.parent] || b.above,
      turn = pose[k] || [0, 0, 0],
      r = new T.Quaternion().setFromEuler(new T.Euler(turn[0] * RAD, turn[1] * RAD, turn[2] * RAD)),
      q = up.clone().invert().multiply(r).multiply(up).multiply(b.q);
    out[name] = q;
    world[name] = up.clone().multiply(q);
  }
  return out;
}
/* The skeleton as it stands at rest: what the standing clip begins with. */
function restOf(h) {
  const first = {},
    rest = {};
  for (const t of CLIPS.parado.tracks) {
    const [bone, what] = t.name.split('.');
    if (what === 'quaternion') first[bone] = new T.Quaternion().fromArray(t.values);
  }
  h.g.updateMatrixWorld(true);
  const base = h.g.getWorldQuaternion(new T.Quaternion()).invert();
  h.g.traverse((o) => {
    if (!Object.values(BONES).includes(o.name)) return;
    rest[o.name] = {
      q: first[o.name] || o.quaternion.clone(),
      p: o.position.clone(),
      parent: o.parent.name,
      above: base.clone().multiply(o.parent.getWorldQuaternion(new T.Quaternion())),
    };
  });
  return rest;
}
function clip(name, move, rest) {
  const times = move.poses.map((p) => p[0]),
    solved = move.poses.map((p) => solve(rest, p[1])),
    tracks = [];
  for (const bone of Object.values(BONES))
    if (rest[bone])
      tracks.push(
        new T.QuaternionKeyframeTrack(
          bone + '.quaternion',
          times,
          solved.flatMap((s) => s[bone].toArray()),
        ),
      );
  const hips = rest[BONES.hips];
  tracks.push(
    new T.VectorKeyframeTrack(
      BONES.hips + '.position',
      times,
      move.poses.flatMap((p) => [hips.p.x, hips.p.y + (p[1].low || 0), hips.p.z]),
    ),
  );
  return new T.AnimationClip(name, times[times.length - 1], tracks);
}

/* Tools: the handle leaves the hand forwards, at right angles to the arm. */
const part = (g, color, x, y, z, rx = 0) => {
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ color }));
  m.position.set(x, y, z);
  m.rotation.x = rx;
  return m;
};
const TOOLS = {
  pick: () => [
    part(new T.CylinderGeometry(0.022, 0.026, 0.78, 8), '#9a6b3f', 0, 0, 0.26, Math.PI / 2),
    part(new T.ConeGeometry(0.045, 0.34, 6), '#8d99a1', 0, -0.17, 0.62, Math.PI),
    part(new T.ConeGeometry(0.045, 0.3, 6), '#8d99a1', 0, 0.15, 0.62),
  ],
  hammer: () => [
    part(new T.CylinderGeometry(0.018, 0.02, 0.36, 8), '#9a6b3f', 0, 0, 0.12, Math.PI / 2),
    part(new T.BoxGeometry(0.07, 0.19, 0.07), '#5d6a72', 0, -0.02, 0.29),
  ],
  can: () => [
    part(new T.CylinderGeometry(0.1, 0.12, 0.2, 14), '#0e7c86', 0, -0.14, 0.12),
    part(new T.CylinderGeometry(0.018, 0.026, 0.3, 8), '#0e7c86', 0, -0.06, 0.32, 1.05),
    part(new T.TorusGeometry(0.08, 0.014, 6, 16), '#f6f1e7', 0, -0.01, 0.1),
  ],
};
const tools = {};
function makeTools(h) {
  const hand = h.g.getObjectByName(BONES.handR);
  if (!hand) return;
  const turn = h.g
    .getWorldQuaternion(new T.Quaternion())
    .invert()
    .multiply(hand.getWorldQuaternion(new T.Quaternion()))
    .invert();
  for (const k in TOOLS) {
    const g = new T.Group();
    g.add(...TOOLS[k]());
    g.quaternion.copy(turn);
    g.visible = false;
    hand.add(g);
    tools[k] = g;
  }
}
export function learnMoves() {
  const rest = restOf(hero);
  for (const k in MOVES) {
    CLIPS[k] = clip(k, MOVES[k], rest);
    CLIP_NAMES[k] = k;
  }
  makeTools(hero);
}
/* What is seen and heard at each stroke. */
const STROKES = {
  strike: (a) => {
    playSound('thud');
    burst(a.x, a.y + 1, a.z, 7, ['#cfcac0', '#9a9184', '#ffe9b0'], 5, 0.5);
  },
  shake: (a) => {
    if (a.v) a.v.sh = 1;
    playSound('step');
    for (let i = 0; i < 5; i++)
      puff(
        a.x + rand() * 4 - 2,
        a.y + 4 + rand() * 2,
        a.z + rand() * 4 - 2,
        rand() - 0.5,
        -1.2,
        rand() - 0.5,
        pick(['#7fb35a', '#a3bd5c']),
        0.2,
        1.6,
      );
  },
  hammer: (a) => {
    playSound('put');
    burst(a.x, a.y + 1.2, a.z, 5, ['#ffd24a', COL[3]], 4, 0.4);
  },
};
/** Plays a gesture and calls done at its last stroke. Returns how long it takes, in seconds. */
export function act(name, a, done) {
  const m = MOVES[name],
    hits = m.hits,
    last = hits[hits.length - 1];
  for (const k in tools) tools[k].visible = k === m.tool;
  hero.now = '';
  play(hero, name, 1);
  for (const s of hits)
    setTimeout(() => {
      STROKES[name]?.(a);
      if (s === last) done();
    }, s * 1000);
  const end = m.poses[m.poses.length - 1][0];
  if (m.tool) setTimeout(() => (tools[m.tool].visible = false), end * 1000 - 120);
  return end;
}
