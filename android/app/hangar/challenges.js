/* Levels, series, trophies and challenges. */
import { escapeHtml } from './base.js';
import { cardLook, cardRow, lastPass, rarityBadge, shortDay } from './cards.js';
import { SPACE_OBJECTS, shownName } from './catalog.js';
import { dayTile } from './day.js';
import { recapDue, recapTile } from './recap.js';
import { discoveryName } from './facts.js';
import { visualOf } from './pictures.js';
import { silhouette, thumbnailFor } from './silhouettes.js';
import { squadronHtml, todayHtml } from './squadron.js';
import { fleetsTile, placesTile } from './travel.js';
import { comingUp } from './coming-up.js';
import { liveryThumbnail } from './world.js';

/* Challenges: weekly wanted notices, series to complete, milestones. */
export function gauge(v, m) {
  return '<span class="jg"><i style="width:' + Math.min(100, Math.round((v / m) * 100)) + '%"></i></span>';
}

export function smallCard(item) {
  return (
    '<button class="hr kc z' +
    item.z +
    cardLook(item.k, item.id) +
    '" data-ca="' +
    item.k +
    '|' +
    escapeHtml(item.id) +
    '"><span class="nw">' +
    visualOf(item) +
    rarityBadge(item.z) +
    '</span><span class="tx' +
    (discoveryName(item).length > 27 ? ' xl' : discoveryName(item).length > 19 ? ' lg' : '') +
    '"><b>' +
    escapeHtml(discoveryName(item)) +
    '</b></span></button>'
  );
}

/* Monthly series. */
function seriesHeader() {
  var series = Game.series(),
    game = Col.game();
  if (!series) return '';
  var found = series.L.filter(function (t) {
      return series.f[t];
    }).length,
    d = new Date(),
    j = Math.ceil((new Date(d.getFullYear(), d.getMonth() + 1, 1) - d) / 864e5),
    m = Game.monthNumber(series.m);
  return (
    '<h3>Series: ¦by name' +
    (/^[ao]/.test(m) ? '¦of, before a vowel' : '¦of') +
    m +
    '<small>ends in ' +
    j +
    (j > 1 ? ' days' : ' day') +
    '</small></h3><p class="su">See these aircraft ' +
    (new Date(series.t).getDate() > 1 ? 'from ' + shortDay(series.t) : 'this month') +
    ': their card earns this month’s frame, forever.</p>' +
    gauge(found, series.L.length) +
    '<p class="su">' +
    found +
    ' of ¦out of' +
    series.L.length +
    (series.ok ? ', series complete' : ', +' + Game.PSM + ' points if you get them all') +
    '</p><div class="gr">' +
    series.L.map(function (type) {
      var ok = !!series.f[type],
        e = Col.has('t', type),
        html = cardRow(
          'type',
          type,
          shownName(type),
          ok ? 'Earned' : 'To see',
          liveryThumbnail(type, lastPass(type)) || thumbnailFor(type),
          !e,
          silhouette(type),
          '',
          0,
          Game.r('t', type),
        );
      return ok
        ? html
            .replace(/ cv-\S+/, '')
            .replace(
              'class="hr kc',
              'class="hr kc ' + Card.cls(Game.r('t', type), series.m, Game.med('t', type).m === 3),
            )
        : html.replace('class="hr kc', 'class="hr kc att');
    }).join('') +
    '</div>' +
    ((game.sh || []).length
      ? '<p class="su">' +
        game.sh
          .slice(-3)
          .reverse()
          .map(function (p) {
            return 'Series: ¦by month' + Game.monthNumber(p.m) + ': ' + p.n + ' of ¦out of' + p.t;
          })
          .join('. ') +
        '.</p>'
      : '')
  );
}

/* Two halves: what can be done today, and what is built over months. */
let span = 'now';
function spanBar() {
  return (
    '<div class="opt spn">' +
    [
      ['now', 'Right now'],
      ['long', 'Over time'],
    ]
      .map(([id, name]) => `<button data-span="${id}" class="${span === id ? 'on' : ''}">${name}</button>`)
      .join('') +
    '</div>'
  );
}

