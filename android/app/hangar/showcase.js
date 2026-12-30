/* The showcase: chosen cards, and its picture to share. */
import { BACK_ICON, byId } from './base.js';
import { smallCard } from './challenges.js';
import { reducedMotion, vibrate } from './effects.js';
import { goBack, openPage } from './navigation.js';
import { modelFor } from './pictures.js';
import { state } from './state.js';

/* Showcase: one featured card, large and in 3D, and eight others; cards of your choice, in the order you want. */
export function showcasePage() {
  var G = Col.game(),
    a = G.vt || [],
    o = [];
  for (var i = 0; i < 9; i++) {
    var c = a[i] && a[i].split('|');
    o.push(c && Col.has(c[0], c[1]) ? a[i] : null);
  }
  /* Nothing chosen: the nine finest. */ if (!o.some(Boolean))
    ownWindow()
      .slice(0, 9)
      .forEach(function (x, i) {
        o[i] = x.k + '|' + x.id;
      });
  return o;
}

export function ownWindow() {
  var B = [];
  ['t', 's'].forEach(function (k) {
    var L = Col.all(k);
    Object.keys(L).forEach(function (i) {
      B.push({ k: k, id: i, z: Game.r(k, i), m: Game.med(k, i).m, l: L[i].l });
    });
  });
  return B.sort(function (a, b) {
    return b.z - a.z || b.m - a.m || b.l - a.l;
  });
}

export var SHARE_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v8h14v-8"/></svg>';
/* Empty place: the shape of a card, engraved in the background. */
export var EMPTY_GRID =
  '<svg class="vvi" viewBox="0 0 300 470" aria-hidden="true"><path d="M8 46L150 8l142 38v378l-142 38L8 424z"/><path d="M150 205v60M120 235h60"/></svg>';
var BIN_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4.500h6V7M7 7l1 13h8l1-13M10.500 11v5.500M13.500 11v5.500"/></svg>';
export function showcase() {
  var view = {};

  state.drawToken++;
  view.token = state.drawToken;
  window.Plane && window.Plane.stop();
  view.page = byId('hg');
  view.chosen = showcasePage();
  view.count = view.chosen.filter(Boolean).length;

  var top = view.chosen[0] && view.chosen[0].split('|');
  openShowcase(view, top);

  byId('hb').onclick = goBack;
  if (byId('vsh'))
    byId('vsh').onclick = function () {
      Friends.revealWindow();
    };
  view.grid = view.page.querySelector('.vgr');
  view.slots = [].slice.call(view.grid.querySelectorAll('.vpl'));
  view.pocket = view.page.querySelector('.vpo');
  view.drag = null;
  view.skip = false;

  setTimeout(function () {
    if (view.token === state.drawToken && !view.drag) endEntrance(view);
  }, 450);
  listenToSlots(view);
}

function openShowcase(view, top) {
  view.page.className = 'page';
  view.page.classList.add('vpg', 'z' + (top ? Game.r(top[0], top[1]) : 1));
  view.page.onscroll = null;
  view.page.innerHTML = showcaseHtml(view);
  ZENITH.big1(
    byId('hh'),
    'My showcase',
    Object.assign({ cut: 112 }, ZENITH.FIT[ZENITH.cfg.theme], { px: 26, top: 28 }),
  );
  view.page.scrollTop = 0;
}

function listenToSlots(view) {
  view.grid.addEventListener('click', function (e) {
    e.stopPropagation();
    if (view.skip) {
      view.skip = false;
      return;
    }
    var p = e.target.closest('.vpl');
    if (!p) return;
    var i = +p.dataset.i;
    if (!view.chosen[i]) return openPage({ k: 'vch', i: i });
    cellMenu(view, p, i);
  });

  cellMenu.i = -1;
  /* Moving: with a finger, press and hold (otherwise the screen scrolls); the target card slides to the freed place, so the result shows before letting go. */
  view.grid.addEventListener('dragstart', function (e) {
    e.preventDefault();
  });
  view.grid.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });

  view.grid.addEventListener('pointerdown', function (event) {
    var p = event.target.closest('.vpl');
    view.skip = false;
    if (!p || !view.chosen[p.dataset.i] || view.drag || event.target.closest('.vme')) return;
    view.drag = {
      p: p,
      k: p.firstElementChild,
      i: +p.dataset.i,
      x: event.clientX,
      y: event.clientY,
      cx: event.clientX,
      cy: event.clientY,
      s0: view.page.scrollTop,
      id: event.pointerId,
      on: false,
    };
    if (event.pointerType !== 'mouse') view.drag.t = setTimeout(takeCard.bind(null, view), 190);
  });

  view.grid.addEventListener('pointermove', function (e) {
    if (!view.drag || e.pointerId !== view.drag.id) return;
    view.drag.cx = e.clientX;
    view.drag.cy = e.clientY;
    if (!view.drag.on) {
      if (Math.hypot(view.drag.cx - view.drag.x, view.drag.cy - view.drag.y) < 9) return;
      if (e.pointerType === 'mouse') takeCard(view);
      else {
        clearTimeout(view.drag.t);
        view.drag = null;
      }
      return;
    }
    followDrag(view);
  });
  view.grid.addEventListener(
    'touchmove',
    function (e) {
      if (view.drag && view.drag.on) e.preventDefault();
    },
    { passive: false },
  );

  view.grid.addEventListener('pointerup', releaseCell.bind(null, view));
  view.grid.addEventListener('pointercancel', releaseCell.bind(null, view));
}

