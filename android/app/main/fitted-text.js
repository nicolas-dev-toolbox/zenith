/* Names that always fit on their line. */
import { byId } from './base.js';
import { cfg } from './config.js';
import { state } from './state.js';

/* Size and width per theme: name alone (px at top), cities of a route (v). */
export var TEXT_SIZES = {
  ciel: { px: 34, top: 38, a: 50, b: 120, v: 26 },
  affiche: { px: 36, top: 40, a: 100, b: 100, v: 27, col: 54 },
  format: { px: 28, top: 32, a: 100, b: 100, v: 22 },
  livree: { px: 36, top: 40, a: 62, b: 110, v: 27, bi: 17, pad: 36 },
  hublot: { px: 32, top: 34, a: 100, b: 100, v: 25, pad: 22 },
};
var textProbe = document.createElement('span');
textProbe.className = 'big';

textProbe.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;height:auto;line-height:1;transition:none';

document.body.appendChild(textProbe);

function measure(t, px, w) {
  textProbe.style.fontSize = px + 'px';
  textProbe.style.fontStretch = w + '%';
  textProbe.textContent = t;
  return textProbe.getBoundingClientRect().width;
}

function fitLine(text, max, font) {
  var cacheKey = cfg.theme + text + '|' + max + '|' + font.px + font.b;
  if (state.fittedSizes[cacheKey]) return state.fittedSizes[cacheKey];
  var width = font.b,
    size = font.px;
  if (measure(text, size, font.b) > max) {
    if (measure(text, size, font.a) > max) {
      width = font.a;
      size = Math.floor((size * max) / measure(text, size, font.a));
    } else {
      var lo = font.a,
        hi = font.b;
      for (var i = 0; i < 8; i++) {
        var m = (lo + hi) / 2;
        measure(text, size, m) > max ? (hi = m) : (lo = m);
      }
      width = Math.floor(lo);
    }
  } else size = Math.min(font.top, Math.floor((size * max) / Math.max(1, measure(text, size, font.b))));
  return state.ready ? (state.fittedSizes[cacheKey] = { s: size, w: width }) : { s: size, w: width };
}

export function setBigText(el, t, F) {
  if (!t) {
    el.textContent = '';
    el.dataset.t = '';
    return;
  }
  var max = F.max || innerWidth - 42 - (F.cut || 0),
    f = fitLine(t, max, F),
    k = t + f.s + f.w;
  if (el.dataset.t === k) return;
  el.dataset.t = k;
  el.textContent = t;
  el.style.fontSize = f.s + 'px';
  el.style.fontStretch = f.w + '%';
}

export function setText(i, t) {
  var e = byId(i);
  if (e.textContent !== t) e.textContent = t;
}
