/* Picture of the chosen target: 3D model, photo or silhouette. */
import { SILHOUETTES, silhouetteKey, thumbnailFor } from '../hangar/silhouettes.js';
import { byId } from './base.js';
import { cfg, saveSettings } from './config.js';
import { setText } from './fitted-text.js';
import { httpGetJson } from './network.js';
import { wikipediaPhoto } from './photos.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { lightFor } from './weather.js';

/* The right livery if there is one, otherwise the aircraft in white; the photo only if no model exists. */
function model3dFor(t) {
  return dress(model3d(t.type, t.call) || whiteModel(t.type), t.type, t.call);
}

export function hasModel3d(t) {
  return !!(window.Plane && t && !t.rec && model3dFor(t));
}

var loadedPictures = {};
export function modelPicture(t, v) {
  var q = model3dFor(t),
    k = v + (t.id || '') + q.file;
  if (loadedPictures[k] && Plane.ciel()) return loadedPictures[k];
  /* The published thumbnail first: ready at once, same angle as the live model that follows. Nothing is drawn for nothing. */ var vg =
    v !== 'top' && thumbnailOf(t);
  if (vg) return vg;
  if (state.steppedAt + LiveView.CALM_MS > Date.now()) return loadedPictures[k] || null;
  /* Browsing from one to the next: nothing heavy. */ var u = Plane.get(v, q.def, q.file, lightFor(t));
  if (u) loadedPictures[k] = u;
  return u === null ? loadedPictures[k] || null : u;
}

export function thumbnailOf(t) {
  if (!t || t.rec || !t.type) return '';
  var a = Col.airlineCode(t);
  return thumbnailFor(
    t.type,
    neutral(t.type, a) && !MODELS[t.type].x ? 'BLC' : MODELS[t.type] && MODELS[t.type].x ? '' : a,
  );
}

function satImg(s) {
  var k = Col.kind(s);
  if (
    k === 'tiangong' &&
    !Live.esp().some(function (e) {
      return e.k === k;
    })
  )
    k = '';
  return k ? 'space/' + k + '-' + (s.p && s.p.lit ? 'sun' : 'shade') + '.webp' : '';
}

/* {src, d3, ph, both}: what to show for this target. */
function visual(t, ph, v) {
  var sp = t && t.rec ? satImg(t) : '',
    c = !!sp || hasModel3d(t),
    has = ph && !ph.none,
    nx = c && !t.rec && has && ph.ex && neutral(t.type, Col.airlineCode(t)),
    d = c && !nx && (cfg.img !== 'photo' || !ph || ph.none),
    s = d ? sp || modelPicture(t, v) : null;
  if (d && s === '') d = false;
  return {
    d3: d,
    src: d ? s : has ? ph.src : '',
    alt: !d && has ? ph.alt : '',
    ph: has ? ph : null,
    both: c && has && !nx,
    none: !d && ph && ph.none,
  };
}

var silhouetteCache = {};
function silhouetteUrl(ty) {
  var c = silhouetteKey(ty);
  return (
    silhouetteCache[c] ||
    (silhouetteCache[c] =
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -14 240 128"><g transform="rotate(58 50 50)" fill="#fff"><path d="' +
          SILHOUETTES[c] +
          '"/></g></svg>',
      ))
  );
}

export function setPhoto(target, photo) {
  var f = byId('ph'),
    image = byId('im'),
    shown = visual(target, photo, cfg.theme === 'livree' ? 'side' : 'q');
  if (shown.none && target && !target.rec && /affiche|livree|hublot/.test(cfg.theme)) {
    /* Neither 3D nor photo: the silhouette rather than an empty landscape. */ shown = {
      d3: 1,
      src: silhouetteUrl(target.type),
      none: false,
    };
  }
  f.className = shown.none || !target ? 'none' : (shown.d3 ? 'd3' : 'photo') + (shown.both ? ' has' : '');
  setText('cr', shown.ph && !shown.d3 ? shown.ph.cr : '');
  byId('cr').dataset.link = (shown.ph && shown.ph.link) || '';
  byId('tog').setAttribute('aria-label', shown.d3 ? 'Show the photo' : 'Show in 3D');
  showSkyModel(target, shown.d3 && !(cfg.img === 'photo' && !photo));
  /* Photo chosen but not there yet: the still 3D picture waits. */ var u = shown.src || '';
  if (image.dataset.u === u) return;
  image.dataset.u = u;
  image.className = '';
  image.dataset.alt = shown.alt || '';
  if (u) image.src = u;
  else image.removeAttribute('src');
}

