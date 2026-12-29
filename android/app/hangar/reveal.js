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
  state.drawToken++;
  window.Plane && window.Plane.stop();
  var page = byId('hg');
  if (!pack.L) {
    var A = (pack.only || Game.file()).map(Game.card).sort(function (a, b) {
      return a.z - b.z;
    });
    pack.all = A;
    pack.L = A.slice(-12);
    pack.i = 0;
    pack.x = A.reduce(function (s, x) {
      return s + Game.pts(x);
    }, 0);
  }
  if (!pack.solo && !pack.pq && pack.L.length > 2) return openPack(pack);
  var card = pack.L[pack.i],
    count = pack.L.length,
    effect = LEVEL_EFFECTS[card ? card.z : 1],
    solo = pack.solo;
  if (!card) {
    /* Cards earned during the opening (satellites computed again, aircraft identified afterwards): added to the pack, never left in the Hangar. */
    var late = solo
      ? []
      : Game.file()
          .filter(function (q) {
            return !pack.all.some(function (y) {
              return Game.keyOf(y) === Game.keyOf(q);
            });
          })
          .map(Game.card)
          .sort(function (a, b) {
            return a.z - b.z;
          });
    if (!late.length) return finish(pack);
    pack.all = pack.all.concat(late);
    pack.L = pack.L.concat(late);
    pack.pq = 1;
    late.forEach(function (q) {
      pack.x += Game.pts(q);
    });
    if (pack.jump) {
      Game.empty(late);
      return finish(pack);
    }
    card = pack.L[pack.i];
    count = pack.L.length;
    effect = LEVEL_EFFECTS[card.z];
  }
  var token = state.drawToken;
  /* Pack (3 cards or more) or struggling phone: light version, without permanent effects or 3D for common cards. */
  var lot = !solo && count > 2,
    leg = true,
    vo =
      card.ed &&
      Game.vers(card.k, card.id).find(function (v) {
        return v.c === card.ed;
      }),
    versionName = vo ? vo.n : '',
    versionText = vo ? vo.d.charAt(0).toUpperCase() + vo.d.slice(1) : '',
    model = modelFor(card),
    versions = solo ? Game.vers(card.k, card.id) : [],
    plg = solo && model && window.Plane && (card.z > 4 || Game.med(card.k, card.id).m === 3);
  page.className = 'page rv z' + card.z + (solo ? ' alone' : '') + (leg ? ' leg' : '');
  page.innerHTML =
    '<div class="hd">' +
    (solo
      ? '<button class="mtr" id="rsh">' + SHARE_ICON + '<span>Show off</span></button>'
      : '<p>' + (pack.i + 1) + ' of ¦out of' + count + '</p>') +
    (solo
      ? '<button class="ic" id="rs" aria-label="Close">' + CLOSE_ICON + '</button>'
      : count > 1
        ? '<button id="rs">Skip all</button>'
        : '') +
    '</div><div class="rm"><canvas class="ry"></canvas><canvas id="rp"></canvas><p id="rw" class="big' +
    (card.ed || card.ev ? ' lgw' : '') +
    '">' +
    (solo
      ? ''
      : card.ed
        ? versionName
        : card.ev
          ? ['', 'Bronze', 'Silver', 'Gold'][card.ev] + ' !'
          : card.z > 1
            ? Game.NIV[card.z].n + (card.z > 2 ? ' !' : '')
            : '') +
    '</p><div id="rc" class="' +
    cardLook(card.k, card.id, card.ed) +
    '" role="button" tabindex="0" aria-label="Flip the card"><span class="rf rk"><em>Zénith</em><b>Tap to reveal</b></span><span class="rf rt"><span class="nw">' +
    visualOf(card) +
    '</span><i class="ct">' +
    Game.ratingOf(card.k, card.id) +
    '<small>rarity</small></i>' +
    rarityBadge(card.z) +
    '<span class="rn' +
    (discoveryName(card).length > 32 ? ' lg xl' : discoveryName(card).length > 19 ? ' lg' : '') +
    '"><b>' +
    escapeHtml(discoveryName(card)) +
    '</b><small>' +
    escapeHtml(
      card.ed
        ? versionText
        : card.ev
          ? 'Seen ' + Col.get(card.k, card.id).n + ' times: ' + EVOLUTIONS[card.ev]
          : whyRare(card),
    ) +
    '</small>' +
    stats(card) +
    '<em>' +
    (solo ? escapeHtml(firstPlace(card.k, card.id).split(', ').slice(0, 2).join(', ')) : Game.pts(card) + ' points') +
    '</em></span>' +
    (card.k === 's' ? '' : edition(card.k, card.id, card.ed)) +
    (Game.med(card.k, card.id).m > 1 ? '<span class="iri"></span>' : '') +
    (solo ? '<span class="ho z' + card.z + 'p"></span>' : '') +
    (card.z > 2 ? '<span class="orn"></span>' : '') +
    (card.z > 3 && !leg ? '<span class="fil"><i></i></span>' : '') +
    '</span></div>' +
    glows(card.z, leg) +
    '</div>' +
    (solo
      ? '<div class="acr"><button id="vdo">Back¦other side</button>' +
        (versions.length > 1 ? '<button id="vve"></button>' : '') +
        (model && window.Plane ? '<button id="v3d">' + (plg ? 'Enter¦go in' : 'In 3D') + '</button>' : '') +
        '</div>'
      : '') +
    '<button class="btn main" id="rn"' +
    (solo ? '' : ' disabled') +
    '>' +
    (solo ? 'Close' : pack.i + 1 < count ? 'Next' : 'Finish') +
    '</button>';
  drawRays(page, card.z);
  if (byId('rsh'))
    byId('rsh').onclick = function () {
      Friends.reveal(card.k, card.id);
    };
  nameFits(page.querySelector('.rn>b'), card.k === 't' ? (GLO[card.id] || {}).n || '' : '');
  document.fonts
    .load('800 20px Anybody')
    .then(function () {
      var nb = page.querySelector('.rn>b');
      if (token !== state.drawToken || !nb) return;
      nb.textContent = discoveryName(card);
      nb.style.overflow = nb.style.textOverflow = '';
      nameFits(page.querySelector('.rn>b'), card.k === 't' ? (GLO[card.id] || {}).n || '' : '');
    })
    .catch(function () {});
  var cardBox = byId('rc'),
    turned = 0,
    gone = false,
    halo = document.createElement('i');
  halo.className = 'aur';
  halo.style.cssText =
    'left:' +
    (cardBox.offsetLeft - cardBox.offsetWidth * 0.3) +
    'px;top:' +
    (cardBox.offsetTop - cardBox.offsetHeight * 0.19149) +
    'px;width:' +
    cardBox.offsetWidth * 1.6 +
    'px;height:' +
    cardBox.offsetHeight * 1.38298 +
    'px';
  cardBox.parentNode.insertBefore(halo, cardBox);
  function nextPart() {
    if (solo) return goBack();
    pack.i++;
    revealCards(pack);
  }
  /* The card flies off to the side it is pushed to and uncovers the next one, laid on the pile. */
  function flyAway(s) {
    if (gone) return;
    halo.classList.add('off');
    if (solo || reducedMotion()) return nextPart();
    gone = true;
    cardBox.style.transition = 'translate .24s ease-in,rotate .24s ease-in';
    cardBox.style.translate = s * 115 + 'vw 0';
    cardBox.style.rotate = s * 16 + 'deg';
    setTimeout(function () {
      if (token === state.drawToken) nextPart();
    }, 200);
  }
  if (!solo) {
    for (var pl = Math.min(3, count - pack.i - 1); pl > 0; pl--) {
      var q = document.createElement('i');
      q.className = 'tas p' + pl;
      q.setAttribute('aria-hidden', 'true');
      q.style.cssText =
        'left:' +
        cardBox.offsetLeft +
        'px;top:' +
        cardBox.offsetTop +
        'px;width:' +
        cardBox.offsetWidth +
        'px;height:' +
        cardBox.offsetHeight +
        'px';
      cardBox.parentNode.insertBefore(q, cardBox);
    }
    /* Swiping left or right moves on to the next, even starting from the 3D model (which turns by itself). */
    cardBox.addEventListener('dragstart', function (e) {
      e.preventDefault();
    });
    cardBox.style.touchAction = 'none';
    var live = null;
    cardBox.addEventListener(
      'pointerdown',
      function (e) {
        if (turned !== 2 || gone || live) return;
        e.stopPropagation();
        slide = false;
        live = { i: e.pointerId, x: e.clientX, t: performance.now(), d: 0, on: false };
      },
      true,
    );
    cardBox.addEventListener(
      'pointermove',
      function (e) {
        if (!live || e.pointerId !== live.i) return;
        live.d = e.clientX - live.x;
        if (!live.on) {
          if (Math.abs(live.d) < 9) return;
          live.on = slide = true;
          try {
            cardBox.setPointerCapture(live.i);
          } catch (x) {}
          cardBox.style.transition = 'none';
          cardBox.style.transform = '';
        }
        e.stopPropagation();
        cardBox.style.translate = halo.style.translate = live.d + 'px 0';
        cardBox.style.rotate = halo.style.rotate = live.d * 0.04 + 'deg';
      },
      true,
    );
    var release = function (e) {
      if (!live || e.pointerId !== live.i) return;
      var h0 = live,
        v = h0.d / Math.max(1, performance.now() - h0.t);
      live = null;
      rest = performance.now() + 340;
      if (!h0.on) return;
      e.stopPropagation();
      if (
        e.type === 'pointerup' &&
        (Math.abs(h0.d) > cardBox.offsetWidth * 0.26 || (Math.abs(v) > 0.45 && Math.abs(h0.d) > 24))
      )
        return flyAway(h0.d < 0 ? -1 : 1);
      cardBox.style.transition = 'translate .3s var(--e),rotate .3s var(--e)';
      cardBox.style.translate = halo.style.translate = '';
      cardBox.style.rotate = halo.style.rotate = '';
      setTimeout(function () {
        if (!gone && !live) cardBox.style.transition = '';
      }, 320);
    };
    cardBox.addEventListener('pointerup', release, true);
    cardBox.addEventListener('pointercancel', release, true);
  }
  function face(fast) {
    if (token !== state.drawToken) return;
    turned = 2;
    setTimeout(
      function () {
        ready = 0;
      },
      fast ? 350 : 950,
    );
    page.classList.remove('chg');
    page.classList.add('opening');
    byId('rn').disabled = false;
    cardBox.setAttribute('aria-label', discoveryName(card) + ', ' + Game.NIV[card.z].n);
    if (!fast) {
      vibrate(effect.v);
      sparkles(byId('rp'), effect.p, card.z);
    }
    /* Never a card without a picture: 3D, otherwise the photo of the aircraft that passed, otherwise a photo of the same airline, otherwise of the same model; always with its credit. */
    if (card.k !== 's' && !modelFor(card))
      photoOf(card)
        .then(function (photo) {
          if (token !== state.drawToken) return;
          var frame = cardBox.querySelector('.rt .nw'),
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
            if (token !== state.drawToken) return;
            fl.src = image.src;
            frame.innerHTML = '';
            frame.appendChild(w);
            var k = document.createElement('i');
            k.className = 'kr';
            k.textContent =
              'Photo: ' + photo.cr.replace(/^©\s*/, '').replace(/^(S|s)ame model, Wikipedia$/, 'Wikipedia');
            var vk = page.querySelector('.rm>.kr');
            if (vk) vk.remove();
            page.querySelector('.rm').appendChild(k);
          };
          image.onerror = function () {
            if (photo.alt && image.src !== photo.alt) image.src = photo.alt;
          };
          image.src = photo.src;
        })
        .catch(function () {});

    /* the first card of a pack waits for the end of the reveal */
    if (modelFor(card))
      liveCard.show('card', cardModel, reducedMotion() ? false : fast || pack.i > 0 ? LiveView.CALM_MS : 1000);
  }
  var slide = false;
  var liveCard = LiveView.create({
    box: function () {
      return cardBox.querySelector('.rt .nw');
    },
    isAlive: function () {
      return token === state.drawToken && cardBox.isConnected && !gone;
    },
    isReady: function () {
      return !(byId('imm') || finger || (!solo && live) || document.hidden || cardBox.classList.contains('dosv'));
    },
    onLive: function (live) {
      cardBox.classList.toggle('d3', live);
    },
  });
  cardBox.renderInto = liveCard.lost;
  function cardModel() {
    var m = modelFor(card);
    return (
      m && {
        def: m.d,
        file: m.f,
        light: m.sp ? { el: 40, az: 50, cloud: 0, rain: false } : { el: 38, az: 50, cloud: 0.1, rain: false },
        options: { space: !!m.sp },
      }
    );
  }
  function touched() {
    if (turned === 2 && !gone && !slide && !cardBox.classList.contains('dosv') && liveCard.startNow()) return;
    if (turned) return;
    turned = 1;
    Game.empty([card].concat(solo ? [] : pack.all.slice(0, -pack.L.length)));
    var wait = reducedMotion() ? 0 : lot ? Math.min(effect.ms, 900) : effect.ms;
    if (!wait) return face();
    page.classList.add('chg');
    page.style.setProperty('--ms', wait + 'ms');
    vibrate(effect.c);
    if (card.z > 3) {
      var I = clues(card).slice(0, card.z - 1);
      I.forEach(function (s, i) {
        setTimeout(
          function () {
            if (token !== state.drawToken || turned !== 1) return;
            var b = cardBox.querySelector('.rk b');
            b.textContent = s;
            b.className = 'in';
            void b.offsetWidth;
            b.className = 'in go';
          },
          (wait * i) / I.length,
        );
      });
    }
    setTimeout(face, wait);
  }
  cardBox.onclick = touched;
  cardBox.onkeydown = function (e) {
    if (e.key === 'Enter' || e.key === ' ') touched();
  };
  /* The card follows the finger or the tilt of the phone, and its texture slides the opposite way. */
  var ho = page.querySelector('.ho'),
    finger = false,
    BASE = 180,
    nwr = Game.med(card.k, card.id).m ? cardBox.querySelector('.rt .nw') : null;
  function tilt(px, py) {
    cardBox.style.transform =
      'rotateX(' + (-py * 16).toFixed(2) + 'deg) rotateY(' + (BASE + px * 22).toFixed(2) + 'deg)';
    if (ho) {
      ho.style.setProperty('--hx', (-px * 46).toFixed(1) + 'px');
      ho.style.setProperty('--hy', (-py * 38).toFixed(1) + 'px');
      ho.style.setProperty('--hs', (px * 56).toFixed(1) + '%');
    }
    /* Evolved card: the aircraft floats in front of the background. */ if (nwr)
      nwr.style.transform = 'translate3d(' + (px * 26).toFixed(1) + 'px,' + (py * 20).toFixed(1) + 'px,0)';
    page.classList.add('gy');
  }
  cardBox.onpointermove = function (e) {
    if (turned !== 2 || gone || (cardBox.classList.contains('d3') && e.target.closest('canvas'))) return;
    if (!solo && live) return;
    finger = true;
    var b = cardBox.getBoundingClientRect();
    tilt((e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5);
  };
  cardBox.onpointerup =
    cardBox.onpointercancel =
    cardBox.onpointerleave =
      function () {
        finger = false;
        lastX = lastY = 0;
        rest = performance.now() + 300;
        cardBox.style.transition = '';
        cardBox.style.transform = '';
        if (nwr) nwr.style.transform = '';
        page.classList.remove('gy');
      };
  /* Gyroscope: same effects as with a finger. The difference from the starting position is read on the sensor matrix, so it is right however the phone is held; the rest position drifts slowly. Nothing is redrawn when the phone does not move. */
  var rect = null,
    offsetX = 0,
    offsetY = 0,
    lastX = 0,
    lastY = 0,
    rest = 0,
    ready = 1e15;
  function incline() {
    if (token !== state.drawToken || !cardBox.isConnected) {
      if (state.gyroOn === token)
        try {
          N.sensors(document.body.classList.contains('aim'));
        } catch (e) {}
      return;
    }
    requestAnimationFrame(incline);
    var now = performance.now();
    if (turned !== 2 || finger || gone || byId('imm') || now < ready || now < rest || (!solo && live)) return;
    var r = N.rot();
    if (!r) return;
    r = r.split(',').map(Number);
    if (!rect) {
      rect = r;
      offsetX = offsetY = 0;
      return;
    }
    var ry = (rect[0] * r[2] + rect[3] * r[5] + rect[6] * r[8]) * 57.3,
      rx = -(rect[1] * r[2] + rect[4] * r[5] + rect[7] * r[8]) * 57.3;
    if (Math.abs(ry) > 50 || Math.abs(rx) > 50) {
      rect = null;
      return;
    }
    offsetX += (ry - offsetX) * 0.006;
    offsetY += (rx - offsetY) * 0.006;
    var k = function (v) {
        return Math.max(-0.5, Math.min(0.5, v / 36));
      },
      nx = lastX + (k(ry - offsetX) - lastX) * 0.2,
      ny = lastY + (k(rx - offsetY) - lastY) * 0.2;
    if (Math.abs(nx - lastX) + Math.abs(ny - lastY) < 0.0012) return;
    lastX = nx;
    lastY = ny;
    cardBox.style.transition = 'none';
    tilt(lastX, lastY);
  }
  if (!reducedMotion() && N.rot && N.sensors) {
    state.gyroOn = token;
    try {
      N.sensors(true);
    } catch (e) {}
    requestAnimationFrame(incline);
  }
  /* On the back: the memory of the pass. Version: goes through those earned. Enter: step into the scenery. */
  if (solo) {
    var showsBack = false,
      chosenVersion = Game.cur(card.k, card.id).c,
      rk = cardBox.querySelector('.rk');
    byId('vdo').onclick = function () {
      if (turned !== 2) return;
      showsBack = !showsBack;
      if (showsBack && !rk.classList.contains('sv')) {
        rk.classList.add('sv');
        rk.innerHTML = souvenir(card);
      }
      lastX = lastY = 0;
      rest = performance.now() + 620;
      cardBox.style.transition = '';
      cardBox.style.transform = '';
      page.classList.remove('gy');
      BASE = showsBack ? 360 : 180;
      cardBox.classList.toggle('dosv', showsBack);
      byId('vdo').textContent = showsBack ? 'Front' : 'Back¦other side';
    };
    if (byId('vve')) {
      var describeOnce = function () {
        byId('vve').textContent = (
          versions.find(function (v) {
            return v.c === chosenVersion;
          }) || versions[0]
        ).n;
      };
      describeOnce();
      byId('vve').onclick = function () {
        if (showsBack) byId('vdo').onclick();
        chosenVersion =
          versions[
            (versions.findIndex(function (v) {
              return v.c === chosenVersion;
            }) +
              1) %
              versions.length
          ].c;
        Game.chosen(card.k, card.id, chosenVersion);
        cardBox.className = cardBox.className.replace(/ ?(cv-\S+|evo\d)/g, '') + cardLook(card.k, card.id);
        var ie = cardBox.querySelector('.rt>.ed');
        if (ie) ie.remove();
        cardBox.querySelector('.rt').insertAdjacentHTML('beforeend', card.k === 's' ? '' : edition(card.k, card.id));
        describeOnce();
        vibrate('0,10');
      };
    }
    if (byId('v3d'))
      byId('v3d').onclick = function () {
        if (showsBack) byId('vdo').onclick();
        if (plg) enter(card, modelFor(card) || model, cardBox, byId('v3d'), chosenVersion);
        else liveCard.startNow();
      };
  }
  byId('rn').onclick = function () {
    flyAway(-1);
  };
  if (byId('rs'))
    byId('rs').onclick = function () {
      if (solo) return goBack();
      Game.empty(pack.all);
      pack.jump = 1;
      pack.i = count;
      revealCards(pack);
    };
  if (solo) face(true);
  /* In a pack only the first one is turned: the next ones arrive face up, with the effect of their level. */
  else if (pack.i > 0) {
    page.classList.add('dj');
    Game.empty([card]);
    face();
  }
  page.scrollTop = 0;
}
