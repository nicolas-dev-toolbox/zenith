/* What the map frames. */
import { byId, canvas } from './base.js';
import { cfg } from './config.js';
import { satTrack } from './map.js';
import { nowPos } from './position.js';
import { state } from './state.js';
import { liveTarget } from './targets.js';

/* View from above */
/* circle = my circle, full frame; route = whole route; free = moved by hand. */
export var tiles = {};
export var pixelRatio = Math.min(3, window.devicePixelRatio || 1);
export var topInset = 0;
export function mapCenterY() {
  return topInset + (state.canvasHeight - topInset) / 2;
}

export function worldSize() {
  return 256 * Math.pow(2, state.camera.z);
}

export function clampZoom(z) {
  return Math.max(1.5, Math.min(18.5, z));
}

export function project(lat, lon) {
  var k = worldSize(),
    d = Sky.wx(lon) - state.camera.x;
  d -= Math.round(d);
  return [state.canvasWidth / 2 + d * k, mapCenterY() + (Sky.wy(lat) - state.camera.y) * k];
}

/* Frames a series of points [lat, lon]. */
export function frameOf(pts) {
  var west = 9,
    east = -9,
    north = 9,
    south = -9,
    r = Sky.wx(pts[0][1]);
  pts.forEach(function (p) {
    var X = Sky.wx(p[1]),
      Y = Sky.wy(p[0]);
    X -= Math.round(X - r);
    west = Math.min(west, X);
    east = Math.max(east, X);
    north = Math.min(north, Y);
    south = Math.max(south, Y);
  });
  return {
    x: (west + east) / 2,
    y: (north + south) / 2,
    z: clampZoom(
      Math.min(
        13,
        Math.log2(
          Math.min(
            (state.canvasWidth - 90) / (east - west || 1e-9),
            Math.max(60, state.canvasHeight - topInset - Math.min(130, (state.canvasHeight - topInset) * 0.48)) /
              (south - north || 1e-9),
          ) / 256,
        ),
      ),
    ),
  };
}

function fitPoints(pts) {
  state.cameraGoal = frameOf(pts);
  /* Slightly higher: the buttons are at the bottom of the map. */ state.cameraGoal.y +=
    (compactMap ? 0 : Math.min(30, state.canvasHeight * 0.1)) / (256 * Math.pow(2, state.cameraGoal.z));
}

export function whole() {
  var chosen = liveTarget(state.selectedId),
    trip = chosen && state.flightDetails[chosen.id];
  if (!chosen) {
    state.mapMode = 'circle';
    return;
  }
  if (chosen.rec) {
    fitPoints(
      satTrack(chosen)
        .map(function (q) {
          return [q[0], q[1]];
        })
        .concat([[state.position.lat, state.position.lon]]),
    );
    return;
  }
  var q = nowPos(chosen),
    r = trip && trip.route,
    L = [
      [q.lat, q.lon],
      [state.position.lat, state.position.lon],
    ];
  if (r) L.push([r.o.lat, r.o.lon], [r.d.lat, r.d.lon]);
  if (trip && trip.trackSeen) L = L.concat(trip.trackSeen);
  if (!r && !(trip && trip.trackSeen)) {
    var g = cfg.radius / 111.2,
      e = g / Math.cos(state.position.lat / 57.2958);
    L = [
      [state.position.lat - g, state.position.lon - e],
      [state.position.lat + g, state.position.lon + e],
    ];
  }
  fitPoints(L);
}

export var compactMap = false;
export function resizeCanvas() {
  var r = byId('stage').getBoundingClientRect();
  topInset = r.top < 8 ? state.deviceInset : 0;
  compactMap = r.width < 180;
  if (Math.abs(r.width - state.canvasWidth) > 0.5 || Math.abs(r.height - state.canvasHeight) > 0.5) {
    state.canvasWidth = r.width;
    state.canvasHeight = r.height;
    canvas.width = Math.round(state.canvasWidth * pixelRatio);
    canvas.height = Math.round(state.canvasHeight * pixelRatio);
  }
}
