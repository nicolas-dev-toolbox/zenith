/* New cards: detection, announcement, presentation. */
import { awayPasses, awayPeriod } from './away.js';
import { byId, toast } from './base.js';
import { reach } from './config.js';
import { nearestDistance } from './distances.js';
import { pending } from './life.js';
import { unseen } from './passes.js';
import { complete } from './planes.js';
import { noteNearby } from './nearby.js';
import { region } from './regions.js';
import { pinnedObject } from './satellites.js';
import { state } from './state.js';
import { allTargets } from './targets.js';

/* A space object counts the second it passes, even if the aircraft reading is down. */
export function countSatellites() {
  if (state.demoMode || !state.position) return;
  var n = 0,
    now = Date.now();
  state.visibleOnes.forEach(function (v) {
    if (now >= v.cp.t && Col.space(v, v.cp.t, v.cp.d)) n = 1;
  });
  if (n) {
    Col.flush();
    unseen();
    tellNews();
  }
}

export function collect() {
  if (state.demoMode || !state.position) return;
  var now = Date.now(),
    counted = 0,
    types = [];
  allTargets().forEach(function (p) {
    if (!p.type && p.lk.d < 50) complete(p);
    if (now - p.seen < 15000 && Col.over(p.lk.d, reach(p.alt))) {
      if (Col.plane({ id: p.id, type: p.type, call: p.call, reg: p.reg, alt: p.alt, d: nearestDistance(p) }, now)) {
        counted++;
        if (p.type) types.push(p.type);
      }
    } else if (p.inside && p.type) Col.trace(p.type, p.tr, state.position, p.inside, p.call);
    p.inside = now - p.seen < 15000 && Col.over(p.lk.d, reach(p.alt)) ? now : 0;
  });
  Game.zone(allTargets());
  state.visibleOnes.forEach(function (v) {
    if (now >= v.cp.t) Col.space(v, v.cp.t, v.cp.d);
  });
  stampHere(counted, types);
  noteNearby(allTargets());
  Col.flush();
  tellNews();
}

/* The region is sometimes known a little after the pass: what passed meanwhile is kept. */
var notStamped = 0,
  typesToStamp = [];
function stampHere(counted, types) {
  notStamped += counted;
  typesToStamp = typesToStamp.concat(types);
  var here = notStamped && region();
  if (!here) return;
  Play.stamp(here, notStamped, typesToStamp);
  notStamped = 0;
  typesToStamp = [];
}

export function tellNews() {
  var f = Col.news(),
    completed = Game.bilan(),
    gained = 0;
  badgeDot();
  if (!f.length) {
    if (completed.length) toast(completed.slice(0, 2).join('. '));
    return;
  }
  if (present()) return;
  f.forEach(function (e) {
    gained += Game.NIV[Game.r(e.k, e.id)].x;
  });
  var L = f.map(function (x) {
    return x.k === 't' ? typeName(x.id) : Col.get('s', x.id).name;
  });
  toast(
    'New in your collection: ' +
      (L.length < 4 ? L.join(', ') : L.slice(0, 2).join(', ') + ' and ' + (L.length - 2) + ' others') +
      ', +' +
      gained +
      ' points' +
      (completed.length ? '. ' + completed[0] : ''),
    function () {
      if (Game.file().length) Hangar.open({ rev: 1 });
      else Hangar.open({ tab: 'col' });
    },
  );
}

export function propose() {
  Game.file().forEach(function (x) {
    state.postponedCards[Game.keyOf(x)] = 1;
  });
}

/* The map, and nothing in front of it. */
function idle() {
  return (
    window.Hangar &&
    state.view === 'map' &&
    ['po', 'hg', 'set', 'welcome'].every(function (id) {
      return byId(id).hidden;
    }) &&
    pending.indexOf('sat:') !== 0 &&
    !(pinnedObject && state.selectedId === pinnedObject.id)
  );
}

/* Summary of the month that has just ended: once, by itself, when nothing else is waiting. */
export function presentRecap() {
  if (window.__noCards || !idle() || Game.file().length || Guides.opened()) return;
  var period = Hangar.recapDue();
  if (period) Hangar.open({ page: 'recap', period: period });
}

export function present() {
  var waiting = Game.file(),
    unseenPasses =
      state.shown !== awayPeriod.n &&
      awayPasses.some(function (e) {
        return e.nt;
      });
  if (
    !idle() ||
    !waiting.some(function (x) {
      return !state.postponedCards[Game.keyOf(x)];
    })
  )
    return false;
  if (window.__noCards && !unseenPasses) return false;
  propose();
  Hangar.open(unseenPasses ? { abs: 1 } : { rev: 1 });
  return true;
}

export function badgeDot() {
  var n = Game.file().length,
    b = byId('hangar');
  if (n) b.dataset.n = n > 99 ? '99' : n;
  else delete b.dataset.n;
  b.setAttribute('aria-label', 'Hangar' + (n ? ', ' + n + (n > 1 ? ' cards' : ' card') + ' to discover' : ''));
}
