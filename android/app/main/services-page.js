/* Settings, "Aircraft services" page. */
import { balloonsondes, urlBalloons } from './balloons.js';
import { bestService } from './best-service.js';
import { byId, formatNumber, native, toast } from './base.js';
import { readGliderNetwork, urlOgn } from './gliders.js';
import { httpGet } from './network.js';
import { homePosition } from './position.js';
import { airborne } from './read-sky.js';
import { RADAR, SERVICES, parse } from './services.js';
import { settings } from './settings.js';
import { actionRow, infoRow } from './settings-rows.js';
import { state } from './state.js';

/* "Aircraft services" page: who answers, how many requests today, test them all. */
var serviceTests = {};
function servicesState() {
  try {
    return JSON.parse(native.services());
  } catch (e) {
    return {};
  }
}

export function serviceCount() {
  var E = servicesState(),
    n = SERVICES.filter(function (s) {
      var e = E[s[0]];
      return e && e.ok && Date.now() - e.ok < 864e5;
    }).length;
  return n ? n + ' of ' + SERVICES.length + ' answered in the last 24 h' : 'See who answers';
}

export function servicesPage() {
  var E = servicesState(),
    hasItalianKey = native.hasFi && native.hasFi(),
    now = Date.now(),
    here = homePosition(),
    best = here ? bestService([here.lat, here.lon], RADAR.length) : 0;
  return (
    '<p class="txt0">Zénith asks the first one, checks with the others and moves on to the next as soon as a service stops answering.</p><div class="bx grl">' +
    SERVICES.map(function (service, i) {
      var used = E[service[0]] || {},
        tested = serviceTests[service[0]],
        detail;
      if (i === 1 && !hasItalianKey) return infoRow(service[1], 'Needs a free key, see below', '\u2013');
      detail =
        used.max && used.n >= used.max
          ? 'Daily budget used up, resumes tonight'
          : used.pause > now
            ? (used.code === 429
                ? 'Limit reached, resumes at '
                : used.code < 500
                  ? 'Access denied, new attempt at '
                  : 'Down, new attempt at ') + clockWithHours(used.pause)
            : used.ok
              ? 'Answered ' + (now - used.ok < 6e4 ? 'just now' : '¦to' + clockWithHours(used.ok))
              : 'No answer yet';
      if (used.n)
        detail +=
          ', ' +
          used.n +
          (used.n > 1 ? ' requests' : ' request') +
          (used.max ? ' of ' + formatNumber(used.max) : '') +
          ' today';
      if (best && i === best) detail = 'Sees the most aircraft here, asked first. ' + detail;
      return infoRow(
        service[1],
        detail,
        tested == null ? (used.ok && now - used.ok < 36e5 && !(used.pause > now) ? 'OK' : '\u2013') : tested,
      );
    }).join('') +
    '</div><button class="btn main" id="svt">Test all services</button>' +
    '<h3>FlyItalyADSB key</h3>' +
    (hasItalianKey
      ? '<div class="bx grl">' + actionRow('svx', 'Remove the key') + '</div>'
      : '<p class="txt0">Optional and free: one more service, with 300,000 requests a month.</p><div class="bx grl">' +
        actionRow('svo', '1. Create the key', 'With your email, on flyitalyadsb.com') +
        '</div><input id="svi" class="cle" type="password" autocomplete="off" placeholder="2. Paste the key here" aria-label="FlyItalyADSB key"><button class="btn main" id="svk">3. Save the key</button><p class="txt0">It stays on this phone.</p>')
  );
}

function clockWithHours(t) {
  var d = new Date(t);
  return d.getHours() + '\u00a0h\u00a0' + ('0' + d.getMinutes()).slice(-2);
}

export function testServ() {
  var h = homePosition();
  if (!h) {
    toast('Unknown position');
    return;
  }
  if (native.retryServices) native.retryServices();
  var here = [h.lat.toFixed(2), h.lon.toFixed(2)];
  serviceTests = {};
  function finished(k, v) {
    serviceTests[k] = v;
    if (state.settingsPage === 'services' && !byId('set').hidden) {
      var y = byId('set').scrollTop,
        z = byId('svi') && byId('svi').value;
      settings();
      if (z) byId('svi').value = z;
      byId('set').scrollTop = y;
    }
  }
  SERVICES.forEach(function (s, i) {
    if (i === 1 && !(native.hasFi && native.hasFi())) return;
    serviceTests[s[0]] = '…';
    httpGet(RADAR[i] ? RADAR[i](here) : /sondehub/.test(s[0]) ? urlBalloons(here) : urlOgn(here))
      .then(function (t) {
        var n = RADAR[i]
          ? airborne(parse(JSON.parse(t)))
          : /sondehub/.test(s[0])
            ? balloonsondes(JSON.parse(t), Date.now()).length
            : readGliderNetwork(t).length;
        finished(s[0], n + (n > 1 ? ' seen¦many' : ' seen¦one'));
      })
      .catch(function (e) {
        finished(s[0], e === -1 ? 'Paused' : e === 429 ? 'Limit' : e >= 500 ? 'Down' : e >= 400 ? 'Refused' : 'Silent');
      });
  });
  settings();
}
