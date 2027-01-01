import * as O from './things.js';
import { $, escapeText, rand } from './base.js';
import { cap } from './fleet.js';
import { CLIMATES } from './gfx.js';
import { svg } from './icons.js';
import { LEVELS, UPGRADES, nextStep } from './level.js';
import { pic } from './models.js';
import { CAPS, EXPO, PIECES, STYLES, swatch } from './museum.js';
import { now } from './now.js';
import { can, cost, howTo, matbar, segments, styleRows, thumbnail, workshopTabs } from './panels.js';
import { gift, roll } from './parcels.js';
import { clock, durationText } from './routes.js';
import { game } from './saved.js';
import { PANELS } from './sheets.js';

export const nextPart = () => {
  const L = PIECES.filter((k) => (game.mus[k] || 0) + (game.part[k] || 0) < 5).map((k) => [
    k,
    [0, 5, 2.4, 1][EXPO[k].r] * (game.mus[k] === undefined ? 0.7 : 1.4),
  ]);
  let r = rand() * L.reduce((s, e) => s + e[1], 0);
  for (const [k, v] of L) if ((r -= v) < 0) return k;
  return null;
};
export const ownsStyle = (k, i) => STYLES[k][1][i][1] === 0 || !!game.got[k + '.' + i];
export const nextSty = (luck = 1) => {
  const L = [];
  for (const k in STYLES)
    if (k.slice(0, 2) !== 'p_' || EXPO[k.slice(2)].mine || game.mus[k.slice(2)] > 4)
      STYLES[k][1].forEach((o, i) => {
        if (!ownsStyle(k, i)) L.push([[k, i], [0, 6, 3 * luck, luck][o[1]]]);
      });
  let r = rand() * L.reduce((s, e) => s + e[1], 0);
  for (const [k, v] of L) if ((r -= v) < 0) return k;
  return null;
};
export const partRow = (g) => {
  const d = EXPO[g.part],
    n = (game.mus[g.part] || 0) + (game.part[g.part] || 0) - 1;
  return `${pic(g.part)}<b>${d.q[Math.min(4, n)]}</b><em style="--r:${O.RC[d.r]}">${O.RAR[d.r]}</em><p>${g.fresh ? 'New wreck to restore' : PHR('Part {0} of 5', Math.min(5, n + 1))}<br>${d.n}, ${d.a}</p>`;
};
export const styRow = ([k, i]) => {
  const o = STYLES[k][1][i];
  return `<i class="big" style="background:${swatch(o[2])}"></i><b>${o[0]}</b><em style="--r:${O.RC[o[1]]}">${O.RAR[o[1]]}</em><p>${k.slice(0, 2) === 'p_' ? PHR('Paint for: {0}', STYLES[k][0]) : PHR('New choice: {0}', STYLES[k][0])}</p>`;
};
/* One choice out of three: never imposed, and what is left may come back. */
export function choose(small, title, luck = 1) {
  const L = [],
    p = nextPart(),
    s = nextSty(luck);
  if (p)
    L.push({
      part: p,
      h: pic(p),
      n: EXPO[p].q[Math.min(4, (game.mus[p] || 0) + (game.part[p] || 0))],
      s: EXPO[p].n,
      r: EXPO[p].r,
    });
  if (s) {
    const o = STYLES[s[0]][1][s[1]];
    L.push({
      sty: s,
      h: `<i class="big" style="background:${swatch(o[2])}"></i>`,
      n: o[0],
      s: STYLES[s[0]][0],
      r: o[1],
    });
  }
  while (L.length < 3) {
    const k = roll(luck * 1.6);
    if (!L.some((l) => l.item === k))
      L.push({
        item: k,
        h: `<img src="${thumbnail(k)}" alt="">`,
        n: O.T_[k].n,
        s: 'To place',
        r: O.T_[k].r,
      });
  }
  $('gift').innerHTML =
    `<div class="gc wide"><small>${small}</small><b>${title}</b><p>Choose your reward</p><div class="tr">${L.map((l, i) => `<button data-x="${i}" style="--r:${O.RC[l.r]}">${l.h}<b>${l.n}</b><span>${l.s}</span></button>`).join('')}</div></div>`;
  $('gift').hidden = false;
  now.mustChoose = 1;
  $('gift').onclick = (e) => {
    const b = e.target.closest('[data-x]');
    if (b) {
      now.mustChoose = 0;
      const l = L[b.dataset.x];
      gift('It is yours', {
        mats: {},
        item: l.item,
        part: l.part,
        sty: l.sty,
      });
    }
  };
}
/* Every day */
export const MILESTONES = [18, 22, 27, 32, 37];
export const known = () => Object.keys(O.T_).filter((k) => game.seen[k]).length;
PANELS.catalogue = () =>
  `<h2>Catalogue</h2><p>${PHR('{0} objects of {1}', known(), Object.keys(O.T_).length)}. Each milestone gives a reward of your choice.</p>${[
    3, 2, 1, 0,
  ]
    .map((r) => {
      const L = Object.entries(O.T_).filter((e) => e[1].r === r);
      return `<h3 style="color:${O.RT[r]}">${O.RAR[r]} <small>${PHR('{0} of {1}', L.filter((e) => game.seen[e[0]]).length, L.length)}</small></h3><div class="cat">${L.map(([k, d]) => `<span class="${game.seen[k] ? '' : 'nk'}"><img src="${thumbnail(k)}" alt="">${game.seen[k] ? d.n : d.s ? 'Mix¦an object' : d.f ? 'To build' : 'To find'}</span>`).join('')}</div>`;
    })
    .join('')}`;
