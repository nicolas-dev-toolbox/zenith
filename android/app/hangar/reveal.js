/* A new card turns over. */
import { CLOSE_ICON, byId, escapeHtml } from './base.js';
import { souvenir } from './card-back.js';
import { EVOLUTIONS, cardLook, edition, rarityBadge } from './cards.js';
import { LEVEL_EFFECTS, drawRays, finish, glows, reducedMotion, sparkles, vibrate } from './effects.js';
import { enter } from './enter.js';
import { discoveryName, firstPlace, whyRare } from './facts.js';
import { goBack } from './navigation.js';
import { openPack } from './pack.js';
import { photoOf } from './photos.js';
import { modelFor, visualOf } from './pictures.js';
import { SHARE_ICON } from './showcase.js';
import { state } from './state.js';
import { stats } from './statistics.js';

/* The name always fits on one line: reduce the size rather than cut; as a last resort, the model without its manufacturer. */
function nameFits(b, sec) {
  if (!b) return;
  b.style.whiteSpace = 'nowrap';
  var pc = getComputedStyle(b.parentNode),
    la = b.parentNode.clientWidth - parseFloat(pc.paddingLeft) - parseFloat(pc.paddingRight);
  for (var t = 7.8; t > (sec === undefined ? 3.4 : 4.6); t -= 0.2) {
    b.style.fontSize = t + 'cqw';
    if (b.scrollWidth <= la) return;
  }
  if (sec && b.textContent !== sec) {
    b.textContent = sec;
    return nameFits(b);
  }
  b.style.overflow = 'hidden';
  b.style.textOverflow = 'ellipsis';
}

/* Hints before a big card: from the vaguest to the most precise. */
function clues(x) {
  if (x.k === 's') return ['It comes from space'];
  var g = GLO[x.id] || { f: '' },
    u = (RARE.t[x.id] || {}).u;
  return [
    {
      L: 'An airliner',
      A: 'A business jet',
      G: 'A light aircraft',
      M: 'A military aircraft',
      H: 'A helicopter',
    }[u] || 'An aircraft',
    kindOf(x.id).replace(/^Helicopter, /, ''),
    g.f,
  ].filter(Boolean);
}

export function revealCards(pack) {
  var view = { pack: pack };

  state.drawToken++;
  window.Plane && window.Plane.stop();
  view.page = byId('hg');
  preparePack(view);
  if (!view.pack.solo && !view.pack.pq && view.pack.L.length > 2) return openPack(view.pack);
  view.card = view.pack.L[view.pack.i];
  view.count = view.pack.L.length;
  view.effect = LEVEL_EFFECTS[view.card ? view.card.z : 1];
  view.solo = view.pack.solo;
  if (!view.card && !addLateCards(view)) return finish(view.pack);
  view.token = state.drawToken;

  chooseLook(view);
  view.page.className = 'page rv z' + view.card.z + (view.solo ? ' alone' : '') + (view.leg ? ' leg' : '');
  view.page.innerHTML = cardPageHtml(view);
  drawRays(view.page, view.card.z);
  if (byId('rsh'))
    byId('rsh').onclick = function () {
      Friends.reveal(view.card.k, view.card.id);
    };
  fitName(view);
  view.cardBox = byId('rc');
  view.turned = 0;
  view.gone = false;
  view.halo = document.createElement('i');
  placeHalo(view);

  if (!view.solo) {
    swipeCards(view);
  }

  createLiveCard(view);

  view.cardBox.onclick = turnCard.bind(null, view);
  view.cardBox.onkeydown = function (e) {
    if (e.key === 'Enter' || e.key === ' ') turnCard(view);
  };
  /* The card follows the finger or the tilt of the phone, and its texture slides the opposite way. */
  view.ho = view.page.querySelector('.ho');
  view.finger = false;
  view.BASE = 180;
  view.nwr = Game.med(view.card.k, view.card.id).m ? view.cardBox.querySelector('.rt .nw') : null;

  followFinger(view);

  watchTilt(view);
  /* On the back: the memory of the pass. Version: goes through those earned. Enter: step into the scenery. */
  if (view.solo) {
    soloButtons(view);
  }
  byId('rn').onclick = function () {
    flyAway(view, -1);
  };
  if (byId('rs'))
    byId('rs').onclick = function () {
      if (view.solo) return goBack();
      Game.empty(view.pack.all);
      view.pack.jump = 1;
      view.pack.i = view.count;
      revealCards(view.pack);
    };
  if (view.solo) showFace(view, true);
  /* In a pack only the first one is turned: the next ones arrive face up, with the effect of their level. */
  else if (view.pack.i > 0) {
    view.page.classList.add('dj');
    Game.empty([view.card]);
    showFace(view);
  }
  view.page.scrollTop = 0;
}

