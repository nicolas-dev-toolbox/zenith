/* What passed while the app was closed. */
import { CLOSE_ICON, byId } from './base.js';
import { cardRow, shortDay } from './cards.js';
import { modelName, shownName } from './catalog.js';
import { title } from './list.js';
import { closeHangar, openPage } from './navigation.js';
import { shortName } from './pictures.js';
import { cardFamily, rankOf } from './rows.js';
import { silhouette } from './silhouettes.js';
import { state } from './state.js';
import { fullTitle, liveryThumbnail } from './world.js';

/* On return: what passed since the last opening. */
function duration(m) {
  return m < 60
    ? m + '\u00a0min'
    : m < 1440
      ? Math.round(m / 60) + ' h'
      : Math.round(m / 1440) + (m < 2160 ? ' day' : ' days');
}

function awayRow(pass) {
  var time = new Date(pass.t).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }),
    dayText = new Date(pass.t).toDateString() !== new Date().toDateString() ? shortDay(pass.t) + ', ' : '';
  if (pass.sp) {
    var f = cardFamily(pass.kind, pass.id);
    return cardRow(
      'obj',
      pass.id + '|' + pass.kind,
      pass.name === 'ISS' ? 'International Space Station' : pass.name,
      dayText +
        time +
        ', at ¦altitude' +
        ZENITH.fr(pass.alt / 1000) +
        ' km up' +
        (pass.d != null ? ', ' + ZENITH.sideText(pass.d) + '' : ''),
      f.flat ? '' : 'space/' + modelName(f) + '-sun.webp',
      false,
      silhouette('*'),
      '',
      1,
      Game.r('s', pass.id, pass.kind),
    );
  }
  var a = Col.airlineCode(pass),
    thumbnail = liveryThumbnail(pass.type, a),
    entry = Col.get('v', pass.id) || {};
  return cardRow(
    'vu',
    pass.id,
    pass.type ? shownName(pass.type) : 'Unknown type',
    [
      a ? fullTitle(a) : '',
      dayText + time,
      pass.alt ? ZENITH.fr(Math.round(pass.alt / 10) * 10) + ' m up' : '',
      pass.d != null ? '' + ZENITH.sideText(pass.d) + '' : '',
    ]
      .filter(Boolean)
      .join(', '),
    thumbnail,
    false,
    silhouette(pass.type),
    thumbnail ? '' : entry.pic,
    1,
    rankOf(pass),
  );
}

export function brandNews() {
  return ZENITH.abs().l.filter(function (e) {
    return e.nt;
  });
}

export function cutBanner() {
  var g = ZENITH.abs().i.gap;
  return g >= 15
    ? '<div class="bx" style="margin-top:14px"><p class="txt">The watch was off for ' +
        duration(g) +
        ': some passes may be missing. Set the battery to “Unrestricted” for Zénith.</p><button class="btn" id="habat">Set the battery</button></div>'
    : '';
}

/* News of the last absence and nothing else: passes already known are in the Log. */
export function awayBanner() {
  state.drawToken++;
  window.Plane && window.Plane.stop();
  var L = brandNews(),
    page = byId('hg');
  page.className = 'page';
  page.onscroll = null;
  page.innerHTML =
    '<div class="hd"><h2><span class="big" id="hh"></span></h2><button class="ic" id="hx" aria-label="Close">' +
    CLOSE_ICON +
    '</button></div><p class="su">' +
    L.length +
    (L.length > 1 ? ' new finds' : ' new find') +
    ' while you were away</p>' +
    cutBanner() +
    shortName() +
    '<div class="gr" style="margin-top:14px">' +
    L.map(awayRow).join('') +
    '</div><button class="btn main" id="hok" style="margin-top:22px">See the sky now</button>';
  title('hh', 'My new finds');
  byId('hx').onclick = byId('hok').onclick = closeHangar;
  if (byId('hr0'))
    byId('hr0').onclick = function () {
      openPage({ k: 'rev' });
    };
  if (byId('habat'))
    byId('habat').onclick = function () {
      N.askBattery();
    };
  page.scrollTop = awayBanner.y || 0;
}
