/* Facts shown on a page: figures, rarity, history. */
import { escapeHtml } from './base.js';
import { EVOLUTIONS, cardLook, lastPass, medalBadge, rarityBadge, shortDay } from './cards.js';
import { MEASURED, SPACE_OBJECTS, shownName } from './catalog.js';
import { visualOf } from './pictures.js';
import { thumbnailFor } from './silhouettes.js';
import { airlineOf, fullTitle, seenOnce } from './world.js';

/* Object without a record of its own: its figures come from the registry, never from the sample 3D model. */
export function isGeneric(e) {
  return e.k === 'rocketstage' || e.k === 'satellite' || !!e.g;
}

/* Registry figures, then those of the stage or satellite itself (never those of a sample model). */
export function figures(e, rg) {
  return (rg ? rg.A : []).concat(e.g ? e.spec : []);
}

export function rocketFamily(k) {
  return /^roc/.test(k || '');
}

export function explain(e) {
  return e.g ? e.s + '. 3D model rebuilt from its known characteristics.' : e.s + '.';
}

export function specBlock(a) {
  return (
    '<div class="sp">' +
    a
      .map(function (s) {
        return '<div><b>' + escapeHtml(s[0]) + '</b><small>' + escapeHtml(s[1]) + '</small></div>';
      })
      .join('') +
    '</div>'
  );
}

/* Last pass of a shooting star, a comet or an asteroid, as recorded; then what is known of its kind. */
export function skyFigures(x) {
  if (!x) return [];
  var cells = [[x.el + '°', 'above your horizon']];
  if (x.km)
    cells.push([x.km > 1e7 ? ZENITH.fr(x.km / 1e6) + ' million km' : ZENITH.fr(x.km) + ' km', 'from the Earth']);
  if (x.km < Heavens.MOON) cells.push([ZENITH.fr((100 * x.km) / Heavens.MOON) + '%', 'of the distance to the Moon']);
  if (x.s) cells.push([ZENITH.fr(x.s[0]) + ' to ' + ZENITH.fr(x.s[1]) + ' m', 'estimated size']);
  if (x.v) cells.push([ZENITH.fr(Math.round(x.v * 36) * 100) + ' km/h', 'speed']);
  if (x.h)
    cells.push(
      [ZENITH.fr(x.h[0]) + ' km', 'altitude where it lit up'],
      [ZENITH.fr(x.h[1]) + ' km', 'altitude where it went out'],
      [
        x.m <= -4 ? 'Brighter than Venus' : x.m <= -1 ? 'Very bright' : x.m <= 2 ? 'Easy to see' : 'Rather faint',
        'its brightness',
      ],
    );
  return cells;
}

/* What it is, in a few words, before or after it is unlocked. */
export function aboutHtml(family) {
  return (
    '<p class="nt">' +
    escapeHtml(family.about) +
    '</p>' +
    (family.spec.length ? specBlock(family.spec) : '') +
    '<p class="nt">' +
    escapeHtml(family.source) +
    '</p>'
  );
}

export function skyFacts(entry, family) {
  var x = entry && entry.x;
  return (
    (x
      ? '<p class="nt">' +
        'Last time: ' +
        shortDay(x.t) +
        ' at ' +
        new Date(x.t).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }) +
        '</p>' +
        specBlock(skyFigures(x))
      : '') +
    aboutHtml(family) +
    '<p class="nt">' +
    (MEASURED[family.x]
      ? PHR(
          'Nobody has seen this one up close: it borrows the real shape of asteroid {0}, measured by NASA.',
          MEASURED[family.x],
        )
      : 'Imagined shape: nobody has photographed this one up close.') +
    '</p>'
  );
}

/* Rarity in words: level, points, what is known of the number. */
export function rarityLine(k, id, kind) {
  var z = Game.r(k, id, kind),
    q = k !== 's' && RARE[k][id],
    t = '';
  if (k === 't' && q)
    t =
      z === 6
        ? 'None known to be flying'
        : q.n && q.u !== 'M'
          ? ZENITH.fr(q.n) + (q.n > 1 ? ' aircraft on record¦many' : ' aircraft on record¦one') + ' worldwide'
          : '';
  return '<p class="rl">' + rarityBadge(z) + '<span>' + Game.NIV[z].x + ' points' + (t ? '. ' + t : '') + '</span></p>';
}

