/* The pack of new cards, torn open by the finger. */
import { byId } from './base.js';
import { cardLook } from './cards.js';
import { drawRays, reducedMotion, sparkles, vibrate } from './effects.js';
import { goBack } from './navigation.js';
import { visualOf } from './pictures.js';
import { revealCards } from './reveal.js';
import { state } from './state.js';

export function openPack(pack) {
  var page = byId('hg'),
    n = pack.all.length,
    level = pack.L[pack.L.length - 1].z,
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
    pack.L.map(function (x) {
      var c = /cv-\S+/.exec(cardLook(x.k, x.id, x.ed));
      return { z: x.z, c: c && c[0] };
    }),
  );
  pack.L.forEach(function (x) {
    var d = document.createElement('i');
    d.innerHTML = visualOf(x);
    var im = d.querySelector('img');
    if (im && im.decode) {
      (pack.im = pack.im || []).push(im);
      im.decode().catch(function () {});
    }
  });
  byId('rs').onclick = goBack;
  byId('pq').onclick = function () {
    if (pack.pq || byId('pq').dataset.non) return;
    pack.pq = 1;
    page.classList.add('opening');
    vibrate('0,20,60,30,40,60');
    sparkles(byId('rp'), 30 + level * 12, level);
    setTimeout(
      function () {
        if (token === state.drawToken) revealCards(pack);
      },
      reducedMotion() ? 0 : 480,
    );
  };
  page.scrollTop = 0;
  /* The strip comes off under the finger, either way; a simple tap opens too. */
  var wrapper = byId('pq'),
    drag = null,
    tornAt = 0,
    pa = wrapper.querySelector('.pa'),
    pc = wrapper.querySelector('.pc');
  wrapper.style.touchAction = 'none';
  function place(f, g) {
    var a = (f * 100).toFixed(1) + '%';
    wrapper.style.setProperty('--df', a);
    wrapper.style.setProperty('--rf', ((1 - f) * 100).toFixed(1) + '%');
    pc.style.transformOrigin = (g ? 100 - f * 100 : f * 100).toFixed(1) + '% 100%';
    pc.style.transform =
      'rotate(' + ((g ? 1 : -1) * f * -22).toFixed(1) + 'deg) translateY(' + (-f * 7).toFixed(1) + 'px)';
    wrapper.classList.toggle('gau', !!g);
    wrapper.classList.toggle('dech', f > 0);
  }
  wrapper.addEventListener('pointerdown', function (e) {
    if (pack.pq) return;
    drag = { id: e.pointerId, x: e.clientX, on: false };
    tornAt = 0;
  });
  wrapper.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id || pack.pq) return;
    var dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 8) return;
      drag.on = true;
      drag.g = dx < 0;
      wrapper.style.animation = 'none';
      try {
        wrapper.setPointerCapture(drag.id);
      } catch (x) {}
    }
    var f = (drag.f = Math.max(0, Math.min(1, (drag.g ? -dx : dx) / (wrapper.offsetWidth * 0.78))));
    place(f, drag.g);
    var k = Math.floor(f * 9);
    if (k > tornAt) {
      tornAt = k;
      vibrate('0,' + (6 + k));
    }
    if (f >= 1) {
      drag = null;
      byId('pq').onclick();
    }
  });
  function releasePack(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.on) return;
    if (d.f > 0.55 && e.type === 'pointerup') return byId('pq').onclick();
    place(0);
    wrapper.style.animation = '';
    wrapper.dataset.non = '1';
    setTimeout(function () {
      delete wrapper.dataset.non;
    }, 60);
  }
  wrapper.addEventListener('pointerup', releasePack);
  wrapper.addEventListener('pointercancel', releasePack);
}
