/* National aerial images, used where the world map (Esri) does not answer. Each one is public, free to reuse and only covers its country. To add one: check its licence, look at a tile, add its line here and in credits.js. */

/* Areas: [west, south, east, north]. Small countries first: the frames overlap at the borders. */
export var REGIONS = [
  {
    /* swisstopo */
    areas: [[5.9, 45.8, 10.5, 47.9]],
    tile: 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg',
  },
  {
    /* basemap.at */
    areas: [[9.5, 46.3, 17.2, 49.1]],
    tile: 'https://mapsneu.wien.gv.at/basemap/bmaporthofoto30cm/normal/google3857/{z}/{y}/{x}.jpeg',
  },
  {
    /* PDOK */
    areas: [[3.3, 50.7, 7.3, 53.6]],
    tile: 'https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg',
  },
  {
    /* IGN France */
    areas: [[-5.2, 41.3, 9.6, 51.1]],
    tile: 'https://data.geopf.fr/tms/1.0.0/ORTHOIMAGERY.ORTHOPHOTOS/{z}/{x}/{y}.jpeg',
  },
  {
    /* IGN Spain */
    areas: [
      [-9.4, 35.9, 4.4, 43.9],
      [-18.2, 27.6, -13.4, 29.5],
    ],
    tile: 'https://tms-pnoa-ma.idee.es/1.0.0/pnoa-ma/{z}/{x}/{-y}.jpeg',
  },
  {
    /* GSI Japan */
    areas: [[122.6, 23.4, 146.2, 45.7]],
    tile: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
  },
  {
    /* USGS */
    areas: [
      [-125, 24.4, -66.9, 49.4],
      [-170, 51, -130, 71.5],
      [-160.6, 18.8, -154.7, 22.4],
      [-67.4, 17.8, -64.5, 18.6],
    ],
    tile: 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}',
  },
];

/* The French service also has the overseas territories and wide images of the world: last resort everywhere. */
var LAST = 'https://data.geopf.fr/tms/1.0.0/ORTHOIMAGERY.ORTHOPHOTOS/{z}/{x}/{y}.jpeg';

/* Addresses of the national images for a tile, the most local first. */
export function nationalTiles(z, x, y) {
  var n = Math.pow(2, z),
    lon = ((x + 0.5) / n) * 360 - 180,
    lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n))) * 180) / Math.PI;
  var found = REGIONS.filter(function (region) {
    return (
      z > 5 &&
      region.areas.some(function (a) {
        return lon >= a[0] && lon <= a[2] && lat >= a[1] && lat <= a[3];
      })
    );
  }).map(function (region) {
    return region.tile;
  });
  if (found.indexOf(LAST) < 0) found.push(LAST);
  return found.map(function (address) {
    return address
      .replace('{z}', z)
      .replace('{x}', x)
      .replace('{-y}', n - 1 - y)
      .replace('{y}', y);
  });
}