function createLiveCard(view) {
  view.slide = false;
  view.liveCard = LiveView.create({
    box: function () {
      return view.cardBox.querySelector('.rt .nw');
    },
    isAlive: function () {
      return view.token === state.drawToken && view.cardBox.isConnected && !view.gone;
    },
    isReady: function () {
      return !(
        byId('imm') ||
        view.finger ||
        (!view.solo && view.live) ||
        document.hidden ||
        view.cardBox.classList.contains('dosv')
      );
    },
    onLive: function (live) {
      view.cardBox.classList.toggle('d3', live);
    },
  });
  view.cardBox.renderInto = view.liveCard.lost;
}

/* Gyroscope: same effects as with a finger. The difference from the starting position is read on the sensor matrix, so it is right however the phone is held; the rest position drifts slowly. Nothing is redrawn when the phone does not move. */
function watchTilt(view) {
  view.rect = null;
  view.offsetX = 0;
  view.offsetY = 0;
  view.lastX = 0;
  view.lastY = 0;
  view.rest = 0;
  view.ready = 1e15;

  if (!reducedMotion() && N.rot && N.sensors) {
    state.gyroOn = view.token;
    try {
      N.sensors(true);
    } catch (e) {}
    requestAnimationFrame(followGyroscope.bind(null, view));
  }
}

function preparePack(view) {
  if (!view.pack.L) {
    var A = (view.pack.only || Game.file()).map(Game.card).sort(function (a, b) {
      return a.z - b.z;
    });
    view.pack.all = A;
    view.pack.L = A.slice(-12);
    view.pack.i = 0;
    view.pack.x = A.reduce(function (s, x) {
      return s + Game.pts(x);
    }, 0);
  }
}

/* Pack (3 cards or more) or struggling phone: light version, without permanent effects or 3D for common cards. */
function chooseLook(view) {
  view.lot = !view.solo && view.count > 2;
  view.leg = true;

  var vo =
    view.card.ed &&
    Game.vers(view.card.k, view.card.id).find(function (v) {
      return v.c === view.card.ed;
    });

  view.versionName = vo ? vo.n : '';
  view.versionText = vo ? vo.d.charAt(0).toUpperCase() + vo.d.slice(1) : '';
  view.model = modelFor(view.card);
  view.versions = view.solo ? Game.vers(view.card.k, view.card.id) : [];

  view.plg =
    view.solo && view.model && window.Plane && (view.card.z > 4 || Game.med(view.card.k, view.card.id).m === 3);
}

