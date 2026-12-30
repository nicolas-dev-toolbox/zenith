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
  var view = { card: card, cardBox: cardBox, model: model, button: button };

  if (byId('imm') || view.button.disabled) return;
  view.token = state.drawToken;

  var page = byId('hg');

  view.label = view.button.textContent;
  view.room = document.createElement('div');
  view.type = view.card.k === 't' ? view.card.id : '';
  view.dec = view.model.sp
    ? state.chosenSpaceLight
    : { 1: 'night', 32: 'night', 8: 'sunset', 16: 'storm', 2: 'morning', 4: 'day', 64: 'cloudy' }[canvas] ||
      state.chosenLight;

  view.airline = view.type && (lastPass(view.type) || viewWith(view.type));

  view.change = 0;
  view.button.disabled = true;
  view.button.textContent = 'Loading…';
  view.room.id = 'imm';
  view.room.innerHTML =
    '<div class="imv"></div><button class="ic" aria-label="Leave the card">' +
    CLOSE_ICON +
    '</button><div class="imc"><p>' +
    escapeHtml(discoveryName(view.card)) +
    '</p><div id="imt"></div></div>';
  page.appendChild(view.room);
  view.frame = view.room.firstChild;

  listenToRoom(view);
  roomChoices(view);
  placeModel(view, 1)
    .then(function (r) {
      if (view.token !== state.drawToken || !view.room.isConnected) return;
      if (!r) return leaveRoom(view);
      view.button.disabled = false;
      view.button.textContent = view.label;
      vibrate('0,30,40,60');
      view.cardBox.classList.add('plo');
      requestAnimationFrame(function () {
        view.room.classList.add('on');
      });
    })
    .catch(function () {
      if (view.token !== state.drawToken) return;
      leaveRoom(view);
      ZENITH.toast('3D model unavailable offline');
    });
}

function listenToRoom(view) {
  view.room.onclick = function (e) {
    e.stopPropagation();
    var z = e.target.closest('button');
    if (!z) return;
    if (z.classList.contains('ic')) return leave();
    var q = z.dataset,
      next = view.model;
    if (q.iml != null) {
      if (q.iml === view.dec) return;
      view.dec = q.iml;
    } else if (q.imp != null) {
      var G = Col.game();
      (G.st = G.st || {})[view.type] = q.imp;
      Col.save();
      next = modelFor(view.card);
      view.change = 1;
    } else if (q.ima) {
      view.airline = q.ima;
      next = dress(model3d(view.type, view.airline + '1'), view.type);
      next = next && { d: next.def, f: next.file };
    } else return;
    if (next) view.model = next;
    vibrate('0,10');
    var s = window.Plane.state();
    placeModel.lastAngle = s ? { yaw: s.yaw, pit: s.pit, zoom: s.zoom } : {};
    var g = [].map.call(view.room.querySelectorAll('.chp'), function (w) {
      return w.scrollLeft;
    });
    roomChoices(view);
    view.room.querySelectorAll('.chp').forEach(function (w, i) {
      w.scrollLeft = g[i] || 0;
    });
    placeModel(view).catch(function () {
      if (view.token === state.drawToken && view.room.isConnected) ZENITH.toast('3D model unavailable offline');
    });
  };
  /* On return, the view.card wears the chosen paint. */
  view.room.leave = function () {
    if (!view.change || !view.cardBox.isConnected) return;
    var z = view.cardBox.querySelector('.rt .nw');
    if (z) z.innerHTML = visualOf(view.card);
  };
}

/* Paints of an aircraft without an airline, or liveries seen of an airliner: the same choices as in the details. */
function roomChoices(view) {
  var paints = (view.type && MODELS[view.type] && MODELS[view.type].x && STYLES[view.type]) || [],
    chosenPaint = paints.length && styleOf(view.type),
    liveries =
      view.type && !paints.length
        ? airlines(view.type).filter(function (a) {
            return Col.has('p', a + '-' + view.type);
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
              return [z.k, LG === 'fr' ? z.fr || z.n : z.n];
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
      paintOf(view.type, view.airline),
    ) +
    choiceRow('Scenery', 'iml', view.model.sp ? SPACE_LIGHTS : LIGHTS, view.dec);
  view.room.querySelectorAll('.chp').forEach(function (z) {
    var o = z.querySelector('.on');
    if (o) z.scrollLeft = o.offsetLeft - z.offsetWidth / 2 + o.offsetWidth / 2;
  });
}

function placeModel(view, first) {
  var a1 = state.chosenLight,
    a2 = state.chosenSpaceLight,
    lighting;
  if (view.model.sp) state.chosenSpaceLight = view.dec;
  else state.chosenLight = view.dec;
  lighting = view.model.sp ? spaceItem() : light(200);
  if (first) {
    state.chosenLight = a1;
    state.chosenSpaceLight = a2;
  }
  var seen = first ? null : window.Plane.frozen();
  if (seen) {
    view.frame.querySelectorAll('.imf').forEach(function (i) {
      i.remove();
    });
    view.frame.appendChild(seen);
  } else if (!first) seen = view.frame.querySelector('.imf');
  view.frame.style.background = sceneBackground(lighting, !!view.model.sp);
  return window.Plane.live(
    view.frame,
    view.model.d,
    view.model.f,
    lighting,
    Object.assign(
      { space: !!view.model.sp, decor: 1, pit: view.model.sp ? 0.14 : 0.045 },
      first ? { enter: 1 } : placeModel.lastAngle || {},
    ),
  ).then(function (r) {
    if (r && seen) {
      view.frame.appendChild(seen);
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

function leaveRoom(view) {
  view.room.remove();
  view.button.disabled = false;
  view.button.textContent = view.label;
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
