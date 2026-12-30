/* The viewfinder: camera, compass, marks on the sky. */
import { byId, ctx, formatNumber, native, toast } from './base.js';
import { cfg } from './config.js';
import { setText } from './fitted-text.js';
import { forgetNames, label } from './map.js';
import { nowPos, observer } from './position.js';
import { state } from './state.js';
import { around, displayName, liveTarget, sorted } from './targets.js';
import { ACCENT, LABEL_HALO } from './themes.js';
import { centredOne, drawHold, holdOn } from './witness.js';
import { sunNow } from './weather.js';

export function focalPixels() {
  var v = byId('cam'),
    L = v.videoWidth
      ? Math.max(
          state.canvasWidth / Math.min(v.videoWidth, v.videoHeight),
          state.canvasHeight / Math.max(v.videoWidth, v.videoHeight),
        ) * Math.max(v.videoWidth, v.videoHeight)
      : state.canvasHeight;
  return (state.focal || 0.72) * L;
}

function drawBrackets(X, Y, r, c, w) {
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  ctx.moveTo(X, Y - r);
  ctx.lineTo(X + r, Y);
  ctx.lineTo(X, Y + r);
  ctx.lineTo(X - r, Y);
  ctx.closePath();
  ctx.stroke();
}

/* One instrument: the ring closes when getting near, the tip shows where to turn. */
function scope(aim, good) {
  var centerX = state.canvasWidth / 2,
    centerY = state.canvasHeight / 2,
    ring = 44,
    accent = ACCENT,
    progress = aim ? Math.max(0, 1 - Math.max(0, aim.off - 6) / 84) : 0,
    angle = aim ? Math.atan2(aim.dy, aim.dx) : 0;
  ctx.lineCap = 'butt';
  [
    [LABEL_HALO, 6],
    ['rgba(255,255,255,.55)', 1.5],
  ].forEach(function (w) {
    ctx.strokeStyle = w[0];
    ctx.lineWidth = w[1];
    ctx.beginPath();
    ctx.arc(centerX, centerY, ring, 0, 7);
    ctx.stroke();
  });
  if (!aim) return;
  ctx.strokeStyle = good ? accent : '#fff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(centerX, centerY, ring, angle - Math.PI * progress, angle + Math.PI * progress);
  ctx.stroke();
  if (good) return;
  if (aim.front && aim.x > 24 && aim.x < state.canvasWidth - 24 && aim.y > 70 && aim.y < state.canvasHeight - 24) {
    return;
  }
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(angle);
  ctx.fillStyle = accent;
  ctx.strokeStyle = LABEL_HALO;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ring + 34, 0);
  ctx.lineTo(ring + 12, -15);
  ctx.lineTo(ring + 12, 15);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

/* Instruction in words: the largest gap first. */
function aimCue(T, good) {
  var w = '';
  if (T)
    w = good
      ? 'Straight ahead'
      : Math.round(T.off) +
        '° ' +
        (Math.abs(T.dx) > Math.abs(T.dy) ? (T.dx > 0 ? 'to the right' : 'to the left') : T.dy < 0 ? 'higher' : 'lower');
  setText('cue', w);
}

export function drawAim() {
  var view = {};

  state.tapTargets = [];
  forgetNames();
  ctx.clearRect(0, 0, state.canvasWidth, state.canvasHeight);
  if (!state.camOn) {
    ctx.fillStyle = '#0c1a1f';
    ctx.fillRect(0, 0, state.canvasWidth, state.canvasHeight);
  }
  view.place = observer();

  var r = native.rot();

  view.hint = '';
  if (r) {
    var a = r.split(',').map(Number);
    state.orientation = a.slice(0, 9);
    state.accuracy = a[9];
  } else state.orientation = null;
  if (!state.orientation) {
    byId('hint').textContent = state.camErr || 'Starting the sensors…';
    return;
  }
  view.f = focalPixels();
  view.count = 0;
  drawGrid(view);
  view.chosen = liveTarget(state.selectedId);
  view.aim = null;
  view.near = [];

  if (view.chosen) {
    drawAimRoute(view);
  }
  sorted().forEach(function (p) {
    var q = nowPos(p),
      l = Sky.look(view.place, q.lat, q.lon, q.alt),
      off = toScreen(view, l.az, l.el).off;
    view.near.push({ p: p, off: off, look: l, alt: q.alt });
    if (l.el > 1 || p.id === state.selectedId)
      drawMark(
        view,
        p.id,
        l.az,
        l.el,
        p.id === state.selectedId ? displayName(p) : p.call || displayName(p),
        formatNumber(l.range, 1) + ' km from you',
        p.id === state.selectedId ? ACCENT : '#fff',
      );
  });
  state.visibleOnes.forEach(function (v) {
    drawMark(
      view,
      v.id,
      v.p.az,
      v.p.el,
      v.name,
      formatNumber(v.p.range) + '\u00a0km',
      v.id === state.selectedId ? ACCENT : '#fff',
    );
  });

  drawHorizonAndSun(view);

  findAhead(view);
  if (!view.chosen && view.ahead) view.aim = view.ahead.g;
  if (view.chosen && view.chosen.rec && !view.aim && view.chosen.p)
    view.aim = toScreen(view, view.chosen.p.az, view.chosen.p.el);
  var good = view.aim && view.aim.off < 6;
  scope(view.aim, good);
  view.hold = holdOn(centredOne(view.near));
  drawHold(view.hold.progress);
  aimCue(view.aim, good);
  if (good && !state.locked) {
    state.locked = true;
    native.buzz();
  }
  writeAimHint(view);
}