function cardPageHtml(view) {
  return (
    '<div class="hd">' +
    (view.solo
      ? '<button class="mtr" id="rsh">' + SHARE_ICON + '<span>Show off</span></button>'
      : '<p>' + (view.pack.i + 1) + ' of ¦out of' + view.count + '</p>') +
    (view.solo
      ? '<button class="ic" id="rs" aria-label="Close">' + CLOSE_ICON + '</button>'
      : view.count > 1
        ? '<button id="rs">Skip all</button>'
        : '') +
    '</div><div class="rm"><canvas class="ry"></canvas><canvas id="rp"></canvas><p id="rw" class="big' +
    (view.card.ed || view.card.ev ? ' lgw' : '') +
    '">' +
    (view.solo
      ? ''
      : view.card.ed
        ? view.versionName
        : view.card.ev
          ? ['', 'Bronze', 'Silver', 'Gold'][view.card.ev] + ' !'
          : view.card.z > 1
            ? Game.NIV[view.card.z].n + (view.card.z > 2 ? ' !' : '')
            : '') +
    '</p><div id="rc" class="' +
    cardLook(view.card.k, view.card.id, view.card.ed) +
    '" role="button" tabindex="0" aria-label="Flip the card"><span class="rf rk"><em>Zénith</em><b>Tap to reveal</b></span><span class="rf rt"><span class="nw">' +
    visualOf(view.card) +
    '</span><i class="ct">' +
    Game.ratingOf(view.card.k, view.card.id) +
    '<small>rarity</small></i>' +
    rarityBadge(view.card.z) +
    '<span class="rn' +
    (discoveryName(view.card).length > 32 ? ' lg xl' : discoveryName(view.card).length > 19 ? ' lg' : '') +
    '"><b>' +
    escapeHtml(discoveryName(view.card)) +
    '</b><small>' +
    escapeHtml(
      view.card.ed
        ? view.versionText
        : view.card.ev
          ? 'Seen ' + Col.get(view.card.k, view.card.id).n + ' times: ' + EVOLUTIONS[view.card.ev]
          : whyRare(view.card),
    ) +
    '</small>' +
    stats(view.card) +
    '<em>' +
    (view.solo
      ? escapeHtml(firstPlace(view.card.k, view.card.id).split(', ').slice(0, 2).join(', '))
      : Game.pts(view.card) + ' points') +
    '</em></span>' +
    (view.card.k === 's' ? '' : edition(view.card.k, view.card.id, view.card.ed)) +
    (Game.med(view.card.k, view.card.id).m > 1 ? '<span class="iri"></span>' : '') +
    (view.solo ? '<span class="ho z' + view.card.z + 'p"></span>' : '') +
    (view.card.z > 2 ? '<span class="orn"></span>' : '') +
    (view.card.z > 3 && !view.leg ? '<span class="fil"><i></i></span>' : '') +
    '</span></div>' +
    glows(view.card.z, view.leg) +
    '</div>' +
    (view.solo
      ? '<div class="acr"><button id="vdo">Back¦other side</button>' +
        (view.versions.length > 1 ? '<button id="vve"></button>' : '') +
        (view.model && window.Plane ? '<button id="v3d">' + (view.plg ? 'Enter¦go in' : 'In 3D') + '</button>' : '') +
        '</div>'
      : '') +
    '<button class="btn main" id="rn"' +
    (view.solo ? '' : ' disabled') +
    '>' +
    (view.solo ? 'Close' : view.pack.i + 1 < view.count ? 'Next' : 'Finish') +
    '</button>'
  );
}

function fitName(view) {
  nameFits(view.page.querySelector('.rn>b'), view.card.k === 't' ? (GLO[view.card.id] || {}).n || '' : '');
  document.fonts
    .load('800 20px Anybody')
    .then(function () {
      var nb = view.page.querySelector('.rn>b');
      if (view.token !== state.drawToken || !nb) return;
      nb.textContent = discoveryName(view.card);
      nb.style.overflow = nb.style.textOverflow = '';
      nameFits(view.page.querySelector('.rn>b'), view.card.k === 't' ? (GLO[view.card.id] || {}).n || '' : '');
    })
    .catch(function () {});
}

function placeHalo(view) {
  view.halo.className = 'aur';
  view.halo.style.cssText =
    'left:' +
    (view.cardBox.offsetLeft - view.cardBox.offsetWidth * 0.3) +
    'px;top:' +
    (view.cardBox.offsetTop - view.cardBox.offsetHeight * 0.19149) +
    'px;width:' +
    view.cardBox.offsetWidth * 1.6 +
    'px;height:' +
    view.cardBox.offsetHeight * 1.38298 +
    'px';
  view.cardBox.parentNode.insertBefore(view.halo, view.cardBox);
}

function nextCard(view) {
  if (view.solo) return goBack();
  view.pack.i++;
  revealCards(view.pack);
}

/* The card flies off to the side it is pushed to and uncovers the next one, laid on the pile. */
function flyAway(view, s) {
  if (view.gone) return;
  view.halo.classList.add('off');
  if (view.solo || reducedMotion()) return nextCard(view);
  view.gone = true;
  view.cardBox.style.transition = 'translate .24s ease-in,rotate .24s ease-in';
  view.cardBox.style.translate = s * 115 + 'vw 0';
  view.cardBox.style.rotate = s * 16 + 'deg';
  setTimeout(function () {
    if (view.token === state.drawToken) nextCard(view);
  }, 200);
}

