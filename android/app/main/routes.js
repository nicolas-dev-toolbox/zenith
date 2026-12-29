/* Where it comes from, where it goes; shown only if it fits its position. */
import { cacheGet, cachePut } from './cache.js';
import { httpGetJson } from './network.js';
import { photo } from './photos.js';
import { nowPos } from './position.js';
import { render } from './sky-screen.js';
import { state } from './state.js';

/* A small aircraft often sends its registration as its flight number: OMM218 is OM-M218, not flight 218 of an airline called OMM. */
export function realFlight(c, r) {
  return /^[A-Z]{3}\d/.test(c) && r && r.indexOf('-') > 0 && r.replace(/-/g, '') === c ? r : c;
}

function routeFromAdsbdb(j) {
  var route = j && j.response && j.response.flightroute;
  if (!route) return null;
  function ap(a) {
    return { c: a.iata_code, n: city(a.municipality || a.name, a.iata_code), lat: a.latitude, lon: a.longitude };
  }
  return {
    legs: [{ o: ap(route.origin), d: ap(route.destination) }].concat(
      route.midpoint
        ? [
            { o: ap(route.origin), d: ap(route.midpoint) },
            { o: ap(route.midpoint), d: ap(route.destination) },
          ]
        : [],
    ),
    air: route.airline && route.airline.name,
    iata: route.callsign_iata,
  };
}

function routeFromHexdb(j) {
  var L = ((j && j._airports) || [])
      .filter(function (a) {
        return a && a.lat != null;
      })
      .map(function (a) {
        return { c: a.iata || a.icao, n: city(a.location || a.name, a.iata), lat: +a.lat, lon: +a.lon };
      }),
    o = [];
  for (var i = 1; i < L.length; i++) o.push({ o: L[i - 1], d: L[i] });
  return o.length ? { legs: o } : null;
}

/* Two free databases, often wrong: keep only what fits the observed flight. */
function lookup(plane, trip) {
  var k = 'c4:' + plane.call,
    c = cacheGet(k, 6 * 36e5);
  if (c) {
    trip.cands = c.cands;
    trip.iata = c.iata;
    trip.air = c.air;
    trip.done = 2;
    return;
  }
  function end(ok) {
    trip.done++;
    if (trip.done === 2) {
      if (trip.ok) cachePut(k, { cands: trip.cands, iata: trip.iata, air: trip.air });
      render();
    }
  }
  function src(u, f, n) {
    httpGetJson(u)
      .then(function (j) {
        var r = f(j);
        trip.ok = 1;
        if (r) {
          if (r.air) trip.air = r.air;
          if (r.iata) trip.iata = r.iata;
          r.legs.forEach(function (l) {
            l.src = n;
            trip.cands.push(l);
          });
        }
        end();
      })
      .catch(function (e) {
        if (e === 404) trip.ok = 1;
        end();
      });
  }
  src('https://api.adsbdb.com/v0/callsign/' + encodeURIComponent(plane.call), routeFromAdsbdb, 'adsbdb');
  src(
    'https://vrs-standing-data.adsb.lol/routes/' +
      plane.call.slice(0, 2) +
      '/' +
      encodeURIComponent(plane.call) +
      '.json',
    routeFromHexdb,
    'vrs',
  );
}

/* Route really flown since take-off: public history of the day at adsb.lol, asked only for the selected aircraft, at most once every 3 min. */
export function flightOf(j, now) {
  var T = (j && j.trace) || [],
    t0 = ((j && j.timestamp) || 0) * 1e3,
    L = [],
    av = 0;
  T.forEach(function (q) {
    var t = t0 + q[0] * 1e3;
    if (q[1] == null || q[2] == null || t > now) return;
    if (q[6] & 2 || q[3] === 'ground' || (av && t - av > 27e5)) L = [];
    av = t;
    if (q[3] === 'ground') L = [[q[1], q[2], 0, t]];
    else L.push([q[1], q[2], 0, t]);
  });
  var stepSize = Math.ceil(L.length / 300);
  return L.filter(function (q, i) {
    return i % stepSize === 0 || i === L.length - 1;
  });
}

