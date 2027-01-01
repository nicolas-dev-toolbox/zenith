/* What passed since the last opening. */
import { formatNumber, native, toast } from './base.js';
import { present, tellNews } from './collecting.js';
import { cfg } from './config.js';
import { repair } from './planes.js';
import { render } from './sky-screen.js';
import { state } from './state.js';

/* Back in the app: everything that passed since the last opening, aircraft (read by the background watch) and satellites (computed again). */
export var awayPasses = [];
export var awayPeriod = { from: 0, gap: 0, n: 0 };
state.lastUp = +(cacheRaw('ouvert') || 0);
export var pageMemory = ['ouvert', 'zn.non', 'satVu', 'eco', 'potes_d', 'zenith.island'];
export function cacheRaw(k) {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
}

/* Catch-up: real passes of past days (public history of adsb.lol) the app had not counted; published in the catalogue, applied only once. */
export function catchUp() {
  if (state.demoMode || !state.position || !Live.hist()) return;
  var r = Col.histo(Live.hist(), state.position);
  if (!r.n) return;
  Col.news();
  toast(
    'Catch-up: ' +
      formatNumber(r.n) +
      (r.n > 1 ? ' passes recovered' : ' pass recovered') +
      (r.k ? ', ' + r.k + (r.k > 1 ? ' new models' : ' new model') : ''),
  );
  render();
  setTimeout(present, 2500);
}

export function markPresence() {
  state.lastUp = Date.now();
  try {
    localStorage.setItem('ouvert', state.lastUp);
  } catch (e) {}
}

const nothingCollected = () => !['t', 'a', 's', 'v'].some((k) => Col.count(k));

export function showAwayPasses() {
  setTimeout(repair, 9000);
  var now = Date.now(),
    from = state.lastUp,
    kept = [],
    gap = 0;
  if (native.takeCaught) {
    try {
      JSON.parse(native.takeCaught() || '[]')
        .sort(function (a, b) {
          return a.t - b.t;
        })
        .forEach(function (v) {
          if (v.d > cfg.radius) return;
          var a = Col.airlineCode(v),
            nt = !!v.type && !Col.eu(v.type),
            na = !!a && !Col.has('a', a);
          Col.plane({ id: v.id, type: v.type, call: v.call, reg: v.reg, alt: v.alt, d: v.d }, v.t);
          if (v.t > from)
            kept.push({ id: v.id, type: v.type, call: v.call, reg: v.reg, alt: v.alt, d: v.d, t: v.t, nt: nt, na: na });
        });
    } catch (e) {}
  }
  if (native.takeGap)
    try {
      gap = native.takeGap();
    } catch (e) {}
  if (!from || now - from > 12e4) {
    state.postponedCards = {};
    awayPasses = kept.reverse();
    awayPeriod = {
      from: from || (kept.length ? kept[kept.length - 1].t : now),
      gap: from ? gap : 0,
      n: awayPeriod.n + 1,
    };
    if (awayPasses.length) Col.news();
    const counted = +(cacheRaw('satVu') || 0);
    state.scanFrom = counted || now - 1728e5;
    /* First opening: nothing passed before the app was there. */
    if (!counted && nothingCollected()) state.scanFrom = now;
    else if (!cacheRaw('satAgain'))
      /* Version 1.35 moved this date on without having counted anything: once, start again from its release. What is already counted does not count twice. */
      state.scanFrom = Math.min(state.scanFrom, Date.parse('2026-12-29T20:40:00Z'));
  }
  markPresence();
  tellNews();
  setTimeout(present, 90);
}
