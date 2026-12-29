/* Photos of the aircraft that passed, searched one at a time when a card shows up. */
import { byId, escapeHtml } from './base.js';
import { lastPass } from './cards.js';
import { details } from './details.js';
import { airlineOf, fullTitle, seenOnce } from './world.js';

/* "This is wrong": the picture disappears everywhere at once and the next one replaces it. */
export function wrong(photo, type, mode, u) {
  var V = Col.all('v');
  if (mode === '3d') Live.refuse(type);
  else {
    Rejected.image(u);
    Object.keys(V).forEach(function (i) {
      if (V[i].pic && Rejected.non(V[i].pic)) {
        delete V[i].pic;
        delete V[i].cr;
        delete V[i].link;
        ZENITH.forget(i);
      }
    });
  }
  Object.keys(Col.all('t')).forEach(function (k) {
    var e = Col.get('t', k);
    if (k === type || (e.im && Rejected.non(e.im))) Col.photo(k, '');
  });
  photoSeen = {};
  if (photo.plane) ZENITH.forget(photo.plane.id || photo.vid);
  photo.photo = null;
  photo.mode = '';
  photo.failedAt = '';
  Col.save();
  ZENITH.toast(mode === '3d' ? 'Model removed, here is a photo' : 'Photo removed, looking for the next one');
  photo.y = 0;
  details(photo);
}

/* Photos of the details, from the most faithful to the most general: the same as on the card (the aircraft that passed), then the airline, then the model. Livery chosen by hand: never the photo of another airline without saying so. */
export function freePhotos(request, type, airline) {
  var typeName = TYPES[type],
    entry = GLO[type],
    airlineLabel = airline && fullTitle(airline),
    id = request.plane && request.plane.id,
    passages = Col.all('v'),
    sources = [],
    non = function () {
      return Promise.reject();
    },
    caption = airlineLabel ? 'Same model, another airline' : 'Photo';
  if (
    request.photo &&
    !request.photo.none &&
    (request.photo.ex || !request.type || !neutral(type, airline)) &&
    !Rejected.non(request.photo.src)
  )
    sources.push(function () {
      return Promise.resolve(request.photo);
    });
  var L = Object.keys(passages)
    .filter(function (i) {
      return id ? i === id : passages[i].type === type && (!request.livree || Col.airlineCode(passages[i]) === airline);
    })
    .sort(function (a, b) {
      return (
        (Col.airlineCode(passages[b]) === airline) - (Col.airlineCode(passages[a]) === airline) ||
        !!passages[b].pic - !!passages[a].pic ||
        passages[b].l - passages[a].l
      );
    })
    .slice(0, 3);
  L.forEach(function (i) {
    sources.push(function () {
      return passages[i].pic
        ? Promise.resolve({ src: passages[i].pic, cr: passages[i].cr || 'Planespotters', link: passages[i].link })
        : planespottersPhoto(i);
    });
  });
  sources.push(
    function () {
      return airlineLabel && typeName ? ZENITH.commonsPhoto(airlineLabel, typeName[0], '', type) : non();
    },
    function () {
      return ZENITH.phototype(type, caption);
    },
    function () {
      return ZENITH.wiki(typeName && typeName[1], caption, type);
    },
    function () {
      return ZENITH.exact(type, caption);
    },
    function () {
      return ZENITH.wikiq(type, caption);
    },
    function () {
      return entry ? ZENITH.commonsPhoto(entry.f, entry.n, caption, type) : non();
    },
  );
  return sources;
}

function planespottersPhoto(id) {
  return /^[0-9a-f]{6}$/.test(id || '')
    ? ZENITH.get('https://api.planespotters.net/pub/photos/hex/' + id).then(function (j) {
        var f = (j.photos || []).find(function (f) {
          return (
            !Rejected.non((f.thumbnail_large || f.thumbnail).src) &&
            Media.photo(f.link, (Col.get('v', id) || {}).type, null, (Col.get('v', id) || {}).reg)
          );
        });
        if (!f) throw 0;
        var u = (f.thumbnail_large || f.thumbnail).src,
          cr = '© ' + f.photographer + ', Planespotters';
        Col.pic(id, u, cr, f.link);
        return { src: u, cr: cr, link: f.link };
      })
    : Promise.reject();
}

/* The photo found is kept: the small card shows the same as the large one. */
export function photoOf(x) {
  return rawPhotoOf(x).then(function (p) {
    if (x.k === 't') Col.photo(x.id, p.src, p.cr);
    return p;
  });
}