function showcaseHtml(view) {
  return (
    '<div class="hd"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    '</button><h2 aria-label="My showcase"><span class="big" id="hh"></span></h2>' +
    (view.count
      ? '<button class="ic aic" id="vsh" aria-label="Show off my showcase">' + SHARE_ICON + '</button>'
      : '') +
    '</div><div class="vgr vm">' +
    view.chosen
      .map(function (c, i) {
        var q = c && c.split('|');
        return (
          '<div class="vpl" data-i="' +
          i +
          '">' +
          (c
            ? smallCard(Game.card({ k: q[0], id: q[1] }))
            : '<button class="vvb" aria-label="Choose a card for slot ' + (i + 1) + '">' + EMPTY_GRID + '</button>') +
          '</div>'
        );
      })
      .join('') +
    '</div><p class="nt vai">' +
    (view.count ? 'Tap a card to view or change it. Hold it to move it.' : 'Your first cards will go here.') +
    '</p><div class="vpo" aria-hidden="true">' +
    BIN_ICON +
    '<b>Remove</b></div>'
  );
}

function saveShowcase(view) {
  Col.game().vt = view.chosen;
  Col.save();
  clearTimeout(saveShowcase.t);
  saveShowcase.t = setTimeout(function () {
    Friends.publishProfile();
  }, 3000);
}

/* The featured card really turns, as soon as the screen is calm. */
function endEntrance(view) {
  var c = view.chosen[0] && view.slots[0].querySelector('.kc');
  if (!c || !window.Plane || reducedMotion()) return;
  var q = view.chosen[0].split('|'),
    m = modelFor(Game.card({ k: q[0], id: q[1] })),
    z = c.querySelector('.nw');
  if (!m || !z) return;
  window.Plane.live(
    z,
    m.d,
    m.f,
    m.sp ? { el: 40, az: 50, cloud: 0, rain: false } : { el: 38, az: 50, cloud: 0.1, rain: false },
    { space: !!m.sp, eco: 1, pit: 0.1, zoom: 1.2 },
  ).catch(function () {});
}

function freezeSlot(view) {
  window.Plane && window.Plane.stop();
}

/* A tapped card: three actions, below it. */
function cellMenu(view, slotBox, index) {
  var v = view.page.querySelector('.vme');
  if (v) v.remove();
  view.slots.forEach(function (x) {
    x.classList.remove('vsl');
  });
  if (cellMenu.i === index && v) {
    cellMenu.i = -1;
    return;
  }
  cellMenu.i = index;
  slotBox.classList.add('vsl');
  var m = document.createElement('div');
  m.className = 'vme';
  m.innerHTML =
    '<button data-v9="voir">See</button><button data-v9="chg">Change</button><button data-v9="remove">Remove</button>';
  view.grid.appendChild(m);
  var a = slotBox.offsetLeft + slotBox.offsetWidth / 2 - m.offsetWidth / 2;
  m.style.left = Math.max(0, Math.min(view.grid.offsetWidth - m.offsetWidth, a)) + 'px';
  m.style.top = slotBox.offsetTop + slotBox.offsetHeight - m.offsetHeight - 10 + 'px';
  m.onclick = function (e) {
    e.stopPropagation();
    var b = e.target.closest('button');
    if (!b) return;
    cellMenu.i = -1;
    var q = view.chosen[index].split('|');
    if (b.dataset.v9 === 'voir') openPage({ k: 'rev', solo: 1, L: [Game.card({ k: q[0], id: q[1] })], i: 0 });
    else if (b.dataset.v9 === 'chg') openPage({ k: 'vch', i: index });
    else {
      view.chosen[index] = null;
      saveShowcase(view);
      showcase();
    }
  };
}

function slotCenter(view, p) {
  return { x: p.offsetLeft + p.offsetWidth / 2, y: p.offsetTop + p.offsetHeight / 2, w: p.offsetWidth };
}

function moveTowards(view, p, q) {
  var a = slotCenter(view, p),
    b = slotCenter(view, q);
  return 'translate(' + (b.x - a.x) + 'px,' + (b.y - a.y) + 'px) scale(' + b.w / a.w + ')';
}