/* What one point of extension gives. */
const extension = ([k, c]) => {
  const full = k === 'land' && cap(k) > 4;
  return `<div class="ex"><span><b>${c[0]}</b><small>${full ? 'Full' : PHR('{0} now, {1} after', cap(k), cap(k) + c[2])}</small></span><button class="btn" data-up="${k}" ${game.pts && !full ? '' : 'disabled'} aria-label="${PHR('Enlarge: {0}', c[0])}">${svg('add')}1 point</button></div>`;
};
PANELS.island = () => {
  const nx = nextStep();
  return `<h2>${svg('island')}${escapeText(game.name)}</h2><label class="nm">Its name<input id="nm" maxlength="18" autocomplete="off"></label><h3>${PHR('Level {0}', nx.n)} <small>${LEVELS[game.lv][1]}</small></h3>${`<div class="trk"><i style="width:${Math.max(0, Math.min(100, ((game.xp - nx.from) / (nx.to - nx.from)) * 100))}%"></i></div><p class="nt">${nx.more ? PHR('{0} points left before the next level', Math.max(0, nx.to - game.xp)) : PHR('{0} points left before: {1}', Math.max(0, nx.to - game.xp), nx.name)}</p>`}<h3>Enlarge</h3><div class="wa"><small>You have</small><div class="mb"><span>${svg('add')}<b>${game.pts}</b> ${game.pts > 1 ? 'extension points' : 'extension point'}</span></div>${howTo('points')}</div>${Object.entries(
    CAPS,
  )
    .map(extension)
    .join('')}${styleRows(['water', 'air'])}<h3>Climate</h3>${segments(
    'cl',
    Object.entries(CLIMATES).map(([k, c]) => [k, c.n]),
    game.cl,
  )}`;
};
/* Buildings that can grow: what each level brings, and what it costs. */
PANELS.upgrades = () =>
  `<h2>${svg('build')}Workshop</h2>${workshopTabs('upgrades')}<div style="height:10px"></div>${matbar()}${game.things
    .map((t, i) => [t, i])
    .filter(([t]) => O.T_[t.k].max)
    .map(([t, i]) => {
      const d = O.T_[t.k],
        l = t.l || 1,
        state = t.up ? (clock() >= t.up ? 'To open' : durationText(t.up - clock())) : l < d.max ? '' : 'Full';
      return `<div class="ex up"><span><b>${d.n}</b><small>${PHR('Level {0} of {1}', l, d.max)}. ${UPGRADES[t.k] || 'Bigger and finer'}</small>${state ? '' : `<span class="co">${cost(d.f)}</span>`}</span>${state ? `<b>${state}</b>` : `<button class="btn" data-bu="${i}" ${can(d.f) ? '' : 'disabled'} aria-label="${PHR('Enlarge: {0}', d.n)}">Enlarge</button>`}</div>`;
    })
    .join('')}`;