export function factSheet(family, id, kind) {
  var medal = Game.med(family, id, kind),
    d = firstPlace(family, id);
  return (
    '<div class="mm">' +
    (d ? '<p class="nt">Unlocked on ' + escapeHtml(d) + '.</p>' : '') +
    '<p class="nt">' +
    (medal.m
      ? medalBadge(medal.m) +
        'Medal: ' +
        (medal.m === 3 ? 'gold¦made of' : medal.m === 2 ? 'silver¦made of' : 'bronze¦made of') +
        '. '
      : '') +
    (medal.d != null ? 'At its closest: ' + ZENITH.sideText(medal.d) + '. ' : '') +
    (medal.next && !/^ast:/.test(id)
      ? PHR(
          medal.next - medal.n > 1 ? '{0} more passes for {1}' : '{0} more pass for {1}',
          medal.next - medal.n,
          ['bronze¦the metal', 'silver¦the metal', 'gold¦the metal'][medal.m],
        ) +
        ': ' +
        EVOLUTIONS[medal.m + 1] +
        '.'
      : '') +
    '</p>' +
    (family === 's'
      ? ''
      : '<div class="eds">' +
        Game.ED.map(function (d) {
          var g = Game.editions(family, id).indexOf(d) >= 0;
          return (
            '<span class="' +
            (g ? 'on' : '') +
            '"><i class="e' +
            d.b +
            '"></i><span><b>Version ' +
            d.n +
            '</b><small>' +
            (g ? 'Earned, ' + d.d : 'To earn: ' + d.d) +
            '</small></span></span>'
          );
        }).join('') +
        '</div>') +
    '<button class="bdc vca z' +
    medal.z +
    '" data-ca="' +
    family +
    '|' +
    escapeHtml(id) +
    '"><span class="hp" aria-hidden="true"><i></i><i class="hf' +
    cardLook(family, id) +
    '"><span class="nw">' +
    visualOf({ k: family, id: id }) +
    '</span></i></span><span><b>Show my card</b><small>' +
    Game.NIV[medal.z].n +
    (medal.m ? ', ' + Game.MED[medal.m].toLowerCase() : '') +
    '</small></span></button></div>'
  );
}

/* The sentence that says why it is common or exceptional: only facts from the database. */
export function whyRare(x) {
  var q = x.k !== 's' && RARE[x.k][x.id];
  if (x.k === 't') {
    if (x.z === 6) return 'No other known to be flying';
    /* The airline written is the one of the picture. */ var la = !(MODELS[x.id] && MODELS[x.id].x) && lastPass(x.id),
      who = la && thumbnailFor(x.id, la) ? fullTitle(la) : airlineOf(seenOnce(x.id));
    if (who) return 'Seen with ' + who;
    if (q && q.n && q.u !== 'M')
      return x.z > 2 && q.n < 1500 ? 'Only ' + ZENITH.fr(q.n) + ' worldwide' : ZENITH.fr(q.n) + ' on record worldwide';
    return kindOf(x.id);
  }
  var x1 = (Col.get('s', x.id) || {}).x;
  return x1 ? PHR('Crossed your sky, {0}° above the horizon', x1.el) : 'Passed almost above your head';
}

/* Where and when it was unlocked. */
/* Military number, not a registration. */
export function militaryNumber(g) {
  return /^\d{1,4}$/.test(g || '') ? 'n°\u00a0' + g : g;
}

export function firstPlace(k, id) {
  var e = Col.get(k, id);
  if (!e || !(e.f > 1e12)) return '';
  var o = e.o || {},
    d = new Date(e.f);
  return (
    shortDay(e.f) +
    ' at ' +
    d.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }) +
    [
      o.c && ', flight ' + o.c,
      o.g && ', ' + militaryNumber(o.g),
      o.h > 50 && ', at ¦altitude' + ZENITH.fr(Math.round(o.h / 10) * 10) + ' m',
    ]
      .filter(Boolean)
      .join('')
  );
}

export function discoveryName(x) {
  return x.k === 't'
    ? shownName(x.id)
    : (
        SPACE_OBJECTS.find(function (e) {
          return e.id === x.id;
        }) || {}
      ).n || Col.get('s', x.id).name;
}
