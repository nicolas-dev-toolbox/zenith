/* The Sky screen: what is said of the chosen target. */
import { byId, formatNumber } from './base.js';
import { cfg } from './config.js';
import { gapTo, sideText } from './distances.js';
import { TEXT_SIZES, setBigText, setText } from './fitted-text.js';
import { resizeCanvas } from './map-camera.js';
import { photo } from './photos.js';
import { setPhoto, showSatellitePhoto } from './pictures.js';
import { IDENTITIES } from './planes.js';
import { homePosition, lost, nowPos } from './position.js';
import { STATUS, outage } from './read-sky.js';
import { enrich, fetchFlight, routeOf } from './routes.js';
import { state } from './state.js';
import { displayName, findTarget, items, liveTarget, nearest } from './targets.js';
import { paint } from './themes.js';
import { weather } from './weather.js';
import { creditConfirmed } from './witness.js';
import { dayAndTime, dayName, nextPass, timeAgo, withArticle } from './words.js';

/* Empty sky: the last one that passed stays in front, with the figures of the day (never an empty screen). */
var ghostPictures = {};
export var ghostRequested = false;
function ghost(z) {
  if (!z) return null;
  if (z.sp) return findTarget(z.id);
  if (!ghostPictures.p || ghostPictures.p.id !== z.id || ghostPictures.p.call !== (z.call || ''))
    ghostPictures = {
      p: { id: z.id, type: z.type, call: z.call || '', reg: z.reg || '', track: 0 },
      m: { photo: z.pic ? { ex: 1, src: z.pic, cr: z.cr || 'Planespotters', link: z.link } : null },
    };
  if (!ghostPictures.m.photo && !ghostPictures.d) {
    ghostPictures.d = 1;
    photo(ghostPictures.p, ghostPictures.m);
  }
  return ghostPictures.p;
}

function setFigures(a) {
  a.forEach(function (n, i) {
    setText('n' + (i + 1), n[0]);
    setText('u' + (i + 1), n[1]);
  });
}

export function lastSeen() {
  var V = Col.all('v'),
    b = null;
  Object.keys(V).forEach(function (k) {
    if (!b || V[k].l > b.l) b = Object.assign({ id: k }, V[k]);
  });
  var S = Col.all('s');
  Object.keys(S).forEach(function (k) {
    if (k.indexOf('sat:') === 0 && (!b || S[k].l > b.l)) b = Object.assign({ id: k, sp: 1 }, S[k]);
  });
  return b;
}

export var followedLink = null;
export function render() {
  var view = {};

  if (!homePosition()) return;
  paint();
  creditConfirmed();
  var list = items();

  startView(view);

  var index = list.findIndex(function (p) {
    return p.id === state.selectedId;
  });

  view.NBSP = '\u00a0';
  byId('vis').querySelector('span').textContent = state.view === 'aim' ? 'Map' : 'Finder';
  if (view.target && view.target.rec) {
    sayPass(view);
  } else if (view.target) {
    sayAircraft(view);
  } else {
    saySky(view);
  }
  sayZone(view);
  if (view.target && !view.target.rec)
    view.count =
      list.length > 1
        ? index + 1 + ' of ' + list.length + ' in your circle' + (state.lastOk ? '' : ', updating…')
        : state.lastOk
          ? ''
          : 'Updating…';
  else if (view.target && list.length > 1) view.count = index + 1 + ' of ' + list.length + '. ' + view.count;
  document.body.className =
    't-' +
    cfg.theme +
    ' ' +
    state.view +
    (state.mapIsBig ? '' : ' compact') +
    (view.arrival ? '' : ' solo') +
    (view.target ? '' : ' empty') +
    (!view.target && !outage() && state.lastOk ? ' calm' : '');
  byId('grow').setAttribute('aria-label', state.mapIsBig ? 'Enlarge the map' : 'Reduce the map');
  if (!!(view.last && view.last.rec) !== ghostRequested) {
    ghostRequested = !!(view.last && view.last.rec);
    paint();
  }
  if (view.last && !view.coming)
    view.photo = view.last.rec ? showSatellitePhoto(view.last) : ghostPictures.m.photo || { none: 1 };
  setPhoto(view.target || view.last, view.photo);
  byId('pager').className = list.length > 1 ? '' : 'one';
  writeTexts(view);
  writeMapButton(view);
  resizeCanvas();
}

