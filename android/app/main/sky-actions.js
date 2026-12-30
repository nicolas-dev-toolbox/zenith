/* The Sky screen: buttons and swipes. */
import { byId, native } from './base.js';
import { setView } from './gestures.js';
import { satNow } from './map.js';
import { project, resizeCanvas, topInset, whole } from './map-camera.js';
import { skyModel, thumbnailOf } from './pictures.js';
import { nowPos } from './position.js';
import { closeSet, settings } from './settings.js';
import { followedLink, lastSeen, render } from './sky-screen.js';
import { state } from './state.js';
import { items, liveTarget } from './targets.js';
import { morph } from './themes.js';

byId('im').onload = function () {
  this.className = 'in';
};

byId('im').onerror = function () {
  var i = this;
  if (!i.getAttribute('src')) return;
  if (i.dataset.alt && i.src !== i.dataset.alt) i.src = i.dataset.alt;
  else if (!i.src.startsWith('data:')) byId('ph').className = 'none';
};

function details() {
  if (followedLink)
    window.Hangar.open(
      followedLink.rec
        ? { sat: followedLink }
        : { plane: followedLink, photo: (state.flightDetails[followedLink.id] || {}).photo },
    );
}

function latestPass() {
  var z = lastSeen();
  if (z) window.Hangar.open(z.sp ? { obj: z } : { vu: z.id });
}

/* Tapping the picture or the text opens the details; no dedicated buttons. */
byId('im').onclick = byId('card').onclick = function () {
  if (document.body.classList.contains('aim') || Date.now() - slide < 400) return;
  if (followedLink) details();
  else latestPass();
};

byId('cr').onclick = function (e) {
  e.stopPropagation();
  var l = this.dataset.link;
  if (l) native.open(l);
};

/* Move from one aircraft to the next: arrows, or a swipe on the information. */
export var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
var swipeStart = null;
var slide = 0;
function stepTarget(direction) {
  var L = items(),
    i = L.findIndex(function (p) {
      return p.id === state.selectedId;
    }),
    n = L.length;
  if (n < 2) return;
  state.steppedAt = Date.now();
  choose(L[(i + direction + n) % n].id);
  /* Both neighbours are ready before the next tap. */ [1, -1].forEach(function (k) {
    var u = thumbnailOf(L[(i + direction + k + 2 * n) % n]);
    if (u) new Image().src = u;
  });
  if (!still)
    byId('card').animate(
      [
        { transform: 'translateX(' + direction * 46 + 'px)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
}

byId('prev').onclick = function () {
  stepTarget(-1);
};

byId('next').onclick = function () {
  stepTarget(1);
};

byId('info').addEventListener('pointerdown', function (e) {
  swipeStart = { x: e.clientX, y: e.clientY };
});

byId('info').addEventListener('pointerup', function (e) {
  if (!swipeStart) return;
  var dx = e.clientX - swipeStart.x,
    dy = e.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    slide = Date.now();
    stepTarget(dx < 0 ? 1 : -1);
  }
});

byId('info').addEventListener('pointercancel', function () {
  swipeStart = null;
});

function toggle(b) {
  if (b !== state.mapIsBig)
    morph(function () {
      state.mapIsBig = b;
      render();
    });
}

export function choose(id) {
  state.selectedId = id;
  state.manual = true;
  var s = liveTarget(id),
    g = s && (s.rec ? satNow(s) : nowPos(s)),
    a = g && project(g.lat, g.lon),
    seen = !!a && a[0] > 0 && a[0] < state.canvasWidth && a[1] > topInset && a[1] < state.canvasHeight;
  state.keepScale = !seen;
  if (state.mapMode !== 'free' || !seen) {
    state.mapMode = 'circle';
    state.cameraGoal = null;
  }
  render();
}

/* The bottom menu stays visible in the Hangar and the Settings; the viewfinder is a button of the map. */
byId('friends').onclick = function () {
  if (!byId('hg').hidden) Hangar.close();
  if (!byId('set').hidden) closeSet();
  Friends.open();
};

byId('sky').onclick = function () {
  if (!byId('po').hidden) {
    Friends.close();
    return;
  }
  if (!byId('hg').hidden || !byId('set').hidden) {
    if (!byId('hg').hidden) Hangar.close();
    if (!byId('set').hidden) closeSet();
  } else if (state.view === 'aim') setView('map');
  else {
    state.mapMode = 'circle';
    toggle(true);
  }
};

/* The figures of the day open the day itself; those of an aircraft stay figures. */
byId('nums').onclick = function (e) {
  if (!document.body.classList.contains('calm')) return;
  e.stopPropagation();
  Hangar.open({ page: 'day' });
};
byId('zn').onclick = function () {
  if (followedLink) setView('aim');
};

byId('vis').onclick = function () {
  setView(state.view === 'aim' ? 'map' : 'aim');
};

function updateTabs() {
  var o = !byId('po').hidden
    ? 'friends'
    : !byId('hg').hidden
      ? Hangar.vit()
        ? 'friends'
        : 'hangar'
      : !byId('set').hidden
        ? 'gear'
        : 'sky';
  if (o !== 'sky') skyModel.hide();
  ['sky', 'hangar', 'friends', 'gear'].forEach(function (i) {
    byId(i).className = i === o ? 'on' : '';
    byId(i).setAttribute('aria-current', i === o ? 'page' : 'false');
  });
}

['hg', 'set', 'po'].forEach(function (i) {
  new MutationObserver(updateTabs).observe(byId(i), { attributes: true, attributeFilter: ['hidden'] });
});

updateTabs();

byId('gear').onclick = function () {
  if (!byId('po').hidden) Friends.close();
  if (!byId('hg').hidden) Hangar.close();
  state.settingsPage = '';
  state.settingsScroll = 0;
  settings();
  byId('set').scrollTop = 0;
  Updates.check(false, 6e4);
};

byId('hangar').onclick = function () {
  if (!byId('po').hidden) Friends.close();
  if (!byId('set').hidden) closeSet();
  Hangar.open({});
};

byId('grow').onclick = function () {
  toggle(!state.mapIsBig);
};

byId('full').onclick = function () {
  if (state.mapMode !== 'circle') {
    state.mapMode = 'circle';
    state.cameraGoal = null;
  } else {
    if (state.mapIsBig) toggle(false);
    state.mapMode = 'route';
    /* Looking at this aircraft: the next reading must not choose another one, nor bring the circle back. */
    state.manual = true;
    setTimeout(function () {
      resizeCanvas();
      whole();
    }, 60);
  }
  render();
};
