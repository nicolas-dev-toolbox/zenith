/* Going to the background and coming back, notifications opened. */
import { awayPeriod, markPresence, showAwayPasses } from './away.js';
import { byId, native, toast } from './base.js';
import { propose } from './collecting.js';
import { setView } from './gestures.js';
import { scanSats } from './passes.js';
import { homePosition } from './position.js';
import { pollSky } from './read-sky.js';
import { followLink, loadSats } from './satellites.js';
import { PAGES, closeSet, openSettingsPage, settings } from './settings.js';
import { choose } from './sky-actions.js';
import { restoreTargets } from './start.js';
import { state } from './state.js';
import { liveTarget } from './targets.js';
import { camStop } from './viewfinder.js';

window.__back = function () {
  if (Guides.close() || Poster.close() || Isle.back()) return true;
  if (window.Hangar && Hangar.back()) return true;
  if (window.Friends && Friends.back()) return true;
  if (!byId('set').hidden) {
    if (state.settingsPage) openSettingsPage(PAGES[state.settingsPage][1]);
    else closeSet();
    return true;
  }
  if (state.view === 'aim') {
    setView('map');
    return true;
  }
  return false;
};

window.__resume = function (a) {
  var was = state.active;
  state.active = a;
  if (a) {
    if (!homePosition()) {
      native.follow();
      return;
    }
    if (!was) {
      if (Date.now() - state.lastUp > 12e4) state.mapIsBig = true;
      showAwayPasses();
      if (state.satellites.length) scanSats();
    }
    Live.check();
    Updates.check();
    restoreTargets();
    pollSky(true);
    if (!byId('set').hidden) settings();
    if (state.view === 'aim') native.askCamera();
    if (!state.passes.length || Date.now() - state.satAt > 36e5) {
      state.satAt = Date.now();
      loadSats();
    }
  } else {
    Col.save();
    markPresence();
    camStop();
  }
};

export var pending = '';
window.__target = function () {
  var target = native.takeTarget();
  if (!target) return;
  byId('set').hidden = true;
  if (target.indexOf('lien:') === 0) {
    if (!byId('hg').hidden) Hangar.close();
    Friends.linkTo(target.slice(5));
    return;
  }
  if (!byId('po').hidden) Friends.close();
  if (target === 'maj') {
    if (!byId('hg').hidden) Hangar.close();
    openSettingsPage('updates');
    Updates.check(true);
    return;
  }
  if (target.indexOf('vu:') === 0) {
    showAwayPasses();
    target = target.slice(3);
    if (Col.has('v', target) && window.Hangar) {
      state.shown = awayPeriod.n;
      propose();
      Hangar.open({ vu: target });
      return;
    }
  }
  pending = target;
  apply();
};

export function apply() {
  if (!pending) return;
  if (pending.indexOf('sat:') === 0) {
    if (!state.satellites.length) return;
    var ps = pending;
    pending = '';
    if (!followLink(ps)) toast('This object is no longer tracked: its coordinates are missing.');
    return;
  }
  if (liveTarget(pending)) {
    var pd = pending;
    pending = '';
    if (window.Hangar && !byId('hg').hidden) Hangar.close();
    choose(pd);
  }
}
