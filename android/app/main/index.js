/* The app. window.ZENITH is what the other scripts may use. */
import { awayPasses, awayPeriod, catchUp, showAwayPasses } from './away.js';
import { byId, escapeHtml, formatNumber, native, toast } from './base.js';
import { badgeDot, collect, present, propose } from './collecting.js';
import { cfg } from './config.js';
import { metresText, sideText } from './distances.js';
import { TEXT_SIZES, setBigText } from './fitted-text.js';
import { heavens, upcoming } from './heavens.js';
import { project, tiles } from './map-camera.js';
import { httpGetJson } from './network.js';
import { unseen } from './passes.js';
import { commonsPhoto, exact, phototype, wikipediaPhoto, wikipediaSearch } from './photos.js';
import { ingest, model, repair } from './planes.js';
import { homePosition, nowPos } from './position.js';
import { regionAt } from './regions.js';
import { flightOf, itinerary, routeOf } from './routes.js';
import { satAll } from './satellites.js';
import { settings } from './settings.js';
import { choose } from './sky-actions.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { around, displayName, items, nearest, sorted } from './targets.js';
import { THEMES, clearPictures, paint, setTheme } from './themes.js';
import { WEATHER, lightFor, skies } from './weather.js';
import { showWelcome } from './welcome.js';
import { dayAndTime, withArticle } from './words.js';
import './cache.js';
import './gliders.js';
import './services.js';
import './balloons.js';
import './read-sky.js';
import './languages.js';
import './pictures.js';
import './map.js';
import './map-tiles.js';
import './viewfinder.js';
import './gestures.js';
import './start.js';
import './settings-rows.js';
import './services-page.js';
import './life.js';
import './demo.js';
import './island.js';

window.ZENITH = {
  present: present,
  propose: propose,
  badgeDot: badgeDot,
  sideText: sideText,
  metresText: metresText,
  me: homePosition,
  get: httpGetJson,
  esc: escapeHtml,
  fr: formatNumber,
  name: displayName,
  wiki: wikipediaPhoto,
  wikiq: wikipediaSearch,
  modelOf: model,
  commonsPhoto: commonsPhoto,
  phototype: phototype,
  exact: exact,
  forget: function (id) {
    if (state.flightDetails[id]) state.flightDetails[id].photo = null;
  },
  sats: function () {
    return state.satellites;
  },
  satAll: function () {
    return satAll;
  },
  around: around,
  catchUp: catchUp,
  nearest: nearest,
  abs: function () {
    return { l: awayPasses, i: awayPeriod };
  },
  absSeen: function () {
    state.shown = awayPeriod.n;
  },
  planes: function () {
    return sorted();
  },
  light: function (tr) {
    return lightFor({ track: tr || 0 });
  },
  weather: WEATHER,
  toast: toast,
  paint: function () {
    state.skyKey = '';
    paint();
  },
  redraw: function () {
    if (state.position) render();
  },
  big1: setBigText,
  FIT: TEXT_SIZES,
  cfg: cfg,
  upcoming: function () {
    return upcoming;
  },
  json: httpGetJson,
  passes: function () {
    return state.passes;
  },
  visibleOnes: function () {
    return state.visibleOnes;
  },
  when: dayAndTime,
  le: withArticle,
  select: choose,
};

window.__updated = function () {
  Updates.badge();
  if (!byId('set').hidden && (state.settingsPage === 'updates' || !state.settingsPage)) {
    var y = byId('set').scrollTop;
    settings();
    byId('set').scrollTop = y;
  }
};

window.__collect = collect;

window.__here = function (t) {
  state.lastUp = t;
};

window.__away = showAwayPasses;

window.__dbg = {
  heavens: heavens,
  regionAt: regionAt,
  unseen: function (L) {
    state.passes = L;
    unseen();
    return cfg.passes;
  },
  skies: skies,
  flightOf: flightOf,
  itinerary: itinerary,
  ingest: ingest,
  collect: collect,
  repair: repair,
  planes: state.planes,
  get mode() {
    return state.mapMode;
  },
  nowPos: nowPos,
  size: function () {
    return [state.canvasWidth, state.canvasHeight];
  },
  items: items,
  meta: function () {
    return state.flightDetails;
  },
  routeOf: routeOf,
  WEATHER: WEATHER,
  P: project,
  setTheme: setTheme,
  get s() {
    return {
      me: state.position,
      cam: state.camera,
      goal: state.cameraGoal,
      tiles: tiles,
      sel: state.selectedId,
      view: state.view,
      planes: state.planes,
      sats: state.satellites,
      visibleOnes: state.visibleOnes,
      passes: state.passes,
      cfg: cfg,
      hits: state.tapTargets,
    };
  },
};

if (/^altitude$/.test(cfg.theme)) cfg.theme = 'affiche';

if (
  !THEMES.some(function (t) {
    return t[0] === cfg.theme;
  })
)
  cfg.theme = 'ciel';

document.body.className = 't-' + cfg.theme + ' map';

clearPictures();

showWelcome();

try {
  if (sessionStorage.getItem('regl')) {
    sessionStorage.removeItem('regl');
    settings();
  }
} catch (e) {}

try {
  var savedPosition = JSON.parse(native.lastPos());
  if (savedPosition) window.__loc(savedPosition);
} catch (e) {}

showAwayPasses();

native.follow();

window.__target();

Updates.badge();

Live.check();

setTimeout(catchUp, 1500);

setTimeout(Updates.check, 4000);

setInterval(function () {
  if (state.active) Updates.check();
}, 18e4);
