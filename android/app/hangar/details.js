/* Page of a type or of a space object. */
import { BACK_ICON, byId, escapeHtml } from './base.js';
import { lastPass, times, viewWith } from './cards.js';
import { airlines, shownName } from './catalog.js';
import { explain, factSheet, figures, isGeneric, rarityLine, specBlock } from './facts.js';
import { LIGHTS, SPACE_LIGHTS, light, sceneBackground, spaceItem } from './lights.js';
import { title } from './list.js';
import { goBack } from './navigation.js';
import { freePhotos, wrong } from './photos.js';
import { cardFamily } from './rows.js';
import { silhouette, thumbnailFor } from './silhouettes.js';
import { state } from './state.js';
import { fullTitle } from './world.js';

/* Not seen yet: greyed preview and nothing else. */
function closing(request) {
  state.drawToken++;
  window.Plane && window.Plane.stop();
  var page = byId('hg'),
    type = request.type,
    ttl,
    thumbnail,
    silhouetteName = '',
    what,
    next = null,
    e,
    maxElevation = 90;
  if (request.sid) {
    var so = ZENITH.sats().find(function (x) {
      return x.id === request.sid;
    });
    if (so && so.rec && ZENITH.me()) maxElevation = Game.maxEl(so, ZENITH.me().lat);
    e = cardFamily(request.esp);
    ttl = request.nm || e.n;
    thumbnail = e.flat ? '' : 'espace/' + e.k + '-soleil.webp';
    silhouetteName = silhouette('*');
    what = 'It unlocks';
    next = ZENITH.passes().find(function (z) {
      return z.id === request.sid && z.t > Date.now();
    });
  } else {
    ttl = shownName(type);
    thumbnail = (request.cie && thumbnailFor(type, request.cie)) || thumbnailFor(type);
    silhouetteName = silhouette(type);
    what = 'It unlocks';
  }
  page.className = 'page fi closed';
  page.innerHTML =
    '<div id="hv"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    '</button>' +
    (thumbnail ? '<img alt="Greyed preview" src="' + thumbnail + '">' : silhouetteName) +
    '</div><div class="ft"><h2><span class="big" id="hh"></span></h2><p class="su">Not seen yet</p>' +
    rarityLine(request.sid ? 's' : 't', request.sid || type, request.esp) +
    '<p class="nt">' +
    (!request.sid && unfindable(type)
      ? unfindable(type) === 'fini'
        ? 'It no longer flies: every one has been retired. It is left out of what you still have to find.'
        : 'None has been picked up in the worldwide aircraft database: you have almost no chance of coming across it. It is left out of what you still have to find.'
      : what + ' when it passes within ' + ZENITH.cfg.radius + ' km' + (request.sid ? ', day or night.' : '.')) +
    '</p>' +
    (maxElevation < 89
      ? '<p class="nt">Its orbit never passes above your position. You would have to travel closer to the equator.</p>'
      : '') +
    (next ? '<p class="nt"><b>Next chance ' + ZENITH.when(next.t) + ', ' + ZENITH.sideText(next.d) + '.</b></p>' : '') +
    '</div>';
  title('hh', ttl);
  byId('hv').style.background = '#1b2226';
  byId('hb').onclick = goBack;
  page.scrollTop = 0;
}

/* Family without a known model: what it is, what is known of the aircraft that passed, and what is not. */
function ofType(o, t) {
  var V = Col.all('v'),
    i =
      (o.plane && o.plane.id) ||
      Object.keys(V)
        .filter(function (k) {
          return V[k].type === t;
        })
        .sort(function (a, b) {
          return V[b].l - V[a].l;
        })[0];
  return i
    ? { id: i, reg: (o.plane && o.plane.reg) || (V[i] || {}).reg || '', desc: (o.plane && o.plane.desc) || '' }
    : null;
}

function familyOf(o, t) {
  var f = FAM[t],
    v = ofType(o, t),
    r = (v && v.reg) || '';
  return (
    '<p class="nt">' +
    escapeHtml(f.t) +
    '</p>' +
    (f.x
      ? '<p class="nt">On the 3D model, the probe is enlarged eight times and the string shortened so you can see them. The parachute colours are an example.</p>'
      : '') +
    (v && !f.x
      ? '<p class="nt" id="fmo">Exact model: unknown. The world database only gives the family' +
        (r ? ' of ¦belonging' + escapeHtml(r) : '') +
        '.</p>'
      : '') +
    (microlightSign(r)
      ? '<p class="nt">' + escapeHtml(r) + ' is its radio callsign: in France, microlight callsigns start with F-J.</p>'
      : '')
  );
}

