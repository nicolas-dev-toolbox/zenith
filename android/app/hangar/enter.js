/* Inside a card: the model in its scenery. */
import { CLOSE_ICON, byId, escapeHtml } from './base.js';
import { lastPass, viewWith } from './cards.js';
import { airlines } from './catalog.js';
import { vibrate } from './effects.js';
import { discoveryName } from './facts.js';
import { LIGHTS, SPACE_LIGHTS, light, sceneBackground, spaceItem } from './lights.js';
import { modelFor, visualOf } from './pictures.js';
import { state } from './state.js';
import { fullTitle } from './world.js';

/* Enter the card: the scenery loads while the card is still displayed, then we dive into it. */
export function enter(card, model, cardBox, button, canvas) {
  if (byId('imm') || button.disabled) return;
  var token = state.drawToken,
    page = byId('hg'),
    label = button.textContent,
    room = document.createElement('div'),
    type = card.k === 't' ? card.id : '',
    dec = model.sp
      ? state.chosenSpaceLight
      : { 1: 'nuit', 32: 'nuit', 8: 'soir', 16: 'orage', 2: 'matin', 4: 'jour', 64: 'gris' }[canvas] ||
        state.chosenLight,
    airline = type && (lastPass(type) || viewWith(type)),
    change = 0;
  button.disabled = true;
  button.textContent = 'Loading…';
  room.id = 'imm';
  room.innerHTML =
    '<div class="imv"></div><button class="ic" aria-label="Leave the card">' +
    CLOSE_ICON +
    '</button><div class="imc"><p>' +
    escapeHtml(discoveryName(card)) +
    '</p><div id="imt"></div></div>';
  page.appendChild(room);
  var frame = room.firstChild;
  /* Paints of an aircraft without an airline, or liveries seen of an airliner: the same choices as in the details. */
  function choice() {
    var paints = (type && MODELS[type] && MODELS[type].x && STYLES[type]) || [],
      chosenPaint = paints.length && styleOf(type),
      liveries =
        type && !paints.length
          ? airlines(type).filter(function (a) {
              return Col.has('p', a + '-' + type);
            })
          : [],
      choiceRow = function (n, k, L, isOn) {
        return L.length < 2
          ? ''
          : '<div class="chp" role="group" aria-label="' +
              n +
              '">' +
              L.map(function (z) {
                return (
                  '<button data-' +
                  k +
                  '="' +
                  escapeHtml(z[0]) +
                  '" aria-pressed="' +
                  (z[0] === isOn) +
                  '" class="' +
                  (z[0] === isOn ? 'on' : '') +
                  '">' +
                  escapeHtml(z[1]) +
                  '</button>'
                );
              }).join('') +
              '</div>';
      };
    byId('imt').innerHTML =
      choiceRow(
        'Paint',
        'imp',
        paints.length
          ? paints
              .map(function (z) {
                return [z.k, LG === 'fr' ? z.n : z.en || z.n];
              })
              .concat([['', 'Original']])
          : [],
        chosenPaint ? chosenPaint.k : '',
      ) +
      choiceRow(
        'Livery',
        'ima',
        liveries.map(function (a) {
          return [a, fullTitle(a)];
        }),
        paintOf(type, airline),
      ) +
      choiceRow('Scenery', 'iml', model.sp ? SPACE_LIGHTS : LIGHTS, dec);
    room.querySelectorAll('.chp').forEach(function (z) {
      var o = z.querySelector('.on');
      if (o) z.scrollLeft = o.offsetLeft - z.offsetWidth / 2 + o.offsetWidth / 2;
    });
  }
  function place(first) {
    var a1 = state.chosenLight,
      a2 = state.chosenSpaceLight,
      lighting;
    if (model.sp) state.chosenSpaceLight = dec;
    else state.chosenLight = dec;
    lighting = model.sp ? spaceItem() : light(200);
    if (first) {
      state.chosenLight = a1;
      state.chosenSpaceLight = a2;
    }
    var seen = first ? null : window.Plane.frozen();
    if (seen) {
      frame.querySelectorAll('.imf').forEach(function (i) {
        i.remove();
      });
      frame.appendChild(seen);
    } else if (!first) seen = frame.querySelector('.imf');
    frame.style.background = sceneBackground(lighting, !!model.sp);
    return window.Plane.live(
      frame,
      model.d,
      model.f,
      lighting,
      Object.assign(
        { space: !!model.sp, decor: 1, pit: model.sp ? 0.14 : 0.045 },
        first ? { enter: 1 } : place.lastAngle || {},
      ),
    ).then(function (r) {
      if (r && seen) {
        frame.appendChild(seen);
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            seen.classList.add('fin1');
          });
        });
        setTimeout(function () {
          seen.remove();
        }, 500);
      }
      return r;
    });
  }
  function rate() {
    room.remove();
    button.disabled = false;
    button.textContent = label;
  }
  room.onclick = function (e) {
    e.stopPropagation();
    var z = e.target.closest('button');
    if (!z) return;
    if (z.classList.contains('ic')) return leave();
    var q = z.dataset,
      next = model;
    if (q.iml != null) {
      if (q.iml === dec) return;
      dec = q.iml;
    } else if (q.imp != null) {
      var G = Col.game();
      (G.st = G.st || {})[type] = q.imp;
      Col.save();
      next = modelFor(card);
      change = 1;
    } else if (q.ima) {
      airline = q.ima;
      next = dress(model3d(type, airline + '1'), type);
      next = next && { d: next.def, f: next.file };
    } else return;
    if (next) model = next;
    vibrate('0,10');
    var s = window.Plane.state();
    place.lastAngle = s ? { yaw: s.yaw, pit: s.pit, zoom: s.zoom } : {};
    var g = [].map.call(room.querySelectorAll('.chp'), function (w) {
      return w.scrollLeft;
    });
    choice();
    room.querySelectorAll('.chp').forEach(function (w, i) {
      w.scrollLeft = g[i] || 0;
    });
    place().catch(function () {
      if (token === state.drawToken && room.isConnected) ZENITH.toast('3D model unavailable offline');
    });
  };
  /* On return, the card wears the chosen paint. */
  room.leave = function () {
    if (!change || !cardBox.isConnected) return;
    var z = cardBox.querySelector('.rt .nw');
    if (z) z.innerHTML = visualOf(card);
  };
  choice();
  place(1)
    .then(function (r) {
      if (token !== state.drawToken || !room.isConnected) return;
      if (!r) return rate();
      button.disabled = false;
      button.textContent = label;
      vibrate('0,30,40,60');
      cardBox.classList.add('plo');
      requestAnimationFrame(function () {
        room.classList.add('on');
      });
    })
    .catch(function () {
      if (token !== state.drawToken) return;
      rate();
      ZENITH.toast('3D model unavailable offline');
    });
}

export function leave() {
  var room = byId('imm');
  if (!room) return false;
  window.Plane && window.Plane.stop();
  var c = byId('rc'),
    b = byId('v3d');
  if (b && b.disabled) {
    b.disabled = false;
    b.textContent = 'Enter¦go in';
  }
  if (room.leave) room.leave();
  if (c) {
    c.classList.remove('plo');
    if (c.renderInto) c.renderInto();
  }
  room.id = '';
  room.classList.remove('on');
  room.classList.add('fin');
  setTimeout(function () {
    room.remove();
  }, 320);
  return true;
}