function startView(view) {
  view.target = liveTarget(state.selectedId);
  view.aim = state.view === 'aim';
  view.sizes = TEXT_SIZES[cfg.theme];
  view.departure = '';
  view.arrival = '';
  view.departureSub = '';
  view.arrivalSub = '';
  view.sub = '';
  view.note = '';
  view.count = '';
  view.eye = '';
  view.last = null;
  view.coming = false;
  view.photo = { none: 1 };
}

function writeTexts(view) {
  setText('count', view.count);
  writeRarity(view);
  setText('a1', view.departureSub);
  setText('a2', view.arrivalSub);
  setText('sub', view.sub);
  setText('note', view.note);
  followedLink = view.target || (view.coming ? view.last : null);
  weather();
  if (view.arrival) {
    writeCities(view);
  } else {
    setBigText(
      byId('c1'),
      view.departure,
      state.mapIsBig && !view.aim && view.sizes.pad
        ? Object.assign({}, view.sizes, { cut: view.sizes.pad })
        : view.sizes,
    );
    setBigText(byId('c2'), '', view.sizes);
  }
  byId('title').setAttribute(
    'aria-label',
    view.arrival ? PHR('From {0} to {1}', view.departure, view.arrival) : view.departure,
  );
}

function sayPass(view) {
  var pass = view.target.p,
    secondsLeft = Math.round((view.target.cp && view.target.cp.t ? view.target.cp.t - Date.now() : 0) / 1e3),
    aq = function (n) {
      return n >= 120
        ? Math.round(n / 60) + view.NBSP + 'min'
        : n < 60
          ? n + view.NBSP + 's'
          : '1' + view.NBSP + 'min' + (n > 60 ? view.NBSP + (n - 60) : '');
    };
  view.departure = view.target.name;
  /* One message: when it passes, then whether it can be seen. No slant distance (844 km) next to the altitude: nobody knows which one to read. */
  view.count =
    secondsLeft > 4
      ? 'Passes above you in ' + aq(secondsLeft)
      : secondsLeft < -4
        ? PHR('Just passed, {0} ago', aq(-secondsLeft))
        : 'Above you, right now';
  var loin = pass.el <= 10,
    pq = loin && secondsLeft > 4 ? Sky.sat(view.target, state.position, view.target.cp.t) : null;
  view.sub = loin
    ? secondsLeft <= 4
      ? 'It is already below the horizon.'
      : pq && pq.lit && Sky.sunAlt(state.position, view.target.cp.t) < -6
        ? 'You will be able to see it with the naked eye.'
        : 'It will pass without being visible to the naked eye.'
    : view.target.eye
      ? 'Visible to the naked eye, look towards ' + withArticle(pass.az) + '.'
      : view.target.dark
        ? 'Invisible: it is in the Earth’s shadow.'
        : 'Too high to be seen in daylight.';
  view.photo = showSatellitePhoto(view.target);
  setFigures([
    [formatNumber(pass.h) + view.NBSP + 'km', 'altitude'],
    [formatNumber(Math.round(pass.v / 100) * 100) + view.NBSP + 'km/h', 'speed'],
    [formatNumber((view.target.rec.no * 1440) / 6.2831853), 'orbits per day'],
  ]);
  var rgt = Satcat.info(view.target.id);
  if (rgt && rgt.sentence) view.note = rgt.sentence;
}

