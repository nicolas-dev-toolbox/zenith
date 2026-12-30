/* Back of a card: the memory of the encounter. */
import { escapeHtml } from './base.js';
import { shortDay } from './cards.js';
import { discoveryName, militaryNumber, skyFigures } from './facts.js';
import { SILHOUETTES } from './silhouettes.js';
import { fullTitle } from './world.js';

/* Pack: three or more discoveries open together; its tint hints at the best card. */
/* Back of the card: what is really known of the encounter, nothing invented. */
var weatherText = function (c) {
  return c >= 95
    ? 'stormy'
    : c === 85 || c === 86 || (c >= 71 && c <= 77)
      ? 'snowing'
      : c >= 51
        ? 'rainy'
        : c === 45 || c === 48
          ? 'foggy'
          : c === 3
            ? 'overcast'
            : c === 2
              ? 'some clouds'
              : 'clear sky';
};
export function souvenir(card) {
  var entry = Col.get(card.k, card.id),
    origin = entry.o || {},
    lines = [],
    firstDay = new Date(entry.f),
    V = Col.all('v'),
    count =
      card.k === 't'
        ? Object.keys(V).filter(function (i) {
            return V[i].type === card.id;
          }).length
        : 0,
    airlinesSeen = {},
    trace = '';
  if (card.k === 't') {
    Object.keys(Col.all('p')).forEach(function (q) {
      if (q.slice(4) === card.id) airlinesSeen[fullTitle(q.slice(0, 3))] = 1;
    });
  }
  if (entry.f > 1e12)
    lines.push([
      'First encounter',
      shortDay(entry.f) + ' at ' + firstDay.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }),
    ]);
  if (origin.c || origin.g)
    lines.push(['Aircraft', [origin.c && 'flight ' + origin.c, militaryNumber(origin.g)].filter(Boolean).join(', ')]);
  if (entry.mt) lines.push(['That day', weatherText(entry.mt[0]) + ', ' + entry.mt[1] + '\u00a0°C']);
  if (origin.h > 50) lines.push(['Altitude', ZENITH.fr(Math.round(origin.h / 10) * 10) + ' m']);
  skyFigures(entry.x)
    .slice(0, 5)
    .forEach(function (c) {
      lines.push([c[1].charAt(0).toUpperCase() + c[1].slice(1), c[0]]);
    });
  if (entry.d != null) lines.push(['At its closest', ZENITH.sideText(entry.d)]);
  lines.push(['Passes', ZENITH.fr(entry.n)]);
  if (count > 1 && count < entry.n) lines.push(['Different aircraft', ZENITH.fr(count)]);
  var a = Object.keys(airlinesSeen);
  if (a.length)
    lines.push([
      a.length > 1 ? 'Airlines' : 'Airline',
      a.slice(0, 3).join(', ') + (a.length > 3 ? ' and ' + (a.length - 3) + (a.length > 4 ? ' others' : ' other') : ''),
    ]);
  if (entry.tr) {
    var R = entry.tr.p,
      k = 46 / 32,
      P = R.map(function (p) {
        return (50 + p[0] * k).toFixed(1) + ' ' + (50 - p[1] * k).toFixed(1);
      }),
      z = R[R.length - 1],
      y = R[R.length - 2],
      an = Math.atan2(z[0] - y[0], z[1] - y[1]) * 57.3;
    trace =
      '<svg class="svc" viewBox="0 0 100 100" role="img" aria-label="Track above you"><circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="18"/><path d="M' +
      P.join('L') +
      '"/><circle class="toi" cx="50" cy="50" r="2.6"/><path class="avi" transform="translate(' +
      P[P.length - 1] +
      ') rotate(' +
      an.toFixed(0) +
      ') scale(.13) translate(-50 -50)" d="' +
      SILHOUETTES.J +
      '"/></svg><small>Pass on ' +
      shortDay(entry.tr.t) +
      '</small>';
  } else
    trace = '<small>' + (card.k === 's' ? '' : 'The track will appear here on the next tracked pass.') + '</small>';
  return (
    '<span class="svb"><b>' +
    escapeHtml(discoveryName(card)) +
    '</b>' +
    trace +
    '<span class="svl">' +
    lines
      .map(function (q) {
        return '<span><small>' + q[0] + '</small><b>' + escapeHtml(q[1]) + '</b></span>';
      })
      .join('') +
    '</span></span>'
  );
}
