/* Things to collect: one souvenir that only its city has, and finds that come from parcels, gifts and trips. Shapes only. */
import * as T from 'three';

const W = '#fbf6ea',
  GOLD = '#e0ac3a',
  RED = '#c8402f',
  STONE = '#cfc3aa',
  WOOD = '#9a6b43',
  DARK = '#3a4650',
  BLUE = '#3f7fae',
  GREEN = '#5d9a55',
  m = (l, o = {}) => ({ m: l, ...o }),
  glow = (v = 1.1) => ({ glow: v }),
  ring = (n, f) => Array.from({ length: n }, (_, i) => f((i * Math.PI * 2) / n, i)),
  cone = (b, r, h, x, y, z, c, o = {}, s = 8) => b.add(new T.ConeGeometry(r, h, s), c, { ...o, at: [x, y + h / 2, z] }),
  hoop = (b, r, t, at, c, o = {}, rot = [0, 0, 0], part = Math.PI * 2) =>
    b.add(new T.TorusGeometry(r, t, 8, 28, part), c, { flat: 0, ...o, at, rot }),
  base = (b, r = 1.3, c = STONE, h = 0.25) => b.cyl(r, r * 1.08, h, 0, 0, 0, c, m(3), 20),
  legs = (b, w, d, h, c, t = 0.13) => {
    for (const x of [-w, w]) for (const z of [-d, d]) b.cyl(t * 0.8, t, h, x, 0, z, c, m(13), 8);
    return b;
  },
  columns = (b, n, w, h, z, y = 0.3, c = W) => {
    for (let i = 0; i < n; i++) b.cyl(0.13, 0.16, h, -w / 2 + (w * i) / (n - 1), y, z, c, m(3), 12);
    return b;
  };
/* A beast on four legs: body, neck, head. */
const beast = (b, c, { h = 1, l = 1.5, w = 0.32, neck = 0.5, lean = 0.5, head = 0.24 } = {}) => {
  legs(b, w * 0.7, l * 0.36, h, c, 0.09);
  b.ball(w, 0, h + w * 0.7, 0, c, { flat: 0, sc: [1, 0.95, l / w / 2] }, 2);
  b.add(new T.CylinderGeometry(w * 0.34, w * 0.6, neck + w, 10), c, {
    at: [0, h + w + neck * 0.45, l * 0.42 + lean * neck * 0.4],
    rot: [lean, 0, 0],
  });
  return b.ball(head, 0, h + w + neck, l * 0.46 + lean * neck * 0.95, c, { flat: 0, sc: [0.8, 0.85, 1.3] }, 2);
};

