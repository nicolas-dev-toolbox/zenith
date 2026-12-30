/* Page of a type or of a space object. */
import { BACK_ICON, byId, escapeHtml } from './base.js';
import { lastPass, times, viewWith } from './cards.js';
import { SPACE_OBJECTS, airlines, modelName, shownName } from './catalog.js';
import { aboutHtml, explain, factSheet, figures, isGeneric, rarityLine, skyFacts, specBlock } from './facts.js';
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
    e = objectOf(request);
    ttl = request.nm || e.n;
    thumbnail = e.flat ? '' : 'space/' + modelName(e) + '-sun.webp';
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
      : e && e.own
        ? /^met:/.test(request.sid)
          ? e.s +
            '. It unlocks when one crosses your sky at night, high enough to be seen. Cameras all over the world record them; the card arrives the next day.'
          : e.s + '. It unlocks if it is above your horizon when it passes.'
        : what + ' when it passes within ' + ZENITH.cfg.radius + ' km' + (request.sid ? ', day or night.' : '.')) +
    '</p>' +
    (maxElevation < 89
      ? '<p class="nt">Its orbit never passes above your position. You would have to travel closer to the equator.</p>'
      : '') +
    (e && e.own ? aboutHtml(e) : '') +
    (next ? '<p class="nt"><b>Next chance ' + ZENITH.when(next.t) + ', ' + ZENITH.sideText(next.d) + '.</b></p>' : '') +
    '</div>';
  title('hh', ttl);
  byId('hv').style.background = '#1b2226';
  byId('hb').onclick = goBack;
  page.scrollTop = 0;
}

/* A shower has a page of its own; other space objects share the one of their family. */
function objectOf(request) {
  return cardFamily(request.esp, request.sid);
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
          escapeHtml(LG === 'fr' ? z.fr || z.n : z.n) +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}

export function details(request) {
  var view = { request: request };

  if (
    view.request.sid
      ? !Col.has('s', view.request.sid)
      : view.request.lock || (view.request.type && !Col.has('t', view.request.type))
  )
    return closing(view.request);
  state.drawToken++;
  view.token = state.drawToken;

  var page = byId('hg');

  startDetails(view);
  if (view.object) {
    readSpaceObject(view);
  } else {
    readType(view);
  }
  if (view.plane && !view.object && view.detail && view.detail.x) {
    var cs = dress({ def: MODELS[view.type] }, view.type, view.plane.call);
    if (cs) view.detail = cs.def;
  }
  view.airlinesSeen = light(view.plane ? view.plane.track : 200);
  chooseMode(view);
  page.className = 'page fi';
  page.innerHTML = detailsHtml(view);
  if (byId('hsh')) byId('hsh').onclick = () => Friends.reveal(...ownedCard(view));
  if (byId('hfx'))
    byId('hfx').onclick = function () {
      wrong(view.request, view.type, view.mode, view.request.failedAt);
    };
  if (FAM[view.type]) exactModel(view.request, view.type, view.token);
  title('hh', view.ttl);
  page.querySelectorAll('.chp').forEach(function (z) {
    var b = z.querySelector('.on');
    if (b) z.scrollLeft = b.offsetLeft - z.offsetWidth / 2 + b.offsetWidth / 2;
  });
  view.frame = byId('hv');
  view.frame.style.background = view.mode === '3d' ? sceneBackground(view.airlinesSeen, !!view.object) : '#0c1a1f';
  if (view.mode !== '3d') view.frame.className = 'ph';
  if (view.mode !== '3d' || view.object || (view.airlinesSeen && view.airlinesSeen.el < -2))
    view.frame.dataset.isDark = 1;
  state.darkTop = true;
  ZENITH.paint();
  byId('hb').onclick = goBack;
  /* While searching: the picture of the model (white if the livery is missing, never another airline) or the silhouette, sharp at once, without a spinner; the text only comes if it lasts. Never an empty frame. */
  var gx3 = view.type && MODELS[view.type] && MODELS[view.type].x;

  showWaitingPicture(view, gx3);

  if (view.mode === '3d') {
    showLiveModel(view);
  } else {
    searchPhoto(view);
  }
  page.scrollTop = view.request.y || 0;
}