function drawGrid(view) {
  [
    [LABEL_HALO, 4],
    ['rgba(255,255,255,.9)', 1.5],
  ].forEach(function (w) {
    ctx.strokeStyle = w[0];
    ctx.lineWidth = w[1];
    ctx.beginPath();
    view.count = 0;
    for (var i = 0; i <= 360; i += 5) {
      var h = toScreen(view, i, 0);
      if (!h.front || Math.abs(h.x) > 4 * state.canvasWidth) {
        view.count = 0;
        continue;
      }
      view.count ? ctx.lineTo(h.x, h.y) : ctx.moveTo(h.x, h.y);
      view.count = 1;
    }
    ctx.stroke();
  });
}

function drawMark(view, id, az, el, txt, sub, col) {
  var p = toScreen(view, az, el),
    S = id === state.selectedId;
  if (S) view.aim = p;
  if (!p.front || p.x < -30 || p.x > state.canvasWidth + 30 || p.y < -30 || p.y > state.canvasHeight + 30) return;
  drawBrackets(p.x, p.y, S ? 17 : 6, LABEL_HALO, S ? 6 : 5);
  drawBrackets(p.x, p.y, S ? 17 : 6, col, S ? 3 : 2);
  /* In the ring, the name goes under it. */
  var low = Math.hypot(p.x - state.canvasWidth / 2, p.y - state.canvasHeight / 2) < 80,
    y = low ? state.canvasHeight / 2 + 106 : p.y + (S ? 36 : 20);
  label(txt, p.x, y, { b: S, s: S ? 15 : 12 });
  if (S) label(sub, p.x, y + 20, { s: 12 });
  state.tapTargets.push([p.x, p.y, id]);
}

function toScreen(view, az, el) {
  return Sky.project(
    state.orientation,
    az - state.declination + cfg.azOff,
    el + cfg.elOff,
    view.f,
    state.canvasWidth,
    state.canvasHeight,
  );
}

function drawAimRoute(view) {
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  view.count = 0;
  var pts = view.chosen.rec
    ? []
    : view.chosen.tr.map(function (t) {
        var l = Sky.look(view.place, t[0], t[1], t[2]);
        return [l.az, l.el];
      });
  if (view.chosen.rec && view.chosen.p) {
    if (!view.chosen.pt || Date.now() - view.chosen.pt.t > 5000) {
      var L = [];
      for (var k = -300; k <= 0; k += 15) {
        var q = Sky.sat(view.chosen, view.place, Date.now() + k * 1000);
        if (q && q.el > 0) L.push([q.az, q.el]);
      }
      view.chosen.pt = { t: Date.now(), l: L };
    }
    pts = view.chosen.pt.l;
  }
  pts.forEach(function (t) {
    var p = toScreen(view, t[0], t[1]);
    if (!p.front || Math.abs(p.x) > 3 * state.canvasWidth || Math.abs(p.y) > 3 * state.canvasHeight) {
      view.count = 0;
      return;
    }
    view.count ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
    view.count = 1;
  });
  ctx.stroke();
}

