/* A photo of this very aircraft, or of its type, never of another. */
import { cachePut, isGood, photoGet } from './cache.js';
import { httpGetJson } from './network.js';
import { render } from './sky-screen.js';
import { state } from './state.js';

/* Real photo: that very aircraft, otherwise same airline and model, otherwise same model. */
export function photo(plane, m) {
  function done(o) {
    m.photo = o;
    if (o.ex) Col.pic(plane.id, o.src, o.cr, o.link);
    render();
  }
  function planespotters(u, r) {
    return httpGetJson(u).then(function (j) {
      var f = (j.photos || []).find(function (f) {
        return !Rejected.non((f.thumbnail_large || f.thumbnail).src) && Media.photo(f.link, plane.type, r, plane.reg);
      });
      if (!f) throw 0;
      return {
        ex: 1,
        src: (f.thumbnail_large || f.thumbnail).src,
        cr: '© ' + f.photographer + ', Planespotters',
        link: f.link,
      };
    });
  }
  var type = TYPES[plane.type],
    airline = Col.al(plane.call) && !Col.airlineCode(plane) ? '' : airlineName(plane.call);
  (state.demoMode || /^so-/.test(plane.id)
    ? Promise.reject()
    : planespotters('https://api.planespotters.net/pub/photos/hex/' + plane.id)
  )
    .catch(function () {
      return Media.civilian(plane.reg) && !state.demoMode && !/^so-/.test(plane.id)
        ? planespotters('https://api.planespotters.net/pub/photos/reg/' + encodeURIComponent(plane.reg), plane.reg)
        : Promise.reject();
    })
    .catch(function () {
      return airline && type ? commonsPhoto(airline, type[0], '', plane.type) : Promise.reject();
    })
    .catch(function () {
      return phototype(plane.type, airline ? 'Same model, another airline' : 'Same model');
    })
    .catch(function () {
      return wikipediaPhoto(type && type[1], airline ? 'Same model, another airline' : 'Same model', plane.type);
    })
    .catch(function () {
      return exact(plane.type, 'Same model');
    })
    .catch(function () {
      return wikipediaSearch(plane.type, 'Same model');
    })
    .catch(function () {
      var g = GLO[plane.type];
      return g ? commonsPhoto(g.f, g.n, 'Same model', plane.type) : Promise.reject();
    })
    .then(done)
    .catch(function () {
      done({ none: 1 });
    });
}

export function commonsPhoto(airline, type, tag, code) {
  if (!airline) return Promise.reject();
  var key = 'cm4:' + airline + type,
    c = photoGet(key, 30 * 864e5);
  if (c) return Promise.resolve(c);
  var short = airline.replace(/ (Airlines|Airways|Air Lines|France|Europe|Malta|UK)$/, '');
  return httpGetJson(
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=' +
      encodeURIComponent(airline + ' ' + type + ' filetype:bitmap') +
      '&prop=imageinfo&iiprop=url%7Cextmetadata%7Csize&iiurlwidth=960',
  ).then(function (j) {
    var results = Object.values((j.query && j.query.pages) || {})
      .sort(function (a, b) {
        return a.index - b.index;
      })
      .filter(function (q) {
        var i = q.imageinfo && q.imageinfo[0];
        return (
          i &&
          !Rejected.non(i.thumburl || i.url) &&
          i.width > i.height * 1.25 &&
          i.width > 800 &&
          q.title.toLowerCase().indexOf(short.toLowerCase()) >= 0 &&
          Media.captionView(q.title, ((i.extmetadata && i.extmetadata.Categories) || {}).value, code)
        );
      });
    if (!results.length) throw 0;
    var i = results[0].imageinfo[0],
      e = i.extmetadata || {},
      a = String((e.Artist && e.Artist.value) || '')
        .replace(/<[^>]*>/g, '')
        .trim()
        .slice(0, 40),
      o = {
        src: i.thumburl || i.url,
        cr:
          (tag || 'Same airline and model') +
          '. © ' +
          (a || 'Wikimedia Commons') +
          ', ' +
          ((e.LicenseShortName && e.LicenseShortName.value) || ''),
        link: i.descriptionurl,
      };
    cachePut(key, isGood(o));
    return o;
  });
}

/* The checked photo of this model (photos.js). */
export function phototype(t, tag) {
  var n = PHOTOS[t];
  if (!n) return Promise.reject();
  var key = 'ph:' + n,
    c = photoGet(key, 90 * 864e5);
  if (c) return Promise.resolve(Object.assign(c, { cr: tag + '. ' + c.a }));
  return httpGetJson(
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&redirects=1&titles=' +
      'File%3A' +
      encodeURIComponent(n) +
      '&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=960',
  ).then(function (j) {
    var q = Object.values((j.query && j.query.pages) || {})[0],
      i = q && q.imageinfo && q.imageinfo[0];
    if (!i) throw 0;
    var e = i.extmetadata || {},
      a = String((e.Artist && e.Artist.value) || '')
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 40),
      o = {
        src: i.thumburl || i.url,
        a: '© ' + (a || 'Wikimedia Commons') + ', ' + ((e.LicenseShortName && e.LicenseShortName.value) || ''),
        link: i.descriptionurl,
      };
    cachePut(key, isGood(o));
    return Object.assign({}, o, { cr: tag + '. ' + o.a });
  });
}