/* One per city: key, name, rarity, room taken, height, shape. In the order of the cities. */
export const FROM = [
  /* Ajaccio */ [
    'genoese',
    'Watchtower',
    1,
    1.6,
    4.4,
    (b) => {
      b.cyl(1, 1.35, 3.2, 0, 0, 0, STONE, m(3), 18).cyl(1.25, 1.1, 0.5, 0, 3.2, 0, STONE, m(3), 18);
      ring(8, (a) => b.box(0.34, 0.45, 0.34, Math.cos(a) * 1.05, 3.7, Math.sin(a) * 1.05, STONE, m(3)));
      b.box(0.5, 0.9, 0.2, 0, 1.3, 1.1, DARK);
    },
  ],
  /* Geneva */ [
    'flowerclock',
    'Flower clock',
    1,
    1.7,
    1.2,
    (b) => {
      b.cyl(1.6, 1.7, 0.3, 0, 0, 0, GREEN, { rot: [0.3, 0, 0] }, 28);
      ring(12, (a, i) =>
        b.ball(0.16, Math.cos(a) * 1.3, 0.45 - Math.sin(a) * 0.4, Math.sin(a) * 1.25, i % 3 ? '#f2b632' : RED, {}, 1),
      );
      b.box(0.1, 0.06, 1.1, 0, 0.5, -0.35, W, { rot: [0.3, 0, 0] }).box(0.7, 0.06, 0.1, 0.3, 0.46, 0, W);
    },
  ],
  /* Venice */ [
    'gondola',
    'Gondola',
    2,
    2.6,
    2,
    (b) => {
      b.ball(1, 0, 0.35, 0, '#22282d', { flat: 0, sc: [0.55, 0.38, 2.7] }, 3).box(0.7, 0.1, 2.6, 0, 0.62, 0, RED);
      for (const s of [-1, 1])
        b.add(new T.ConeGeometry(0.14, 1.3, 6), GOLD, { at: [0, 1, s * 2.6], rot: [s * 0.35, 0, 0] });
      b.box(0.8, 0.5, 0.2, 0, 0.7, -0.9, RED);
    },
  ],
  /* Barcelona */ [
    'mosaic',
    'Mosaic bench',
    1,
    1.8,
    1.3,
    (b) => {
      for (let i = 0; i < 12; i++) {
        const x = -1.65 + i * 0.3,
          z = Math.sin(i * 0.85) * 0.35,
          c = ['#e8a13a', '#3f9fc0', '#d9573f', '#7fb35a'][i % 4];
        b.box(0.31, 0.45, 0.6, x, 0, z, W, m(3))
          .box(0.31, 0.12, 0.66, x, 0.45, z, c)
          .box(0.31, 0.7, 0.14, x, 0.5, z - 0.3, c);
      }
    },
  ],
  /* Rome */ [
    'columns',
    'Ancient columns',
    1,
    1.8,
    3.6,
    (b) => {
      b.box(3.2, 0.3, 1.2, 0, 0, 0, STONE, m(3));
      columns(b, 4, 2.6, 2.5, 0);
      b.box(2.1, 0.35, 0.8, -0.5, 2.8, 0, W, m(3)).box(0.6, 0.35, 0.6, 1.5, 0.3, 0.7, W, m(3, { rot: [0, 0.5, 0] }));
    },
  ],
  /* Tunis */ [
    'bluedoor',
    'Blue door',
    1,
    1.2,
    3.2,
    (b) => {
      b.box(2.1, 3, 0.5, 0, 0, 0, W, m(0)).box(1.1, 1.7, 0.16, 0, 0, 0.24, '#2f78b8', m(2));
      b.add(new T.CylinderGeometry(0.55, 0.55, 0.16, 20, 1, false, -Math.PI / 2, Math.PI), '#2f78b8', {
        at: [0, 1.7, 0.24],
        rot: [Math.PI / 2, 0, 0],
      });
      for (let i = 0; i < 9; i++) b.ball(0.045, -0.35 + (i % 3) * 0.35, 0.4 + ((i / 3) | 0) * 0.45, 0.35, DARK, {}, 1);
    },
  ],
  /* Lisbon */ [
    'tram',
    'Yellow tram',
    2,
    2.2,
    2.9,
    (b) => {
      b.box(1.5, 0.9, 3.4, 0, 0.4, 0, '#f0b92e')
        .box(1.5, 0.8, 3.3, 0, 1.3, 0, W)
        .box(1.56, 0.55, 2.9, 0, 1.4, 0, '#8fb6c4', glow(0.8));
      b.box(1.6, 0.2, 3.6, 0, 2.1, 0, '#d8d2c2').box(0.06, 0.6, 0.06, 0, 2.3, 0, DARK);
      for (const z of [-1, 1])
        for (const x of [-0.6, 0.6])
          b.add(new T.CylinderGeometry(0.3, 0.3, 0.14, 14), DARK, { at: [x, 0.3, z], rot: [0, 0, Math.PI / 2] });
    },
  ],
  /* London */ [
    'clocktower',
    'Clock tower',
    2,
    1.3,
    6.4,
    (b) => {
      b.box(1.3, 4, 1.3, 0, 0, 0, '#cdb98c', m(3)).box(1.5, 1.1, 1.5, 0, 3.9, 0, '#d8c79f', m(3));
      for (const a of [0, 1, 2, 3])
        b.add(new T.CylinderGeometry(0.42, 0.42, 0.06, 20), W, {
          ...glow(1),
          at: [Math.sin(a * 1.571) * 0.77, 4.45, Math.cos(a * 1.571) * 0.77],
          rot: [Math.PI / 2, 0, -a * 1.571],
        });
      cone(b, 1.05, 1.5, 0, 5, 0, '#4c5d5a', { rot: [0, 0.785, 0] }, 4);
    },
  ],
  /* Athens */ [
    'temple',
    'Small temple',
    2,
    2.4,
    3.3,
    (b) => {
      b.box(4, 0.25, 2.6, 0, 0, 0, W, m(3)).box(3.7, 0.25, 2.3, 0, 0.25, 0, W, m(3));
      for (const z of [-0.9, 0.9]) columns(b, 6, 3.2, 1.7, z, 0.5);
      b.box(3.6, 0.28, 2.2, 0, 2.2, 0, W, m(3)).roof(3.7, 0.75, 2.2, 0, 2.48, 0, W, m(3));
    },
  ],
  /* Marrakesh */ [
    'arch',
    'Mosaic arch',
    1,
    1.5,
    3.4,
    (b) => {
      for (const x of [-1, 1]) b.box(0.6, 2, 0.7, x, 0, 0, '#cf8a5a', m(0)).box(0.45, 1.3, 0.74, x, 0.4, 0, '#2f8f8a');
      hoop(b, 1, 0.32, [0, 2, 0], '#cf8a5a', m(0), [0, 0, 0], Math.PI);
      for (let i = 0; i < 7; i++)
        b.box(
          0.24,
          0.24,
          0.72,
          Math.cos((i + 0.5) * 0.449) * 1,
          1.9 + Math.sin((i + 0.5) * 0.449) * 1,
          0,
          i % 2 ? '#2f8f8a' : '#f2d28a',
        );
    },
  ],
  /* Edinburgh */ [
    'stones',
    'Standing stones',
    2,
    2.2,
    2.6,
    (b) => {
      ring(6, (a, i) =>
        b.box(
          0.6,
          1.5 + (i % 3) * 0.45,
          0.35,
          Math.cos(a) * 1.7,
          -0.1,
          Math.sin(a) * 1.7,
          '#8d918c',
          m(9, { rot: [0.05 * (i % 2 ? 1 : -1), -a + 1.57, 0.06] }),
        ),
      );
    },
  ],
  /* Reykjavik */ [
    'geyser',
    'Geyser',
    3,
    1.9,
    4.6,
    (b) => {
      b.cyl(1, 1.8, 0.6, 0, 0, 0, '#a58f78', m(9), 16).cyl(0.7, 0.7, 0.06, 0, 0.58, 0, '#7fd0dc', glow(0.5), 16);
      for (let i = 0; i < 14; i++)
        b.ball(
          0.22 + i * 0.028,
          Math.cos(i * 2.4) * 0.05 * i,
          0.9 + i * 0.25,
          Math.sin(i * 2.4) * 0.05 * i,
          '#eef8fa',
          { flat: 0 },
          1,
        );
    },
  ],
  /* Istanbul */ [
    'domes',
    'Domed pavilion',
    2,
    1.9,
    4,
    (b) => {
      b.box(2.6, 1.5, 2.6, 0, 0, 0, '#dccdb0', m(3)).ball(1.15, 0, 1.6, 0, '#7f9aa0', { flat: 0 }, 3);
      for (const x of [-1.2, 1.2])
        for (const z of [-1.2, 1.2]) cone(b.cyl(0.14, 0.18, 2.8, x, 0, z, W, m(3), 10), 0.2, 0.7, x, 2.8, z, '#7f9aa0');
      b.cyl(0.03, 0.03, 0.6, 0, 2.7, 0, GOLD, {}, 6).box(0.6, 0.95, 0.1, 0, 0, 1.28, DARK);
    },
  ],
  /* Cairo */ [
    'pyramid',
    'Pyramid',
    3,
    2.5,
    3,
    (b) => {
      for (let i = 0; i < 9; i++)
        b.box(4 - i * 0.44, 0.32, 4 - i * 0.44, 0, i * 0.32, 0, i % 2 ? '#dfc083' : '#d4b377', m(3));
      cone(b, 0.32, 0.4, 0, 2.86, 0, GOLD, { ...glow(0.4), rot: [0, 0.785, 0] }, 4);
    },
  ],
  /* Tromsø */ [
    'aurora',
    'Captured aurora',
    4,
    1.6,
    4.4,
    (b) => {
      base(b, 1.5, '#e9f1f4');
      for (let i = 0; i < 22; i++) {
        const u = i / 21,
          h = 1.7 + Math.sin(u * 9) * 0.7;
        b.box(
          0.14,
          h,
          0.05,
          -1.3 + u * 2.6,
          1 + Math.sin(u * 5) * 0.35,
          Math.sin(u * 7) * 0.5,
          ['#57f2b0', '#4fd6d8', '#a78bff'][(u * 2.99) | 0],
          { ...glow(1.5), rot: [0, u * 3, 0] },
        );
      }
    },
  ],
  /* Dakar */ [
    'baobab',
    'Baobab',
    2,
    1.8,
    5,
    (b) => {
      b.cyl(0.75, 1.15, 2.9, 0, -0.1, 0, '#a48672', m(2), 14);
      ring(8, (a, i) =>
        b
          .add(new T.CylinderGeometry(0.08, 0.28, 1.6, 7), '#a48672', {
            at: [Math.cos(a) * 0.95, 3.3, Math.sin(a) * 0.95],
            rot: [Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85],
          })
          .ball(
            0.5 + (i % 2) * 0.14,
            Math.cos(a) * 1.6,
            4 + (i % 3) * 0.14,
            Math.sin(a) * 1.6,
            '#7fa052',
            { sc: [1.2, 0.55, 1.2] },
            1,
          ),
      );
    },
  ],
  /* Tokyo */ [
    'pagoda',
    'Pagoda',
    3,
    1.9,
    6,
    (b) => {
      base(b, 1.8);
      for (let i = 0; i < 4; i++) {
        const s = 1 - i * 0.17,
          y = 0.25 + i * 1.15;
        b.box(1.7 * s, 0.75, 1.7 * s, 0, y, 0, i % 2 ? W : RED).add(
          new T.CylinderGeometry(0.75 * s, 1.95 * s, 0.42, 4),
          '#3f4b55',
          { at: [0, y + 0.95, 0], rot: [0, 0.785, 0] },
        );
      }
      b.cyl(0.05, 0.07, 1.2, 0, 4.8, 0, GOLD, {}, 8);
    },
  ],
  /* New York */ [
    'deco',
    'Art deco tower',
    2,
    1.3,
    6.2,
    (b) => {
      for (const [w, h, y] of [
        [1.8, 2, 0],
        [1.4, 1.4, 2],
        [1, 1, 3.4],
        [0.6, 0.6, 4.4],
      ]) {
        b.box(w, h, w, 0, y, 0, '#b9b3a4', m(3));
        for (let i = 0; i < 4; i++)
          for (const r of [0, 1])
            b.box(
              r ? 0.1 : w + 0.03,
              h * 0.82,
              r ? w + 0.03 : 0.1,
              r ? -w * 0.36 + i * w * 0.24 : 0,
              y + h * 0.08,
              r ? 0 : -w * 0.36 + i * w * 0.24,
              '#ffe2a0',
              glow(0.9),
            );
      }
      cone(b, 0.2, 1.2, 0, 5, 0, '#dfe6e8');
    },
  ],
  /* Montreal */ [
    'maple',
    'Red maple',
    2,
    1.7,
    4.8,
    (b) => {
      b.cyl(0.16, 0.28, 2.3, 0, 0, 0, '#6d5140', m(2), 9);
      for (let i = 0; i < 13; i++)
        b.ball(
          0.75 - (i % 3) * 0.1,
          Math.cos(i * 2.4) * 0.32 * Math.sqrt(i),
          2.7 + (i % 5) * 0.36,
          Math.sin(i * 2.4) * 0.32 * Math.sqrt(i),
          ['#d5442c', '#e86f2f', '#b93026'][i % 3],
          {},
          1,
        );
    },
  ],
  /* Los Angeles */ [
    'boards',
    'Surfboards',
    1,
    1.2,
    2.7,
    (b) => {
      [
        ['#f6a045', -0.6],
        ['#3fb8c5', 0],
        ['#ff6f61', 0.6],
      ].forEach(([c, x], i) =>
        b
          .ball(1, x, 1.3, i * 0.05, c, { flat: 0, sc: [0.27, 1.3, 0.05], rot: [-0.12, 0, x * 0.1] }, 3)
          .box(0.05, 2, 0.13, x, 0.3, i * 0.05, W),
      );
      b.box(2, 0.12, 0.12, 0, 0.9, -0.22, WOOD, m(2));
    },
  ],
  /* Anchorage */ [
    'igloo',
    'Igloo',
    3,
    2,
    2,
    (b) => {
      for (let j = 0; j < 5; j++)
        ring(14 - j * 2, (a) =>
          b.box(
            0.72 - j * 0.02,
            0.38,
            0.34,
            Math.cos(a + j * 0.2) * Math.cos(j * 0.3) * 1.6,
            j * 0.37,
            Math.sin(a + j * 0.2) * Math.cos(j * 0.3) * 1.6,
            j % 2 ? '#eaf6fb' : '#d9edf6',
            { rot: [0, -a - j * 0.2 + 1.571, 0] },
          ),
        );
      b.ball(0.95, 0, 1.25, 0, '#eaf6fb', { flat: 0, sc: [1, 0.62, 1] }, 2)
        .box(1.1, 0.95, 1, 0, 0, 1.75, '#d9edf6')
        .box(0.6, 0.65, 0.2, 0, 0, 2.2, '#ffca7a', glow(1));
    },
  ],
  /* Honolulu */ [
    'volcano',
    'Little volcano',
    3,
    2.3,
    2.8,
    (b) => {
      b.cyl(0.55, 2.2, 2.3, 0, 0, 0, '#5a4f4b', m(9), 14).cyl(0.45, 0.45, 0.1, 0, 2.24, 0, '#ff6a2a', glow(1.7), 12);
      ring(5, (a) =>
        b.add(new T.CylinderGeometry(0.07, 0.15, 1.5, 6), '#ff7a33', {
          ...glow(1.5),
          at: [Math.cos(a) * 1, 1.6, Math.sin(a) * 1],
          rot: [Math.sin(a) * -0.62, 0, Math.cos(a) * 0.62],
        }),
      );
      for (let i = 0; i < 4; i++) b.ball(0.25 + i * 0.09, i * 0.13, 2.6 + i * 0.3, 0, '#cfcac6', {}, 1);
    },
  ],
  /* Mexico City */ [
    'steps',
    'Step pyramid',
    3,
    2.5,
    3.1,
    (b) => {
      for (let i = 0; i < 5; i++)
        b.box(4 - i * 0.66, 0.5, 4 - i * 0.66, 0, i * 0.5, 0, i % 2 ? '#c5b18c' : '#b9a37c', m(3));
      for (let i = 0; i < 10; i++) b.box(0.9, 0.25 + i * 0.25, 0.24, 0, 0, 2.3 - i * 0.18, '#d8c7a3', m(3));
      b.box(0.9, 0.7, 0.9, 0, 2.5, 0, '#a4553c').box(0.4, 0.5, 0.1, 0, 2.5, 0.44, DARK);
    },
  ],
  /* Havana */ [
    'cabriolet',
    'Pink convertible',
    3,
    2.3,
    1.5,
    (b) => {
      b.box(1.5, 0.5, 3.9, 0, 0.35, 0, '#f08fb0')
        .box(1.46, 0.16, 1.5, 0, 0.84, 1.1, '#f08fb0')
        .box(1.46, 0.16, 1, 0, 0.84, -1.4, '#f08fb0')
        .box(1.2, 0.3, 1.1, 0, 0.72, -0.25, W);
      b.box(1.3, 0.45, 0.06, 0, 0.98, 0.4, '#bfe0ea', { rot: [-0.35, 0, 0] }).box(
        1.54,
        0.12,
        0.16,
        0,
        0.42,
        1.98,
        '#dfe6e8',
        m(5),
      );
      for (const x of [-0.72, 0.72])
        for (const z of [-1.2, 1.2])
          b.add(new T.CylinderGeometry(0.36, 0.36, 0.2, 18), DARK, { at: [x, 0.36, z], rot: [0, 0, 1.571] }).add(
            new T.CylinderGeometry(0.2, 0.2, 0.23, 14),
            W,
            { at: [x, 0.36, z], rot: [0, 0, 1.571] },
          );
      for (const x of [-0.5, 0.5])
        b.ball(0.13, x, 0.68, 1.95, '#fff2c0', glow(1), 2).box(0.1, 0.34, 0.6, x * 1.4, 0.86, -1.75, '#f08fb0');
    },
  ],
  /* Fort-de-France */ [
    'beachhut',
    'Beach hut',
    1,
    1.8,
    3.2,
    (b) => {
      legs(b, 1, 1, 2.1, WOOD).box(2.2, 0.1, 0.5, 0, 0.9, 1, WOOD, m(2));
      cone(b, 1.9, 1.2, 0, 2, 0, '#d8b46a', m(2), 10);
      b.ball(0.16, -0.5, 1.15, 1, '#ff8a4c', {}, 1).ball(0.16, 0.1, 1.15, 1, '#9fc44d', {}, 1);
    },
  ],
  /* Bogota */ [
    'golddisc',
    'Golden disc',
    4,
    1.2,
    2.9,
    (b) => {
      base(b, 1, '#55606a').cyl(0.1, 0.14, 0.8, 0, 0.2, 0, DARK, m(5), 8);
      b.add(new T.CylinderGeometry(1, 1, 0.1, 36), GOLD, {
        m: 5,
        flat: 0,
        glow: 0.35,
        at: [0, 1.85, 0],
        rot: [1.571, 0, 0],
      });
      ring(16, (a) =>
        b.add(new T.ConeGeometry(0.12, 0.34, 4), GOLD, {
          m: 5,
          glow: 0.35,
          at: [Math.cos(a) * 1.1, 1.85 + Math.sin(a) * 1.1, 0],
          rot: [0, 0, a - 1.571],
        }),
      );
      for (const x of [-0.33, 0.33]) b.ball(0.15, x, 2.05, 0.07, '#2f8f63', glow(0.7), 1);
      b.box(0.6, 0.1, 0.1, 0, 1.45, 0.06, '#a8741d');
    },
  ],
  /* Lima */ [
    'llama',
    'Llama',
    2,
    1,
    2.1,
    (b) => {
      beast(b, W, { h: 0.75, l: 1.25, w: 0.36, neck: 0.75, lean: 0.22, head: 0.2 });
      b.box(0.76, 0.1, 0.6, 0, 1.33, -0.05, RED).box(0.78, 0.08, 0.16, 0, 1.36, -0.05, '#f2b632');
      for (const x of [-0.1, 0.1]) cone(b, 0.06, 0.24, x, 1.98, 0.7, W);
    },
  ],
  /* Rio de Janeiro */ [
    'cablecar',
    'Cable car',
    3,
    2.2,
    4.6,
    (b) => {
      for (const x of [-1.9, 1.9]) b.cyl(0.1, 0.2, 4 + x * 0.2, x, 0, 0, DARK, m(5), 8);
      b.add(new T.CylinderGeometry(0.03, 0.03, 3.9, 5), DARK, { at: [0, 4, 0], rot: [0, 0, 1.571 + 0.19] }).box(
        0.07,
        0.8,
        0.07,
        0,
        3.1,
        0,
        DARK,
      );
      b.ball(0.85, 0, 2.5, 0, '#f2b632', { flat: 0, sc: [1.15, 0.72, 0.8] }, 3).ball(
        0.86,
        0,
        2.6,
        0,
        '#8fc4d6',
        { ...glow(0.7), flat: 0, sc: [1.17, 0.45, 0.82] },
        3,
      );
    },
  ],
  /* Buenos Aires */ [
    'bandstand',
    'Bandstand',
    2,
    2,
    3.7,
    (b) => {
      b.cyl(1.8, 1.9, 0.4, 0, 0, 0, STONE, m(3), 8);
      ring(8, (a) => b.cyl(0.06, 0.08, 2, Math.cos(a) * 1.5, 0.4, Math.sin(a) * 1.5, '#2f6b5c', m(5), 8));
      cone(b, 2.1, 1, 0, 2.4, 0, RED);
      b.ball(0.12, 0, 3.5, 0, GOLD, {}, 1);
    },
  ],
  /* Cape Town */ [
    'penguins',
    'Penguins',
    2,
    1.3,
    1.2,
    (b) => {
      [
        [0, 0, 1],
        [-0.75, 0.3, 0.8],
        [0.65, 0.45, 0.65],
      ].forEach(([x, z, s]) => {
        b.ball(0.34 * s, x, 0.45 * s, z, '#22282d', { flat: 0, sc: [0.85, 1.35, 0.8] }, 2)
          .ball(0.29 * s, x, 0.43 * s, z + 0.09 * s, W, { flat: 0, sc: [0.8, 1.25, 0.75] }, 2)
          .ball(0.19 * s, x, 0.97 * s, z, '#22282d', { flat: 0 }, 2);
        b.add(new T.ConeGeometry(0.06 * s, 0.2 * s, 6), '#f29b38', {
          at: [x, 0.95 * s, z + 0.23 * s],
          rot: [1.571, 0, 0],
        });
        for (const d of [-1, 1])
          b.box(0.05 * s, 0.5 * s, 0.17 * s, x + d * 0.3 * s, 0.3 * s, z, '#22282d', { rot: [0, 0, d * 0.25] });
      });
    },
  ],
  /* Nairobi */ [
    'giraffe',
    'Giraffe',
    3,
    1.4,
    4.9,
    (b) => {
      beast(b, '#e2b25c', { h: 1.9, l: 1.6, w: 0.42, neck: 2, lean: 0.25, head: 0.24 });
      for (let i = 0; i < 12; i++)
        b.ball(
          0.13,
          (i % 2 ? 1 : -1) * 0.36,
          2 + (i % 3) * 0.18,
          -0.6 + ((i / 2) | 0) * 0.24,
          '#9a5f2c',
          { sc: [0.4, 1, 1] },
          1,
        );
      for (let i = 0; i < 6; i++)
        b.ball(0.1, (i % 2 ? 1 : -1) * 0.15, 2.9 + i * 0.24, 0.72 + i * 0.05, '#9a5f2c', { sc: [0.5, 1, 1] }, 1);
      for (const x of [-0.09, 0.09]) b.cyl(0.03, 0.03, 0.26, x, 4.42, 1.1, '#9a5f2c', {}, 6);
    },
  ],
  /* Saint-Denis */ [
    'waterfall',
    'Waterfall',
    2,
    2,
    3.8,
    (b) => {
      b.cyl(1.8, 1.9, 0.3, 0, 0, 0.4, '#8b8f86', m(9), 14).cyl(1.5, 1.5, 0.05, 0, 0.29, 0.4, '#5fc0cf', glow(0.3), 14);
      for (let i = 0; i < 6; i++)
        b.ball(
          0.95 - i * 0.07,
          Math.cos(i * 2.2) * 0.5,
          0.5 + i * 0.5,
          -0.9 + Math.sin(i) * 0.2,
          i % 2 ? '#6d7a5c' : '#7f857c',
          m(9),
          1,
        );
      for (let i = 0; i < 5; i++)
        b.box(0.2, 2.9, 0.08, -0.4 + i * 0.2, 0.3, 0.1 + (i % 2) * 0.05, i % 2 ? '#d6f2f7' : '#9fdcea', glow(0.4));
    },
  ],
  /* Dubai */ [
    'needle',
    'Glass needle',
    3,
    1.4,
    7,
    (b) => {
      base(b, 1.3, '#d9dfe2');
      for (let i = 0; i < 6; i++)
        ring(3, (a) =>
          b.cyl(
            0.3 - i * 0.035,
            0.34 - i * 0.035,
            1.1 + i * 0.62,
            Math.cos(a + i * 0.35) * (0.5 - i * 0.08),
            0.2,
            Math.sin(a + i * 0.35) * (0.5 - i * 0.08),
            i % 2 ? '#9fc6d6' : '#c9e0e8',
            glow(0.25),
            12,
          ),
        );
      b.cyl(0.03, 0.1, 2, 0, 4.6, 0, '#dfe6e8', m(5), 8);
    },
  ],
  /* Mumbai */ [
    'elephant',
    'Festival elephant',
    3,
    1.9,
    2.9,
    (b) => {
      beast(b, '#8f979c', { h: 1, l: 2, w: 0.68, neck: 0.1, lean: 0.6, head: 0.5 });
      for (const s of [-1, 1])
        b.ball(0.45, s * 0.6, 1.95, 0.95, '#a2a9ad', { flat: 0, sc: [0.9, 1, 0.14], rot: [0, s * 0.5, 0] }, 2).add(
          new T.ConeGeometry(0.06, 0.6, 7),
          W,
          { at: [s * 0.2, 1.45, 1.6], rot: [1.9, 0, 0] },
        );
      for (let i = 0; i < 6; i++)
        b.ball(0.17 - i * 0.015, 0, 1.6 - i * 0.22, 1.55 + Math.sin(i * 0.5) * 0.16, '#8f979c', {}, 1);
      b.box(1.42, 0.1, 1, 0, 2.08, -0.2, RED)
        .box(1.46, 0.5, 0.9, 0, 1.6, -0.2, RED)
        .box(1.48, 0.1, 0.94, 0, 1.55, -0.2, GOLD)
        .box(0.6, 0.5, 0.6, 0, 2.15, -0.2, GOLD);
    },
  ],
  /* Kathmandu */ [
    'prayers',
    'Prayer flags',
    2,
    2.2,
    3,
    (b) => {
      for (const x of [-2, 2]) b.cyl(0.05, 0.08, 2.9, x, 0, 0, WOOD, m(2), 7);
      for (let i = 0; i < 11; i++) {
        const u = (i + 0.5) / 11;
        b.box(
          0.31,
          0.38,
          0.03,
          -2 + u * 4,
          2.3 - Math.sin(u * Math.PI) * 0.6,
          0,
          [BLUE, W, RED, GREEN, '#f2c53a'][i % 5],
          { rot: [0.1, 0, (u - 0.5) * 0.5] },
        );
      }
    },
  ],
  /* Bangkok */ [
    'stupa',
    'Golden stupa',
    3,
    1.7,
    5,
    (b) => {
      for (let i = 0; i < 4; i++)
        b.cyl(1.5 - i * 0.25, 1.6 - i * 0.25, 0.3, 0, i * 0.3, 0, i ? GOLD : W, m(5, { flat: 0 }), 24);
      b.ball(0.78, 0, 1.6, 0, GOLD, m(5, { flat: 0, sc: [1, 1.05, 1] }), 3);
      for (let i = 0; i < 8; i++)
        b.cyl(0.3 - i * 0.035, 0.33 - i * 0.035, 0.28, 0, 2.3 + i * 0.27, 0, GOLD, m(5, { flat: 0 }), 14);
    },
  ],
  /* Singapore */ [
    'lighttree',
    'Tree of light',
    4,
    1.8,
    5.6,
    (b) => {
      b.cyl(0.25, 0.6, 3.6, 0, 0, 0, '#7a4a8a', m(5), 12);
      ring(14, (a, i) => {
        b.add(new T.CylinderGeometry(0.03, 0.06, 1.9, 5), '#b06acb', {
          ...glow(1.1),
          at: [Math.cos(a) * 0.85, 4.2, Math.sin(a) * 0.85],
          rot: [Math.sin(a) * 1.05, 0, -Math.cos(a) * 1.05],
        });
        b.ball(0.13, Math.cos(a) * 1.7, 4.7, Math.sin(a) * 1.7, ['#ff7ad9', '#7ae0ff', '#ffd97a'][i % 3], glow(1.7), 1);
        b.ball(0.16, Math.cos(a * 3) * 0.5, 0.5 + i * 0.2, Math.sin(a * 3) * 0.5, GREEN, {}, 1);
      });
    },
  ],
  /* Hong Kong */ [
    'junk',
    'Junk',
    3,
    2.8,
    4.6,
    (b) => {
      b.ball(1, 0, 0.5, 0, '#7d4a2f', { flat: 0, sc: [0.85, 0.6, 2.6] }, 3)
        .box(1.2, 0.5, 1, 0, 0.9, -1.8, '#7d4a2f', m(2))
        .box(1.2, 0.1, 3.6, 0, 0.92, 0, WOOD, m(2));
      for (const [z, h, w] of [
        [0.9, 2.3, 1.5],
        [-0.6, 3.1, 2],
      ]) {
        b.cyl(0.06, 0.08, h + 0.6, 0, 0.8, z, WOOD, m(2), 7);
        for (let i = 0; i < 5; i++)
          b.box(0.05, h / 5 - 0.04, w * (1 - i * 0.07), 0.1, 1.2 + (i * h) / 5, z - 0.15, RED).box(
            0.09,
            0.05,
            w * (1 - i * 0.07),
            0.1,
            1.16 + (i * h) / 5,
            z - 0.15,
            '#f2b632',
          );
      }
    },
  ],
  /* Seoul */ [
    'palace',
    'Palace gate',
    3,
    2.3,
    3.9,
    (b) => {
      b.box(3.8, 1.3, 1.5, 0, 0, 0, STONE, m(3)).box(0.9, 1, 1.56, 0, 0, 0, DARK);
      columns(b, 5, 3.2, 1, 0.5, 1.3, RED);
      b.box(3.2, 0.9, 0.9, 0, 1.35, 0, '#2f7a68')
        .add(new T.CylinderGeometry(1, 2.5, 0.8, 4), '#46525c', {
          at: [0, 2.7, 0],
          rot: [0, 0.785, 0],
          sc: [1.25, 1, 0.62],
        })
        .box(2.2, 0.18, 0.2, 0, 3.1, 0, '#46525c');
    },
  ],
  /* Sydney */ [
    'kangaroo',
    'Kangaroo',
    2,
    1,
    2,
    (b) => {
      b.ball(0.42, 0, 0.85, -0.05, '#b9814f', { flat: 0, sc: [0.8, 1.25, 0.9], rot: [0.35, 0, 0] }, 2)
        .ball(0.25, 0, 1.45, 0.22, '#b9814f', { flat: 0 }, 2)
        .ball(0.2, 0, 1.78, 0.38, '#b9814f', { flat: 0, sc: [0.8, 0.85, 1.35] }, 2);
      for (const x of [-0.11, 0.11])
        cone(b, 0.07, 0.34, x, 1.88, 0.26, '#b9814f').box(0.14, 0.12, 0.7, x * 2.3, 0, 0.2, '#9a6738');
      b.add(new T.ConeGeometry(0.16, 1.5, 8), '#b9814f', { at: [0, 0.3, -0.85], rot: [-1.85, 0, 0] }).ball(
        0.13,
        0,
        1.05,
        0.44,
        '#d8a677',
        {},
        1,
      );
    },
  ],
  /* Auckland */ [
    'kiwi',
    'Kiwi',
    3,
    0.8,
    1,
    (b) => {
      b.ball(0.42, 0, 0.55, 0, '#7d5a3c', { flat: 0, sc: [0.9, 0.9, 1.15] }, 2).ball(
        0.19,
        0,
        0.88,
        0.45,
        '#8d6a4a',
        { flat: 0 },
        2,
      );
      b.add(new T.ConeGeometry(0.035, 0.65, 6), '#e8d2a8', { at: [0, 0.72, 0.85], rot: [2.05, 0, 0] });
      for (const x of [-0.14, 0.14])
        b.cyl(0.035, 0.035, 0.3, x, 0, 0.05, '#c99a5f', {}, 6).box(0.1, 0.03, 0.26, x, 0, 0.12, '#c99a5f');
    },
  ],
  /* Papeete */ [
    'outrigger',
    'Outrigger canoe',
    2,
    2.5,
    2.6,
    (b) => {
      b.ball(1, 0, 0.3, 0, '#c0542f', { flat: 0, sc: [0.3, 0.32, 2.5] }, 3).ball(
        1,
        1.4,
        0.2,
        0,
        WOOD,
        { flat: 0, sc: [0.11, 0.11, 1.6] },
        2,
      );
      for (const z of [-0.7, 0.7])
        b.add(new T.CylinderGeometry(0.04, 0.04, 1.6, 6), WOOD, { at: [0.7, 0.55, z], rot: [0, 0, 1.571] });
      const g = new T.BufferGeometry()
        .setAttribute(
          'position',
          new T.Float32BufferAttribute(
            [0, 0.5, 0.3, 0, 2.7, -0.3, 0, 0.9, -1.4, 0, 0.5, 0.3, 0, 0.9, -1.4, 0, 2.7, -0.3],
            3,
          ),
        )
        .setAttribute('normal', new T.Float32BufferAttribute(new Array(18).fill(0), 3));
      b.add(g, '#fff1d6');
    },
  ],
];
/* Found in parcels, gifts and trips. The common ones can also be built. key: name, rarity, room, height, recipe, shape. */
export const FINDS = {
  birdhouse: [
    'Birdhouse',
    0,
    0.6,
    2.4,
    { wood: 3 },
    (b) =>
      b
        .cyl(0.05, 0.07, 1.6, 0, 0, 0, WOOD, m(2), 7)
        .box(0.5, 0.5, 0.45, 0, 1.6, 0, '#5b93ad')
        .roof(0.7, 0.35, 0.6, 0, 2.1, 0, RED)
        .ball(0.08, 0, 1.88, 0.22, DARK, {}, 1),
  ],
  beehive: [
    'Beehive',
    0,
    0.7,
    1.3,
    { wood: 4 },
    (b) =>
      legs(b, 0.28, 0.28, 0.35, WOOD, 0.05)
        .box(0.75, 0.35, 0.7, 0, 0.35, 0, W)
        .box(0.72, 0.35, 0.67, 0, 0.72, 0, '#f2c53a')
        .box(0.85, 0.08, 0.8, 0, 1.08, 0, '#8a9aa2', m(5)),
  ],
  scarecrow: [
    'Scarecrow',
    0,
    0.7,
    2.3,
    { wood: 4 },
    (b) =>
      b
        .cyl(0.05, 0.05, 2, 0, 0, 0, WOOD, m(2), 6)
        .box(1.6, 0.1, 0.1, 0, 1.3, 0, WOOD, m(2))
        .box(0.6, 0.75, 0.3, 0, 0.75, 0, BLUE)
        .box(1.3, 0.24, 0.24, 0, 1.24, 0, BLUE)
        .ball(0.24, 0, 1.78, 0, '#e8c98a', { flat: 0 }, 2)
        .cyl(0.42, 0.42, 0.05, 0, 1.93, 0, '#c99a4a', {}, 14)
        .cyl(0.16, 0.24, 0.26, 0, 1.96, 0, '#c99a4a', {}, 12),
  ],
  postbox: [
    'Postbox',
    0,
    0.6,
    1.5,
    { metal: 3 },
    (b) =>
      b
        .cyl(0.05, 0.05, 0.9, 0, 0, 0, DARK, m(5), 7)
        .box(0.5, 0.5, 0.35, 0, 0.9, 0, '#f2b632')
        .add(new T.CylinderGeometry(0.25, 0.25, 0.35, 16, 1, false, 0, Math.PI), '#f2b632', {
          at: [0, 1.4, 0],
          rot: [1.571, 1.571, 0],
        })
        .box(0.3, 0.04, 0.02, 0, 1.25, 0.18, DARK),
  ],
  picnic: [
    'Picnic',
    0,
    1.3,
    0.6,
    { wood: 3 },
    (b) => {
      for (let i = 0; i < 36; i++)
        b.box(
          0.34,
          0.03,
          0.34,
          -0.85 + (i % 6) * 0.34,
          0,
          -0.85 + ((i / 6) | 0) * 0.34,
          (i + ((i / 6) | 0)) % 2 ? RED : W,
        );
      b.box(0.6, 0.3, 0.4, 0.4, 0.03, 0.3, '#c99a4a', m(2))
        .cyl(0.06, 0.07, 0.36, -0.3, 0.03, 0.1, '#3f7f56', {}, 9)
        .ball(0.09, -0.5, 0.1, -0.35, RED, {}, 1);
    },
  ],
  barrow: [
    'Flower barrow',
    0,
    1,
    1.1,
    { wood: 5 },
    (b) => {
      b.box(0.8, 0.35, 1.1, 0, 0.4, 0, '#3f8f7a').add(new T.CylinderGeometry(0.25, 0.25, 0.1, 14), DARK, {
        at: [0, 0.25, 0.75],
        rot: [0, 0, 1.571],
      });
      for (const x of [-0.3, 0.3])
        b.box(0.06, 0.06, 0.9, x, 0.5, -0.9, WOOD, m(2)).box(0.06, 0.42, 0.06, x, 0, -0.4, WOOD);
      for (let i = 0; i < 9; i++)
        b.ball(
          0.14,
          -0.25 + (i % 3) * 0.25,
          0.85 + (i % 2) * 0.08,
          -0.35 + ((i / 3) | 0) * 0.33,
          ['#ff8fb0', '#ffd84f', W][i % 3],
          {},
          1,
        );
    },
  ],
  anchor: [
    'Old anchor',
    1,
    1,
    2.3,
    { metal: 16 },
    (b) =>
      hoop(
        b.cyl(0.09, 0.11, 1.7, 0, 0.3, 0, DARK, m(5), 10).box(1, 0.12, 0.12, 0, 1.6, 0, DARK, m(5)),
        0.75,
        0.1,
        [0, 0.95, 0],
        DARK,
        m(5),
        [0, 0, Math.PI],
        Math.PI,
      ).cyl(0.9, 1, 0.15, 0, 0, 0, STONE, m(3), 16),
  ],
  shipbell: [
    'Ship’s bell',
    1,
    0.8,
    2.2,
    { metal: 10, wood: 8 },
    (b) => {
      for (const x of [-0.6, 0.6]) b.box(0.14, 1.9, 0.14, x, 0, 0, WOOD, m(2));
      b.box(1.5, 0.15, 0.2, 0, 1.85, 0, WOOD, m(2))
        .cyl(0.17, 0.4, 0.6, 0, 1.15, 0, GOLD, m(5, { flat: 0 }), 20)
        .ball(0.09, 0, 1.12, 0, DARK, {}, 1);
    },
  ],
  campfire: [
    'Campfire',
    1,
    1.1,
    1.1,
    { wood: 12, stone: 6 },
    (b) => {
      ring(9, (a) => b.ball(0.19, Math.cos(a) * 0.75, 0.08, Math.sin(a) * 0.75, '#8d918c', m(9), 1));
      ring(4, (a) =>
        b.add(new T.CylinderGeometry(0.08, 0.1, 0.9, 7), WOOD, {
          m: 2,
          at: [Math.cos(a) * 0.2, 0.26, Math.sin(a) * 0.2],
          rot: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9],
        }),
      );
      cone(
        cone(b, 0.34, 0.95, 0, 0.15, 0, '#ff8a2f', glow(1.7), 7),
        0.18,
        0.6,
        0.05,
        0.2,
        0.08,
        '#ffe08a',
        glow(1.9),
        7,
      );
    },
  ],
  hammock: [
    'Hammock',
    1,
    1.7,
    1.7,
    { wood: 14 },
    (b) => {
      for (const x of [-1.5, 1.5]) b.cyl(0.09, 0.13, 1.7, x, 0, 0, WOOD, m(2), 8);
      for (let i = 0; i < 10; i++)
        b.box(
          0.29,
          0.05,
          0.75,
          -1.3 + i * 0.29,
          1.3 - Math.sin(((i + 0.5) / 10) * Math.PI) * 0.7,
          0,
          i % 2 ? '#ff8a6a' : W,
          { rot: [0, 0, Math.cos(((i + 0.5) / 10) * Math.PI) * -0.65] },
        );
    },
  ],
  gramophone: [
    'Gramophone',
    1,
    0.8,
    2,
    { wood: 10, metal: 10 },
    (b) =>
      b
        .box(0.9, 0.9, 0.9, 0, 0, 0, '#7d4a2f', m(2))
        .cyl(0.34, 0.34, 0.05, 0, 0.9, 0, '#22282d', {}, 24)
        .add(new T.CylinderGeometry(0.62, 0.06, 0.95, 20, 1, true), GOLD, {
          m: 5,
          flat: 0,
          at: [0.1, 1.45, 0.15],
          rot: [0.75, 0, 0],
        }),
  ],
  telescope: [
    'Great telescope',
    2,
    1.3,
    2.9,
    null,
    (b) =>
      base(b, 1.2)
        .cyl(0.2, 0.34, 1.2, 0, 0.2, 0, DARK, m(5), 12)
        .add(new T.CylinderGeometry(0.3, 0.24, 2.3, 20), W, { flat: 0, at: [0, 1.85, 0.1], rot: [0.85, 0, 0] })
        .add(new T.CylinderGeometry(0.33, 0.33, 0.2, 20), GOLD, { m: 5, at: [0, 2.6, 0.95], rot: [0.85, 0, 0] }),
  ],
  sundial: [
    'Sundial',
    2,
    1,
    1.6,
    null,
    (b) =>
      base(b, 1)
        .cyl(0.22, 0.34, 0.8, 0, 0.2, 0, STONE, m(3), 10)
        .cyl(0.72, 0.72, 0.1, 0, 1, 0, '#c99a4a', m(5), 26)
        .add(new T.ConeGeometry(0.26, 0.6, 3), GOLD, { m: 5, at: [0, 1.38, 0], sc: [0.15, 1, 1] }),
  ],
  jukebox: [
    'Jukebox',
    2,
    0.9,
    2,
    null,
    (b) => {
      b.box(1.1, 1.3, 0.7, 0, 0, 0, '#8a2f3a').add(
        new T.CylinderGeometry(0.55, 0.55, 0.7, 24, 1, false, -1.571, Math.PI),
        '#8a2f3a',
        { at: [0, 1.3, 0], rot: [1.571, 0, 0] },
      );
      for (const [r, c] of [
        [0.48, '#ffb43a'],
        [0.36, '#ff6fa8'],
        [0.24, '#6fd8ff'],
      ])
        hoop(b, r, 0.045, [0, 1.3, 0.36], c, glow(1.6), [0, 0, 0], Math.PI)
          .box(0.09, 1, 0.09, r, 0.3, 0.35, c, glow(1.6))
          .box(0.09, 1, 0.09, -r, 0.3, 0.35, c, glow(1.6));
    },
  ],
  icebear: [
    'Ice bear',
    2,
    1.4,
    2.1,
    null,
    (b) => {
      base(b, 1.35, '#dff1f8');
      beast(b, '#bfe6f4', { h: 0.95, l: 1.6, w: 0.5, neck: 0.25, lean: 0.9, head: 0.32 });
      for (const x of [-0.16, 0.16]) b.ball(0.08, x, 2, 1, '#bfe6f4', glow(0.3), 1);
    },
  ],
  treasure: [
    'Treasure chest',
    3,
    1,
    1.4,
    null,
    (b) => {
      b.box(1.4, 0.65, 0.9, 0, 0, 0, '#7d4a2f', m(2)).add(
        new T.CylinderGeometry(0.45, 0.45, 1.4, 18, 1, false, 0, Math.PI),
        '#7d4a2f',
        { m: 2, at: [0, 0.95, -0.5], rot: [-0.7, 0, 1.571] },
      );
      for (const x of [-0.5, 0.5]) b.box(0.1, 0.68, 0.94, x, 0, 0, GOLD, m(5));
      for (let i = 0; i < 22; i++)
        b.ball(
          0.11,
          Math.cos(i * 2.4) * 0.11 * Math.sqrt(i),
          0.68 + (i % 4) * 0.05,
          Math.sin(i * 2.4) * 0.07 * Math.sqrt(i),
          i % 6 ? GOLD : ['#e8455a', '#3fc0a0', '#5a8fe8'][i % 3],
          glow(0.5),
          1,
        );
    },
  ],
  rocket: [
    'Little rocket',
    3,
    1.3,
    5,
    null,
    (b) => {
      b.cyl(0.55, 0.55, 2.6, 0, 0.9, 0, W, {}, 24);
      cone(b, 0.55, 1.2, 0, 3.5, 0, RED, { flat: 0 }, 24);
      b.cyl(0.4, 0.6, 0.35, 0, 0.55, 0, DARK, m(5), 18);
      ring(4, (a) =>
        b.box(0.1, 1.3, 0.75, Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62, RED, { rot: [0, -a + 1.571, 0] }),
      );
      b.add(new T.CylinderGeometry(0.24, 0.24, 0.1, 20), '#7fd0e8', {
        ...glow(0.9),
        at: [0, 2.7, 0.53],
        rot: [1.571, 0, 0],
      });
    },
  ],
  meteorite: [
    'Meteorite',
    3,
    1.3,
    1.7,
    null,
    (b) => {
      ring(10, (a, i) =>
        b.ball(
          0.26,
          Math.cos(a) * 1.15,
          0,
          Math.sin(a) * 1.15,
          '#7d6a58',
          m(9, { sc: [1, 0.6 + (i % 2) * 0.3, 1] }),
          1,
        ),
      );
      b.ball(0.75, 0, 0.6, 0, '#4a4550', m(9, { sc: [1, 0.85, 0.95] }), 1);
      for (let i = 0; i < 9; i++)
        b.ball(
          0.13,
          Math.cos(i * 2.4) * 0.66,
          0.35 + (i % 4) * 0.22,
          Math.sin(i * 2.4) * 0.62,
          '#ff8a3a',
          glow(1.7),
          0,
        );
    },
  ],
  carousel: [
    'Carousel',
    4,
    2.6,
    4,
    null,
    (b) => {
      b.cyl(2.4, 2.5, 0.3, 0, 0, 0, RED, {}, 24).cyl(0.35, 0.35, 2.6, 0, 0.3, 0, GOLD, m(5), 14);
      ring(8, (a, i) => {
        const x = Math.cos(a) * 1.75,
          z = Math.sin(a) * 1.75,
          y = 0.9 + (i % 2) * 0.35;
        b.cyl(0.035, 0.035, 2.5, x, 0.3, z, GOLD, m(5), 6)
          .ball(0.25, x, y, z, i % 2 ? W : '#c99a6a', { flat: 0, sc: [0.7, 0.8, 1.7], rot: [0, -a, 0] }, 2)
          .ball(0.14, x - Math.sin(a) * 0.45, y + 0.3, z + Math.cos(a) * 0.45, i % 2 ? W : '#c99a6a', { flat: 0 }, 2);
        b.ball(0.1, Math.cos(a) * 2.45, 2.85, Math.sin(a) * 2.45, '#ffe08a', glow(1.7), 1);
      });
      cone(b, 2.7, 1.2, 0, 2.8, 0, '#f4ecdc', {}, 16);
      b.ball(0.16, 0, 4.05, 0, GOLD, {}, 1);
    },
  ],
  greatwheel: [
    'Great wheel',
    4,
    2.4,
    6.6,
    null,
    (b) => {
      const turn = { spin: 0.35, piv: [0, 3.5, 0] };
      for (const z of [-0.6, 0.6])
        for (const s of [-1, 1])
          b.add(new T.CylinderGeometry(0.07, 0.1, 3.8, 7), W, { m: 5, at: [s * 0.8, 1.75, z], rot: [0, 0, s * 0.43] });
      for (const z of [-0.3, 0.3]) hoop(b, 2.7, 0.06, [0, 3.5, z], '#ff8fb0', { ...turn, glow: 0.9 });
      ring(10, (a, i) =>
        b
          .add(new T.BoxGeometry(2.7, 0.05, 0.05), W, {
            ...turn,
            at: [Math.cos(a) * 1.35, 3.5 + Math.sin(a) * 1.35, 0],
            rot: [0, 0, a],
          })
          .box(
            0.5,
            0.45,
            0.55,
            Math.cos(a) * 2.7,
            3.28 + Math.sin(a) * 2.7,
            0,
            [BLUE, RED, '#f2b632', GREEN][i % 4],
            turn,
          ),
      );
    },
  ],
  dinosaur: [
    'Dinosaur skeleton',
    4,
    2.5,
    3.6,
    null,
    (b) => {
      b.box(4.6, 0.25, 1.8, 0, 0, 0, '#55606a', m(3));
      for (let i = 0; i < 17; i++) {
        const u = i / 16,
          x = -2.2 + u * 4.1,
          y = 1.1 + Math.sin(u * 2.5) * 1.1 + u * 0.55;
        b.ball(0.13 + Math.sin(u * 3.14) * 0.08, x, y, 0, W, {}, 1);
        if (i > 5 && i < 12)
          for (const s of [-1, 1])
            hoop(b, 0.42, 0.045, [x, y - 0.38, 0], W, {}, [s * 0.2, 1.571, 1.9 + (s > 0 ? 0 : 1.4)], 2.2);
      }
      b.ball(0.38, 2.15, 2.5, 0, W, { sc: [1.45, 0.75, 0.7] }, 1).box(0.75, 0.12, 0.36, 2.25, 2.06, 0, W, {
        rot: [0, 0, -0.2],
      });
      for (const z of [-0.35, 0.35])
        b.add(new T.CylinderGeometry(0.08, 0.1, 1, 7), W, { at: [0.05, 1.5, z], rot: [0, 0, 0.45] })
          .cyl(0.07, 0.07, 0.9, 0.25, 0.25, z, W, {}, 7)
          .box(0.5, 0.1, 0.24, 0.38, 0.25, z, W);
    },
  ],
  goldplane: [
    'The golden plane',
    5,
    1.5,
    3.2,
    null,
    (b) => {
      const g = { m: 5, flat: 0, glow: 0.45 };
      base(b, 1.4, '#2b333a', 0.4).cyl(0.06, 0.1, 1.4, 0, 0.4, 0, GOLD, g, 10);
      b.add(new T.CapsuleGeometry(0.24, 1.7, 6, 16), GOLD, { ...g, at: [0, 2.15, 0], rot: [1.2, 0, 0] });
      b.add(new T.BoxGeometry(3, 0.07, 0.5), GOLD, { ...g, at: [0, 2.2, 0.1], rot: [-0.37, 0, 0] })
        .add(new T.BoxGeometry(1.1, 0.06, 0.32), GOLD, { ...g, at: [0, 1.85, -0.98], rot: [-0.37, 0, 0] })
        .add(new T.BoxGeometry(0.06, 0.55, 0.36), GOLD, { ...g, at: [0, 2.1, -1.1], rot: [-0.37, 0, 0] });
      ring(3, (a) =>
        b.add(new T.BoxGeometry(0.1, 0.6, 0.04), GOLD, {
          ...g,
          at: [Math.sin(a) * 0.3, 2.55 + Math.cos(a) * 0.3, 1.12],
          rot: [-0.37, 0, -a],
        }),
      );
    },
  ],
  heart: [
    'Heart of the sky',
    5,
    1.3,
    3.2,
    null,
    (b) => {
      base(b, 1.2, '#2b333a', 0.4);
      ring(7, (a, i) =>
        b.add(
          new T.ConeGeometry(0.2 + (i % 3) * 0.05, 1.1 + (i % 3) * 0.5, 5),
          ['#63d8ff', '#8a9bff', '#c58aff'][i % 3],
          {
            glow: 1.1,
            at: [Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5],
            rot: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35],
          },
        ),
      );
      b.add(new T.OctahedronGeometry(0.62), '#e6fbff', { glow: 1.9, at: [0, 2.35, 0], sc: [0.8, 1.35, 0.8] });
      hoop(
        hoop(b, 0.95, 0.03, [0, 2.35, 0], GOLD, { m: 5 }, [1.2, 0.4, 0]),
        1.08,
        0.03,
        [0, 2.35, 0],
        GOLD,
        { m: 5 },
        [1.9, -0.5, 0],
      );
    },
  ],
  phoenix: [
    'Phoenix',
    5,
    1.5,
    3.8,
    null,
    (b) => {
      base(b, 1.3, '#2b333a', 0.4);
      b.ball(0.42, 0, 1.9, 0, '#ff6a2a', { glow: 1, flat: 0, sc: [0.8, 1.3, 0.8] }, 2)
        .ball(0.24, 0, 2.75, 0.18, '#ffb43a', { glow: 1, flat: 0 }, 2)
        .add(new T.ConeGeometry(0.07, 0.3, 6), GOLD, { at: [0, 2.72, 0.48], rot: [1.571, 0, 0] });
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++)
          b.add(new T.ConeGeometry(0.12, 1.7 - i * 0.16, 4), ['#ff3f2a', '#ff7a2a', '#ffc23a'][i % 3], {
            glow: 1.3,
            at: [s * (0.65 + i * 0.05), 2.35 + (2.5 - i) * 0.24, -0.1],
            rot: [0, 0, -s * (0.5 + i * 0.26)],
            sc: [1, 1, 0.35],
          });
      for (let i = -2; i < 3; i++)
        b.add(new T.ConeGeometry(0.1, 1.5, 4), i % 2 ? '#ffc23a' : '#ff5a2a', {
          glow: 1.3,
          at: [i * 0.14, 0.95, -0.45],
          rot: [2.7, 0, i * 0.16],
          sc: [1, 1, 0.35],
        });
    },
  ],
};
/** Their entries, in the form of the table of objects. */
export const MORE = {};
export const SHAPES = {};
const LIT = ['aurora', 'lighttree', 'campfire', 'jukebox', 'igloo', 'carousel', 'greatwheel', 'heart', 'phoenix'],
  AFLOAT = ['gondola', 'junk', 'outrigger'];
/* city: its place in the list of the cities, from 1. Never its name, which is translated. */
FROM.forEach(([k, n, r, rad, h, f], i) => {
  MORE[k] = { n, r, rad, h, g: 'Cities', city: i + 1 };
  SHAPES[k] = f;
});
for (const [k, [n, r, rad, h, f, make]] of Object.entries(FINDS)) {
  MORE[k] = { n, r, rad, h, g: r > 2 ? 'Treasures' : 'Garden' };
  if (f) MORE[k].f = f;
  SHAPES[k] = make;
}
for (const k of LIT) MORE[k].lum = MORE[k].h * 0.6;
for (const k of AFLOAT) MORE[k].water = 1;