function sayAircraft(view) {
  var m = enrich(view.target),
    now = nowPos(view.target),
    look = Sky.look(homePosition(), now.lat, now.lon, now.alt),
    route = routeOf(view.target, m),
    label =
      !view.target.type && !view.target.desc && IDENTITIES[view.target.id] && IDENTITIES[view.target.id].p
        ? 'Identifying'
        : displayName(view.target),
    airline =
      Col.al(view.target.call) && !Col.airlineCode(view.target)
        ? ''
        : airlineName(view.target.call) || m.air || (view.target.op ? airlineName(view.target.op + '1') : ''),
    flight = m.iata || view.target.call;
  m.route = route;
  fetchFlight(view.target, m);
  view.photo = m.photo;
  if (route) {
    var a = Sky.km(route.o.lat, route.o.lon, now.lat, now.lon),
      b = Sky.km(now.lat, now.lon, route.d.lat, route.d.lon),
      pc = Math.max(4, Math.min(96, (100 * a) / (a + b || 1))).toFixed(1) + '%';
    view.departure = route.o.n;
    view.arrival = route.d.n;
    view.departureSub = route.o.c;
    view.arrivalSub = route.d.c;
    byId('done').style.width = pc;
    byId('pl').style.left = pc;
    view.sub =
      (airline ? airline + ', ' : '') +
      (view.target.type && operates(view.target.type, Col.airlineCode(view.target))
        ? PHR('operated by {0}', AIRLINES[operates(view.target.type, Col.airlineCode(view.target))]) + ', '
        : '') +
      label;
  } else {
    view.departure = airline || label;
    view.sub = airline
      ? label + (flight ? ', flight ' + flight : '')
      : view.target.reg
        ? (view.target.sonde ? 'Number ' : 'Registration ') + view.target.reg
        : view.target.call;
    view.note = view.target.sonde
      ? view.target.vs > 1
        ? 'Rising, carried by the wind.'
        : view.target.vs < -1
          ? 'The balloon has burst, the probe is falling back.'
          : 'Drifting with the wind.'
      : route === null
        ? (!view.target.type && !view.target.reg && !view.target.call
            ? 'It flies without giving its registration.'
            : 'Unknown route.') + (view.target.blur ? '' : ' Heading ' + withArticle(view.target.track) + '.')
        : 'Looking for the route';
  }
  setFigures([
    [
      formatNumber(Math.round(now.alt / 10) * 10) + view.NBSP + 'm',
      view.target.vs > 1.5 ? 'climbing' : view.target.vs < -1.5 ? 'descending' : 'altitude',
    ],
    [
      view.target.blur ? '…' : formatNumber(view.target.gs * 1.852) + view.NBSP + 'km/h',
      view.target.blur ? 'being measured' : 'speed',
    ],
    route
      ? [formatNumber(Sky.km(now.lat, now.lon, route.d.lat, route.d.lon)) + view.NBSP + 'km', 'to go']
      : [formatNumber(look.d, 1) + view.NBSP + 'km', 'from you'],
  ]);
  view.eye =
    'Look ' +
    (/^[eo]/.test(Sky.dir(look.az)) ? '¦to, before a vowel' : '¦to, masculine') +
    Sky.dir(look.az) +
    ', ' +
    (look.el > 70 ? 'almost above your head' : look.el > 45 ? 'high up' : look.el > 25 ? 'halfway up' : 'fairly low');
}

function saySky(view) {
  var progress,
    pn = outage(),
    off = !!pn,
    wait = Math.max(0, Math.ceil((state.notBefore - Date.now()) / 1e3)),
    next = nextPass(),
    lastOne = lastSeen(),
    nxs = state.passes.find(function (q) {
      return q.t > Date.now();
    });
  view.departure =
    pn === 'internet' ? 'No internet' : off ? 'Scan pending' : state.lastOk ? 'Clear skies' : 'One moment';
  view.count = 'Your circle: ' + cfg.radius + view.NBSP + 'km';
  var g0 = !off && state.lastOk ? ghost(lastOne) : null;
  if (g0) view.last = g0;
  view.sub =
    pn === 'internet'
      ? 'Zénith will resume as soon as the connection is back.'
      : off
        ? 'The aircraft tracking service is not answering. ' +
          (wait ? 'New attempt in ' + wait + ' s.' : 'New attempt in progress.')
        : !state.lastOk
          ? 'Looking for aircraft.'
          : next != null
            ? displayName(nextPass.p) + ' is coming from ' + withArticle(nextPass.az) + '. Look up.'
            : (progress = nearest()).length
              ? (progress.length > 1 ? progress.length + ' aircraft are passing' : 'One aircraft is passing') +
                ' just outside your circle: ' +
                (progress.length > 1 ? 'they are' : 'it is') +
                ' on the map.'
              : nxs
                ? 'Next space object: ' + nxs.name + ', ' + dayAndTime(nxs.t) + '.'
                : 'Nothing is passing above you.';
  /* Say what an empty sky is based on. */ if (!off && state.lastOk && next == null && !progress.length)
    view.sub =
      (STATUS.n
        ? STATUS.n + (STATUS.n > 1 ? ' aircraft¦many' : ' aircraft¦one') + ' in the area, none near you. '
        : STATUS.rep > 1
          ? 'No aircraft within 110 km, checked with ' + STATUS.rep + ' services. '
          : 'No aircraft reported, but only one service is answering: some may be missing. ') + (nxs ? view.sub : '');
  if (!off && state.lastOk && next != null) {
    /* The picture is the one of the aircraft announced, never of the last one that passed. */
    view.last = nextPass.p;
    view.coming = true;
    view.photo = enrich(nextPass.p).photo;
    view.departure =
      'In ' +
      (next < 60
        ? Math.max(1, Math.round(next)) + view.NBSP + 's'
        : Math.floor(next / 60) +
          view.NBSP +
          'min' +
          (Math.round(next % 60) > 4 ? view.NBSP + Math.min(59, Math.round(next % 60)) : ''));
  }
  if (!off && state.lastOk) {
    var J = dayName();
    setFigures([
      [formatNumber(J.n), J.n > 1 ? 'passed today¦many' : 'passed today¦one'],
      [formatNumber(J.w), J.w > 1 ? 'new finds' : 'new find'],
      [J.m + view.NBSP + 'of' + view.NBSP + '3', 'missions'],
    ]);
  }
  if (lastOne && !off) {
    view.count = '';
    view.note =
      'Last pass, ' +
      timeAgo(lastOne.l) +
      ': ' +
      (lastOne.sp
        ? lastOne.name
        : (lastOne.type ? typeName(lastOne.type) : 'Unknown type') +
          (Col.airlineCode(lastOne) ? ', ' + AIRLINES[Col.airlineCode(lastOne)] : '')) +
      (lastOne.d != null ? ', passed ' + sideText(lastOne.d) + '' : '') +
      '.';
  }
}