function startDetails(view) {
  view.type = view.request.type;
  view.file = '';
  view.object = view.request.esp && objectOf(view.request);
  view.specs = '';
  view.links = '';
  view.sub = '';
  view.choices = '';
  view.scenery = '';
  view.near = false;
  view.airline = view.request.cie;
  view.plane = view.request.plane;
}

/* sw: the 3D / Photo switch. Without its colours in 3D, the photo of the aircraft comes first and the white model is one tap away;
   a model that only exists in the paint of another airline says so. */
function chooseMode(view) {
  view.has = !!view.detail;
  view.isNeutral = view.has && !view.object && !!view.type && neutral(view.type, view.airline);
  view.sw = view.has && !(view.object && view.object.own);
  view.mode = view.isNeutral
    ? view.request.withoutPhoto
      ? '3d'
      : (view.sw && view.request.mode) || 'photo'
    : view.request.mode || (view.has ? '3d' : 'photo');
  if (!view.has) view.mode = 'photo';
}

function showWaitingPicture(view, gx3) {
  view.standIn = view.object
    ? ''
    : view.isNeutral || view.isWhite
      ? thumbnailFor(view.type, 'BLC')
      : thumbnailFor(view.type, gx3 ? '' : view.airline);

  view.waiting = document.createElement('div');
  view.waiting.className = 'hat';
  view.waiting.innerHTML =
    (view.standIn
      ? '<img alt="" src="' + view.standIn + '">'
      : '<span class="fsil">' + silhouette(view.object ? '*' : view.type) + '</span>') + '';
  view.frame.insertBefore(view.waiting, view.frame.firstChild);
  byId('hm').setAttribute('role', 'status');
}

function readSpaceObject(view) {
  if (!view.object.flat) view.detail = { x: modelName(view.object), rot: view.object.rot };
  view.ttl = view.request.nm || view.object.n;
  var entry = Col.get('s', view.request.sid);
  var gx = view.request.sid && isGeneric(view.object);
  view.sub =
    [!gx && view.request.nm && view.request.nm !== view.object.n ? view.object.s : '', entry ? times(entry) : '']
      .filter(Boolean)
      .join(', ') || view.object.s;
  if (gx) view.sub = view.sub.charAt(0).toUpperCase() + view.sub.slice(1);
  var register = view.request.sid && isGeneric(view.object) ? Satcat.info(view.request.sid) : null;
  view.specs =
    view.request.sid && isGeneric(view.object)
      ? '<div id="rgs">' +
        (register || view.object.g ? specBlock(figures(view.object, register)) : '') +
        '</div><p class="nt" id="rgo"></p><p class="nt">' +
        escapeHtml(explain(view.object)) +
        '</p>'
      : view.object.own
        ? skyFacts(entry, view.object)
        : specBlock(view.object.spec);
  view.links =
    '<button class="btn" data-w="' +
    escapeHtml(
      register && register.f
        ? 'rocket ' + register.f.n
        : !view.object.g &&
            view.request.sid &&
            isGeneric(view.object) &&
            view.request.nm &&
            !/[Rr]ocket stage|^Centaur/.test(view.request.nm)
          ? view.request.nm
          : view.object.w,
    ) +
    '">' +
    (register && register.f
      ? 'Rocket: ' + escapeHtml(register.f.n) + ' on Wikipedia'
      : !view.object.g &&
          view.request.sid &&
          isGeneric(view.object) &&
          view.request.nm &&
          !/[Rr]ocket stage|^Centaur/.test(view.request.nm)
        ? 'Search on Wikipedia'
        : 'Read the Wikipedia article') +
    '</button>';
  if (view.request.sid && isGeneric(view.object))
    setTimeout(function () {
      registry(view.request, view.token, !register);
    }, 0);
  var nx = ZENITH.passes().find(function (z) {
    return z.id === view.request.sid && z.t > Date.now();
  });
  if (nx) view.sub += '. Next pass ' + ZENITH.when(nx.t);
  if (entry && entry.d != null) view.scenery = 'Passed ' + ZENITH.sideText(entry.d) + ' at its closest';
}