export function showSpan(id) {
  span = id;
  document.querySelectorAll('#hg [data-part]').forEach((part) => (part.hidden = part.dataset.part !== id));
  document.querySelectorAll('#hg [data-span]').forEach((b) => (b.className = b.dataset.span === id ? 'on' : ''));
}

export function challenges() {
  var view = {};

  view.notices = Game.notices();

  var daysLeft = Math.max(1, Math.ceil((view.notices.s + 6048e5 - Date.now()) / 864e5));

  var G = Col.game();
  var best = [];
  ['t', 's'].forEach(function (k) {
    var L = Col.all(k);
    Object.keys(L).forEach(function (i) {
      var z = Game.r(k, i);
      if (z > 2) best.push({ k: k, id: i, z: z, l: L[i].f });
    });
  });
  best.sort(function (a, b) {
    return b.z - a.z || b.l - a.l;
  });
  var nv = Game.level(Game.points()),
    pr = Game.RANKS.find(function (r) {
      return r[0] > nv.n;
    });
  return (
    (pr ? '<p class="su">Next rank: ' + pr[1] + ', at level ' + pr[0] + '</p>' : '') +
    spanBar() +
    '<div data-part="now"' +
    (span === 'now' ? '' : ' hidden') +
    '>' +
    (recapDue() ? '<div class="tiles">' + recapTile() + '</div>' : '') +
    squadronHtml() +
    '<h3>Today’s missions<small>+' +
    Game.VAULT +
    ' points if all are done</small></h3>' +
    missionsHtml(view) +
    '<div class="tiles">' +
    dayTile() +
    todayHtml() +
    '</div>' +
    '<div class="gr"><h3>Wanted<small>ends in ' +
    daysLeft +
    (daysLeft > 1 ? ' days' : ' day') +
    '</small></h3>' +
    wantedHtml(view) +
    '</div>' +
    comingUp() +
    '</div><div data-part="long"' +
    (span === 'long' ? '' : ' hidden') +
    '><h3>Your collections</h3><div class="tiles">' +
    fleetsTile() +
    placesTile() +
    recapTile() +
    '</div>' +
    (best.length
      ? '<h3>Your best catches<small>' +
        best.length +
        '</small></h3><div class="vt">' +
        best
          .slice(0, 12)
          .map(function (x) {
            return smallCard(x);
          })
          .join('') +
        '</div>'
      : '') +
    seriesHeader() +
    '<h3>Series to complete</h3>' +
    setsHtml(view) +
    '<h3>Trophies</h3>' +
    trophiesHtml(view) +
    '</div>'
  );
}

function missionsHtml(view) {
  return Game.missions()
    .map(function (mission) {
      return (
        '<div class="df tf' +
        (mission.ok ? ' ok' : '') +
        '"><i class="ck' +
        (mission.ok ? ' on' : '') +
        '"><svg viewBox="0 0 24 24"><path d="M5 12.5l5 5L19 7"/></svg></i><div><div class="dt"><b>' +
        escapeHtml(mission.n) +
        '</b><span>' +
        mission.v +
        ' of ¦out of' +
        mission.m +
        '</span></div>' +
        gauge(mission.v, mission.m) +
        '<small>' +
        (mission.ok ? 'Done, +' : '+') +
        Game.MPT +
        ' points</small></div></div>'
      );
    })
    .join('');
}

function wantedHtml(view) {
  return view.notices.L.map(function (c) {
    var i = c[1],
      ok = !!c[2];
    return cardRow(
      'type',
      i,
      shownName(i),
      ok ? 'Found, +' + Game.bonus(c) + ' points' : 'Bounty: ' + Game.bonus(c) + ' points',
      thumbnailFor(i),
      !ok,
      silhouette(i),
      '',
      1,
      Game.r('t', i),
    );
  }).join('');
}

