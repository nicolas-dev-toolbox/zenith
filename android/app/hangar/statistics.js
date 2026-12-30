/* Figures of the collection. */
import { escapeHtml } from './base.js';
import { isGeneric, skyFigures } from './facts.js';
import { cardFamily } from './rows.js';

/* Four real values, as on the back of a card; nothing invented when unknown. */
export function stats(item) {
  var lines = [];
  if (item.k === 't') {
    var s = SPEC[item.id],
      m = MODELS[item.id] && MODELS[item.id].real;
    if (s)
      lines = [
        [ZENITH.fr(s[1]), 'km/h'],
        [ZENITH.fr(s[2]), 'km of range'],
        [String(s[3]), 'first flight'],
      ];
    if (m) lines.push([ZENITH.fr(m[1], 1) + ' m', GLO[item.id] && GLO[item.id].c === 'H' ? 'rotor' : 'wingspan']);
    if (FAM[item.id] && FAM[item.id].x)
      lines = [
        ['Weather', 'use'],
        ['None', 'engine'],
      ].slice(FAM[item.id].x > 1 ? 1 : 0);
    else if (!lines.length && GLO[item.id]) {
      var mt = +GLO[item.id].m[0],
        h0 = ((Col.get('t', item.id) || {}).o || {}).h;
      lines = [
        [
          { L: 'Airliner', A: 'Business', G: 'Light', M: 'Military¦one', H: 'Helicopter' }[
            (RARE.t[item.id] || {}).u || 'G'
          ],
          'category',
        ],
      ];
      if (mt) lines.push([String(mt), mt > 1 ? 'engines¦parts' : 'engine']);
      if (h0 > 50) lines.push([ZENITH.fr(Math.round(h0 / 10) * 10) + ' m', 'altitude when seen']);
    }
  } else {
    var pass = (Col.get('s', item.id) || {}).x,
      es = cardFamily((Col.get('s', item.id) || {}).kind, item.id),
      rg = isGeneric(es) && Satcat.info(item.id);
    lines = (pass ? skyFigures(pass) : rg && rg.C.length > 1 ? rg.C : isGeneric(es) ? [] : es.spec).slice(0, 4);
  }
  var ez = item.k !== 's' && Col.get(item.k, item.id);
  if (ez && ez.d != null) lines = lines.slice(0, 3).concat([[ZENITH.metresText(ez.d), 'from you']]);
  return (
    '<span class="ss">' +
    lines
      .slice(0, 4)
      .map(function (c) {
        return '<span><b>' + escapeHtml(c[0]) + '</b><i>' + escapeHtml(c[1]) + '</i></span>';
      })
      .join('') +
    '</span>'
  );
}
