/* One line or one small card of a list, for a type, an airline, an object, a passage. */
import { cardRow, lastPass, lastPicture, shortDay, times } from './cards.js';
import { SPACE_OBJECTS, modelName, shownName } from './catalog.js';
import { isGeneric, rocketFamily } from './facts.js';
import { silhouette, thumbnailFor } from './silhouettes.js';
import { fullTitle, liveryThumbnail } from './world.js';

export function typeRow(type) {
  var entry = Col.get('t', type),
    l = entry && lastPass(type),
    px =
      entry && neutral(type, l)
        ? lastPicture(function (v) {
            return v.type === type;
          })
        : '',
    im = px
      ? ''
      : !entry || (MODELS[type] && MODELS[type].x)
        ? thumbnailFor(type)
        : (l && thumbnailFor(type, l)) || (whiteModel(type) ? thumbnailFor(type, 'BLC') : ''),
    /* A card always shows 3D when it exists: the "Photo" choice of the Sky screen does not apply to it. */ ph =
      px ||
      (entry && !im
        ? lastPicture(function (v) {
            return v.type === type;
          }) ||
          entry.im ||
          ''
        : '');
  return cardRow(
    'type',
    type,
    shownName(type),
    entry ? times(entry) : kindOf(type),
    im,
    !entry,
    silhouette(type),
    ph,
    0,
    Game.r('t', type),
  );
}

/* Model that has only passed around the circle: how close, and when. */
export function nearbyRow(type) {
  var seen = (Col.game().nb || {})[type];
  return cardRow(
    'type',
    type,
    shownName(type),
    seen ? PHR('{0} km away at its closest', ZENITH.fr(seen[2])) : kindOf(type),
    thumbnailFor(type),
    true,
    silhouette(type),
    '',
    0,
    Game.r('t', type),
  );
}

/* Space: known objects, then everything CelesTrak lists as visible to the naked eye, then what was already seen. */
export function spaceCatalogue() {
  var o = {},
    list = [];
  function put(id, n, k) {
    if (!o[id]) {
      o[id] = 1;
      list.push({ id: id, n: n, k: k });
    }
  }
  SPACE_OBJECTS.forEach(function (e) {
    if (e.id) put(e.id, e.n, e.k);
  });
  ZENITH.sats().forEach(function (x) {
    put(x.id, x.name, Col.kind(x));
  });
  var S = Col.all('s');
  Object.keys(S).forEach(function (i) {
    put(i, S[i].name, S[i].kind);
  });
  return list;
}

/* id: gives the exact object, with its own model (each asteroid and comet keeps the same one for good). */
export function cardFamily(k, id) {
  var own = SPACE_OBJECTS.find(function (e) {
      return e.own && e.id && e.id === id;
    }),
    family =
      own ||
      Live.esp().find(function (e) {
        return e.k === k;
      }) ||
      SPACE_OBJECTS.find(function (e) {
        return e.k === k;
      }) ||
      SPACE_OBJECTS.find(function (e) {
        return e.k === 'satellite';
      });
  return family.shapes && id ? Object.assign({}, family, { x: shapeOf(family, id) }) : family;
}

function shapeOf(family, id) {
  var seed = id.split('').reduce(function (n, c) {
    return (n * 31 + c.charCodeAt(0)) >>> 0;
  }, 7);
  return family.shapes[(seed >>> 3) % family.shapes.length];
}

export function objectRow(object) {
  var entry = Col.get('s', object.id),
    f = cardFamily(object.k, object.id),
    known = SPACE_OBJECTS.find(function (e) {
      return e.id === object.id;
    });
  var rg = entry && isGeneric(f) && Satcat.info(object.id),
    an = rg && rg.C[0] && rg.C[0][1] === 'launch' ? 'launched in ' + rg.C[0][0] + ', ' : '';
  /* Two objects of the same model: the launch year tells them apart. */ return cardRow(
    'obj',
    object.id + '|' + object.k,
    object.n.replace(/-/g, '-\u2060'),
    entry
      ? an + times(entry)
      : rocketFamily(object.k)
        ? 'Rocket stage in orbit'
        : object.k === 'satellite'
          ? 'Satellite'
          : (known || f).s,
    f.flat ? '' : 'space/' + modelName(f) + '-sun.webp',
    !entry,
    silhouette('*'),
    '',
    0,
    Game.r('s', object.id, object.k),
  );
}

export function rankOf(v) {
  return v.sp ? Game.r('s', v.id, v.kind) : v.type ? Game.r('t', v.type) : 1;
}

export function seenRow(pass) {
  if (pass.sp) {
    var family = cardFamily(pass.kind, pass.id),
      b0 = SPACE_OBJECTS.find(function (e) {
        return e.id === pass.id;
      });
    return cardRow(
      'obj',
      pass.id + '|' + pass.kind,
      b0 ? b0.n : pass.name,
      [
        family.flat || /station/i.test(family.n)
          ? 'Space station'
          : rocketFamily(pass.kind)
            ? 'Rocket stage'
            : pass.kind === 'hubble'
              ? 'Space telescope'
              : family.own
                ? (b0 || family).s
                : 'Satellite',
        shortDay(pass.l) + ' at ' + new Date(pass.l).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }),
        pass.n > 1 ? pass.n + ' passes' : '',
        pass.d != null ? '' + ZENITH.sideText(pass.d) + '' : '',
      ]
        .filter(Boolean)
        .join(', '),
      family.flat ? '' : 'space/' + modelName(family) + '-sun.webp',
      false,
      silhouette('*'),
      '',
      1,
      rankOf(pass),
    );
  }
  var a = Col.airlineCode(pass);
  var thumbnail = liveryThumbnail(pass.type, a);
  return cardRow(
    'vu',
    pass.id,
    pass.type ? shownName(pass.type) : 'Unknown type',
    [
      a ? fullTitle(a) : '',
      shortDay(pass.l) + ' at ' + new Date(pass.l).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }),
      pass.d != null ? '' + ZENITH.sideText(pass.d) + '' : '',
      pass.n > 1 ? pass.n + ' passes' : '',
    ]
      .filter(Boolean)
      .join(', '),
    thumbnail,
    false,
    silhouette(pass.type),
    thumbnail ? '' : pass.pic,
    1,
    rankOf(pass),
  );
}