function exactModel(o, t, my) {
  var v = ofType(o, t);
  if (!v || FAM[t].x) return;
  function explain(n) {
    if (my === state.drawToken && byId('fmo')) byId('fmo').innerHTML = '<b>Exact model: ' + escapeHtml(n) + '</b>';
  }
  if (v.desc && !/^(ultra ?light|microlight|glider|balloon|ulac|glid|ball)/i.test(v.desc)) explain(v.desc);
  else
    ZENITH.modelOf(v.id)
      .then(explain)
      .catch(function () {});
}

function registry(o, my, empty) {
  if (empty)
    Satcat.un(o.sid, ZENITH.get)
      .then(function () {
        if (my === state.drawToken) details(o);
      })
      .catch(function () {
        if (my === state.drawToken && byId('rgo'))
          byId('rgo').textContent = 'The space object registry is not answering for now.';
      });
  else if (!Satcat.info(o.sid).stage)
    Satcat.operatorOf(o.sid, ZENITH.get)
      .then(function (n) {
        if (n && my === state.drawToken && byId('rgo')) byId('rgo').textContent = 'Operator: ' + n + ' (SatNOGS DB).';
      })
      .catch(function () {});
}

/* Paints to choose from for an aircraft without an airline. */
function windowStyles(t, mode) {
  var L = t && mode === '3d' && Col.has('t', t) && MODELS[t] && MODELS[t].x && STYLES[t];
  if (!L || !L.length) return '';
  var s = styleOf(t);
  return (
    '<h3>Paint</h3><div class="chp" id="hst">' +
    L.concat([{ k: '', n: 'Original' }])
      .map(function (z) {
        return (
          '<button data-st="' +
          escapeHtml(z.k) +
          '" class="' +
          ((s ? s.k : '') === z.k ? 'on' : '') +
          '">' +
          escapeHtml(LG === 'fr' ? z.n : z.k ? z.en || z.n : 'Original') +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}

export function details(request) {
  if (request.sid ? !Col.has('s', request.sid) : request.lock || (request.type && !Col.has('t', request.type)))
    return closing(request);
  state.drawToken++;
  var token = state.drawToken,
    page = byId('hg'),
    type = request.type,
    detail,
    file = '',
    object = request.esp && cardFamily(request.esp),
    airlinesSeen,
    specs = '',
    links = '',
    ttl,
    sub = '',
    choices = '',
    scenery = '',
    near = false,
    airline = request.cie,
    plane = request.plane;
  if (object) {
    if (!object.flat) detail = { x: object.k, rot: object.rot };
    ttl = request.nm || object.n;
    var entry = Col.get('s', request.sid);
    var gx = request.sid && isGeneric(object);
    sub =
      [!gx && request.nm && request.nm !== object.n ? object.s : '', entry ? times(entry) : '']
        .filter(Boolean)
        .join(', ') || object.s;
    if (gx) sub = sub.charAt(0).toUpperCase() + sub.slice(1);
    var register = request.sid && isGeneric(object) ? Satcat.info(request.sid) : null;
    specs =
      request.sid && isGeneric(object)
        ? '<div id="rgs">' +
          (register || object.g ? specBlock(figures(object, register)) : '') +
          '</div><p class="nt" id="rgo"></p><p class="nt">' +
          escapeHtml(explain(object)) +
          '</p>'
        : specBlock(object.spec);
    links =
      '<button class="btn" data-w="' +
      escapeHtml(
        register && register.f
          ? 'rocket ' + register.f.n
          : !object.g && request.sid && isGeneric(object) && request.nm && !/[Rr]ocket stage|^Centaur/.test(request.nm)
            ? request.nm
            : object.w,
      ) +
      '">' +
      (register && register.f
        ? 'Rocket: ' + escapeHtml(register.f.n) + ' on Wikipedia'
        : !object.g && request.sid && isGeneric(object) && request.nm && !/[Rr]ocket stage|^Centaur/.test(request.nm)
          ? 'Search on Wikipedia'
          : 'Read the Wikipedia article') +
      '</button>';
    if (request.sid && isGeneric(object))
      setTimeout(function () {
        registry(request, token, !register);
      }, 0);
    var nx = ZENITH.passes().find(function (z) {
      return z.id === request.sid && z.t > Date.now();
    });
    if (nx) sub += '. Next pass ' + ZENITH.when(nx.t);
    if (entry && entry.d != null) scenery = 'Passed ' + ZENITH.sideText(entry.d) + ' at its closest';
  } else {
    var L1 = airlines(type),
      met = L1.filter(function (a) {
        return Col.has('p', a + '-' + type);
      });
    if (airline === undefined) airline = request.cie = lastPass(type) || met[0] || viewWith(type);
    airline = sureAirline(type, airline);
    var m = dress(model3d(type, airline ? airline + '1' : '') || whiteModel(type), type),
      isWhite = m && m.whiteModel;
    if (m) {
      detail = m.def;
      file = m.file;
      near = m.near;
    }
    ttl = shownName(type);
    sub = airline
      ? fullTitle(airline) +
        (operates(type, airline) ? ', ' + PHR('operated by {0}', fullTitle(operates(type, airline))) : '')
      : '';
    var ct = Col.get('t', type);
    sub = [sub, plane ? '' : times(ct)].filter(Boolean).join(', ');
    if (plane) sub = [sub, plane.reg].filter(Boolean).join(', ');
    var vz = plane && Col.get('v', plane.id || request.vid);
    if (vz && vz.d != null) scenery = 'Passed ' + ZENITH.sideText(vz.d);
    var spec = SPEC[type],
      real = MODELS[type] && MODELS[type].real,
      cells = [];
    if (spec) {
      cells.push(
        [spec[0], /\d/.test(spec[0]) ? 'seats' : 'use'],
        [ZENITH.fr(spec[1]) + ' km/h', 'cruise'],
        [ZENITH.fr(spec[2]) + ' km', 'range'],
        [String(spec[3]), 'first flight'],
      );
    }
    if (real)
      cells.push(
        [ZENITH.fr(real[0], 1) + ' m', 'length'],
        [ZENITH.fr(real[1], 1) + ' m', GLO[type] && GLO[type].c === 'H' ? 'rotor' : 'wingspan'],
      );
    if (!spec && kindOf(type)) cells.push([kindOf(type), 'engines¦type']);
    if (FAM[type]) cells = FAM[type].s;
    specs = cells.length ? specBlock(cells) : '';
    if (FAM[type]) specs = familyOf(request, type) + specs;
    if (met.length > 1)
      choices =
        '<h3>Liveries seen</h3><div class="chp">' +
        met
          .map(function (a) {
            return (
              '<button data-c="' +
              a +
              '" class="' +
              (a === airline || paintOf(type, airline) === a ? 'on' : '') +
              '">' +
              escapeHtml(CIE[a][0]) +
              '</button>'
            );
          })
          .join('') +
        '</div>';
    if (plane) {
      links +=
        '<button class="btn main" data-u="https://www.flightradar24.com/' +
        encodeURIComponent(plane.call || plane.reg || '') +
        '">Follow this flight on Flightradar24</button>';
      if (plane.reg)
        links +=
          '<button class="btn" data-u="https://www.flightradar24.com/data/aircraft/' +
          encodeURIComponent(plane.reg.toLowerCase()) +
          '">History of ' +
          escapeHtml(plane.reg) +
          '</button>';
    }
    if (!plane && FAM[type]) {
      var dv = ofType(request, type);
      if (FAM[type].x) {
        if (dv && dv.reg)
          links +=
            '<button class="btn" data-u="https://' +
            (FAM[type].x > 1 ? 'amateur.' : '') +
            'sondehub.org/' +
            encodeURIComponent(dv.reg) +
            '">Its track on SondeHub</button>';
      } else if (dv && dv.reg)
        links +=
          '<button class="btn" data-u="https://www.flightradar24.com/data/aircraft/' +
          encodeURIComponent(dv.reg.toLowerCase()) +
          '">History of ' +
          escapeHtml(dv.reg) +
          '</button>';
    }
    if (airline && AIRLINES[airline])
      links +=
        '<button class="btn" data-ci="' +
        airline +
        '">Show the airline ' +
        escapeHtml(fullTitle(airline)) +
        '</button>';
    if (!TYPES[type])
      links += '<button class="btn" data-w="' + escapeHtml(shownName(type)) + '">Search on Wikipedia</button>';
    else links += '<button class="btn" data-w="' + escapeHtml(TYPES[type][1]) + '">Read the Wikipedia article</button>';
  }
  if (plane && !object && detail && detail.x) {
    var cs = dress({ def: MODELS[type] }, type, plane.call);
    if (cs) detail = cs.def;
  }
  airlinesSeen = light(
    plane ? plane.track : 200,
  ); /* sw: the 3D / Photo switch only exists if the 3D is the right one. Without its colours in 3D: the photo alone, and the white model only if no photo is found. */
  var has = !!detail,
    isNeutral = has && !object && !!type && neutral(type, airline),
    sw = has && !isNeutral,
    mode = isNeutral ? (request.withoutPhoto ? '3d' : 'photo') : request.mode || (has ? '3d' : 'photo');
  if (!has) mode = 'photo';
  page.className = 'page fi';
  page.innerHTML =
    '<div id="hv"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    '</button><p id="hm"></p>' +
    (sw
      ? '<div class="opt" id="hp"><button data-m="3d" class="' +
        (mode === '3d' ? 'on' : '') +
        '">3D</button><button data-m="photo" class="' +
        (mode === 'photo' ? 'on' : '') +
        '">Photo</button></div>'
      : '') +
    '</div><div class="ft"><h2><span class="big" id="hh"></span></h2><p class="su">' +
    escapeHtml(sub) +
    '</p>' +
    (object
      ? request.sid
        ? rarityLine('s', request.sid, request.esp) + factSheet('s', request.sid, request.esp)
        : ''
      : (scenery ? '<p class="su">' + escapeHtml(scenery) + '</p>' : '') +
        (type ? rarityLine('t', type) + windowStyles(type, mode) + specs + factSheet('t', type) : '')) +
    (isWhite && mode === '3d'
      ? '<p class="nt">' +
        (airline
          ? 'The colours of ' + escapeHtml(fullTitle(airline)) + ' do not exist in 3D yet: '
          : 'Unknown airline: ') +
        'model shown in white.</p>'
      : near
        ? '<p class="nt">3D model of a similar aircraft. The photo shows the right one.</p>'
        : FAM[type]
          ? ''
          : ((isNeutral && mode === 'photo') || !has) && !object
            ? '<p class="nt">No faithful 3D yet ' +
              (airline ? 'in this airline’s colours' : 'for this aircraft') +
              ': here is a photo.</p>'
            : '') +
    (object || !type ? specs : '') +
    choices +
    (mode === '3d'
      ? '<h3>Scenery</h3><div class="chp" id="hu">' +
        (object ? SPACE_LIGHTS : LIGHTS)
          .map(function (z) {
            return (
              '<button data-l="' +
              z[0] +
              '" class="' +
              ((object ? state.chosenSpaceLight : state.chosenLight) === z[0] ? 'on' : '') +
              '">' +
              z[1] +
              (z[0] === 'now' && ZENITH.weather.ok ? ' (' + ZENITH.weather.txt.toLowerCase() + ')' : '') +
              '</button>'
            );
          })
          .join('') +
        '</div>'
      : '') +
    (links ? '<h3>Go further</h3>' + links : '') +
    (!object && type && !(FAM[type] && FAM[type].x)
      ? '<button class="btn report" id="hfx"' +
        (mode === '3d' ? '' : ' hidden') +
        '>' +
        (mode === '3d' ? 'This model is wrong' : 'This photo is wrong') +
        '</button>'
      : '') +
    '</div>';
  if (byId('hfx'))
    byId('hfx').onclick = function () {
      wrong(request, type, mode, request.failedAt);
    };
  if (FAM[type]) exactModel(request, type, token);
  title('hh', ttl);
  page.querySelectorAll('.chp').forEach(function (z) {
    var b = z.querySelector('.on');
    if (b) z.scrollLeft = b.offsetLeft - z.offsetWidth / 2 + b.offsetWidth / 2;
  });
  var frame = byId('hv');
  frame.style.background = mode === '3d' ? sceneBackground(airlinesSeen, !!object) : '#0c1a1f';
  if (mode !== '3d') frame.className = 'ph';
  if (mode !== '3d' || object || (airlinesSeen && airlinesSeen.el < -2)) frame.dataset.isDark = 1;
  state.darkTop = true;
  ZENITH.paint();
  byId('hb').onclick = goBack;
  /* While searching: the picture of the model (white if the livery is missing, never another airline) or the silhouette, sharp at once, without a spinner; the text only comes if it lasts. Never an empty frame. */
  var gx3 = type && MODELS[type] && MODELS[type].x,
    standIn = object ? '' : isNeutral || isWhite ? thumbnailFor(type, 'BLC') : thumbnailFor(type, gx3 ? '' : airline),
    waiting = document.createElement('div');
  waiting.className = 'hat';
  waiting.innerHTML =
    (standIn
      ? '<img alt="" src="' + standIn + '">'
      : '<span class="fsil">' + silhouette(object ? '*' : type) + '</span>') + '';
  frame.insertBefore(waiting, frame.firstChild);
  byId('hm').setAttribute('role', 'status');
  function say(x) {
    setTimeout(function () {
      if (
        token === state.drawToken &&
        waiting.isConnected &&
        !waiting.classList.contains('fin') &&
        byId('hm') &&
        !byId('hm').textContent
      )
        byId('hm').textContent = x;
    }, 2500);
  }
  function ready() {
    waiting.classList.add('fin');
    setTimeout(function () {
      waiting.remove();
    }, 470);
  }
  if (mode === '3d') {
    say('Loading the model…');
    window.Plane.live(frame, detail, file, object ? spaceItem() : airlinesSeen, {
      space: !!object,
      decor: 1,
      pit: object ? 0.14 : 0.045,
    })
      .then(function (r) {
        if (token !== state.drawToken) return;
        ready();
        byId('hm').textContent = r ? 'Drag to turn, pinch to zoom' : '';
        setTimeout(function () {
          if (token === state.drawToken && byId('hm')) byId('hm').textContent = '';
        }, 2600);
      })
      .catch(function () {
        if (token !== state.drawToken) return;
        request.mode = 'photo';
        request.offline = 1;
        request.withoutPhoto = 0;
        ZENITH.toast('3D model unavailable offline');
        details(request);
      });
  } else {
    window.Plane && window.Plane.stop();
    say('Looking for a photo…');
    var sources = object
        ? [
            function () {
              return ZENITH.wiki(object.w, 'Photo');
            },
          ]
        : freePhotos(request, type, airline),
      sourceIndex = 0;
    /* Colours missing in 3D: only the photo of this aircraft, or of its airline on this model, is better than the white model. */ if (
      isNeutral &&
      !request.offline
    )
      sources = sources.slice(0, sources.length - 5);
    /* An image that does not load counts as missing. After 3 s without an answer the next source starts too, but none is dropped: the search always goes to the end. After 6 s, a line says the search goes on. Everything failed: the 3D model, otherwise the silhouette and "Try again". */
    var seen = false,
      enc = 0,
      dead = setTimeout(function () {
        if (token !== state.drawToken || seen || !standIn) return;
        byId('hm').textContent = 'Still looking for a photo, here is the model meanwhile';
      }, 6000);
    function emptyText() {
      if (token !== state.drawToken || seen) return;
      seen = true;
      clearTimeout(dead);
      if (has && !request.offline) {
        if (isNeutral) request.withoutPhoto = 1;
        else {
          request.mode = '3d';
          ZENITH.toast('No photo for now: here is the 3D model');
        }
        details(request);
        return;
      }
      waiting.classList.add('sans');
      byId('hm').innerHTML = 'Photo unavailable for now <button id="hre">Try again</button>';
      byId('hre').onclick = function () {
        request.offline = 0;
        request.withoutPhoto = 0;
        details(request);
      };
    }
    (function attempt() {
      if (token !== state.drawToken || seen) return;
      if (sourceIndex >= sources.length) {
        if (!enc) emptyText();
        return;
      }
      var gone = false,
        own = true,
        timer = setTimeout(nextPart, 3000);
      enc++;
      function nextPart() {
        if (gone) return;
        gone = true;
        clearTimeout(timer);
        attempt();
      }
      function rate() {
        if (own) {
          own = false;
          enc--;
        }
        if (gone) {
          if (sourceIndex >= sources.length && !enc) emptyText();
        } else nextPart();
      }
      sources[sourceIndex++]()
        .then(function (photo) {
          if (token !== state.drawToken || seen) return;
          var image = new Image();
          image.alt = ttl;
          image.referrerPolicy = 'no-referrer';
          image.onload = function () {
            if (token !== state.drawToken || seen) return;
            seen = true;
            clearTimeout(dead);
            clearTimeout(timer);
            frame.insertBefore(image, frame.firstChild);
            ready();
            request.failedAt = photo.src;
            if (byId('hfx')) byId('hfx').hidden = false;
            byId('hm').textContent = '';
            var b = document.createElement('button');
            b.className = 'hc';
            b.textContent = photo.cr || 'Photo';
            b.onclick = function () {
              if (photo.link) N.open(photo.link);
            };
            frame.appendChild(b);
          };
          image.onerror = function () {
            if (photo.alt && image.src !== photo.alt) {
              image.src = photo.alt;
              return;
            }
            rate();
          };
          image.src = photo.src;
        })
        .catch(rate);
    })();
  }
  page.scrollTop = request.y || 0;
}
