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
  state.drawToken++;
  var token = state.drawToken;
  window.Plane && window.Plane.stop();
  var page = byId('hg'),
    chosen = showcasePage(),
    count = chosen.filter(Boolean).length,
    top = chosen[0] && chosen[0].split('|');
  page.className = 'page';
  page.classList.add('vpg', 'z' + (top ? Game.r(top[0], top[1]) : 1));
  page.onscroll = null;
  page.innerHTML =
    '<div class="hd"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    '</button><h2 aria-label="My showcase"><span class="big" id="hh"></span></h2>' +
    (count ? '<button class="ic aic" id="vsh" aria-label="Show off my showcase">' + SHARE_ICON + '</button>' : '') +
    '</div><div class="vgr vm">' +
    chosen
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
    (count ? 'Tap a card to view or change it. Hold it to move it.' : 'Your first cards will go here.') +
    '</p><div class="vpo" aria-hidden="true">' +
    BIN_ICON +
    '<b>Remove</b></div>';
  ZENITH.big1(
    byId('hh'),
    'My showcase',
    Object.assign({ cut: 112 }, ZENITH.FIT[ZENITH.cfg.theme], { px: 26, top: 28 }),
  );
  page.scrollTop = 0;
  function saveShowcase() {
    Col.game().vt = chosen;
    Col.save();
    clearTimeout(saveShowcase.t);
    saveShowcase.t = setTimeout(function () {
      Friends.publishProfile();
    }, 3000);
  }
  byId('hb').onclick = goBack;
  if (byId('vsh'))
    byId('vsh').onclick = function () {
      Friends.revealWindow();
    };
  var grid = page.querySelector('.vgr'),
    slots = [].slice.call(grid.querySelectorAll('.vpl')),
    pocket = page.querySelector('.vpo'),
    drag = null,
    skip = false;
  /* The featured card really turns, as soon as the screen is calm. */
  function unE() {
    var c = chosen[0] && slots[0].querySelector('.kc');
    if (!c || !window.Plane || reducedMotion()) return;
    var q = chosen[0].split('|'),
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
  function frozen() {
    window.Plane && window.Plane.stop();
  }
  setTimeout(function () {
    if (token === state.drawToken && !drag) unE();
  }, 450);
  grid.addEventListener('click', function (e) {
    e.stopPropagation();
    if (skip) {
      skip = false;
      return;
    }
    var p = e.target.closest('.vpl');
    if (!p) return;
    var i = +p.dataset.i;
    if (!chosen[i]) return openPage({ k: 'vch', i: i });
    cellMenu(p, i);
  });
  /* A tapped card: three actions, below it. */
  function cellMenu(slotBox, index) {
    var v = page.querySelector('.vme');
    if (v) v.remove();
    slots.forEach(function (x) {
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
    grid.appendChild(m);
    var a = slotBox.offsetLeft + slotBox.offsetWidth / 2 - m.offsetWidth / 2;
    m.style.left = Math.max(0, Math.min(grid.offsetWidth - m.offsetWidth, a)) + 'px';
    m.style.top = slotBox.offsetTop + slotBox.offsetHeight - m.offsetHeight - 10 + 'px';
    m.onclick = function (e) {
      e.stopPropagation();
      var b = e.target.closest('button');
      if (!b) return;
      cellMenu.i = -1;
      var q = chosen[index].split('|');
      if (b.dataset.v9 === 'voir') openPage({ k: 'rev', solo: 1, L: [Game.card({ k: q[0], id: q[1] })], i: 0 });
      else if (b.dataset.v9 === 'chg') openPage({ k: 'vch', i: index });
      else {
        chosen[index] = null;
        saveShowcase();
        showcase();
      }
    };
  }
  cellMenu.i = -1;
  /* Moving: with a finger, press and hold (otherwise the screen scrolls); the target card slides to the freed place, so the result shows before letting go. */
  grid.addEventListener('dragstart', function (e) {
    e.preventDefault();
  });
  grid.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });
  function center(p) {
    return { x: p.offsetLeft + p.offsetWidth / 2, y: p.offsetTop + p.offsetHeight / 2, w: p.offsetWidth };
  }
  function towards(p, q) {
    var a = center(p),
      b = center(q);
    return 'translate(' + (b.x - a.x) + 'px,' + (b.y - a.y) + 'px) scale(' + b.w / a.w + ')';
  }
  grid.addEventListener('pointerdown', function (event) {
    var p = event.target.closest('.vpl');
    skip = false;
    if (!p || !chosen[p.dataset.i] || drag || event.target.closest('.vme')) return;
    drag = {
      p: p,
      k: p.firstElementChild,
      i: +p.dataset.i,
      x: event.clientX,
      y: event.clientY,
      cx: event.clientX,
      cy: event.clientY,
      s0: page.scrollTop,
      id: event.pointerId,
      on: false,
    };
    if (event.pointerType !== 'mouse') drag.t = setTimeout(takeCard, 190);
  });
  function takeCard() {
    if (!drag || drag.on) return;
    drag.on = true;
    if (drag.i === 0) frozen();
    var me = page.querySelector('.vme');
    if (me) me.remove();
    cellMenu.i = -1;
    slots.forEach(function (x) {
      x.classList.remove('vsl');
    });
    drag.p.classList.add('vdr');
    grid.classList.add('vbo');
    pocket.classList.add('on');
    try {
      grid.setPointerCapture(drag.id);
    } catch (x) {}
    vibrate('0,18');
    /* Taken from the top of the poster, the large card shrinks under the finger. */
    var a = center(drag.p),
      w = slots[8].offsetWidth,
      r = grid.getBoundingClientRect();
    drag.e = drag.i === 0 ? (w * 1.12) / a.w : 1.1;
    drag.dx = drag.i === 0 ? drag.x - r.left - a.x : 0;
    drag.dy = drag.i === 0 ? drag.y - r.top - a.y : 0;
    drag.k.style.transition = 'transform .16s var(--e)';
    setTimeout(function () {
      if (drag && drag.on) drag.k.style.transition = 'none';
    }, 170);
    followDrag();
    scrollWindow();
  }
  function followDrag() {
    if (!drag || !drag.on) return;
    drag.k.style.transform =
      'translate(' +
      (drag.cx - drag.x + drag.dx) +
      'px,' +
      (drag.cy - drag.y + drag.dy + page.scrollTop - drag.s0) +
      'px) scale(' +
      drag.e +
      ')';
    var b = pocket.getBoundingClientRect(),
      bin = drag.cy > b.top - 14 && drag.cx > b.left - 20 && drag.cx < b.right + 20,
      c = bin ? null : below();
    pocket.classList.toggle('aiming', bin);
    drag.bin = bin;
    if (c === drag.c) return;
    if (drag.c && drag.c.firstElementChild) drag.c.firstElementChild.style.transform = '';
    drag.c = c;
    if (c) {
      vibrate('0,8');
      c.firstElementChild.style.transform = towards(c, drag.p);
    }
  }
  function below() {
    var r = grid.getBoundingClientRect(),
      x = drag.cx - r.left,
      y = drag.cy - r.top,
      R = null;
    slots.forEach(function (q) {
      if (
        x > q.offsetLeft - 6 &&
        x < q.offsetLeft + q.offsetWidth + 6 &&
        y > q.offsetTop - 6 &&
        y < q.offsetTop + q.offsetHeight + 6
      )
        R = q;
    });
    return R === drag.p ? null : R;
  }
  function scrollWindow() {
    if (!drag || !drag.on) return;
    var r = page.getBoundingClientRect(),
      v =
        drag.cy < r.top + 90
          ? -(r.top + 90 - drag.cy) / 9
          : drag.cy > r.bottom - 70
            ? (drag.cy - r.bottom + 70) / 9
            : 0;
    if (v && !drag.bin) {
      page.scrollTop += Math.max(-9, Math.min(9, v));
      followDrag();
    }
    requestAnimationFrame(scrollWindow);
  }
  grid.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag.cx = e.clientX;
    drag.cy = e.clientY;
    if (!drag.on) {
      if (Math.hypot(drag.cx - drag.x, drag.cy - drag.y) < 9) return;
      if (e.pointerType === 'mouse') takeCard();
      else {
        clearTimeout(drag.t);
        drag = null;
      }
      return;
    }
    followDrag();
  });
  grid.addEventListener(
    'touchmove',
    function (e) {
      if (drag && drag.on) e.preventDefault();
    },
    { passive: false },
  );
  function releaseCell(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var held = drag;
    clearTimeout(held.t);
    drag = null;
    if (!held.on) return;
    skip = true;
    setTimeout(function () {
      skip = false;
    }, 60);
    pocket.classList.remove('on', 'aiming');
    var released = e.type === 'pointerup',
      target = released && held.c,
      removed = released && held.bin;
    held.k.style.transition = 'transform .24s var(--e),opacity .2s';
    if (removed) {
      held.k.style.opacity = 0;
      chosen[held.i] = null;
    } else if (target) {
      held.k.style.transform = towards(held.p, target);
      var j = +target.dataset.i,
        t = chosen[j];
      chosen[j] = chosen[held.i];
      chosen[held.i] = t;
    } else held.k.style.transform = '';
    if (removed || target) {
      saveShowcase();
      vibrate('0,14');
    }
    /* Once the animation is over the cards really swap places, without redrawing the screen. */
    setTimeout(
      function () {
        if (token !== state.drawToken) return;
        if (removed) return showcase();
        grid.classList.remove('vbo');
        held.p.classList.remove('vdr');
        if (target) {
          var k = target.firstElementChild;
          target.appendChild(held.k);
          held.p.appendChild(k);
          k.style.transition = held.k.style.transition = 'none';
          k.style.transform = held.k.style.transform = '';
          void grid.offsetWidth;
          k.style.transition = '';
        }
        held.k.style.transition = '';
        if (chosen[0]) {
          var q = chosen[0].split('|');
          page.className = page.className.replace(/ z\d/, ' z' + Game.r(q[0], q[1]));
        }
        if (held.i === 0 || (target && target.dataset.i === '0')) unE();
      },
      released ? 250 : 0,
    );
  }
  grid.addEventListener('pointerup', releaseCell);
  grid.addEventListener('pointercancel', releaseCell);
}