function readType(view) {
  var L1 = airlines(view.type),
    met = L1.filter(function (a) {
      return Col.has('p', a + '-' + view.type);
    });
  if (view.airline === undefined)
    view.airline = view.request.cie = lastPass(view.type) || met[0] || viewWith(view.type);
  view.airline = sureAirline(view.type, view.airline);
  var m = dress(model3d(view.type, view.airline ? view.airline + '1' : '') || whiteModel(view.type), view.type);

  view.isWhite = m && m.whiteModel;
  if (m) {
    view.detail = m.def;
    view.file = m.file;
    view.near = m.near;
  }
  view.ttl = shownName(view.type);
  view.sub = view.airline
    ? fullTitle(view.airline) +
      (operates(view.type, view.airline)
        ? ', ' + PHR('operated by {0}', fullTitle(operates(view.type, view.airline)))
        : '')
    : '';
  var ct = Col.get('t', view.type);
  view.sub = [view.sub, view.plane ? '' : times(ct)].filter(Boolean).join(', ');
  if (view.plane) view.sub = [view.sub, view.plane.reg].filter(Boolean).join(', ');
  var vz = view.plane && Col.get('v', view.plane.id || view.request.vid);
  if (vz && vz.d != null) view.scenery = 'Passed ' + ZENITH.sideText(vz.d);
  typeFigures(view);
  /* Two airlines can share the same colours (Wizz Air and Wizz Air Malta): one choice at most is ever ticked. */
  var painted = paintOf(view.type, view.airline),
    ticked = met.indexOf(view.airline) >= 0 ? view.airline : met.indexOf(painted) >= 0 ? painted : '';
  if (met.length > 1)
    view.choices =
      '<h3>Liveries seen</h3><div class="chp">' +
      met
        .map(function (a) {
          return (
            '<button data-c="' +
            a +
            '" class="' +
            (a === ticked ? 'on' : '') +
            '">' +
            escapeHtml(CIE[a][0]) +
            '</button>'
          );
        })
        .join('') +
      '</div>';
  typeLinks(view);
}

function typeFigures(view) {
  var spec = SPEC[view.type],
    real = MODELS[view.type] && MODELS[view.type].real,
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
      [ZENITH.fr(real[1], 1) + ' m', GLO[view.type] && GLO[view.type].c === 'H' ? 'rotor' : 'wingspan'],
    );
  if (!spec && kindOf(view.type)) cells.push([kindOf(view.type), 'engines¦type']);
  if (FAM[view.type]) cells = FAM[view.type].s;
  view.specs = cells.length ? specBlock(cells) : '';
  if (FAM[view.type]) view.specs = familyOf(view.request, view.type) + view.specs;
}

function typeLinks(view) {
  if (view.plane) {
    view.links +=
      '<button class="btn main" data-u="https://www.flightradar24.com/' +
      encodeURIComponent(view.plane.call || view.plane.reg || '') +
      '">Follow this flight on Flightradar24</button>';
    if (view.plane.reg)
      view.links +=
        '<button class="btn" data-u="https://www.flightradar24.com/data/aircraft/' +
        encodeURIComponent(view.plane.reg.toLowerCase()) +
        '">History of ' +
        escapeHtml(view.plane.reg) +
        '</button>';
  }
  if (!view.plane && FAM[view.type]) {
    var dv = ofType(view.request, view.type);
    if (FAM[view.type].x) {
      if (dv && dv.reg)
        view.links +=
          '<button class="btn" data-u="https://' +
          (FAM[view.type].x > 1 ? 'amateur.' : '') +
          'sondehub.org/' +
          encodeURIComponent(dv.reg) +
          '">Its track on SondeHub</button>';
    } else if (dv && dv.reg)
      view.links +=
        '<button class="btn" data-u="https://www.flightradar24.com/data/aircraft/' +
        encodeURIComponent(dv.reg.toLowerCase()) +
        '">History of ' +
        escapeHtml(dv.reg) +
        '</button>';
  }
  if (view.airline && AIRLINES[view.airline])
    view.links +=
      '<button class="btn" data-ci="' +
      view.airline +
      '">Show the airline ' +
      escapeHtml(fullTitle(view.airline)) +
      '</button>';
  if (!TYPES[view.type])
    view.links += '<button class="btn" data-w="' + escapeHtml(shownName(view.type)) + '">Search on Wikipedia</button>';
  else
    view.links +=
      '<button class="btn" data-w="' + escapeHtml(TYPES[view.type][1]) + '">Read the Wikipedia article</button>';
}

