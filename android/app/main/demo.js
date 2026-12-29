/* Demonstration without a position. */
import { ingest } from './planes.js';
import { homePosition } from './position.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { pickTarget } from './targets.js';

/* Demo */
var demoStart = 0;
export function demoTick() {
  var h = homePosition(),
    t = Date.now() / 1000;
  demoStart = demoStart || t;
  ingest(
    [
      [0, -9, 4, 95, 250, 9800, 'A20N', 'DEMO1', 'F-DEMO'],
      [1, 6, 9, 200, 410, 33000, 'B77W', 'DEMO2', 'F-GDEM'],
      [2, -3, -7, 40, 120, 2600, 'EC45', 'DEMO3', 'F-ZDEM'],
    ].map(function (sample) {
      var q = Sky.move(
        h.lat + sample[2] / 110.57,
        h.lon + sample[1] / (111.32 * Math.cos(h.lat / 57.3)),
        sample[4],
        sample[3],
        (t - demoStart) % 240,
      );
      return {
        hex: 'demo' + sample[0],
        lat: q[0],
        lon: q[1],
        track: sample[3],
        gs: sample[4],
        alt_geom: sample[5],
        baro_rate: sample[0] ? 0 : -900,
        t: sample[6],
        flight: sample[7],
        r: sample[8],
      };
    }),
  );
  state.lastOk = Date.now();
  pickTarget();
  render();
}
