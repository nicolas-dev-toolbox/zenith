/* The Sky screen: what is said of the chosen target. */
import { byId, formatNumber } from './base.js';
import { cfg } from './config.js';
import { gapTo, sideText } from './distances.js';
import { TEXT_SIZES, setBigText, setText } from './fitted-text.js';
import { resizeCanvas } from './map-camera.js';
import { photo } from './photos.js';
import { setPhoto, showSatellitePhoto } from './pictures.js';
import { IDENTITIES } from './planes.js';
import { homePosition, nowPos } from './position.js';
import { STATUS, outage } from './read-sky.js';
import { enrich, fetchFlight, routeOf } from './routes.js';
import { state } from './state.js';
import { displayName, findTarget, items, liveTarget, nearest } from './targets.js';
import { paint } from './themes.js';
import { weather } from './weather.js';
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
    if (!b || S[k].l > b.l) b = Object.assign({ id: k, sp: 1 }, S[k]);
  });
  return b;
}

export var followedLink = null;
export function render() {
  if (!homePosition()) return;
  paint();
  var list = items(),
    target = liveTarget(state.selectedId),
    aim = state.view === 'aim',
    sizes = TEXT_SIZES[cfg.theme],
    departure = '',
    arrival = '',
    departureSub = '',
    arrivalSub = '',
    sub = '',
    note = '',
    count = '',
    eye = '',
    last = null,
    photo = { none: 1 },
    index = list.findIndex(function (p) {
      return p.id === state.selectedId;
    }),
    NBSP = '\u00a0';
  byId('vis').querySelector('span').textContent = state.view === 'aim' ? 'Map' : 'Finder';
  if (target && target.rec) {
    var pass = target.p,
      secondsLeft = Math.round((target.cp && target.cp.t ? target.cp.t - Date.now() : 0) / 1e3),
      aq = function (n) {
        return n >= 120
          ? Math.round(n / 60) + NBSP + 'min'
          : n < 60
            ? n + NBSP + 's'
            : '1' + NBSP + 'min' + (n > 60 ? NBSP + (n - 60) : '');
      };
    departure = target.name;
    /* One message: when it passes, then whether it can be seen. No slant distance (844 km) next to the altitude: nobody knows which one to read. */
    count =
      secondsLeft > 4
        ? 'Passes above you in ' + aq(secondsLeft)
        : secondsLeft < -4
          ? PHR('Just passed, {0} ago', aq(-secondsLeft))
          : 'Above you, right now';
    var loin = pass.el <= 10,
      pq = loin && secondsLeft > 4 ? Sky.sat(target, state.position, target.cp.t) : null;
    sub = loin
      ? secondsLeft <= 4
        ? 'It is already below the horizon.'
        : pq && pq.lit && Sky.sunAlt(state.position, target.cp.t) < -6
          ? 'You will be able to see it with the naked eye.'
          : 'It will pass without being visible to the naked eye.'
      : target.eye
        ? 'Visible to the naked eye, look towards ' + withArticle(pass.az) + '.'
        : target.dark
          ? 'Invisible: it is in the Earth’s shadow.'
          : 'Too high to be seen in daylight.';
    photo = showSatellitePhoto(target);
    setFigures([
      [formatNumber(pass.h) + NBSP + 'km', 'altitude'],
      [formatNumber(Math.round(pass.v / 100) * 100) + NBSP + 'km/h', 'speed'],
      [formatNumber((target.rec.no * 1440) / 6.2831853), 'orbits per day'],
    ]);
    var rgt = Satcat.info(target.id);
    if (rgt && rgt.sentence) note = rgt.sentence;
  } else if (target) {
    var m = enrich(target),
      now = nowPos(target),
      look = Sky.look(homePosition(), now.lat, now.lon, now.alt),
      route = routeOf(target, m),
      label =
        !target.type && !target.desc && IDENTITIES[target.id] && IDENTITIES[target.id].p
          ? 'Identifying'
          : displayName(target),
      airline =
        Col.al(target.call) && !Col.airlineCode(target)
          ? ''
          : airlineName(target.call) || m.air || (target.op ? airlineName(target.op + '1') : ''),
      flight = m.iata || target.call;
    m.route = route;
    fetchFlight(target, m);
    photo = m.photo;
    if (route) {
      var a = Sky.km(route.o.lat, route.o.lon, now.lat, now.lon),
        b = Sky.km(now.lat, now.lon, route.d.lat, route.d.lon),
        pc = Math.max(4, Math.min(96, (100 * a) / (a + b || 1))).toFixed(1) + '%';
      departure = route.o.n;
      arrival = route.d.n;
      departureSub = route.o.c;
      arrivalSub = route.d.c;
      byId('done').style.width = pc;
      byId('pl').style.left = pc;
      sub =
        (airline ? airline + ', ' : '') +
        (target.type && operates(target.type, Col.airlineCode(target))
          ? PHR('operated by {0}', AIRLINES[operates(target.type, Col.airlineCode(target))]) + ', '
          : '') +
        label;
    } else {
      departure = airline || label;
      sub = airline
        ? label + (flight ? ', flight ' + flight : '')
        : target.reg
          ? (target.sonde ? 'Number ' : 'Registration ') + target.reg
          : target.call;
      note = target.sonde
        ? target.vs > 1
          ? 'Rising, carried by the wind.'
          : target.vs < -1
            ? 'The balloon has burst, the probe is falling back.'
            : 'Drifting with the wind.'
        : route === null
          ? (!target.type && !target.reg && !target.call
              ? 'It flies without giving its registration.'
              : 'Unknown route.') + (target.blur ? '' : ' Heading ' + withArticle(target.track) + '.')
          : 'Looking for the route';
    }
    setFigures([
      [
        formatNumber(Math.round(now.alt / 10) * 10) + NBSP + 'm',
        target.vs > 1.5 ? 'climbing' : target.vs < -1.5 ? 'descending' : 'altitude',
      ],
      [target.blur ? '…' : formatNumber(target.gs * 1.852) + NBSP + 'km/h', target.blur ? 'being measured' : 'speed'],
      route
        ? [formatNumber(Sky.km(now.lat, now.lon, route.d.lat, route.d.lon)) + NBSP + 'km', 'to go']
        : [formatNumber(look.d, 1) + NBSP + 'km', 'from you'],
    ]);
    eye =
      'Look ' +
      (/^[eo]/.test(Sky.dir(look.az)) ? '¦to, before a vowel' : '¦to, masculine') +
      Sky.dir(look.az) +
      ', ' +
      (look.el > 70 ? 'almost above your head' : look.el > 45 ? 'high up' : look.el > 25 ? 'halfway up' : 'fairly low');
  } else {
    var progress,
      pn = outage(),
      off = !!pn,
      wait = Math.max(0, Math.ceil((state.notBefore - Date.now()) / 1e3)),
      next = nextPass(),
      lastOne = lastSeen(),
      nxs = state.passes.find(function (q) {
        return q.t > Date.now();
      });
    departure = pn === 'internet' ? 'No internet' : off ? 'Scan pending' : state.lastOk ? 'Clear skies' : 'One moment';
    count = 'Your circle: ' + cfg.radius + NBSP + 'km';
    var g0 = !off && state.lastOk ? ghost(lastOne) : null;
    if (g0) last = g0;
    sub =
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
      sub =
        (STATUS.n
          ? STATUS.n + (STATUS.n > 1 ? ' aircraft¦many' : ' aircraft¦one') + ' in the area, none near you. '
          : STATUS.rep > 1
            ? 'No aircraft within 110 km, checked with ' + STATUS.rep + ' services. '
            : 'No aircraft reported, but only one service is answering: some may be missing. ') + (nxs ? sub : '');
    if (!off && state.lastOk && next != null)
      departure =
        'In ' +
        (next < 60
          ? Math.max(1, Math.round(next)) + NBSP + 's'
          : Math.floor(next / 60) +
            NBSP +
            'min' +
            (Math.round(next % 60) > 4 ? NBSP + Math.min(59, Math.round(next % 60)) : ''));
    if (!off && state.lastOk) {
      var J = dayName();
      setFigures([
        [formatNumber(J.n), J.n > 1 ? 'passed today¦many' : 'passed today¦one'],
        [formatNumber(J.w), J.w > 1 ? 'new finds' : 'new find'],
        [J.m + NBSP + 'of' + NBSP + '3', 'missions'],
      ]);
    }
    if (lastOne && !off) {
      count = '';
      note =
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
  var zone = '';
  if (target && !target.rec && target.gs > 5) {
    var ec = gapTo(target),
      V0 = Col.get('v', target.id),
      dv = V0 && V0.d != null && Date.now() - V0.l < 12e5 ? V0.d : null;
    if (ec.t > 4)
      zone =
        'Will pass ' +
        sideText(ec.d) +
        ' in ' +
        (ec.t < 60 ? Math.round(ec.t) + NBSP + 's' : Math.round(ec.t / 60) + NBSP + 'min');
    else {
      var dm = Math.min(ec.d, dv == null ? 1e9 : dv);
      zone = 'Passed ' + sideText(dm);
    }
  }
  if (target && target.rec && target.cp && target.cp.t)
    zone =
      (Date.now() < target.cp.t ? 'Will pass ' : 'Passed ') +
      sideText(target.cp.d); /* The most useful first: where to look; tapping the line opens the viewfinder. */
  setText('znt', eye || zone);
  setText('zns', eye ? zone : '');
  if (target && !target.rec)
    count =
      list.length > 1
        ? index + 1 + ' of ' + list.length + ' in your circle' + (state.lastOk ? '' : ', updating…')
        : state.lastOk
          ? ''
          : 'Updating…';
  else if (target && list.length > 1) count = index + 1 + ' of ' + list.length + '. ' + count;
  document.body.className =
    't-' +
    cfg.theme +
    ' ' +
    state.view +
    (state.mapIsBig ? '' : ' compact') +
    (arrival ? '' : ' solo') +
    (target ? '' : ' empty') +
    (!target && !outage() && state.lastOk ? ' calm' : '');
  byId('grow').setAttribute('aria-label', state.mapIsBig ? 'Enlarge the map' : 'Reduce the map');
  if (!!(last && last.rec) !== ghostRequested) {
    ghostRequested = !!(last && last.rec);
    paint();
  }
  if (last) photo = last.rec ? showSatellitePhoto(last) : ghostPictures.m.photo || { none: 1 };
  setPhoto(target || last, photo);
  byId('pager').className = list.length > 1 ? '' : 'one';
  setText('count', count);
  var rz = target
    ? target.rec
      ? Game.r('s', target.id, Col.kind(target))
      : target.type
        ? Game.r('t', target.type)
        : 1
    : 0;
  byId('rz').hidden = rz < 2;
  if (rz > 1) {
    setText('rz', Game.NIV[rz].n);
    byId('rz').className = 'rb r' + rz;
  }
  setText('a1', departureSub);
  setText('a2', arrivalSub);
  setText('sub', sub);
  setText('note', note);
  followedLink = target;
  weather();
  if (arrival) {
    var G = { px: sizes.v, top: sizes.v, a: sizes.a, b: sizes.b, max: (innerWidth - 62) / 2 },
      gd = state.mapIsBig && !aim;
    if (gd && sizes.pad) G.max -= sizes.pad / 2;
    if (gd && sizes.bi) G.px = G.top = sizes.bi;
    if (gd && sizes.col) {
      G.px = G.top = sizes.col;
      G.max = innerWidth - 44;
    }
    setBigText(byId('c1'), departure, G);
    setBigText(byId('c2'), arrival, G);
  } else {
    setBigText(
      byId('c1'),
      departure,
      state.mapIsBig && !aim && sizes.pad ? Object.assign({}, sizes, { cut: sizes.pad }) : sizes,
    );
    setBigText(byId('c2'), '', sizes);
  }
  byId('title').setAttribute('aria-label', arrival ? PHR('From {0} to {1}', departure, arrival) : departure);
  if (!target && state.mapMode === 'route') {
    state.mapMode = 'circle';
    state.cameraGoal = null;
  }
  var mt = target && (state.flightDetails[target.id] || {}),
    bt =
      state.mapMode !== 'circle' && (state.mapMode !== 'route' || target.rec || mt.route || mt.trackSeen)
        ? 'Recenter'
        : target && (target.rec || mt.route || mt.trackSeen)
          ? 'Show the route'
          : '';
  setText('full', bt);
  resizeCanvas();
}
