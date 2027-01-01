/* The map of the island: the land as it is now, the buildings, the aircraft, the parcels on the ground, and the player. */
import * as X from './gfx.js';
import { $, escapeText } from './base.js';
import { player, switchView } from './character.js';
import { SIZE, height, limit } from './gfx.js';
import { svg } from './icons.js';
import { seek } from './mado.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { closeSheet } from './panels.js';
import { grounded } from './parcels.js';
import { PLACES } from './places.js';
import { away } from './routes.js';
import { game } from './saved.js';
import { away01 } from './shaping.js';

const N = 150;
/* How much of the world is shown, in metres: closer when nothing has to fit in the sea around. */
let span = SIZE;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, k)));
function colour(x, z) {
  const h = height(x, z);
  if (h < 0.15) return mix([126, 205, 205], [74, 156, 178], -h / 7);
  if (X.mask(x, z, 0) > 110) return [92, 102, 110];
  if (X.mask(x, z, 1) > 110) return [214, 190, 142];
  if (h < 2) return [238, 220, 172];
  return mix([150, 193, 110], [104, 146, 92], (h - 2) / 16);
}
/* soon: the land that would be added, drawn lighter, with its edge. */
function paint(c, soon) {
  const x = c.getContext('2d'),
    im = x.createImageData(N, N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N - 0.5) * span,
        b = ((j + 0.5) / N - 0.5) * span,
        lit = Math.max(-1, Math.min(1, height(a, b) > 0.2 ? (height(a - 3, b - 3) - height(a, b)) * -0.16 : 0));
      let rgb = colour(a, b).map((v) => v * (1 - lit * 0.2));
      const d = soon && height(a, b) < 1 ? away01(soon, a, b) : 9;
      if (d < 1) rgb = d > 0.9 ? [232, 81, 60] : mix(rgb, [255, 226, 150], 0.75);
      im.data.set([...rgb, 255], (i + j * N) * 4);
    }
  x.putImageData(im, 0, 0);
}
/** The island with the sea around it, as far as the given places. */
export const showSea = (L) =>
  (span = 2 * Math.max(190, ...L.map((p) => Math.max(Math.abs(p.cx), Math.abs(p.cz)) + 40)));
export const onMap = (t) => `--x:${(t.x / span + 0.5).toFixed(3)};--y:${(t.z / span + 0.5).toFixed(3)}`;
/** The land alone, with what is put over it. */
export function landMap(soon, over) {
  setTimeout(() => $('land') && paint($('land'), soon));
  return `<div class="im"><canvas id="land" width="${N}" height="${N}"></canvas>${over}</div>`;
}
let marks = [];
/* Parcels last: they are drawn over the rest. */
function reach() {
  let far = 120;
  const edge = limit();
  for (let x = -edge; x <= edge; x += 12)
    for (let z = -edge; z <= edge; z += 12) if (height(x, z) > 0.5) far = Math.max(far, Math.abs(x), Math.abs(z));
  return Math.min(SIZE, (far + 14) * 2);
}
export function islandMap() {
  span = reach();
  marks = [
    ...game.things.filter((t) => t.e && !t.in && !away(t.e)).map((t) => [t, 'fly', 'air', EXPO[t.e].n]),
    ...PLACES.map((p) => [game.things.find((t) => t.k === p.thing), p.icon, 'house', p.name()]).filter((m) => m[0]),
    ...grounded().map((d) => [d, 'present', 'drop', 'A parcel to open']),
  ];
  return `${landMap(
    null,
    marks
      .map(
        ([t, icon, kind, name], i) =>
          `<button class="${kind}" data-lead="${i}" style="${onMap(t)}" aria-label="${escapeText(name)}">${svg(icon)}</button>`,
      )
      .join('') + `<i class="me" style="${onMap(player)};--a:${Math.PI - player.a}rad"></i>`,
  )}<p class="nt">Touch a place: the arrow leads you there.</p>`;
}
export function mapClick(d) {
  if (!d.lead) return false;
  const t = marks[d.lead][0];
  closeSheet();
  if (now.view === 'above') switchView('foot');
  seek(t);
  return true;
}
