/* Light, sparks and vibrations of a reveal. */
import { cutBanner } from './away.js';
import { byId, escapeHtml } from './base.js';
import { levelName, singular, trophyRow } from './challenges.js';
import { discoveryName } from './facts.js';
import { showList, title } from './list.js';
import { goBack } from './navigation.js';
import { objectRow, spaceCatalogue, typeRow } from './rows.js';
import { state } from './state.js';

/* Staging per level: ms of waiting, sparks, vibration while waiting (c) then at the reveal (v). */
export var LEVEL_EFFECTS = [
  null,
  { ms: 0, p: 0, v: '0,18', c: '' },
  { ms: 180, p: 14, v: '0,35', c: '' },
  { ms: 600, p: 40, v: '0,50,70,90', c: '0,15,120,15,120,15' },
  { ms: 1900, p: 80, v: '0,60,60,60,60,160', c: '0,15,150,20,120,25,90,30,60,40' },
  { ms: 2900, p: 150, v: '0,80,50,80,50,80,50,320', c: '0,15,200,20,170,25,140,30,110,40,80,50,50,60' },
  { ms: 3900, p: 240, v: '0,120,40,120,40,120,40,600', c: '0,20,240,25,210,30,180,40,150,50,110,60,80,80,50,100' },
];
/* Rays drawn only once, then simply rotated. */
export function drawRays(h, z) {
  var c = h.querySelector('.ry');
  if (!c) return;
  var SIZE = 560,
    ctx = c.getContext('2d'),
    R = SIZE / 2,
    C = z === 6 ? ['#ff5d8f', '#ffd75e', '#46c8ff'] : [getComputedStyle(h).getPropertyValue('--z').trim() || '#fff'];
  c.width = c.height = SIZE;
  ctx.globalAlpha = z === 6 ? 0.5 : 0.45;
  for (var i = 0; i < 18; i++) {
    ctx.fillStyle = C[i % C.length];
    ctx.beginPath();
    ctx.moveTo(R, R);
    ctx.arc(R, R, R, i * 0.34907, i * 0.34907 + 0.1222);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-in';
  var g = ctx.createRadialGradient(R, R, 0, R, R, R);
  g.addColorStop(0.18, '#000');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);
}

export function glows(z, leg) {
  var html = '',
    i,
    n = leg ? 0 : [0, 0, 0, 0, 6, 8, 10][z],
    T = LEVEL_TINTS[z];
  for (i = 0; i < Math.min(leg ? 1 : 3, [0, 0, 0, 1, 2, 3, 3][z]); i++) html += '<i class="ond o' + (i + 1) + '"></i>';
  if (n) {
    html += '<span class="brs" aria-hidden="true">';
    for (i = 0; i < n; i++)
      html +=
        '<i style="--c:' +
        T[i % T.length] +
        ';--dx:' +
        (((i * 37) % 60) - 30) +
        'px;left:' +
        (((i * 61 + 7) % 96) + 2) +
        '%;animation-delay:-' +
        ((i * 53) % 36) / 10 +
        's;animation-duration:' +
        (2.8 + ((i * 29) % 20) / 10) +
        's"></i>';
    html += '</span>';
  }
  return html;
}

export function reducedMotion() {
  return matchMedia('(prefers-reduced-motion:reduce)').matches;
}

export function vibrate(p) {
  if (!p) return;
  try {
    if (N.vibe) N.vibe(p);
    else if (N.buzz) N.buzz();
  } catch (e) {}
}

var LEVEL_TINTS = [
  [],
  ['#c9d2da'],
  ['#7fe0a8', '#1c7446', '#fff'],
  ['#8db8ff', '#1d5bd0', '#fff'],
  ['#d7b3ff', '#7b34cf', '#fff'],
  ['#ffe08a', '#f5b521', '#fff3cf', '#ff9d2e'],
  ['#ff6b9a', '#ffd75e', '#6be4ff', '#a07bff', '#7dffb0', '#fff'],
];
export function sparkles(canvas, count, level) {
  if (!count || reducedMotion()) return;
  var d = Math.min(2, devicePixelRatio || 1),
    width = canvas.clientWidth,
    height = canvas.clientHeight,
    ctx = canvas.getContext('2d'),
    sparks = [],
    start = performance.now(),
    T = LEVEL_TINTS[level],
    token = state.drawToken;
  canvas.width = width * d;
  canvas.height = height * d;
  ctx.scale(d, d);
  for (var i = 0; i < count; i++) {
    var a = Math.random() * 6.283,
      v = (0.25 + Math.random() * 0.75) * (230 + level * 70),
      r = level > 4 && i > count * 0.6 ? 0.38 : 0;
    sparks.push({
      a: a,
      v: v,
      s: 2 + Math.random() * (2 + level * 0.7),
      c: T[i % T.length],
      r: Math.random() * 6,
      w: (Math.random() - 0.5) * 9,
      d: r,
      l: 1.1 + Math.random() * (level > 4 ? 1.5 : 0.7),
    });
  }
  (function nextFrame(now) {
    if (token !== state.drawToken || !canvas.isConnected) return;
    var t = (now - start) / 1e3,
      alive = 0;
    ctx.clearRect(0, 0, width, height);
    sparks.forEach(function (spark) {
      var u = t - spark.d;
      if (u < 0) {
        alive = 1;
        return;
      }
      var k = u / spark.l;
      if (k >= 1) return;
      alive = 1;
      var e = 1 - Math.pow(1 - k, 3),
        X1 = width / 2 + Math.cos(spark.a) * spark.v * e,
        Y = height / 2 + Math.sin(spark.a) * spark.v * e * 0.95 + 90 * u * u;
      ctx.save();
      ctx.globalAlpha = 1 - k * k;
      ctx.translate(X1, Y);
      ctx.rotate(spark.r + spark.w * u);
      ctx.fillStyle = spark.c;
      ctx.fillRect(-spark.s, -spark.s * 0.45, spark.s * 2, spark.s * 0.9);
      ctx.restore();
    });
    if (alive) requestAnimationFrame(nextFrame);
    else ctx.clearRect(0, 0, width, height);
  })(start);
}