function sayZone(view) {
  var zone = '';
  if (view.target && !view.target.rec && view.target.gs > 5) {
    var ec = gapTo(view.target),
      V0 = Col.get('v', view.target.id),
      dv = V0 && V0.d != null && Date.now() - V0.l < 12e5 ? V0.d : null;
    if (lost(view.target)) zone = '';
    else if (ec.t > 4)
      zone =
        'Will pass ' +
        sideText(ec.d) +
        ' in ' +
        (ec.t < 60 ? Math.round(ec.t) + view.NBSP + 's' : Math.round(ec.t / 60) + view.NBSP + 'min');
    else {
      var dm = Math.min(ec.d, dv == null ? 1e9 : dv);
      zone = 'Passed ' + sideText(dm);
    }
  }
  if (view.target && view.target.rec && view.target.cp && view.target.cp.t)
    zone =
      (Date.now() < view.target.cp.t ? 'Will pass ' : 'Passed ') +
      sideText(view.target.cp.d); /* The most useful first: where to look; tapping the line opens the viewfinder. */
  setText('znt', view.eye || zone);
  setText('zns', view.eye ? zone : '');
}

function writeRarity(view) {
  var rz = view.target
    ? view.target.rec
      ? Game.r('s', view.target.id, Col.kind(view.target))
      : view.target.type
        ? Game.r('t', view.target.type)
        : 1
    : 0;
  byId('rz').hidden = rz < 2;
  if (rz > 1) {
    setText('rz', Game.NIV[rz].n);
    byId('rz').className = 'rb r' + rz;
  }
}

function writeCities(view) {
  var G = { px: view.sizes.v, top: view.sizes.v, a: view.sizes.a, b: view.sizes.b, max: (innerWidth - 62) / 2 },
    gd = state.mapIsBig && !view.aim;
  if (gd && view.sizes.pad) G.max -= view.sizes.pad / 2;
  if (gd && view.sizes.bi) G.px = G.top = view.sizes.bi;
  if (gd && view.sizes.col) {
    G.px = G.top = view.sizes.col;
    G.max = innerWidth - 44;
  }
  setBigText(byId('c1'), view.departure, G);
  setBigText(byId('c2'), view.arrival, G);
}

function writeMapButton(view) {
  if (!view.target && state.mapMode === 'route') {
    state.mapMode = 'circle';
    state.cameraGoal = null;
  }
  var mt = view.target && (state.flightDetails[view.target.id] || {}),
    bt =
      state.mapMode !== 'circle' && (state.mapMode !== 'route' || view.target.rec || mt.route || mt.trackSeen)
        ? 'Recenter'
        : view.target && (view.target.rec || mt.route || mt.trackSeen)
          ? 'Show the route'
          : '';
  setText('full', bt);
}
