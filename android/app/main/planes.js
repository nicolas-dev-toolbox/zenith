/* From a raw reading to the aircraft on screen: type, livery, repairs. */
import { cacheGet, cachePut } from './cache.js';
import { tellNews } from './collecting.js';
import { httpGetJson } from './network.js';
import { homePosition, measurePass, nowPos } from './position.js';
import { realFlight } from './routes.js';
import { crowded } from './services.js';
import { render } from './sky-screen.js';
import { state } from './state.js';

/* Empty record: the service sometimes sends zeros for what it does not know. */
function withoutSpeed(a) {
  return !a.gs && !(a.track != null ? a.track : a.true_heading);
}

/* A reading where half of the flying aircraft have neither speed nor type: another source takes over at once. */
export function isThinReading(L) {
  var V = L.filter(function (a) {
    return a.lat != null && a.alt_baro !== 'ground';
  });
  return (
    V.length > 1 &&
    V.filter(function (a) {
      return withoutSpeed(a) || (!a.t && !a.os);
    }).length *
      2 >
      V.length
  );
}

/* Completes the records of A with those of B, aircraft by aircraft; the position of A is kept. */
export function merge(first, B) {
  var M = {};
  B.forEach(function (b) {
    M[b.hex] = b;
  });
  first.forEach(function (a) {
    var b = M[a.hex];
    if (!b) return;
    ['t', 'flight', 'r', 'desc'].forEach(function (k) {
      if (!String(a[k] || '').trim() && b[k]) a[k] = b[k];
    });
    if (withoutSpeed(a) && !withoutSpeed(b)) {
      a.gs = b.gs;
      a.track = b.track;
    }
  });
  return first;
}

/* Type and registration from the aircraft address: adsbdb, kept for 60 days. */
export var IDENTITIES = {};
function identify(hex) {
  if (!/^[0-9a-f]{6}$/.test(hex)) return Promise.reject();
  var c = cacheGet('ac:' + hex, 60 * 864e5);
  if (c) return Promise.resolve(c);
  var identity = IDENTITIES[hex];
  if (identity && (identity.p || Date.now() - identity.t < 3e5)) return identity.p || Promise.reject();
  identity = IDENTITIES[hex] = { t: Date.now() };
  return (identity.p = httpGetJson('https://api.adsbdb.com/v0/aircraft/' + hex)
    .then(function (j) {
      if (!j.response.aircraft.icao_type) throw 404;
      return j;
    })
    .catch(function (error) {
      return httpGetJson('https://hexdb.io/api/v2/aircraft/' + hex).then(
        function (h) {
          if (!h.icao_type_code) throw error;
          return {
            response: {
              aircraft: {
                icao_type: h.icao_type_code,
                registration: h.registration,
                registered_owner_operator_flag_code: h.operator_flag_code,
              },
            },
          };
        },
        function () {
          throw error;
        },
      );
    })
    .then(function (j) {
      var a = j.response.aircraft,
        t = (a.icao_type || '').toUpperCase();
      if (!GLO[t] && !TYPES[t]) throw 0;
      var r = { t: t, r: a.registration || '', o: a.registered_owner_operator_flag_code || '' };
      identity.p = null;
      cachePut('ac:' + hex, r);
      return r;
    })
    .catch(function (e) {
      identity.p = null;
      if (e === 404) cachePut('acx:' + hex, 1);
      throw e;
    }));
}

/* Exact model of an aircraft known only by its family (microlight, glider…), when a database has it. */
export function model(hex) {
  if (!/^[0-9a-f]{6}$/.test(hex)) return Promise.reject();
  var k = 'md:' + hex,
    c = cacheGet(k, 30 * 864e5);
  if (c) return Promise.resolve(c);
  return httpGetJson('https://api.adsbdb.com/v0/aircraft/' + hex).then(function (j) {
    var a = j.response.aircraft,
      n = String(a.type || '').trim();
    if (!n || GLO[n.toUpperCase()] || /ultra ?light|microlight|glider|balloon|unknown/i.test(n)) throw 0;
    var m = String(a.manufacturer || '').trim();
    n = m && n.toLowerCase().indexOf(m.toLowerCase()) < 0 ? m + ' ' + n : n;
    cachePut(k, n);
    return n;
  });
}

