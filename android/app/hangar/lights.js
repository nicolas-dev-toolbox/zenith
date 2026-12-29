/* Light and scenery behind the 3D model of a page. */
import { state } from './state.js';

/* ── detail page ── */
export var LIGHTS = [
  ['now', 'Now'],
  ['matin', 'Morning'],
  ['jour', 'Sun'],
  ['soir', 'Sunset'],
  ['gris', 'Overcast'],
  ['pluie', 'Rain'],
  ['orage', 'Storm'],
  ['nuit', 'Night'],
];
/* Space sceneries: esp = scene, sol = direction of the Sun. */
export var SPACE_LIGHTS = [
  ['orbite', 'Orbit'],
  ['lever', 'Sunrise'],
  ['aurore', 'Night and aurora'],
  ['voie', 'Milky Way'],
];
export function spaceItem() {
  return {
    orbite: { el: 40, az: 50, cloud: 0, rain: false, esp: 1 },
    lever: { el: 9, az: -122, cloud: 0, rain: false, esp: 2, sol: [-0.6, -0.205, -0.742] },
    aurore: { el: -14, az: 60, cloud: 0, rain: false, esp: 3, sol: [0.5, -0.55, 0.65] },
    voie: { el: 26, az: 40, cloud: 0, rain: false, esp: 4 },
  }[state.chosenSpaceLight];
}

export function light(tr) {
  return {
    now: ZENITH.light(tr),
    matin: { el: 6, az: -139, cloud: 0.2, rain: false, am: 1 },
    orage: { el: 10, az: 60, cloud: 1, rain: true, orage: 1 },
    jour: { el: 42, az: 55, cloud: 0.08, rain: false },
    soir: { el: 2.6, az: -124, cloud: 0.15, rain: false },
    gris: { el: 22, az: 60, cloud: 1, rain: false },
    pluie: { el: 16, az: 60, cloud: 1, rain: true },
    nuit: { el: -14, az: 60, cloud: 0.1, rain: false },
  }[state.chosenLight];
}

export function sceneBackground(L, space) {
  if (space) return 'linear-gradient(#02040a,#0b1c38)';
  var c = Sky.tint(L.el, L.cloud);
  return 'linear-gradient(' + c.a + ',' + c.b + ')';
}