/* The card of this page, when it is in the collection: [kind, code]. */
function ownedCard(view) {
  const card = view.request.sid ? ['s', view.request.sid] : ['t', Col.eu(view.type) || view.type];
  return Col.has(card[0], card[1]) ? card : null;
}

function detailsHtml(view) {
  return (
    '<div id="hv"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    '</button>' +
    (ownedCard(view)
      ? '<button class="ic" id="hsh" aria-label="Share this card"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500L12 3.500l4 4M5 13v6.500h14V13"/></svg></button>'
      : '') +
    '<p id="hm"></p>' +
    (view.sw
      ? '<div class="opt" id="hp"><button data-m="3d" class="' +
        (view.mode === '3d' ? 'on' : '') +
        '">3D</button><button data-m="photo" class="' +
        (view.mode === 'photo' ? 'on' : '') +
        '">Photo</button></div>'
      : '') +
    '</div><div class="ft"><h2><span class="big" id="hh"></span></h2><p class="su">' +
    escapeHtml(view.sub.charAt(0).toUpperCase() + view.sub.slice(1)) +
    '</p>' +
    (view.object
      ? view.request.sid
        ? rarityLine('s', view.request.sid, view.request.esp) + factSheet('s', view.request.sid, view.request.esp)
        : ''
      : (view.scenery ? '<p class="su">' + escapeHtml(view.scenery) + '</p>' : '') +
        (view.type
          ? rarityLine('t', view.type) + windowStyles(view.type, view.mode) + view.specs + factSheet('t', view.type)
          : '')) +
    (view.isWhite && view.mode === '3d'
      ? '<p class="nt">' +
        (view.airline
          ? 'The colours of ' + escapeHtml(fullTitle(view.airline)) + ' do not exist in 3D yet: '
          : 'Unknown airline: ') +
        'model shown in white.</p>'
      : view.isNeutral && view.mode === '3d'
        ? '<p class="nt">The right model, in the colours of another airline: these do not exist in 3D yet.</p>'
        : view.near
          ? '<p class="nt">3D model of a similar aircraft. The photo shows the right one.</p>'
          : FAM[view.type]
            ? ''
            : ((view.isNeutral && view.mode === 'photo') || !view.has) && !view.object
              ? '<p class="nt">No faithful 3D yet ' +
                (view.airline ? 'in this airline’s colours' : 'for this aircraft') +
                ': here is a photo.</p>'
              : '') +
    (view.object || !view.type ? view.specs : '') +
    view.choices +
    (view.mode === '3d'
      ? '<h3>Scenery</h3><div class="chp" id="hu">' +
        (view.object ? SPACE_LIGHTS : LIGHTS)
          .map(function (z) {
            return (
              '<button data-l="' +
              z[0] +
              '" class="' +
              ((view.object ? state.chosenSpaceLight : state.chosenLight) === z[0] ? 'on' : '') +
              '">' +
              z[1] +
              (z[0] === 'now' && ZENITH.weather.ok ? ' (' + ZENITH.weather.txt.toLowerCase() + ')' : '') +
              '</button>'
            );
          })
          .join('') +
        '</div>'
      : '') +
    (view.links ? '<h3>Go further</h3>' + view.links : '') +
    (!view.object && view.type && !(FAM[view.type] && FAM[view.type].x)
      ? '<button class="btn report" id="hfx"' +
        (view.mode === '3d' ? '' : ' hidden') +
        '>' +
        (view.mode === '3d' ? 'This model is wrong' : 'This photo is wrong') +
        '</button>'
      : '') +
    '</div>'
  );
}

function sayStatus(view, x) {
  setTimeout(function () {
    if (
      view.token === state.drawToken &&
      view.waiting.isConnected &&
      !view.waiting.classList.contains('fin') &&
      byId('hm') &&
      !byId('hm').textContent
    )
      byId('hm').textContent = x;
  }, 2500);
}