function setsHtml(view) {
  return Game.SETS.map(function (s) {
    return {
      s: s,
      h: s.L.filter(function (i) {
        return Col.has(s.k, i);
      }).length,
    };
  })
    .sort(function (a, b) {
      return ((b.h / b.s.L.length) % 1) - ((a.h / a.s.L.length) % 1);
    })
    .map(function (group) {
      var set = group.s,
        total = set.L.length;
      return (
        '<div class="df' +
        (group.h === total ? ' ok' : '') +
        '"><div class="dt"><b>' +
        escapeHtml(set.n) +
        '</b><span>' +
        group.h +
        ' of ¦out of' +
        total +
        '</span></div>' +
        gauge(group.h, total) +
        '<div class="wr mi">' +
        set.L.map(function (i) {
          return (
            '<button data-go="type" data-v="' +
            i +
            '" class="' +
            (Col.has(set.k, i) ? 'on' : '') +
            '">' +
            escapeHtml(shorten(i)) +
            '</button>'
          );
        }).join('') +
        '</div><small>' +
        (group.h === total ? 'Series complete, +' + set.x + ' points' : set.x + ' points once complete') +
        '</small></div>'
      );
    })
    .join('');
}

function trophiesHtml(view) {
  return Game.CHALLENGES.map(function (challenge) {
    var value = Game.val(challenge),
      stepsDone = Game.isDone(challenge),
      steps = challenge.pal.length,
      goal = challenge.pal[Math.min(stepsDone, steps - 1)];
    return (
      '<div class="df tf' +
      (stepsDone === steps ? ' ok' : '') +
      '">' +
      trophyRow(stepsDone) +
      '<div><div class="dt"><b>' +
      escapeHtml(challenge.n) +
      '</b><span>' +
      (stepsDone ? Game.PAL[stepsDone - 1] : 'To earn') +
      '</span></div>' +
      gauge(value, goal) +
      '<small>' +
      ZENITH.fr(value) +
      ' of ¦out of' +
      ZENITH.fr(goal) +
      ' ' +
      escapeHtml(singular(challenge.d, goal)) +
      (stepsDone === steps
        ? ', complete'
        : ', ' + Game.PAL[stepsDone].toLowerCase() + ': +' + Game.reward(challenge, stepsDone) + ' points') +
      '</small></div></div>'
    );
  }).join('');
}

function shorten(t) {
  return (GLO[t] ? GLO[t].n : shownName(t))
    .replace(/^(Citation|Falcon|Global|King Air) /, '$1 ')
    .replace(/ (Fighting Falcon|Super Hercules|Hercules|Skyhawk|Skylane|Cherokee)$/, '');
}

/* Singular for a milestone of 1. */
export function singular(d, n) {
  return LG !== 'fr' || n > 1
    ? d
    : d.replace('spatiaux', 'spatial').replace(/([a-zéè]{3,})s(?![a-zéè])/g, function (m, b) {
        return /^(pays|affaires)$/.test(m) ? m : b;
      });
}

export function trophyRow(l) {
  return (
    '<i class="tro p' +
    l +
    '"><svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 4 1 5 3.500 5.500M17 5h3c0 4-1 5-3.500 5.500M12 14v4M8 20h8"/></svg></i>'
  );
}

/* my level */
export function levelName() {
  var n = Game.level(Game.points());
  return (
    '<div id="hnb"><span class="nn">' +
    n.n +
    '</span><span class="nt1"><b>' +
    n.rank +
    '</b>' +
    gauge(n.a, n.b) +
    '<small>' +
    ZENITH.fr(n.p) +
    ' points, level ' +
    (n.n + 1) +
    ' in ' +
    ZENITH.fr(n.b - n.a) +
    ' points</small></span></div>'
  );
}

/* Card of a profile (Friends): c = {k, id, z, n times, a airline, e versions, m medal, nm name, kd kind}. Drawn like mine, without reading my collection. */
export function shortTitle(c) {
  return c.k === 't'
    ? shownName(c.id)
    : (
        SPACE_OBJECTS.find(function (e) {
          return e.id === c.id;
        }) || {}
      ).n ||
        c.nm ||
        'Satellite';
}
