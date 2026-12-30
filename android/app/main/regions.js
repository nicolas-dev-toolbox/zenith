/* In which region of the world is the user? Outlines read from the branch "sky" by squares of 5 degrees: the exact position never leaves the phone. */
import { SKY_DATA } from './heavens.js';
import { httpGetJson } from './network.js';
import { state } from './state.js';

const SIDE = 5;
let square = { key: '', regions: null, at: 0 },
  place = null;

function inRing(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const yi = ring[i + 1],
      yj = ring[j + 1];
    if (yi > y !== yj > y && x < ((ring[j] - ring[i]) * (y - yi)) / (yj - yi) + ring[i]) inside = !inside;
  }
  return inside;
}

/* Holes are rings too: an odd number of crossings means inside. */
export function regionAt(regions, lat, lon) {
  const x = lon * 1e3,
    y = lat * 1e3;
  return regions.find((r) => r.p.filter((ring) => inRing(ring, x, y)).length % 2) || null;
}

/* The region of the moment, or null while it is unknown (at sea, no network yet). */
export function region() {
  const p = state.position;
  if (!p || state.demoMode) return null;
  const key = Math.floor(p.lat / SIDE) * SIDE + '_' + Math.floor(p.lon / SIDE) * SIDE;
  if (square.key !== key || (!square.regions && Date.now() - square.at > 6e5)) {
    square = { key, regions: null, at: Date.now() };
    place = null;
    httpGetJson(SKY_DATA + 'regions/' + key + '.json')
      .then((regions) => {
        if (square.key === key) square.regions = regions;
      })
      .catch(() => {});
  }
  if (!square.regions) return null;
  if (!place || Sky.km(place.lat, place.lon, p.lat, p.lon) > 0.5) {
    const found = regionAt(square.regions, p.lat, p.lon);
    place = {
      lat: p.lat,
      lon: p.lon,
      region: found && { i: found.i, c: found.c, name: found.n[LG] || found.n.en },
    };
  }
  return place.region;
}