export function complete(p) {
  if (p.type) return;
  identify(p.id)
    .then(function (r) {
      p.type = p.type || (r.t !== p.wrong ? r.t : '');
      p.reg = p.reg || r.r;
      p.op = AIRLINES[r.o] ? r.o : '';
      render();
    })
    .catch(function () {});
}

/* Passes counted without a type: identified afterwards, and the missing card is added. */
export function repair() {
  var got = 0,
    V = Col.all('v'),
    L = Object.keys(V)
      .filter(function (k) {
        return !V[k].type && /^[0-9a-f]{6}$/.test(k) && !cacheGet('acx:' + k, 2 * 864e5);
      })
      .sort(function (a, b) {
        return V[b].l - V[a].l;
      })
      .slice(0, 60);
  (function go() {
    var k = L.shift();
    if (!k) {
      if (got) tellNews();
      return;
    }
    identify(k)
      .then(function (r) {
        if (Col.type(k, r.t, r.r)) got = 1;
      })
      .catch(function () {})
      .then(function () {
        setTimeout(go, 400);
      });
  })();
}

export function ingest(list) {
  var now = Date.now(),
    h = homePosition();
  list.forEach(function (raw) {
    if (raw.lat == null || raw.lon == null || raw.alt_baro === 'ground' || /^(GND|TWR|SERV|EMER)$/.test(raw.t))
      return; /* Airport vehicles and beacons. */
    var ft = raw.alt_geom != null ? raw.alt_geom : raw.alt_baro;
    if (typeof ft !== 'number') return;
    var plane = state.planes[raw.hex] || (state.planes[raw.hex] = { id: raw.hex, tr: [] });
    var was = plane.live ? nowPos(plane) : null;
    plane.fix = null;
    plane.live = 1;
    plane.lat = raw.lat;
    plane.lon = raw.lon;
    plane.alt = ft * 0.3048;
    plane.vs = ((raw.baro_rate != null ? raw.baro_rate : raw.geom_rate || 0) * 0.3048) / 60;
    plane.t = now - 1000 * Math.min(60, raw.seen_pos || 0);
    /* An incomplete record never erases what was already known. */ plane.reg = raw.r || plane.reg || '';
    plane.call = realFlight((raw.flight || '').trim(), plane.reg) || plane.call || '';
    plane.type = raw.t || plane.type || '';
    plane.desc = raw.desc || plane.desc || '';
    plane.seen = now;
    var l = plane.tr[plane.tr.length - 1];
    if (!l || l[0] !== plane.lat || l[1] !== plane.lon) {
      plane.tr.push([plane.lat, plane.lon, plane.alt, plane.t]);
      if (plane.tr.length > 400) plane.tr.shift();
    }
    if (withoutSpeed(raw)) raw.gs = raw.track = raw.true_heading = null;
    var cap = raw.track != null ? raw.track : raw.true_heading,
      z = raw.gs && cap != null ? null : measurePass(plane),
      v = raw.gs || (z ? z.v : raw.gs != null && cap != null ? 0 : null);
    if (cap == null && z && z.v > 25) cap = z.c;
    if (v != null && cap != null) {
      plane.gs = v;
      plane.track = cap;
      plane.measured = 1;
    } else if (!plane.measured) {
      plane.gs = 0;
      plane.track = 0;
    }
    plane.blur = !plane.measured;
    if (plane.type && !typePossible(plane.type, plane.gs, plane.alt)) plane.wrong = plane.type;
    if (plane.type && plane.wrong === plane.type) {
      plane.type = '';
      plane.desc = '';
    }
    if (was) {
      var is = nowPos(plane);
      if (Sky.km(was.lat, was.lon, is.lat, is.lon) < 4) plane.fix = [was.lat - is.lat, was.lon - is.lon, now];
    }
  });
  Object.keys(state.planes).forEach(function (k) {
    if (now - state.planes[k].seen > (state.planes[k].sonde ? 36e4 : crowded() ? 15e4 : 7e4)) delete state.planes[k];
  });
}