// last move from one aircraft to another
export var skyModel = LiveView.create({
  box: function () {
    return byId('viv');
  },
  isAlive: function () {
    return true;
  },
  isReady: function () {
    return Plane.free();
  },
});
/** Live model of the Sky screen: only while the screen is in front and the map is not enlarged. */
function showSkyModel(target, wanted) {
  if (!window.Plane) return;
  var family = target && target.rec && window.Hangar && Hangar.cardFamily(Col.kind(target)),
    inFront =
      !state.onIsland &&
      byId('hg').hidden &&
      byId('set').hidden &&
      byId('po').hidden &&
      !document.body.classList.contains('aim'),
    model =
      wanted &&
      target &&
      state.mapIsBig &&
      inFront &&
      (target.rec ? family && !family.flat && { def: { x: family.k, rot: family.rot }, file: '' } : model3dFor(target));
  if (!model) return skyModel.hide();
  skyModel.show((target.id || '') + (model.def.x || model.def.m) + model.file, function () {
    return {
      def: model.def,
      file: model.file,
      light: family ? { el: target.p && target.p.lit ? 40 : 8, az: 50, cloud: 0, rain: false } : lightFor(target),
      options: {
        eco: 1,
        space: !!family,
        yaw: 0.77,
        pit: 0.1,
        zoom: 1.25,
        tap: function () {
          byId('im').onclick();
        },
      },
    };
  });
}

function switchPicture() {
  cfg.img = cfg.img === 'photo' ? '3d' : 'photo';
  saveSettings(false);
  render();
}

byId('tog').setAttribute('aria-label', 'Switch between 3D and photo');

byId('tog').onclick = function (e) {
  e.stopPropagation();
  switchPicture();
};

window.__plane3d = function () {
  if (state.position) render();
};

var satellitePhotos = {};
export function showSatellitePhoto(satellite) {
  var article =
    satellite.name === 'ISS'
      ? 'International_Space_Station'
      : satellite.name === 'Tiangong station'
        ? 'Tiangong_space_station'
        : /Hubble/.test(satellite.name)
          ? 'Hubble_Space_Telescope'
          : /STARLINK/.test(satellite.raw)
            ? 'Starlink'
            : /R\/B/.test(satellite.raw)
              ? 'Upper_stage'
              : null;
  if (!article) return { none: 1 };
  if (!(article in satellitePhotos)) {
    satellitePhotos[article] = null;
    wikipediaPhoto(article, satellite.big ? 'Photo' : 'Illustration')
      .then(function (o) {
        satellitePhotos[article] = o;
        render();
      })
      .catch(function () {
        satellitePhotos[article] = { none: 1 };
        render();
      });
  }
  return satellitePhotos[article];
}

/* Photo of the unlocked aircraft that do not have one yet. */
export function fillPics() {
  var V = Col.all('v'),
    L = Object.keys(V)
      .filter(function (k) {
        return !V[k].pic && !V[k].nopic && /^[0-9a-f]{6}$/.test(k);
      })
      .slice(0, 40);
  (function go() {
    var k = L.shift();
    if (!k) return;
    httpGetJson('https://api.planespotters.net/pub/photos/hex/' + k)
      .then(function (j) {
        var f = (j.photos || []).find(function (f) {
          return Media.photo(f.link, V[k].type, null, V[k].reg);
        });
        if (f) Col.pic(k, (f.thumbnail_large || f.thumbnail).src, '© ' + f.photographer + ', Planespotters', f.link);
      })
      .catch(function () {})
      .then(function () {
        setTimeout(go, 900);
      });
  })();
}
