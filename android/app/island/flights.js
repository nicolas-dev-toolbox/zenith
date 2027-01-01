/* Aircraft sent to a city: where each one is now, on a map that moves by itself. */
import * as O from './things.js';
import { atlas, bend, mapPoint, scaleOf } from './atlas.js';
import { $, escapeText } from './base.js';
import { button, svg } from './icons.js';
import { pic } from './models.js';
import { EXPO } from './museum.js';
import { now } from './now.js';
import { panel, toggle } from './panels.js';
import { back, clock, distanceTo, durationText, home, send, tripTime } from './routes.js';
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
  return [a, bend(a, b), b];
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
const free = (k) => !game.line[k] && !game.dmg?.[k];
export const within = (k, v) => distanceTo(v) * 1.02 < EXPO[k].trip[1];
/* Every city, those already linked, and the trips under way. */
function map(all, k) {
  const a = mapPoint(...home()),
    able = game.fleet.filter(free),
    spots = O.CITIES.map((v) => [v, mapPoint(v[1], v[2])]),
    near = spots.filter(([v]) => able.some((q) => within(q, v))).map((s) => s[1]);
  return atlas(
    'flights',
    k || 'all',
    k ? curve(k) : [a, ...(near.length ? near : [mapPoint(50, 10)])],
    all
      .map((q) => {
        const [p, c, b] = curve(q);
        return `<path class="ln ${q === k ? 'now' : ''}" d="M${p}Q${c} ${b}"/>`;
      })
      .join('') +
      spots
        .map(
          ([v, p], i) =>
            `<g data-city="${i}" class="${game.link.includes(v[0]) ? 'lk2' : ''} ${now.city === i ? 'on' : ''}"><circle class="tap" cx="${p[0]}" cy="${p[1]}"/><circle class="pt" cx="${p[0]}" cy="${p[1]}"/><text class="${now.city === i ? 'hi' : ''}" x="${p[0]}" y="${p[1]}" dy="-.75em">${v[0]}</text></g>`,
        )
        .join('') +
      `<circle class="me" cx="${a[0]}" cy="${a[1]}"/>` +
      all.map((q) => `<path class="av ${q === k ? 'on' : ''}" data-av="${q}" d="${PLANE}"/>`).join(''),
  );
}
/* The city touched: how far, and who can go. */
function city() {
  const v = O.CITIES[now.city];
  if (!v) return '<p class="nt">Touch a city to send an aircraft there. It leaves for the real duration.</p>';
  const able = game.fleet.filter((k) => free(k) && within(k, v));
  return `<h3>${v[0]} <small>${Math.round(distanceTo(v))} km${game.link.includes(v[0]) ? '' : '. ' + 'Never linked'}</small></h3>${
    able
      .map(
        (k) =>
          `<div class="mr one"><span class="mp">${pic(k)}<span><b>${escapeText(EXPO[k].n)}</b><small>${PHR('There and back: {0}', durationText(tripTime(k, v)))}</small></span></span><div class="ac">${button('send', 'Send', `data-to="${k}"`)}</div></div>`,
      )
      .join('') ||
    `<p>${game.fleet.some((k) => within(k, v)) ? 'Your aircraft that can go that far are busy.' : 'None of your aircraft can go that far. Bring in one with a longer range.'}</p>`
  }`;
}
const line = (k, on) =>
  `<div class="mr fo ${on ? 'on' : ''}"><button class="mp" data-fo="${k}">${pic(k)}<span><b>${escapeText(EXPO[k].n)}</b><small data-st="${k}"></small><small data-km="${k}"></small></span></button><div class="trk"><i data-pg="${k}"></i><em></em></div><div class="tn"><span>${escapeText(game.name)}</span><span>${game.line[k].to}</span><span>${escapeText(game.name)}</span></div>${
    back(k) ? `<div class="ac">${button('unload', 'Unload', `data-un="${k}"`)}</div>` : ''
  }</div>`;
/* Off until the player asks for it. */
const bell = () => (window.N?.remind ? toggle('bell', 'Tell me when an aircraft is back', !!game.bell) : '');
PANELS.flights = () => {
  const all = inFlight(),
    k = followed();
  setTimeout(move);
  return `<h2>${svg('send')}World map</h2>${map(all, k)}${city()}${
    all.length
      ? `<h3>In flight <small>${all.length}</small></h3>${all.map((q) => line(q, q === k)).join('')}${bell()}`
      : ''
  }`;
};
/* Only what changes is written again: the page does not jump under the finger. */
let landed = '';
function move() {
  if (now.sheet !== 'flights') return;
  const sheet = $('sheet'),
    each = (name, f) => sheet.querySelectorAll(`[data-${name}]`).forEach((e) => f(e, e.dataset[name])),
    s = scaleOf('flights');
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
now.mapMoved = move;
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
export function flightsClick(d) {
  if (d.fo) follow(d.fo);
  else if (d.to) {
    const v = O.CITIES[now.city];
    now.city = null;
    send(d.to, v);
  } else return false;
  return true;
}
$('sheet').addEventListener('click', (e) => {
  const g = e.target.closest('g[data-city]');
  if (!g) return;
  now.city = +g.dataset.city;
  const y = $('sheet').scrollTop;
  now.redraw();
  $('sheet').scrollTop = y;
});
/** Follows one aircraft: from its button, or as soon as it leaves. */
export function follow(k) {
  now.follow = k;
  if (now.sheet === 'flights') now.redraw();
  else panel('flights');
}
