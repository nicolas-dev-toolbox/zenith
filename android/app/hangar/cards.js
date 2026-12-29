/* A small card: look, badges, last passage. */
import { escapeHtml } from './base.js';

/* A card: lk = not seen yet, so greyed out; img = thumbnail, ph = real photo. */
export function rarityBadge(z) {
  return '<i class="rb r' + z + '">' + Game.NIV[z].n + '</i>';
}

/* Small cards: no figure without an explanation; the rarity score is only on the large card, with its label. */
export function medalBadge(m) {
  return m ? '<i class="md m' + m + '" aria-label="Medal: ' + Game.MED[m].toLowerCase() + '"></i>' : '';
}

export function edition(k, id) {
  var L = Game.vers(k, id)
    .filter(function (v) {
      return typeof v.c === 'number' && v.c;
    })
    .slice(0, 3);
  return L.length
    ? '<i class="ed">' +
        L.map(function (v) {
          return '<i class="e' + v.c + '" aria-label="Version ' + escapeHtml(v.n) + '"></i>';
        }).join('') +
        '</i>'
    : '';
}

/* Look of a card: displayed (or imposed) version and evolution (1 relief, 2 shine, 3 gold). */
export function cardLook(k, id, c) {
  if (!Col.has(k, id)) return '';
  var m = Game.med(k, id).m,
    u = Card.cls(Game.r(k, id), c == null ? Game.cur(k, id).c : c, m === 3);
  return (u ? ' ' + u : '') + (m ? ' evo' + m : '');
}

export var EVOLUTIONS = ['', 'aircraft in relief', 'reflections', 'gold trim'];
function medalOf(k, v) {
  var q = k === 'type' ? ['t', v] : k === 'obj' ? ['s', v.split('|')[0]] : 0;
  return q && Col.has(q[0], q[1]) ? medalBadge(Game.med(q[0], q[1]).m) + (q[0] === 's' ? '' : edition(q[0], q[1])) : '';
}

export function cardRow(kind, value, label, detail, thumbnail, lk, silhouetteName, photo, line, level) {
  var framed = level && !line;
  var qk = kind === 'type' ? ['t', value] : kind === 'obj' ? ['s', value.split('|')[0]] : 0;
  return (
    '<button class="hr' +
    (framed ? ' kc' : '') +
    (framed && !lk && qk ? cardLook(qk[0], qk[1]) : '') +
    (lk ? ' lk0' : '') +
    (line ? ' li' : '') +
    (level ? ' z' + level : '') +
    '" data-go="' +
    kind +
    '" data-v="' +
    escapeHtml(value) +
    '"><span class="nw">' +
    (photo && framed
      ? '<span class="ph1"><img alt="" loading="lazy" referrerpolicy="no-referrer" src="' +
        escapeHtml(photo) +
        '"></span>'
      : photo
        ? '<img class="ph0" alt="" loading="lazy" referrerpolicy="no-referrer" src="' + escapeHtml(photo) + '">'
        : thumbnail
          ? '<img alt="" loading="lazy" decoding="async" src="' + thumbnail + '">'
          : silhouetteName || '') +
    (framed ? rarityBadge(level) + medalOf(kind, value) : '') +
    '</span><span class="tx' +
    (label.length > 27 ? ' xl' : label.length > 19 ? ' lg' : '') +
    '"><b>' +
    escapeHtml(label) +
    '</b><small>' +
    escapeHtml(detail) +
    '</small>' +
    (line && level > 2 ? rarityBadge(level) : '') +
    '</span></button>'
  );
}

/* Photo of the last aircraft of this type or airline that passed. */
export function lastPicture(f) {
  var V = Col.all('v'),
    b = null;
  Object.keys(V).forEach(function (i) {
    var v = V[i];
    if (v.pic && f(v) && (!b || v.l > b.l)) b = v;
  });
  return b ? b.pic : '';
}

export function times(e, f) {
  return (f ? 'seen¦feminine' : 'seen¦masculine') + (e.n > 1 ? ' ' + e.n + ' times' : ' once');
}

/* Last airline seen with this type, for the thumbnail. */
/* Airline seen with this type, even without a 3D livery. */
export function viewWith(t) {
  var P = Col.all('p'),
    b = '',
    l = 0;
  Object.keys(P).forEach(function (k) {
    if (k.slice(4) === t && P[k].l > l && sureAirline(t, k.slice(0, 3))) {
      l = P[k].l;
      b = k.slice(0, 3);
    }
  });
  return b;
}

export function lastPass(t) {
  var b = '',
    l = 0,
    P = Col.all('p');
  if (MODELS[t] && !MODELS[t].x)
    Object.keys(P).forEach(function (k) {
      var a = k.slice(0, 3);
      if (k.slice(4) === t && P[k].l > l && model3d(t, a + '1')) {
        l = P[k].l;
        b = a;
      }
    });
  return b;
}

export function shortDay(t) {
  return new Date(t).toLocaleDateString(LOC, { day: 'numeric', month: 'long' });
}
