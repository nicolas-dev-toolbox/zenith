/* Aircraft sent to a city: where each one is now, on a map that moves by itself. */
import * as O from './things.js';
import { $, escapeText } from './base.js';
import { button, svg } from './icons.js';
import { pic } from './models.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { panel, segments } from './panels.js';
import { back, clock, distanceTo, durationText, home, mapPoint } from './routes.js';
import { game } from './saved.js';
import { PANELS } from './sheets.js';

const PLANE =
  'M0-11c1.3 0 1.9 2 1.9 4v3.500l9 5.500v2.500l-9-2.800v5l2.700 2v2L0 9.500l-4.600 1.200v-2l2.700-2v-5l-9 2.800V2l9-5.500V-7c0-2 .6-4 1.9-4z';
const cityOf = (k) => O.CITIES.find((v) => v[0] === game.line[k].to);
/** Aircraft on a route, the next one back first. */
export const inFlight = () =>
  Object.keys(game.line)
    .filter((k) => EXPO[k] && cityOf(k))
    .sort((a, b) => game.line[a].t + game.line[a].d - game.line[b].t - game.line[b].d);

/* The way out, then the way back: 0 on the island, 1 over the city. */
function progress(k) {
  const l = game.line[k],
    done = Math.max(0, Math.min(1, (clock() - l.t) / l.d)),
    out = done < 0.5;
  return { done, out, at: out ? done * 2 : 2 - done * 2, left: out ? l.t + l.d / 2 - clock() : l.t + l.d - clock() };
}
/* The same curve as on the map of the routes. */
function curve(k) {
  const a = mapPoint(...home()),
    v = cityOf(k),
    b = mapPoint(v[1], v[2]);
  return [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 22], b];
}
function place(k) {
  const [a, c, b] = curve(k),
    { at: u, out } = progress(k),
    point = (i) => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * c[i] + u * u * b[i],
    slope = (i) => 2 * (1 - u) * (c[i] - a[i]) + 2 * u * (b[i] - c[i]),
    angle = (Math.atan2(slope(0), -slope(1)) * 180) / Math.PI + (out ? 0 : 180);
  return [point(0), point(1), angle];
}
function status(k) {
  const l = game.line[k],
    p = progress(k);
  if (back(k)) return PHR('Back from {0}¦a plane', l.to);
  return p.out
    ? PHR('Lands in {0} in {1}', l.to, durationText(p.left))
    : PHR('On its way back, here in {0}', durationText(p.left));
}
function distance(k) {
  const km = Math.round(distanceTo(cityOf(k)));
  return PHR('{0} of {1} km', Math.round(progress(k).at * km), km);
}
const followed = () => {
  const all = inFlight();
  return all.includes(now.follow) ? now.follow : all[0];
};
/* The map shows the whole trip of the aircraft followed, from the island to the city. */
function frame(k) {
  const P = curve(k),
    x = P.map((p) => p[0]),
    y = P.map((p) => p[1]),
    w = Math.max(Math.max(...x) - Math.min(...x), (Math.max(...y) - Math.min(...y)) * 1.3, 90) * 1.5,
    h = w / 1.3;
  return [(Math.max(...x) + Math.min(...x) - w) / 2, (Math.max(...y) + Math.min(...y) - h) / 2, w, h];
}
const coast = () =>
  (now.coast || [])
    .map((r) => {
      let s = '';
      for (let i = 0; i < r.length; i += 2)
        s +=
          (i ? 'L' : 'M') +
          mapPoint(r[i + 1], r[i])
            .map((n) => n.toFixed(1))
            .join(' ');
      return `<path d="${s}Z"/>`;
    })
    .join('');
function map(all, k) {
  const box = frame(k),
    s = box[2] / 340,
    city = cityOf(k),
    [home2, , there] = curve(k),
    label = (p, name) => `<text x="${p[0]}" y="${p[1] + 20 * s}">${name}</text>`;
  return `<div class="map fo"><svg viewBox="${box.join(' ')}" preserveAspectRatio="xMidYMid slice" data-scale="${s}" style="--s:${s}">${coast()}${all
    .map((q) => {
      const [a, c, b] = curve(q);
      return `<path class="ln ${q === k ? 'now' : ''}" d="M${a}Q${c} ${b}"/>`;
    })
    .join(
      '',
    )}<circle class="me" cx="${home2[0]}" cy="${home2[1]}" r="${6 * s}"/><circle class="pt" cx="${there[0]}" cy="${there[1]}" r="${5 * s}"/>${label(home2, escapeText(game.name))}${label(there, city[0])}${all
    .map((q) => `<path class="av ${q === k ? 'on' : ''}" data-av="${q}" d="${PLANE}"/>`)
    .join('')}</svg></div>`;
}
const line = (k, on) =>
  `<div class="mr fo ${on ? 'on' : ''}"><button class="mp" data-fo="${k}">${pic(k)}<span><b>${escapeText(EXPO[k].n)}</b><small data-st="${k}"></small><small data-km="${k}"></small></span></button><div class="trk"><i data-pg="${k}"></i><em></em></div><div class="tn"><span>${escapeText(game.name)}</span><span>${game.line[k].to}</span><span>${escapeText(game.name)}</span></div>${
    back(k) ? `<div class="ac">${button('unload', 'Unload', `data-un="${k}"`)}</div>` : ''
  }</div>`;
/* Off until the player asks for it. */
const bell = () =>
  window.N?.remind
    ? `<h3>Tell me when an aircraft is back</h3>${segments(
        'bell',
        [
          [1, 'On'],
          [0, 'Off'],
        ],
        game.bell ? 1 : 0,
      )}`
    : '';
PANELS.flights = () => {
  const all = inFlight(),
    k = followed();
  setTimeout(move);
  if (!k)
    return `<h2>${svg('send')}Flights</h2><p>No aircraft is away. Send one to a city from your fleet.</p><button class="btn alt" data-p="cards">Hangar</button>`;
  return `<h2>${svg('send')}Flights</h2>${map(all, k)}${all.map((q) => line(q, q === k)).join('')}${bell()}`;
};
/* Only what changes is written again: the page does not jump under the finger. */
let landed = '';
function move() {
  if (now.sheet !== 'flights') return;
  const sheet = $('sheet'),
    each = (name, f) => sheet.querySelectorAll(`[data-${name}]`).forEach((e) => f(e, e.dataset[name])),
    s = +(sheet.querySelector('[data-scale]')?.dataset.scale || 1);
  each('av', (e, k) => {
    const [x, y, angle] = place(k);
    e.setAttribute(
      'transform',
      `translate(${x} ${y}) rotate(${angle}) scale(${(e.classList.contains('on') ? 1.3 : 0.9) * s})`,
    );
  });
  each('pg', (e, k) => (e.style.width = progress(k).done * 100 + '%'));
  each('st', (e, k) => (e.textContent = status(k)));
  each('km', (e, k) => (e.textContent = back(k) ? '' : distance(k)));
}
setInterval(() => {
  if (now.sheet !== 'flights' || !now.running) return;
  const state = inFlight().filter(back).join();
  if (state !== landed) {
    landed = state;
    const y = $('sheet').scrollTop;
    now.redraw();
    $('sheet').scrollTop = y;
  } else move();
}, 1000);
export const flightsClick = (d) => d.fo && (follow(d.fo), true);
/** Follows one aircraft: from its button, or as soon as it leaves. */
export function follow(k) {
  now.follow = k;
  if (now.sheet === 'flights') now.redraw();
  else panel('flights');
}
