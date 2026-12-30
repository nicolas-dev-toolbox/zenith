/* Light and scenery behind the 3D model of a page. */
import { state } from './state.js';

/* ── detail page ── */
export var LIGHTS = [
  ['now', 'Now'],
  ['morning', 'Morning'],
  ['day', 'Sun'],
  ['sunset', 'Sunset'],
  ['cloudy', 'Overcast'],
  ['rain', 'Rain'],
  ['storm', 'Storm'],
  ['night', 'Night'],
];
/* Space sceneries: esp = scene, sol = direction of the Sun. */
export var SPACE_LIGHTS = [
  ['orbit', 'Orbit'],
  ['sunrise', 'Sunrise'],
  ['aurora', 'Night and aurora'],
  ['milkyway', 'Milky Way'],
];
export function spaceItem() {
  return {
    orbit: { el: 40, az: 50, cloud: 0, rain: false, esp: 1 },
    sunrise: { el: 9, az: -122, cloud: 0, rain: false, esp: 2, sol: [-0.6, -0.205, -0.742] },
    aurora: { el: -14, az: 60, cloud: 0, rain: false, esp: 3, sol: [0.5, -0.55, 0.65] },
    milkyway: { el: 26, az: 40, cloud: 0, rain: false, esp: 4 },
  }[state.chosenSpaceLight];
}

export function light(tr) {
  return {
    now: ZENITH.light(tr),
    morning: { el: 6, az: -139, cloud: 0.2, rain: false, am: 1 },
    storm: { el: 10, az: 60, cloud: 1, rain: true, storm: 1 },
    day: { el: 42, az: 55, cloud: 0.08, rain: false },
    sunset: { el: 2.6, az: -124, cloud: 0.15, rain: false },
    cloudy: { el: 22, az: 60, cloud: 1, rain: false },
    rain: { el: 16, az: 60, cloud: 1, rain: true },
    night: { el: -14, az: 60, cloud: 0.1, rain: false },
  }[state.chosenLight];
}

export function sceneBackground(L, space) {
  if (space) return 'linear-gradient(#02040a,#0b1c38)';
  var c = Sky.tint(L.el, L.cloud);
  return 'linear-gradient(' + c.a + ',' + c.b + ')';
}