/* Rare model: the exact name must be in the title of the image, and the rule of Media must accept it. */
export function exact(type, tag) {
  var g = GLO[type];
  if (!g || (FAM[type] && FAM[type].x)) return Promise.reject();
  var key = 'ex2:' + type,
    c = photoGet(key, 30 * 864e5);
  if (c) return c.none ? Promise.reject() : Promise.resolve(c);
  var w =
    g.n
      .split(' ')
      .filter(function (x) {
        return /\d/.test(x);
      })
      .slice(0, 1)[0] || g.n;
  return httpGetJson(
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=' +
      encodeURIComponent('intitle:"' + w + '" ' + g.f.replace(/ \(.*/, '') + ' filetype:bitmap') +
      '&prop=imageinfo&iiprop=url%7Cextmetadata%7Csize&iiurlwidth=960',
  ).then(function (j) {
    var results = Object.values((j.query && j.query.pages) || {})
      .sort(function (a, b) {
        return a.index - b.index;
      })
      .filter(function (q) {
        var i = q.imageinfo && q.imageinfo[0];
        return (
          i &&
          !Rejected.non(i.thumburl || i.url) &&
          i.width > i.height * 1.1 &&
          i.width > 600 &&
          Media.captionView(q.title, ((i.extmetadata && i.extmetadata.Categories) || {}).value, type)
        );
      });
    if (!results.length) {
      cachePut(key, { none: 1 });
      throw 0;
    }
    var i = results[0].imageinfo[0],
      e = i.extmetadata || {},
      a = String((e.Artist && e.Artist.value) || '')
        .replace(/<[^>]*>/g, '')
        .trim()
        .slice(0, 40),
      o = {
        src: i.thumburl || i.url,
        cr: tag + '. © ' + (a || 'Wikimedia Commons') + ', ' + ((e.LicenseShortName && e.LicenseShortName.value) || ''),
        link: i.descriptionurl,
      };
    cachePut(key, isGood(o));
    return o;
  });
}

/* code = expected type: the article of a family ("Boeing 737 Next Generation") often shows another model; the article or the image name has to name this one. Weather balloons: never a photo, they have their 3D model. */
export function wikipediaPhoto(title, tag, code) {
  if (!title || (code && FAM[code] && FAM[code].x)) return Promise.reject();
  tag = FAMW[title] || tag;
  var key = 'w4:' + (code || '') + tag + title,
    c = photoGet(key, 30 * 864e5);
  if (c) return Promise.resolve(c);
  return httpGetJson('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title)).then(
    function (article) {
      if (
        !article.thumbnail ||
        (code &&
          !FAM[code] &&
          !Media.titleMatches(decodeURIComponent(title), code) &&
          !Media.titleMatches(
            decodeURIComponent((article.originalimage || article.thumbnail).source.split('/').pop()),
            code,
          ))
      )
        throw 0;
      var small = article.thumbnail.source,
        w = article.originalimage ? article.originalimage.width : 0,
        o = {
          src: w > 960 && /\/\d+px-/.test(small) ? small.replace(/\/\d+px-/, '/960px-') : small,
          alt: small,
          cr: tag + ', Wikipedia',
          link: article.content_urls.mobile.page,
        };
      cachePut(key, isGood(o));
      return o;
    },
  );
}

/* Model with no article known in advance: first Wikipedia result, kept only if its title carries the name of the model. */
export function wikipediaSearch(text, tag) {
  var g = GLO[text];
  if (!g) return Promise.reject();
  if (FAM[text])
    return FAM[text].x ? Promise.reject() : commonsPhoto(FAM[text].q[0], FAM[text].q[1], FAM[text].ex, text);
  var key = 'w5:q' + text,
    c = photoGet(key, 30 * 864e5);
  if (c) return Promise.resolve(c);
  return httpGetJson(
    'https://en.wikipedia.org/w/api.php?action=query&format=json&generator=search&gsrlimit=3&gsrsearch=' +
      encodeURIComponent(g.f.replace(/ \(.*/, '') + ' ' + g.n + ' aircraft') +
      '&prop=pageimages%7Cinfo&inprop=url&piprop=thumbnail&pithumbsize=960',
  ).then(function (j) {
    var L = Object.values((j.query && j.query.pages) || {})
      .sort(function (a, b) {
        return a.index - b.index;
      })
      .filter(function (p) {
        return p.thumbnail && !Rejected.non(p.thumbnail.source) && Media.titleMatches(p.title, text);
      });
    if (!L.length) throw 0;
    var o = { src: L[0].thumbnail.source, cr: tag + ', Wikipedia', link: L[0].fullurl };
    cachePut(key, isGood(o));
    return o;
  });
}