/* The horizon is at eye level, often hidden by trees or walls: write it. */
function drawHorizonAndSun(view) {
  var ce = Sky.aim(state.orientation),
    hz = toScreen(view, ce.az + state.declination - cfg.azOff, 0);
  if (hz.front && hz.y > 90 && hz.y < state.canvasHeight - 14) label('Horizon', 34, hz.y - 14, { s: 12 });
  /* The Sun is a check: if it is not in its place, the compass is off. */
  var su = sunNow();
  if (su.alt > 1) {
    var sp = toScreen(view, su.az, su.alt);
    if (sp.front && sp.x > -20 && sp.x < state.canvasWidth + 20 && sp.y > -20 && sp.y < state.canvasHeight + 20) {
      [
        [LABEL_HALO, 6],
        ['#ffd75e', 2.5],
      ].forEach(function (w) {
        ctx.strokeStyle = w[0];
        ctx.lineWidth = w[1];
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 15, 0, 7);
        ctx.stroke();
      });
      label('Sun', sp.x, sp.y + 28, { s: 12 });
    }
  }
}

/* Outside the circle: still help to find it, without counting it. */
function findAhead(view) {
  var AU = around();

  view.ahead = null;
  AU.forEach(function (p) {
    var q = nowPos(p),
      l = Sky.look(view.place, q.lat, q.lon, q.alt),
      g = toScreen(view, l.az, l.el);
    if (!view.ahead || g.off < view.ahead.g.off) view.ahead = { p: p, g: g, l: l };
    if (!g.front || g.x < -30 || g.x > state.canvasWidth + 30 || g.y < -30 || g.y > state.canvasHeight + 30) return;
    ctx.globalAlpha = 0.8;
    drawBrackets(g.x, g.y, 9, LABEL_HALO, 5);
    drawBrackets(g.x, g.y, 9, '#fff', 2);
    ctx.globalAlpha = 1;
    label(displayName(p), g.x, g.y + 24, { b: 1, s: 13 });
    label('¦to' + formatNumber(l.d) + ' km, outside your circle', g.x, g.y + 42, { s: 12 });
  });
}

function writeAimHint(view) {
  if (view.aim && view.aim.off > 9) state.locked = false;
  if (state.camErr) view.hint = state.camErr;
  else if (state.aligned)
    view.hint = 'Swipe left or right to place the marker on the aircraft, or the yellow disc on the Sun';
  else if (view.hold.why) view.hint = view.hold.why;
  else if (state.accuracy < 2) view.hint = 'Compass inaccurate: draw figure eights with the phone';
  else if (!view.chosen)
    view.hint = view.ahead
      ? displayName(view.ahead.p) +
        ' in sight, at ' +
        formatNumber(view.ahead.l.d) +
        ' km. It will count if it enters your circle.'
      : 'Nothing in sight for now';
  if (byId('hint').textContent !== view.hint) byId('hint').textContent = view.hint;
}

function camStart() {
  state.camErr = '';
  var video = byId('cam');
  if (!navigator.mediaDevices) {
    state.camErr = 'Camera unavailable';
    return;
  }
  var base = { width: { ideal: 1920 }, height: { ideal: 1080 } };
  navigator.mediaDevices
    .getUserMedia({ video: Object.assign({ facingMode: { ideal: 'environment' } }, base) })
    .then(function (st) {
      return navigator.mediaDevices.enumerateDevices().then(function (d) {
        var m = d.find(function (q) {
            return q.kind === 'videoinput' && /camera2? 0,.*back/i.test(q.label);
          }),
          cur = st.getVideoTracks()[0];
        if (!m || m.label === cur.label) return st;
        cur.stop();
        return navigator.mediaDevices.getUserMedia({
          video: Object.assign({ deviceId: { exact: m.deviceId } }, base),
        });
      });
    })
    .then(function (st) {
      if (state.view !== 'aim' || !state.active) {
        st.getTracks().forEach(function (t) {
          t.stop();
        });
        return;
      }
      camStop();
      video.srcObject = st;
      state.camOn = true;
      video.play().catch(function () {});
    })
    .catch(function () {
      state.camErr = 'Camera blocked: allow it in the phone settings';
    });
}

export function camStop() {
  var v = byId('cam');
  if (v.srcObject) {
    v.srcObject.getTracks().forEach(function (t) {
      t.stop();
    });
    v.srcObject = null;
  }
  state.camOn = false;
}

window.__cam = function (ok) {
  if (ok) camStart();
  else state.camErr = 'Without the camera, follow the markers and the arrow';
};

byId('cal').onclick = function () {
  state.aligned = !state.aligned;
  this.textContent = state.aligned ? 'It’s aligned' : 'Off target?';
  if (!state.aligned) toast('Finder realigned');
};
