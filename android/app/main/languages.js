/* Languages of the app. */

/* ── rendering ── */
/* The real sky gives the app its colours. */
export function languageName(l) {
  var x = LANGS.filter(function (v) {
    return v[0] === l;
  })[0];
  return x ? x[1] : 'English';
}

export var LANGS = [
  ['fr', 'Français'],
  ['en', 'English'],
  ['es', 'Español'],
  ['de', 'Deutsch'],
  ['it', 'Italiano'],
  ['pt', 'Português'],
  ['nl', 'Nederlands'],
];