function swipeCards(view) {
  for (var pl = Math.min(3, view.count - view.pack.i - 1); pl > 0; pl--) {
    var q = document.createElement('i');
    q.className = 'tas p' + pl;
    q.setAttribute('aria-hidden', 'true');
    q.style.cssText =
      'left:' +
      view.cardBox.offsetLeft +
      'px;top:' +
      view.cardBox.offsetTop +
      'px;width:' +
      view.cardBox.offsetWidth +
      'px;height:' +
      view.cardBox.offsetHeight +
      'px';
    view.cardBox.parentNode.insertBefore(q, view.cardBox);
  }
  /* Swiping left or right moves on to the next, even starting from the 3D model (which turns by itself). */
  view.cardBox.addEventListener('dragstart', function (e) {
    e.preventDefault();
  });
  view.cardBox.style.touchAction = 'none';
  view.live = null;
  view.cardBox.addEventListener(
    'pointerdown',
    function (e) {
      if (view.turned !== 2 || view.gone || view.live) return;
      e.stopPropagation();
      view.slide = false;
      view.live = { i: e.pointerId, x: e.clientX, t: performance.now(), d: 0, on: false };
    },
    true,
  );
  view.cardBox.addEventListener(
    'pointermove',
    function (e) {
      if (!view.live || e.pointerId !== view.live.i) return;
      view.live.d = e.clientX - view.live.x;
      if (!view.live.on) {
        if (Math.abs(view.live.d) < 9) return;
        view.live.on = view.slide = true;
        try {
          view.cardBox.setPointerCapture(view.live.i);
        } catch (x) {}
        view.cardBox.style.transition = 'none';
        view.cardBox.style.transform = '';
      }
      e.stopPropagation();
      view.cardBox.style.translate = view.halo.style.translate = view.live.d + 'px 0';
      view.cardBox.style.rotate = view.halo.style.rotate = view.live.d * 0.04 + 'deg';
    },
    true,
  );
  var release = function (e) {
    if (!view.live || e.pointerId !== view.live.i) return;
    var h0 = view.live,
      v = h0.d / Math.max(1, performance.now() - h0.t);
    view.live = null;
    view.rest = performance.now() + 340;
    if (!h0.on) return;
    e.stopPropagation();
    if (
      e.type === 'pointerup' &&
      (Math.abs(h0.d) > view.cardBox.offsetWidth * 0.26 || (Math.abs(v) > 0.45 && Math.abs(h0.d) > 24))
    )
      return flyAway(view, h0.d < 0 ? -1 : 1);
    view.cardBox.style.transition = 'translate .3s var(--e),rotate .3s var(--e)';
    view.cardBox.style.translate = view.halo.style.translate = '';
    view.cardBox.style.rotate = view.halo.style.rotate = '';
    setTimeout(function () {
      if (!view.gone && !view.live) view.cardBox.style.transition = '';
    }, 320);
  };
  view.cardBox.addEventListener('pointerup', release, true);
  view.cardBox.addEventListener('pointercancel', release, true);
}

function showFace(view, fast) {
  if (view.token !== state.drawToken) return;
  view.turned = 2;
  setTimeout(
    function () {
      view.ready = 0;
    },
    fast ? 350 : 950,
  );
  view.page.classList.remove('chg');
  view.page.classList.add('opening');
  byId('rn').disabled = false;
  view.cardBox.setAttribute('aria-label', discoveryName(view.card) + ', ' + Game.NIV[view.card.z].n);
  if (!fast) {
    vibrate(view.effect.v);
    sparkles(byId('rp'), view.effect.p, view.card.z);
  }
  /* Never a card without a picture: 3D, otherwise the photo of the aircraft that passed, otherwise a photo of the same airline, otherwise of the same model; always with its credit. */
  if (view.card.k !== 's' && !modelFor(view.card))
    photoOf(view.card)
      .then(function (photo) {
        if (view.token !== state.drawToken) return;
        var frame = view.cardBox.querySelector('.rt .nw'),
          image = new Image(),
          w = document.createElement('span'),
          fl = new Image();
        w.className = 'ph1';
        fl.className = 'fl';
        fl.alt = '';
        fl.referrerPolicy = 'no-referrer';
        w.appendChild(fl);
        w.appendChild(image);
        image.alt = '';
        image.referrerPolicy = 'no-referrer';
        image.onload = function () {
          if (view.token !== state.drawToken) return;
          fl.src = image.src;
          frame.innerHTML = '';
          frame.appendChild(w);
          var k = document.createElement('i');
          k.className = 'kr';
          k.textContent = 'Photo: ' + photo.cr.replace(/^©\s*/, '').replace(/^(S|s)ame model, Wikipedia$/, 'Wikipedia');
          var vk = view.page.querySelector('.rm>.kr');
          if (vk) vk.remove();
          view.page.querySelector('.rm').appendChild(k);
        };
        image.onerror = function () {
          if (photo.alt && image.src !== photo.alt) image.src = photo.alt;
        };
        image.src = photo.src;
      })
      .catch(function () {});

  /* the first card of a pack waits for the end of the reveal */
  if (modelFor(view.card))
    view.liveCard.show(
      'card',
      cardModel.bind(null, view),
      reducedMotion() ? false : fast || view.pack.i > 0 ? LiveView.CALM_MS : 1000,
    );
}

