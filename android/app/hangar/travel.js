/* The fleets: every single aircraft of an airline, by registration. The logbook has its own file. */
import { BACK_ICON, byId, escapeHtml } from './base.js';
import { shortDay } from './cards.js';
import { matchesQuery, shownName } from './catalog.js';
import { gauge } from './challenges.js';
import { title } from './list.js';
import { stampHtml } from './logbook.js';
import { goBack } from './navigation.js';
import { silhouette, thumbnailFor } from './silhouettes.js';
import { state } from './state.js';
import { fullTitle } from './world.js';

function row(attributes, picture, label, detail) {
  return `<button class="hr li" ${attributes}><span class="nw">${picture}</span><span class="tx"><b>${escapeHtml(label)}</b><small>${escapeHtml(detail)}</small></span></button>`;
}

function fleetPicture(fleet) {
  const type = Object.keys(fleet.t).sort((a, b) => fleet.t[b].length - fleet.t[a].length)[0],
    image = thumbnailFor(type, fleet.a) || (whiteModel(type) ? thumbnailFor(type, 'BLC') : '');
  return image ? `<img alt="" loading="lazy" src="${image}">` : silhouette(type);
}

const aircraftCount = (n) => PHR(n > 1 ? '{0} different aircraft' : '{0} single aircraft', ZENITH.fr(n));

function stepText(n) {
  const s = Play.fleetStep(n);
  return s < Play.FLEET_STEPS.length
    ? PHR('{0} more for {1} points', Play.FLEET_STEPS[s] - n, Play.FLEET_POINTS[s])
    : 'Every step reached';
}

export function fleetsTile() {
  const fleets = Play.fleets(),
    source = (f) => (/src="([^"]+)"/.exec(fleetPicture(f)) || [])[1];
  return Scenes.tile(
    {
      name: 'apron',
      title: 'Fleets',
      line: fleets.length ? PHR(fleets.length > 1 ? '{0} airlines' : '{0} airline', fleets.length) : 'By registration',
      attributes: 'data-page="fleets"',
    },
    Scenes.apron(fleets.map(source).filter(Boolean)),
  );
}

export function header(name, intro) {
  state.drawToken++;
  const page = byId('hg');
  page.className = 'page';
  page.innerHTML =
    '<div class="hd" style="padding-left:8px;justify-content:flex-start"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    `</button></div><h2><span class="big" id="hh"></span></h2><p class="nt">${intro}</p>`;
  title('hh', name);
  byId('hb').onclick = goBack;
  page.scrollTop = 0;
  return page;
}

const SORTS = {
  az: (x, y) => fullTitle(x.a).localeCompare(fullTitle(y.a), LG),
  big: (x, y) => y.n - x.n || y.l - x.l,
  new: (x, y) => y.l - x.l,
};
let fleetSort = 'az';

export function fleetsPage() {
  const all = Play.fleets(),
    page = header(
      'Fleets',
      all.length
        ? 'Each aircraft has its registration. How many of each airline have flown above you?'
        : 'Each aircraft has its registration. They will line up here as soon as an airliner passes above you.',
    );
  let shown = 0,
    found = all;
  page.insertAdjacentHTML(
    'beforeend',
    (all.length > 1
      ? '<input id="sqq" type="search" placeholder="Airline, country" aria-label="Search an airline"><div class="opt" id="fls">' +
        [
          ['az', 'A to Z'],
          ['big', 'Largest'],
          ['new', 'Latest seen'],
        ]
          .map((s) => `<button data-sort="${s[0]}">${s[1]}</button>`)
          .join('') +
        '</div>'
      : '') + '<div class="gr" id="fll"></div>',
  );
  const more = () => {
    byId('fll').insertAdjacentHTML(
      'beforeend',
      found
        .slice(shown, shown + 40)
        .map((f) =>
          row(
            `data-go="cie" data-v="${escapeHtml(f.a)}"`,
            fleetPicture(f),
            fullTitle(f.a),
            aircraftCount(f.n) + '. ' + stepText(f.n),
          ),
        )
        .join(''),
    );
    shown += 40;
  };
  const refresh = () => {
    state.query = all.length > 1 ? byId('sqq').value : '';
    found = all
      .filter((f) => matchesQuery([fullTitle(f.a), f.a, AIRLINES[f.a] || '', (CIE[f.a] || [])[1] || ''].join(' ')))
      .sort(SORTS[fleetSort]);
    state.query = '';
    shown = 0;
    byId('fll').innerHTML = found.length ? '' : '<p class="nt">No airline by that name.</p>';
    page.querySelectorAll('[data-sort]').forEach((b) => b.classList.toggle('on', b.dataset.sort === fleetSort));
    more();
  };
  refresh();
  if (all.length > 1) {
    byId('sqq').oninput = refresh;
    byId('fls').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      fleetSort = b.dataset.sort;
      refresh();
    };
  }
  page.onscroll = () => {
    if (byId('fll') && shown < found.length && page.scrollTop + page.clientHeight > page.scrollHeight - 900) more();
  };
}

/* On the page of an airline: the registrations seen, model by model. */
export function fleetHtml(code) {
  const fleet = Play.fleets().find((f) => f.a === code);
  if (!fleet) return '';
  const step = Math.min(Play.fleetStep(fleet.n), Play.FLEET_STEPS.length - 1);
  return (
    '<h3>Seen above you<small>' +
    aircraftCount(fleet.n) +
    '</small></h3>' +
    `<div class="flt">${gauge(fleet.n, Play.FLEET_STEPS[step])}</div><p class="nt">${stepText(fleet.n)}</p>` +
    Object.keys(fleet.t)
      .sort((a, b) => fleet.t[b].length - fleet.t[a].length)
      .map(
        (type) =>
          `<h4>${escapeHtml(shownName(type))}<small>${fleet.t[type].length}</small></h4><div class="regs">` +
          fleet.t[type]
            .sort((a, b) => (a.reg < b.reg ? -1 : 1))
            .slice(0, 80)
            .map((x) =>
              Col.has('v', x.id)
                ? `<button data-go="vu" data-v="${escapeHtml(x.id)}">${escapeHtml(x.reg)}</button>`
                : `<span>${escapeHtml(x.reg)}</span>`,
            )
            .join('') +
          '</div>',
      )
      .join('')
  );
}

/* The last region found, seen from space (logbook.js fills the picture once on screen). */
export function placesTile() {
  const places = Play.places();
  return Scenes.tile(
    {
      name: 'world',
      title: 'Logbook',
      line: places.length
        ? PHR(places.length > 1 ? '{0} regions found' : '{0} region found', places.length)
        : 'The world, region by region',
      attributes: 'data-page="places"',
    },
    Scenes.globe() +
      '<span class="pinned">' +
      places
        .slice(0, 3)
        .reverse()
        .map((p, i) => stampHtml(p, 'tile' + i, 1))
        .join('') +
      '</span>',
  );
}
