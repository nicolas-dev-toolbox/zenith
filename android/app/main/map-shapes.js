/* Shapes of the map: each kind of aircraft has its own, the same as in the Hangar. */
import { SILHOUETTES, silhouetteKey } from '../hangar/silhouettes.js';
import { ctx } from './base.js';
import { LABEL_HALO } from './themes.js';

/* Airliners and business jets: drawn for the map, readable at 25 pixels. */
var JET = new Path2D(
  'M0-15C1.800-15 2.600-11 2.600-7.500L2.600-4 15 4.500 15 7.500 2.600 4 2 10 6 13 6 15 0 13.500-6 15-6 13-2 10-2.600 4-15 7.500-15 4.500-2.600-4-2.600-7.500C-2.600-11-1.800-15 0-15Z',
);
var ROCKET_STAGE = new Path2D('M-5-13H5V8H-5zM-3 8H3L6 15H-6z');
/* Seen from the side, or pointing nowhere: never turned. */
var STILL = /^(BAL|DIR|VOI|DRO)$/;
/* Size of a drawing of 100 units. The rotor and the long wings of a glider are thin: a little larger. */
var SCALES = { H: 0.38, PLN: 0.38, DRO: 0.28 };
var shapes = {};

/* Shape of a type: {path, turns}. Before its first use: from the drawings of the Hangar, centred. */
export function shapeOf(type) {
  var key = silhouetteKey(type);
  if (!shapes[key]) {
    var path = JET;
    if (key !== 'J') {
      var k = SCALES[key] || 0.32;
      path = new Path2D();
      path.addPath(new Path2D(SILHOUETTES[key]), new DOMMatrix([k, 0, 0, k, -50 * k, -50 * k]));
    }
    shapes[key] = { path: path, turns: !STILL.test(key) };
  }
  return shapes[key];
}

export function drawShape(path, X, Y, angle, scale, color) {
  ctx.save();
  ctx.translate(X, Y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.lineWidth = 3 / scale;
  ctx.strokeStyle = LABEL_HALO;
  ctx.lineJoin = 'round';
  ctx.stroke(path);
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.restore();
}

/* An aircraft at its heading (degrees). */
export function drawAircraft(type, X, Y, track, scale, color) {
  var shape = shapeOf(type);
  drawShape(shape.path, X, Y, shape.turns ? (track * Math.PI) / 180 : 0, scale, color);
}

var SATELLITE = [
  [-16, -5, 10, 10],
  [6, -5, 10, 10],
  [-4, -2, 8, 4],
  [-3, -7, 6, 14],
];
export function drawSpaceObject(kind, X, Y, scale, color) {
  if (/^roc/.test(kind)) return drawShape(ROCKET_STAGE, X, Y, 0.6, scale, color);
  ctx.save();
  ctx.translate(X, Y);
  ctx.rotate(-0.6);
  ctx.scale(scale, scale);
  ctx.lineWidth = 3;
  ctx.strokeStyle = LABEL_HALO;
  SATELLITE.forEach(function (r) {
    ctx.strokeRect(r[0], r[1], r[2], r[3]);
  });
  ctx.fillStyle = color;
  SATELLITE.forEach(function (r) {
    ctx.fillRect(r[0], r[1], r[2], r[3]);
  });
  ctx.restore();
}