export function finish(pack) {
  var view = {};

  var page = byId('hg');

  var p = Game.points();

  var levelBefore = Game.level(p - pack.x);

  var levelAfter = Game.level(p);

  view.cards = pack.all.slice().reverse();
  view.trophies = Game.tropha();
  page.className = 'page';
  page.innerHTML =
    '<canvas id="rp" class="pl"></canvas><div class="hd"><h2><span class="big" id="hh"></span></h2></div>' +
    (levelAfter.n > levelBefore.n
      ? '<p class="su">You reach level ' +
        levelAfter.n +
        (levelAfter.rank !== levelBefore.rank ? ': you are now ' + escapeHtml(levelAfter.rank) : '') +
        '.</p>'
      : '<p class="su">' +
        (function () {
          var d = view.cards.length;
          return (
            d +
            (d > 1 ? ' discoveries' : ' discovery') +
            ' ' +
            (pack.away ? 'while you were away' : 'in your collection')
          );
        })() +
        '</p>') +
    (pack.away ? cutBanner() : '') +
    '<div id="hnv">' +
    levelName() +
    '</div>' +
    (view.trophies.length
      ? '<h3>' + (view.trophies.length > 1 ? 'Trophies won' : 'Trophy won') + '</h3>' + wonTrophiesHtml(view)
      : '') +
    '<div class="gr" style="margin-top:14px">' +
    newCardsHtml(view) +
    '</div><button class="btn main" id="rn" style="margin-top:22px">Continue</button>';
  title('hh', ZENITH.fr(pack.x) + ' points');
  if (byId('habat'))
    byId('habat').onclick = function () {
      N.askBattery();
    };
  if (levelAfter.n > levelBefore.n) {
    vibrate(LEVEL_EFFECTS[4].v);
    sparkles(byId('rp'), 90, 5);
  }
  byId('rn').onclick = goBack;
  byId('hnb').onclick = function () {
    state.pageStack = [];
    state.fromTab = state.tab === 'defi' ? '' : state.tab;
    state.tab = 'defi';
    showList.y = 0;
    showList();
  };
  page.scrollTop = 0;
}

function wonTrophiesHtml(view) {
  return view.trophies
    .map(function (trophy) {
      var challenge =
          trophy.d &&
          Game.CHALLENGES.find(function (z) {
            return z.id === trophy.d;
          }),
        set =
          trophy.s &&
          Game.SETS.find(function (z) {
            return z.id === trophy.s;
          });
      return (
        '<div class="tr0">' +
        trophyRow(challenge ? trophy.l : 6) +
        '<span><b>' +
        escapeHtml(challenge ? challenge.n : set.n) +
        '</b><small>' +
        (challenge
          ? Game.PAL[trophy.l - 1] +
            ', ' +
            ZENITH.fr(challenge.pal[trophy.l - 1]) +
            ' ' +
            singular(challenge.d, challenge.pal[trophy.l - 1]) +
            ', +' +
            Game.reward(challenge, trophy.l - 1) +
            ' points'
          : 'Series complete, +' + set.x + ' points') +
        '</small></span></div>'
      );
    })
    .join('');
}

function newCardsHtml(view) {
  return view.cards
    .filter(function (x, i) {
      return (
        view.cards.findIndex(function (y) {
          return y.k === x.k && y.id === x.id;
        }) === i
      );
    })
    .slice(0, 60)
    .map(function (x) {
      return x.k === 't'
        ? typeRow(x.id)
        : objectRow(
            spaceCatalogue().find(function (z) {
              return z.id === x.id;
            }) || { id: x.id, n: discoveryName(x), k: 'satellite' },
          );
    })
    .join('');
}