function cardModel(view) {
  var m = modelFor(view.card);
  return (
    m && {
      def: m.d,
      file: m.f,
      light: m.sp ? { el: 40, az: 50, cloud: 0, rain: false } : { el: 38, az: 50, cloud: 0.1, rain: false },
      options: { space: !!m.sp },
    }
  );
}

function turnCard(view) {
  if (
    view.turned === 2 &&
    !view.gone &&
    !view.slide &&
    !view.cardBox.classList.contains('dosv') &&
    view.liveCard.startNow()
  )
    return;
  if (view.turned) return;
  view.turned = 1;
  Game.empty([view.card].concat(view.solo ? [] : view.pack.all.slice(0, -view.pack.L.length)));
  var wait = reducedMotion() ? 0 : view.lot ? Math.min(view.effect.ms, 900) : view.effect.ms;
  if (!wait) return showFace(view);
  view.page.classList.add('chg');
  view.page.style.setProperty('--ms', wait + 'ms');
  vibrate(view.effect.c);
  if (view.card.z > 3) {
    var I = clues(view.card).slice(0, view.card.z - 1);
    I.forEach(function (s, i) {
      setTimeout(
        function () {
          if (view.token !== state.drawToken || view.turned !== 1) return;
          var b = view.cardBox.querySelector('.rk b');
          b.textContent = s;
          b.className = 'in';
          void b.offsetWidth;
          b.className = 'in go';
        },
        (wait * i) / I.length,
      );
    });
  }
  setTimeout(showFace.bind(null, view), wait);
}

function tiltCard(view, px, py) {
  view.cardBox.style.transform =
    'rotateX(' + (-py * 16).toFixed(2) + 'deg) rotateY(' + (view.BASE + px * 22).toFixed(2) + 'deg)';
  if (view.ho) {
    view.ho.style.setProperty('--hx', (-px * 46).toFixed(1) + 'px');
    view.ho.style.setProperty('--hy', (-py * 38).toFixed(1) + 'px');
    view.ho.style.setProperty('--hs', (px * 56).toFixed(1) + '%');
  }
  /* Evolved card: the aircraft floats in front of the background. */ if (view.nwr)
    view.nwr.style.transform = 'translate3d(' + (px * 26).toFixed(1) + 'px,' + (py * 20).toFixed(1) + 'px,0)';
  view.page.classList.add('gy');
}

function followGyroscope(view) {
  if (view.token !== state.drawToken || !view.cardBox.isConnected) {
    if (state.gyroOn === view.token)
      try {
        N.sensors(document.body.classList.contains('aim'));
      } catch (e) {}
    return;
  }
  requestAnimationFrame(followGyroscope.bind(null, view));
  var now = performance.now();
  if (
    view.turned !== 2 ||
    view.finger ||
    view.gone ||
    byId('imm') ||
    now < view.ready ||
    now < view.rest ||
    (!view.solo && view.live)
  )
    return;
  var r = N.rot();
  if (!r) return;
  r = r.split(',').map(Number);
  if (!view.rect) {
    view.rect = r;
    view.offsetX = view.offsetY = 0;
    return;
  }
  var ry = (view.rect[0] * r[2] + view.rect[3] * r[5] + view.rect[6] * r[8]) * 57.3,
    rx = -(view.rect[1] * r[2] + view.rect[4] * r[5] + view.rect[7] * r[8]) * 57.3;
  if (Math.abs(ry) > 50 || Math.abs(rx) > 50) {
    view.rect = null;
    return;
  }
  view.offsetX += (ry - view.offsetX) * 0.006;
  view.offsetY += (rx - view.offsetY) * 0.006;
  var k = function (v) {
      return Math.max(-0.5, Math.min(0.5, v / 36));
    },
    nx = view.lastX + (k(ry - view.offsetX) - view.lastX) * 0.2,
    ny = view.lastY + (k(rx - view.offsetY) - view.lastY) * 0.2;
  if (Math.abs(nx - view.lastX) + Math.abs(ny - view.lastY) < 0.0012) return;
  view.lastX = nx;
  view.lastY = ny;
  view.cardBox.style.transition = 'none';
  tiltCard(view, view.lastX, view.lastY);
}

