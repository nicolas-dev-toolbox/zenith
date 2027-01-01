/* The chosen paint. "My colours": hull, tail, stripe and name, on the whole fleet. */
import * as T from 'three';
import { COL } from './base.js';
import { dye, hero } from './character.js';
import { styleOf } from './fleet.js';
import { shown } from './models.js';
import { EXPO, STYLES } from './museum.js';
import { sync } from './placed.js';
import { game } from './saved.js';
import { room } from './titles.js';

/* Three bands in one picture: both flanks, then the top. */
const W = 1536,
  BAND = 384,
  font = (f) => `800 ${f}px Gabarito,sans-serif`;

function flank(x, side, place, tail) {
  const at = (u) => (side ? W - u * W : u * W),
    fill = (color, points) => {
      x.fillStyle = color;
      x.beginPath();
      points.forEach(([u, v], n) => x[n ? 'lineTo' : 'moveTo'](at(u), (side + v) * BAND));
      x.fill();
    },
    [hull, fin, stripe, name] = game.co;
  x.save();
  x.beginPath();
  x.rect(0, side * BAND, W, BAND);
  x.clip();
  // prettier-ignore
  {
    fill(hull, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    fill(fin, [[tail - 0.09, 1], [tail + 0.08, 0], [1, 0], [1, 1]]);
    fill(stripe, [[tail - 0.15, 1], [tail + 0.02, 0], [tail + 0.08, 0], [tail - 0.09, 1]]);
  }
  if (place) {
    const [x0, x1, y0, y1] = place,
      h = (y1 - y0) * BAND,
      y = Math.min(0.97, y1 + 0.035);
    // prettier-ignore
    fill(stripe, [[0, y], [tail, y], [tail, y + 0.03], [0, y + 0.03]]);
    x.fillStyle = name;
    x.font = font(h / 0.74);
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    x.translate(at((x0 + x1) / 2), (side + y1) * BAND - h * 0.04);
    x.scale(Math.min(1, ((x1 - x0) * W) / x.measureText(game.cn).width), 1);
    x.fillText(game.cn, 0, 0);
  }
  x.restore();
}
function top(x, tail) {
  const band = (color, u, v, w, h) => {
    x.fillStyle = color;
    x.fillRect(u * W, (2 + v) * BAND, w * W, h * BAND);
  };
  band(game.co[0], 0, 0, 1, 1);
  band(game.co[1], 0, 0.86, 1, 0.14);
  band(game.co[2], 0, 0.81, 1, 0.05);
  band(game.co[1], tail + 0.05, 0, 1, 1);
}
export function livery(k) {
  const d = EXPO[k],
    g = shown[k],
    i = styleOf('p_' + k);
  if (!g || !g.skin) return;
  if (i || !d.mine) {
    const paint = STYLES['p_' + k]?.[1][i][3];
    g.skin.keep(1);
    return paint ? g.skin.paint(paint) : g.skin.off();
  }
  const raw = g.raw,
    size = raw.userData.box.getSize(new T.Vector3()),
    c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = W;
  c.height = BAND * 3;
  x.font = font(100);
  const ratio = game.cn ? x.measureText(game.cn).width / 74 : 0,
    flanks = (g.flank ||= raw.userData.flank()),
    tail = d.heli ? 0.66 : 0.74;
  for (const side of [0, 1])
    flank(x, side, game.cn && room(flanks[side], ratio, (d.jet ? size.x : size.z) / size.y, tail - 0.16), tail);
  top(x, tail);
  g.skin.keep(raw.userData.glazed ? 0 : 1, flanks.half);
  g.skin.set(new T.CanvasTexture(c));
}
export function company() {
  COL[12] = game.co[1];
  COL[13] = game.co[2];
  const own = game.co[1] === '#ffffff' ? game.co[2] : game.co[1];
  STYLES.uniform[1][0][2] = own;
  dye(hero, STYLES.uniform[1][styleOf('uniform')][2]);
  for (const k in EXPO)
    if (EXPO[k].mine && STYLES['p_' + k]) {
      STYLES['p_' + k][1][0][2] = game.co[0] + ' 45%,' + game.co[1] + ' 45%';
      livery(k);
    }
  sync(false);
}
