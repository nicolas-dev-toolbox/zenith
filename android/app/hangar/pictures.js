/* Picture of a card: 3D model, photo or silhouette. */
import { escapeHtml } from './base.js';
import { lastPass, lastPicture, medalBadge, rarityBadge, viewWith } from './cards.js';
import { shortTitle } from './challenges.js';
import { modelName } from './catalog.js';
import { cardFamily, objectRow, spaceCatalogue, typeRow } from './rows.js';
import { silhouette, thumbnailFor } from './silhouettes.js';

export function silhouetteOf(c) {
  return silhouette(c.k === 's' ? '*' : c.id);
}

export function placeholderImage(c) {
  if (c.k === 's') {
    var f = cardFamily(c.kd, c.id);
    return f.flat ? '' : 'space/' + modelName(f) + '-sun.webp';
  }
  var m = MODELS[c.id];
  return !m
    ? ''
    : m.x
      ? thumbnailFor(c.id)
      : (c.a && thumbnailFor(c.id, c.a)) || (whiteModel(c.id) ? thumbnailFor(c.id, 'BLC') : '');
}

export function cardPicture(card, below) {
  var label = shortTitle(card),
    im = placeholderImage(card),
    editions = Game.ED.filter(function (d) {
      return (card.e || 0) & d.b;
    }).slice(0, 3),
    u = card.m === 3 ? ' ' + Card.cls(card.z, 0, true) : '';
  return (
    '<button class="hr kc z' +
    card.z +
    u +
    (card.m ? ' evo' + card.m : '') +
    '"' +
    (im || card.k === 's' ? '' : ' data-ph="' + escapeHtml(card.id) + '"') +
    '><span class="nw">' +
    (im ? '<img alt="" decoding="async" src="' + im + '">' : silhouette(card.k === 's' ? '*' : card.id)) +
    rarityBadge(card.z) +
    (editions.length
      ? '<i class="ed">' +
        editions
          .map(function (d) {
            return '<i class="e' + d.b + '"></i>';
          })
          .join('') +
        '</i>'
      : '') +
    medalBadge(card.m) +
    '</span><span class="tx' +
    (label.length > 27 ? ' xl' : label.length > 19 ? ' lg' : '') +
    '"><b>' +
    escapeHtml(label) +
    '</b>' +
    (below ? '<small>' + escapeHtml(below) + '</small>' : '') +
    '</span></button>'
  );
}

export function shortName() {
  var F = Game.file(),
    count = F.length;
  return count
    ? '<button id="hr0" class="bdc z' +
        Math.max.apply(
          null,
          F.map(function (x) {
            return Game.r(x.k, x.id);
          }),
        ) +
        '"><span class="hp" aria-hidden="true">' +
        (count > 1 ? '<i></i>' : '') +
        (count > 2 ? '<i></i>' : '') +
        '<i></i></span><span><b>' +
        (count > 1 ? count + ' cards to discover' : 'One card to discover') +
        '</b><small>' +
        (count > 2 ? 'Open your pack' : 'Tap to ' + (count > 1 ? 'turn¦many' : 'turn¦one') + ' over') +
        '</small></span></button>'
    : '';
}

/* Reveal: one card to turn per discovery, from the most common to the rarest. */
export function visualOf(x) {
  var h =
      x.k === 't'
        ? typeRow(x.id)
        : objectRow(
            spaceCatalogue().find(function (o) {
              return o.id === x.id;
            }) || { id: x.id, n: '', k: (Col.get('s', x.id) || {}).kind || 'satellite' },
          ),
    d = document.createElement('div');
  d.innerHTML = h;
  d.querySelectorAll('.nw .rb,.nw .nu,.nw .md,.nw .ed,.nw .ct').forEach(function (i) {
    i.remove();
  });
  return d.querySelector('.nw').innerHTML.replace(/loading="lazy"/g, '');
}

/* The real 3D model of what just passed; nothing if its livery does not exist, the picture is kept then. */
export function modelFor(x) {
  if (x.k === 's') {
    var f = cardFamily((Col.get('s', x.id) || {}).kind, x.id);
    return f.flat ? null : { d: { x: modelName(f), rot: f.rot }, f: '', sp: 1 };
  }
  var t = x.id,
    a = lastPass(t) || viewWith(t);
  if (
    neutral(t, a) &&
    lastPicture(function (v) {
      return v.type === t;
    })
  )
    return null;
  var m = dress(model3d(t, a ? a + '1' : '') || whiteModel(t), t);
  return m ? { d: m.def, f: m.file } : null;
}
