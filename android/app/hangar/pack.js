/* The pack of new cards, torn open by the finger. */
import { byId } from './base.js';
import { cardLook } from './cards.js';
import { drawRays, reducedMotion, sparkles, vibrate } from './effects.js';
import { goBack } from './navigation.js';
import { visualOf } from './pictures.js';
import { revealCards } from './reveal.js';
import { state } from './state.js';

export function openPack(pack) {
  var view = { pack: pack };

  var page = byId('hg'),
    n = view.pack.all.length,
    level = view.pack.L[view.pack.L.length - 1].z,
    token = state.drawToken;
  page.className = 'page rv pk z' + level;
  page.innerHTML =
    '<div class="hd"><p>' +
    n +
    ' discoveries' +
    '</p><button id="rs">Later</button></div><div class="rm"><canvas class="ry"></canvas><canvas id="rp"></canvas><button id="pq" aria-label="Open the pack"><span class="pa"></span><span class="pa pc"></span><span class="pb"><b class="big">Zénith</b><small>' +
    n +
    ' cards</small></span></button><p class="pi">Tear the top with your finger</p></div>';
  drawRays(page, level);
  Card.prepare(
    view.pack.L.map(function (x) {
      var c = /cv-\S+/.exec(cardLook(x.k, x.id, x.ed));
      return { z: x.z, c: c && c[0] };
    }),
  );
  view.pack.L.forEach(function (x) {
    var d = document.createElement('i');
    d.innerHTML = visualOf(x);
    var im = d.querySelector('img');
    if (im && im.decode) {
      (view.pack.im = view.pack.im || []).push(im);
      im.decode().catch(function () {});
    }
  });
  byId('rs').onclick = goBack;
  byId('pq').onclick = function () {
    if (view.pack.pq || byId('pq').dataset.non) return;
    view.pack.pq = 1;
    page.classList.add('opening');
    vibrate('0,20,60,30,40,60');
    sparkles(byId('rp'), 30 + level * 12, level);
    setTimeout(
      function () {
        if (token === state.drawToken) revealCards(view.pack);
      },
      reducedMotion() ? 0 : 480,
    );
  };
  page.scrollTop = 0;
  /* The strip comes off under the finger, either way; a simple tap opens too. */
  view.wrapper = byId('pq');
  view.drag = null;
  view.tornAt = 0;

  var pa = view.wrapper.querySelector('.pa');

  view.pc = view.wrapper.querySelector('.pc');
  view.wrapper.style.touchAction = 'none';

  pullStrip(view);

  view.wrapper.addEventListener('pointerup', releasePack.bind(null, view));
  view.wrapper.addEventListener('pointercancel', releasePack.bind(null, view));
}

function placeStrip(view, f, g) {
  var a = (f * 100).toFixed(1) + '%';
  view.wrapper.style.setProperty('--df', a);
  view.wrapper.style.setProperty('--rf', ((1 - f) * 100).toFixed(1) + '%');
  view.pc.style.transformOrigin = (g ? 100 - f * 100 : f * 100).toFixed(1) + '% 100%';
  view.pc.style.transform =
    'rotate(' + ((g ? 1 : -1) * f * -22).toFixed(1) + 'deg) translateY(' + (-f * 7).toFixed(1) + 'px)';
  view.wrapper.classList.toggle('gau', !!g);
  view.wrapper.classList.toggle('dech', f > 0);
}

function releasePack(view, e) {
  if (!view.drag || e.pointerId !== view.drag.id) return;
  var d = view.drag;
  view.drag = null;
  if (!d.on) return;
  if (d.f > 0.55 && e.type === 'pointerup') return byId('pq').onclick();
  placeStrip(view, 0);
  view.wrapper.style.animation = '';
  view.wrapper.dataset.non = '1';
  setTimeout(function () {
    delete view.wrapper.dataset.non;
  }, 60);
}

function pullStrip(view) {
  view.wrapper.addEventListener('pointerdown', function (e) {
    if (view.pack.pq) return;
    view.drag = { id: e.pointerId, x: e.clientX, on: false };
    view.tornAt = 0;
  });
  view.wrapper.addEventListener('pointermove', function (e) {
    if (!view.drag || e.pointerId !== view.drag.id || view.pack.pq) return;
    var dx = e.clientX - view.drag.x;
    if (!view.drag.on) {
      if (Math.abs(dx) < 8) return;
      view.drag.on = true;
      view.drag.g = dx < 0;
      view.wrapper.style.animation = 'none';
      try {
        view.wrapper.setPointerCapture(view.drag.id);
      } catch (x) {}
    }
    var f = (view.drag.f = Math.max(0, Math.min(1, (view.drag.g ? -dx : dx) / (view.wrapper.offsetWidth * 0.78))));
    placeStrip(view, f, view.drag.g);
    var k = Math.floor(f * 9);
    if (k > view.tornAt) {
      view.tornAt = k;
      vibrate('0,' + (6 + k));
    }
    if (f >= 1) {
      view.drag = null;
      byId('pq').onclick();
    }
  });
}