function pictureReady(view) {
  view.waiting.classList.add('fin');
  setTimeout(function () {
    view.waiting.remove();
  }, 470);
}

function showLiveModel(view) {
  sayStatus(view, 'Loading the model…');
  window.Plane.live(view.frame, view.detail, view.file, view.object ? spaceItem() : view.airlinesSeen, {
    space: !!view.object,
    decor: 1,
    pit: view.object ? 0.14 : 0.045,
  })
    .then(function (r) {
      if (view.token !== state.drawToken) return;
      pictureReady(view);
      byId('hm').textContent = r ? 'Drag to turn, pinch to zoom' : '';
      setTimeout(function () {
        if (view.token === state.drawToken && byId('hm')) byId('hm').textContent = '';
      }, 2600);
    })
    .catch(function () {
      if (view.token !== state.drawToken) return;
      view.request.mode = 'photo';
      view.request.offline = 1;
      view.request.withoutPhoto = 0;
      ZENITH.toast('3D model unavailable offline');
      details(view.request);
    });
}

function searchPhoto(view) {
  window.Plane && window.Plane.stop();
  sayStatus(view, 'Looking for a photo…');
  photoSources(view);
  /* An image that does not load counts as missing. After 3 s without an answer the next source starts too, but none is dropped: the search always goes to the end. After 6 s, a line says the search goes on. Everything failed: the 3D model, otherwise the silhouette and "Try again". */
  view.seen = false;

  var enc = 0;

  view.dead = setTimeout(function () {
    if (view.token !== state.drawToken || view.seen || !view.standIn) return;
    byId('hm').textContent = 'Still looking for a photo, here is the model meanwhile';
  }, 6000);

  (function attempt() {
    if (view.token !== state.drawToken || view.seen) return;
    if (view.sourceIndex >= view.sources.length) {
      if (!enc) noPhoto(view);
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
        if (view.sourceIndex >= view.sources.length && !enc) noPhoto(view);
      } else nextPart();
    }
    view.sources[view.sourceIndex++]()
      .then(function (photo) {
        if (view.token !== state.drawToken || view.seen) return;
        var image = new Image();
        image.alt = view.ttl;
        image.referrerPolicy = 'no-referrer';
        image.onload = function () {
          if (view.token !== state.drawToken || view.seen) return;
          view.seen = true;
          clearTimeout(view.dead);
          clearTimeout(timer);
          view.frame.insertBefore(image, view.frame.firstChild);
          pictureReady(view);
          view.request.failedAt = photo.src;
          if (byId('hfx')) byId('hfx').hidden = false;
          byId('hm').textContent = '';
          var b = document.createElement('button');
          b.className = 'hc';
          b.textContent = photo.cr || 'Photo';
          b.onclick = function () {
            if (photo.link) N.open(photo.link);
          };
          view.frame.appendChild(b);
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

function photoSources(view) {
  view.sources = view.object
    ? [
        function () {
          return ZENITH.wiki(view.object.w, 'Photo');
        },
      ]
    : freePhotos(view.request, view.type, view.airline);

  view.sourceIndex = 0;
  /* Colours missing in 3D: only the photo of this aircraft, or of its airline on this model, is better than the white model. */ if (
    view.isNeutral &&
    !view.request.offline
  )
    view.sources = view.sources.slice(0, view.sources.length - 5);
}

function noPhoto(view) {
  if (view.token !== state.drawToken || view.seen) return;
  view.seen = true;
  clearTimeout(view.dead);
  if (view.has && !view.request.offline) {
    if (view.isNeutral) view.request.withoutPhoto = 1;
    else {
      view.request.mode = '3d';
      ZENITH.toast('No photo for now: here is the 3D model');
    }
    details(view.request);
    return;
  }
  view.waiting.classList.add('sans');
  byId('hm').innerHTML = 'Photo unavailable for now <button id="hre">Try again</button>';
  byId('hre').onclick = function () {
    view.request.offline = 0;
    view.request.withoutPhoto = 0;
    details(view.request);
  };
}