function followFinger(view) {
  view.cardBox.onpointermove = function (e) {
    if (view.turned !== 2 || view.gone || (view.cardBox.classList.contains('d3') && e.target.closest('canvas'))) return;
    if (!view.solo && view.live) return;
    view.finger = true;
    var b = view.cardBox.getBoundingClientRect();
    tiltCard(view, (e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5);
  };
  view.cardBox.onpointerup =
    view.cardBox.onpointercancel =
    view.cardBox.onpointerleave =
      function () {
        view.finger = false;
        view.lastX = view.lastY = 0;
        view.rest = performance.now() + 300;
        view.cardBox.style.transition = '';
        view.cardBox.style.transform = '';
        if (view.nwr) view.nwr.style.transform = '';
        view.page.classList.remove('gy');
      };
}

function soloButtons(view) {
  var showsBack = false,
    chosenVersion = Game.cur(view.card.k, view.card.id).c,
    rk = view.cardBox.querySelector('.rk');
  byId('vdo').onclick = function () {
    if (view.turned !== 2) return;
    showsBack = !showsBack;
    if (showsBack && !rk.classList.contains('sv')) {
      rk.classList.add('sv');
      rk.innerHTML = souvenir(view.card);
    }
    view.lastX = view.lastY = 0;
    view.rest = performance.now() + 620;
    view.cardBox.style.transition = '';
    view.cardBox.style.transform = '';
    view.page.classList.remove('gy');
    view.BASE = showsBack ? 360 : 180;
    view.cardBox.classList.toggle('dosv', showsBack);
    byId('vdo').textContent = showsBack ? 'Front' : 'Back¦other side';
  };
  if (byId('vve')) {
    var describeOnce = function () {
      byId('vve').textContent = (
        view.versions.find(function (v) {
          return v.c === chosenVersion;
        }) || view.versions[0]
      ).n;
    };
    describeOnce();
    byId('vve').onclick = function () {
      if (showsBack) byId('vdo').onclick();
      chosenVersion =
        view.versions[
          (view.versions.findIndex(function (v) {
            return v.c === chosenVersion;
          }) +
            1) %
            view.versions.length
        ].c;
      Game.chosen(view.card.k, view.card.id, chosenVersion);
      view.cardBox.className =
        view.cardBox.className.replace(/ ?(cv-\S+|evo\d)/g, '') + cardLook(view.card.k, view.card.id);
      var ie = view.cardBox.querySelector('.rt>.ed');
      if (ie) ie.remove();
      view.cardBox
        .querySelector('.rt')
        .insertAdjacentHTML('beforeend', view.card.k === 's' ? '' : edition(view.card.k, view.card.id));
      describeOnce();
      vibrate('0,10');
    };
  }
  if (byId('v3d'))
    byId('v3d').onclick = function () {
      if (showsBack) byId('vdo').onclick();
      if (view.plg) enter(view.card, modelFor(view.card) || view.model, view.cardBox, byId('v3d'), chosenVersion);
      else view.liveCard.startNow();
    };
}

/* Cards earned during the opening (satellites computed again, aircraft identified afterwards): added to the pack, never left in the Hangar.*/
/* False when the pack is over. */
function addLateCards(view) {
  var late = view.solo
    ? []
    : Game.file()
        .filter(function (q) {
          return !view.pack.all.some(function (y) {
            return Game.keyOf(y) === Game.keyOf(q);
          });
        })
        .map(Game.card)
        .sort(function (a, b) {
          return a.z - b.z;
        });
  if (!late.length) return false;
  view.pack.all = view.pack.all.concat(late);
  view.pack.L = view.pack.L.concat(late);
  view.pack.pq = 1;
  late.forEach(function (q) {
    view.pack.x += Game.pts(q);
  });
  if (view.pack.jump) {
    Game.empty(late);
    return false;
  }
  view.card = view.pack.L[view.pack.i];
  view.count = view.pack.L.length;
  view.effect = LEVEL_EFFECTS[view.card.z];
  return true;
}
