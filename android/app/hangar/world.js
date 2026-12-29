/* Every type and every airline of the world, country and livery of each. */
import { CANON, shownName } from './catalog.js';
import { thumbnailFor } from './silhouettes.js';

/* All the types in the world: the most common first, then by manufacturer. */
export var ALL_TYPES = (function () {
  var a = CANON.filter(function (t) {
      return GLO[t];
    }),
    m = {};
  a.forEach(function (t) {
    m[t] = 1;
  });
  return a.concat(
    Object.keys(GLO)
      .filter(function (t) {
        return !m[t];
      })
      .sort(function (x, y) {
        return shownName(x).localeCompare(shownName(y), 'fr', { numeric: true });
      }),
  );
})();
export var ALL_AIRLINES = (function () {
  var n = function (x, y) {
      return AIRLINES[x].localeCompare(AIRLINES[y]);
    },
    a = Object.keys(CIE)
      .filter(function (x) {
        return AIRLINES[x];
      })
      .sort(n);
  return a.concat(
    Object.keys(AIRLINES)
      .filter(function (x) {
        return !CIE[x];
      })
      .sort(n),
  );
})();
export function country(a) {
  var c = RARE.a[a] && RARE.a[a].c;
  return (CIE[a] && CIE[a][1]) || (c && RARE.p[c]) || '';
}

export function fullTitle(a) {
  return CIE[a] ? CIE[a][0] : AIRLINES[a] || a;
}

/* Last pass of this type, and its airline if known: information about the aircraft, not something to collect. */
export function seenOnce(t) {
  var V = Col.all('v'),
    w = { type: t };
  Object.keys(V).forEach(function (i) {
    if (V[i].type === t && !(w.l > V[i].l)) w = Object.assign({ id: i }, V[i]);
  });
  return w;
}

export function airlineOf(w) {
  var a = Col.airlineCode(w);
  return a ? fullTitle(a) : '';
}

/* Same choice as the details: 3D if the type has its model or the livery seen, otherwise the photo of the aircraft that passed. */
/* The right livery, otherwise a white aircraft, otherwise nothing (photo). */
export function liveryThumbnail(t, a) {
  var d = MODELS[t];
  return !d ? '' : d.x ? thumbnailFor(t) : (a && thumbnailFor(t, a)) || (whiteModel(t) ? thumbnailFor(t, 'BLC') : '');
}
