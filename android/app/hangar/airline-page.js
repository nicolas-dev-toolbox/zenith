/* Page of an airline. */
import { BACK_ICON, byId, escapeHtml } from './base.js';
import { cardRow, times } from './cards.js';
import { shownName, typesOf } from './catalog.js';
import { seenOnes } from './filters.js';
import { title } from './list.js';
import { goBack } from './navigation.js';
import { seenRow } from './rows.js';
import { silhouette, thumbnailFor } from './silhouettes.js';
import { fleetHtml } from './travel.js';
import { state } from './state.js';
import { country, fullTitle } from './world.js';

export function airlinePage(code) {
  state.drawToken++;
  window.Plane && window.Plane.stop();
  var info = CIE[code] || [fullTitle(code), country(code), ''],
    flown = typesOf(code),
    page = byId('hg'),
    seen = seenOnes().filter(function (v) {
      return Col.airlineCode(v) === code;
    }),
    L = LIVERY[code];
  page.className = 'page';
  page.innerHTML =
    '<div class="hd" style="padding-left:8px;justify-content:flex-start"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    '</button></div><div><h2><span class="big" id="hh"></span></h2><p class="su">' +
    escapeHtml([info[1], 'code ' + code].filter(Boolean).join(', ')) +
    '</p>' +
    (info[2]
      ? '<button class="btn main" data-u="https://www.' +
        escapeHtml(info[2]) +
        '">Go to ' +
        escapeHtml(info[2]) +
        '</button>'
      : '<button class="btn main" data-u="https://www.google.com/search?q=' +
        encodeURIComponent(info[0] + ' airline') +
        '">Search ' +
        escapeHtml(info[0]) +
        '</button>') +
    '</div>' +
    fleetHtml(code) +
    '<div class="gr">' +
    (flown.length
      ? '<h3>Its fleet in 3D</h3>' +
        flown
          .map(function (t) {
            var e = Col.get('p', code + '-' + t);
            return cardRow(
              'ct',
              code + '|' + t,
              shownName(t),
              e ? times(e) : 'Not seen yet',
              thumbnailFor(t, code),
              !e,
              silhouette(t),
            );
          })
          .join('')
      : '<p class="none-yet" style="grid-column:1/-1">No 3D livery for this airline yet. Its aircraft are shown in white.</p>') +
    (seen.length ? '<h3>Its passes</h3>' + seen.slice(0, 40).map(seenRow).join('') : '') +
    '</div>';
  title('hh', info[0]);
  byId('hb').onclick = goBack;
  page.scrollTop = 0;
}