var flightRefused = 0;
export function fetchFlight(p, m) {
  var now = Date.now();
  if (state.demoMode || (m.flownAt && now - m.flownAt < 18e4) || flightRefused > 3 || !/^[0-9a-f]{6}$/.test(p.id))
    return;
  m.flownAt = now;
  httpGetJson('https://adsb.lol/data/traces/' + p.id.slice(-2) + '/trace_full_' + p.id + '.json')
    .then(function (j) {
      flightRefused = 0;
      var L = flightOf(j, Date.now()),
        z = L[L.length - 1];
      if (L.length > 1 && Date.now() - z[3] < 27e5) m.trackSeen = L;
    })
    .catch(function (e) {
      if (e !== 404) flightRefused++;
    });
}

/* Full itinerary: [observed positions (pieces), assumed part before, assumed part after]. */
export function itinerary(target, now) {
  var m = state.flightDetails[target.id] || {},
    route = m.route,
    tr = target.tr,
    t0 = tr[0] ? tr[0][3] : Date.now(),
    V = (m.trackSeen || []).filter(function (k) {
      return k[3] < t0 - 2e3;
    }),
    K = V.concat(tr).concat([[now.lat, now.lon, 0, Date.now()]]),
    flown = [[K[0]]],
    before = [],
    after = [];
  for (var i = 1; i < K.length; i++) {
    var a = K[i - 1],
      b = K[i];
    if (b[3] - a[3] > 4e5 && Sky.km(a[0], a[1], b[0], b[1]) > 60) {
      before.push(Sky.linkTo(a[0], a[1], b[0], b[1], null, null, 20));
      flown.push([b]);
    } else flown[flown.length - 1].push(b);
  }
  if (route) {
    var k0 = K[0],
      k1 = K.find(function (z) {
        return Sky.km(k0[0], k0[1], z[0], z[1]) > 2;
      }),
      c0 = k1 ? Sky.bearing(k0[0], k0[1], k1[0], k1[1]) : target.blur ? null : target.track;
    if (Sky.km(route.o.lat, route.o.lon, k0[0], k0[1]) > 4)
      before.push(Sky.linkTo(route.o.lat, route.o.lon, k0[0], k0[1], null, c0, 60));
    if (Sky.km(route.d.lat, route.d.lon, now.lat, now.lon) > 2)
      after = Sky.linkTo(now.lat, now.lon, route.d.lat, route.d.lon, target.blur ? null : target.track, null, 60);
  } else if (target.gs > 5 && !target.blur)
    after = [[now.lat, now.lon], Sky.move(now.lat, now.lon, target.gs, target.track, 90)];
  return { flown: flown, av: before, ap: after };
}

/* undefined = in progress, null = unknown or inconsistent. */
export function routeOf(p, trip) {
  if (trip.route0) return trip.route0;
  if (!trip.cands.length) return trip.done < 2 ? undefined : null;
  var now = nowPos(p),
    P0 = { lat: now.lat, lon: now.lon, track: p.track, gs: p.gs, alt: now.alt, vs: p.vs },
    best = null,
    bs = 9;
  trip.cands.forEach(function (r) {
    var s = Sky.fits(r, P0);
    if (s == null) return;
    if (
      trip.cands.some(function (z) {
        return z !== r && z.src !== r.src && z.o.c === r.o.c && z.d.c === r.d.c;
      })
    )
      s -= 1;
    if (s < bs) {
      bs = s;
      best = r;
    }
  });
  if (
    !best &&
    trip.kept &&
    Sky.km(trip.kept.o.lat, trip.kept.o.lon, now.lat, now.lon) +
      Sky.km(now.lat, now.lon, trip.kept.d.lat, trip.kept.d.lon) <
      Sky.km(trip.kept.o.lat, trip.kept.o.lon, trip.kept.d.lat, trip.kept.d.lon) * 1.2 + 160 &&
    ++trip.miss < 20
  )
    return trip.kept;
  if (best) {
    trip.kept = best;
    trip.miss = 0;
  }
  return best || (trip.done < 2 ? undefined : null);
}

export function enrich(p) {
  var m = state.flightDetails[p.id];
  if (m && m.call === p.call) return m;
  m = state.flightDetails[p.id] = { call: p.call, cands: [], done: 0, photo: m && m.photo };
  if (state.demoMode) {
    m.route0 = {
      o: { c: 'NTE', n: 'Nantes', lat: 47.153, lon: -1.61 },
      d: { c: 'MRS', n: 'Marseille', lat: 43.437, lon: 5.215 },
    };
    m.done = 2;
  } else if (/^[A-Z]{3}\d/.test(p.call)) lookup(p, m);
  else m.done = 2;
  if (!m.photo) photo(p, m);
  return m;
}