function takeCard(view) {
  if (!view.drag || view.drag.on) return;
  view.drag.on = true;
  if (view.drag.i === 0) freezeSlot(view);
  var me = view.page.querySelector('.vme');
  if (me) me.remove();
  cellMenu.i = -1;
  view.slots.forEach(function (x) {
    x.classList.remove('vsl');
  });
  view.drag.p.classList.add('vdr');
  view.grid.classList.add('vbo');
  view.pocket.classList.add('on');
  try {
    view.grid.setPointerCapture(view.drag.id);
  } catch (x) {}
  vibrate('0,18');
  /* Taken from the top of the poster, the large card shrinks under the finger. */
  var a = slotCenter(view, view.drag.p),
    w = view.slots[8].offsetWidth,
    r = view.grid.getBoundingClientRect();
  view.drag.e = view.drag.i === 0 ? (w * 1.12) / a.w : 1.1;
  view.drag.dx = view.drag.i === 0 ? view.drag.x - r.left - a.x : 0;
  view.drag.dy = view.drag.i === 0 ? view.drag.y - r.top - a.y : 0;
  view.drag.k.style.transition = 'transform .16s var(--e)';
  setTimeout(function () {
    if (view.drag && view.drag.on) view.drag.k.style.transition = 'none';
  }, 170);
  followDrag(view);
  scrollWindow(view);
}

function followDrag(view) {
  if (!view.drag || !view.drag.on) return;
  view.drag.k.style.transform =
    'translate(' +
    (view.drag.cx - view.drag.x + view.drag.dx) +
    'px,' +
    (view.drag.cy - view.drag.y + view.drag.dy + view.page.scrollTop - view.drag.s0) +
    'px) scale(' +
    view.drag.e +
    ')';
  var b = view.pocket.getBoundingClientRect(),
    bin = view.drag.cy > b.top - 14 && view.drag.cx > b.left - 20 && view.drag.cx < b.right + 20,
    c = bin ? null : slotBelow(view);
  view.pocket.classList.toggle('aiming', bin);
  view.drag.bin = bin;
  if (c === view.drag.c) return;
  if (view.drag.c && view.drag.c.firstElementChild) view.drag.c.firstElementChild.style.transform = '';
  view.drag.c = c;
  if (c) {
    vibrate('0,8');
    c.firstElementChild.style.transform = moveTowards(view, c, view.drag.p);
  }
}

function slotBelow(view) {
  var r = view.grid.getBoundingClientRect(),
    x = view.drag.cx - r.left,
    y = view.drag.cy - r.top,
    R = null;
  view.slots.forEach(function (q) {
    if (
      x > q.offsetLeft - 6 &&
      x < q.offsetLeft + q.offsetWidth + 6 &&
      y > q.offsetTop - 6 &&
      y < q.offsetTop + q.offsetHeight + 6
    )
      R = q;
  });
  return R === view.drag.p ? null : R;
}

function scrollWindow(view) {
  if (!view.drag || !view.drag.on) return;
  var r = view.page.getBoundingClientRect(),
    v =
      view.drag.cy < r.top + 90
        ? -(r.top + 90 - view.drag.cy) / 9
        : view.drag.cy > r.bottom - 70
          ? (view.drag.cy - r.bottom + 70) / 9
          : 0;
  if (v && !view.drag.bin) {
    view.page.scrollTop += Math.max(-9, Math.min(9, v));
    followDrag(view);
  }
  requestAnimationFrame(scrollWindow.bind(null, view));
}

function releaseCell(view, e) {
  if (!view.drag || e.pointerId !== view.drag.id) return;
  var held = view.drag;
  clearTimeout(held.t);
  view.drag = null;
  if (!held.on) return;
  view.skip = true;
  setTimeout(function () {
    view.skip = false;
  }, 60);
  view.pocket.classList.remove('on', 'aiming');
  var released = e.type === 'pointerup',
    target = released && held.c,
    removed = released && held.bin;
  held.k.style.transition = 'transform .24s var(--e),opacity .2s';
  if (removed) {
    held.k.style.opacity = 0;
    view.chosen[held.i] = null;
  } else if (target) {
    held.k.style.transform = moveTowards(view, held.p, target);
    var j = +target.dataset.i,
      t = view.chosen[j];
    view.chosen[j] = view.chosen[held.i];
    view.chosen[held.i] = t;
  } else held.k.style.transform = '';
  if (removed || target) {
    saveShowcase(view);
    vibrate('0,14');
  }
  /* Once the animation is over the cards really swap places, without redrawing the screen. */
  setTimeout(
    function () {
      if (view.token !== state.drawToken) return;
      if (removed) return showcase();
      view.grid.classList.remove('vbo');
      held.p.classList.remove('vdr');
      if (target) {
        var k = target.firstElementChild;
        target.appendChild(held.k);
        held.p.appendChild(k);
        k.style.transition = held.k.style.transition = 'none';
        k.style.transform = held.k.style.transform = '';
        void view.grid.offsetWidth;
        k.style.transition = '';
      }
      held.k.style.transition = '';
      if (view.chosen[0]) {
        var q = view.chosen[0].split('|');
        view.page.className = view.page.className.replace(/ z\d/, ' z' + Game.r(q[0], q[1]));
      }
      if (held.i === 0 || (target && target.dataset.i === '0')) endEntrance(view);
    },
    released ? 250 : 0,
  );
}
