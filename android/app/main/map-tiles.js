/* Background images of the map. */
import { ctx } from './base.js';
import { mapCenterY, pixelRatio, tiles, worldSize } from './map-camera.js';
import { state } from './state.js';

/* Esri imagery, IGN as a fallback; Esri place names on top. */
var TILE_SOURCES = {
  sat: [
    function (z, X, Y) {
      return (
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + z + '/' + Y + '/' + X
      );
    },
    function (z, X, Y) {
      return (
        'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/jpeg&TILEMATRIX=' +
        z +
        '&TILEROW=' +
        Y +
        '&TILECOL=' +
        X
      );
    },
  ],
  lab: [
    function (z, X, Y) {
      return (
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/' +
        z +
        '/' +
        Y +
        '/' +
        X
      );
    },
  ],
};
function mapTile(layer, z, X, Y, load) {
  var key = layer + z + '/' + X + '/' + Y,
    entry = tiles[key];
  if (!entry) {
    if (!load) return null;
    entry = tiles[key] = new Image();
    entry.n = 0;
    entry.onload = function () {
      entry.ok = 1;
      if (layer === 'sat') {
        state.tileLoads++;
        state.tileErrors = 0;
      }
    };
    entry.onerror = function () {
      if (++entry.n < TILE_SOURCES[layer].length) entry.src = TILE_SOURCES[layer][entry.n](z, X, Y);
      else {
        if (layer === 'sat') state.tileErrors++;
        setTimeout(function () {
          delete tiles[key];
        }, 15000);
      }
    };
    entry.src = TILE_SOURCES[layer][0](z, X, Y);
    var ks = Object.keys(tiles);
    if (ks.length > 420)
      ks.sort(function (a, b) {
        return tiles[a].u - tiles[b].u;
      })
        .slice(0, 140)
        .forEach(function (q) {
          if (q !== key) delete tiles[q];
        });
  }
  entry.u = Date.now();
  return entry.ok ? entry : null;
}

export function layerTiles(layer) {
  var zoom = Math.max(
      1,
      Math.min(18, Math.round(state.camera.z + (layer === 'sat' ? Math.min(1, pixelRatio - 1) * 0.5 : 0))),
    ),
    n = Math.pow(2, zoom),
    tileSize = worldSize() / n,
    x0 = state.camera.x * n - state.canvasWidth / 2 / tileSize,
    y0 = state.camera.y * n - mapCenterY() / tileSize;
  for (var X = Math.floor(x0); X < x0 + state.canvasWidth / tileSize; X++)
    for (var row = Math.max(0, Math.floor(y0)); row < Math.min(n, y0 + state.canvasHeight / tileSize); row++) {
      var column = ((X % n) + n) % n,
        left = (X - x0) * tileSize,
        top = (row - y0) * tileSize,
        t = mapTile(layer, zoom, column, row, 1);
      if (t) {
        ctx.drawImage(t, left, top, tileSize + 0.6, tileSize + 0.6);
        continue;
      }
      if (layer !== 'sat') continue;
      for (var u = 1; u <= 8 && zoom - u >= 1; u++) {
        var f = Math.pow(2, u),
          q = mapTile(layer, zoom - u, Math.floor(column / f), Math.floor(row / f), u === 3 || zoom - u === 3);
        if (q) {
          var w = q.naturalWidth / f;
          ctx.drawImage(q, (column % f) * w, (row % f) * w, w, w, left, top, tileSize + 0.6, tileSize + 0.6);
          break;
        }
      }
      /* Otherwise the finer images already loaded. */
      if (u > 8 || zoom - u < 1)
        for (var d = 1; d <= 2; d++) {
          var F = Math.pow(2, d),
            hs = tileSize / F;
          for (var i = 0; i < F; i++)
            for (var k = 0; k < F; k++) {
              var c = mapTile(layer, zoom + d, column * F + i, row * F + k, 0);
              if (c) ctx.drawImage(c, left + i * hs, top + k * hs, hs + 0.6, hs + 0.6);
            }
        }
    }
}

/* Wide images around me, loaded ahead. */
export function preloadTiles() {
  [4, 6, 8].forEach(function (z) {
    var n = Math.pow(2, z),
      X = Math.floor(Sky.wx(state.position.lon) * n),
      Y = Math.floor(Sky.wy(state.position.lat) * n);
    for (var i = -1; i < 2; i++) for (var k = -1; k < 2; k++) mapTile('sat', z, (X + i + n) % n, Y + k, 1);
  });
}