/* Small cards without a picture: the photo is searched when the card comes on screen, one at a time. */
var photoQueue = [];
var photoSeen = {};
var photoRunning = 0;
var photoObserver =
  window.IntersectionObserver &&
  new IntersectionObserver(
    function (L) {
      L.forEach(function (e) {
        if (!e.isIntersecting) return;
        photoObserver.unobserve(e.target);
        var t = typeOf(e.target);
        if (t && !photoSeen[t]) {
          photoSeen[t] = 1;
          photoQueue.push(t);
          nextPhoto();
        }
      });
    },
    { rootMargin: '300px' },
  );
function typeOf(b) {
  var c = b.dataset.ca;
  return c ? (c[0] === 't' ? c.slice(2) : '') : b.dataset.go === 'type' ? b.dataset.v : '';
}

function withoutPicture() {
  if (photoObserver && !byId('hg').hidden && !byId('hg').classList.contains('rv'))
    byId('hg')
      .querySelectorAll('.kc:not(.lk0)')
      .forEach(function (b) {
        var t = typeOf(b);
        if (t && (b.querySelector('.nw>.sil') || isBareLivery(b, t))) photoObserver.observe(b);
      });
}

/* Card of an airliner without a livery: only the photo of the aircraft that passed can replace the neutral model. */
function isBareLivery(b, t) {
  return b.querySelector('.nw>img') && Col.has('t', t) && neutral(t, lastPass(t));
}

function exactType(t) {
  var V = Col.all('v'),
    L = Object.keys(V)
      .filter(function (i) {
        return V[i].type === t && /^[0-9a-f]{6}$/.test(i);
      })
      .sort(function (a, b) {
        return V[b].l - V[a].l;
      })
      .slice(0, 3);
  return (function un() {
    var i = L.shift();
    return i ? planespottersPhoto(i).catch(un) : Promise.reject();
  })();
}

function nextPhoto() {
  if (photoRunning || !photoQueue.length) return;
  photoRunning = 1;
  var task = photoQueue.shift(),
    finished = function () {
      setTimeout(function () {
        photoRunning = 0;
        if (photoQueue.length) nextPhoto();
        else Col.flush();
      }, 350);
    };
  (MODELS[task] && neutral(task, lastPass(task)) ? exactType(task) : photoOf({ k: 't', id: task }))
    .then(function (photo) {
      var image = new Image();
      image.referrerPolicy = 'no-referrer';
      image.onload = function () {
        byId('hg')
          .querySelectorAll('.kc:not(.lk0)')
          .forEach(function (b) {
            var s =
              typeOf(b) === task &&
              (b.querySelector('.nw>.sil') || (isBareLivery(b, task) && b.querySelector('.nw>img')));
            if (s)
              s.outerHTML =
                '<span class="ph1"><img alt="" referrerpolicy="no-referrer" src="' +
                escapeHtml(photo.src) +
                '"></span>';
          });
        finished();
      };
      image.onerror = function () {
        Col.photo(task, '');
        finished();
      };
      image.src = photo.src;
    })
    .catch(finished);
}

var photoTimer = 0;
new MutationObserver(function () {
  clearTimeout(photoTimer);
  photoTimer = setTimeout(withoutPicture, 120);
}).observe(byId('hg'), { childList: true, subtree: true });

function rawPhotoOf(x) {
  var passage = seenOnce(x.id),
    non = function () {
      return Promise.reject();
    };
  var T = TYPES[passage.type],
    entry = GLO[passage.type],
    c = airlineOf(passage);
  if (passage.pic) return Promise.resolve({ src: passage.pic, cr: passage.cr || 'Planespotters' });
  return planespottersPhoto(passage.id)
    .catch(function () {
      return c && T ? ZENITH.commonsPhoto(c, T[0], '', passage.type) : non();
    })
    .catch(function () {
      return ZENITH.phototype(passage.type, 'Same model');
    })
    .catch(function () {
      return T ? ZENITH.wiki(T[1], 'Same model', passage.type) : non();
    })
    .catch(function () {
      return ZENITH.exact(passage.type, 'Same model');
    })
    .catch(function () {
      return ZENITH.wikiq(passage.type, 'Same model');
    })
    .catch(function () {
      return entry ? ZENITH.commonsPhoto(entry.f, entry.n, 'Same model', passage.type) : non();
    });
}
