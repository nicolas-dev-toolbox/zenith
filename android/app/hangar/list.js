/* The main page: search, tabs, list. */
import { fillStamps } from './logbook.js';
import { brandNews } from './away.js';
import { BACK_ICON, byId, escapeHtml } from './base.js';
import { matchesQuery, normalized, shownName } from './catalog.js';
import { challenges, levelName } from './challenges.js';
import { clearItem, sheet } from './dialogs.js';
import { rocketFamily } from './facts.js';
import {
  CATEGORIES,
  TABS,
  baseItems,
  categoryBar,
  filterBar,
  listOf,
  noFilters,
  seenOnes,
  tabFilters,
} from './filters.js';
import { goBack, openPage } from './navigation.js';
import { shortName } from './pictures.js';
import { objectRow, seenRow, spaceCatalogue, typeRow } from './rows.js';
import { share } from './share.js';
import { state } from './state.js';
import { ALL_TYPES, fullTitle } from './world.js';

var liveSighting = function (x) {
  return x;
};
var objectId = function (o) {
  return o.id;
};
function listRows() {
  var all = state.query.trim() !== '',
    groups = [],
    text;
  function sec(t, L) {
    if (L.length) groups = groups.concat([t + '<small>' + ZENITH.fr(L.length) + '</small>'], L);
  }
  if (all) {
    text = share(
      ALL_TYPES.filter(function (t) {
        return matchesQuery(shownName(t) + ' ' + t + ' ' + (TYPES[t] || [''])[0] + ' ' + kindOf(t));
      }),
      't',
      typeRow,
      liveSighting,
    );
    sec('In my cards', text.a);
    sec('To find', text.b);
    text = share(
      spaceCatalogue().filter(function (x) {
        return matchesQuery(
          x.n +
            ' space ' +
            (x.k === 'satellite'
              ? 'satellites'
              : x.k === 'rocketstage'
                ? 'rocketstage'
                : x.k === 'iss'
                  ? 'iss station'
                  : x.k === 'tiangong'
                    ? 'chinese station'
                    : 'nasa telescope'),
        );
      }),
      's',
      objectRow,
      objectId,
    );
    if (text.a.length + text.b.length && /^(iss|station|fus|esp|sat|hub|tel|tia|nasa)/.test(normalized(state.query))) {
      var o2 = groups;
      groups = [];
      sec('Space', text.a.concat(text.b));
      groups = groups.concat(o2);
    } else sec('Space', text.a.concat(text.b));
    sec(
      'Passes',
      seenOnes()
        .filter(function (v) {
          return v.sp
            ? matchesQuery(v.name + ' ' + (rocketFamily(v.kind) ? 'rocketstage' : v.kind))
            : matchesQuery(
                shownName(v.type) + ' ' + v.type + ' ' + fullTitle(Col.airlineCode(v)) + ' ' + v.reg + ' ' + v.call,
              );
        })
        .slice(0, 200)
        .map(function (v) {
          return [seenRow, v];
        }),
    );
    return groups;
  }
  return state.tab === 'defi' ? [] : listOf();
}

function progressHeader(n) {
  if (state.query.trim()) return '';
  if (state.tab === 'defi') return levelName() + challenges();
  return (
    categoryBar() +
    filterBar(n) +
    (state.tab === 'vus' && brandNews().length
      ? '<button class="btn" id="habs" style="margin:12px 0 0">Review my new finds (' +
        brandNews().length +
        ')</button>'
      : '')
  );
}

/* Empty list: say why, and offer what comes next. */
function emptyText() {
  var c = CATEGORIES.find(function (c) {
      return c[0] === state.category;
    })[1].toLowerCase(),
    b = baseItems(state.tab, state.category).length;
  if (b)
    return '<p class="none-yet">Nothing matches these filters.</p><button class="btn" data-rx="*">Clear the filters</button>';
  if (state.tab === 'todo') return '<p class="none-yet">You have found everything here. Well done!</p>';
  return (
    '<p class="none-yet">' +
    (state.tab === 'vus'
      ? 'No pass recorded' + (state.category ? ' in “' + c + '”' : '') + ' for now.'
      : state.category
        ? 'No cards in “' + c + '” for now.'
        : 'No cards yet. The first one arrives as soon as an aircraft passes above you.') +
    '</p>' +
    (state.tab === 'col' ? '<button class="btn" data-vt="todo">See what there is to find</button>' : '')
  );
}

export function showList() {
  var view = {};

  Guides.visit('tab/' + state.tab);

  window.Plane && window.Plane.stop();
  state.drawToken++;
  view.page = byId('hg');
  view.page.className = 'page';
  /* The challenges are the games of the Island: a page of their own, not a tab of the collection. */
  const games = state.tab === 'defi';
  view.page.innerHTML =
    (games
      ? '<div class="hd" style="padding-left:8px;justify-content:flex-start"><button class="ic" id="hb" aria-label="Back¦go back">' +
        BACK_ICON +
        '</button></div><h2><span class="big" id="hh"></span></h2>'
      : '<div class="hd"><h2><span class="big" id="hh"></span></h2><button id="hn">Level ' +
        Game.level(Game.points()).n +
        '</button></div>') +
    '<div id="hnv"></div><input id="hq" type="search" placeholder="Model, registration, airline" aria-label="Search the hangar"' +
    (games ? ' hidden' : '') +
    ' value="' +
    escapeHtml(state.query) +
    '"><div class="opt" id="hs">' +
    TABS.filter((t) => t[0] !== 'defi')
      .map((t) => '<button data-t="' + t[0] + '">' + t[1] + '</button>')
      .join('') +
    '</div><div id="hl"></div>';
  title('hh', games ? 'Challenges' : 'Hangar');
  view.groups = [];
  view.position = 0;
  view.section = 0;

  view.page.onscroll = function () {
    if (byId('hr') && view.page.scrollTop + view.page.clientHeight > view.page.scrollHeight - 1200) moreRows(view, 60);
    if (byId('hq')) showList.y = view.page.scrollTop;
  };
  state.update = function () {
    refreshList(view);
    view.page.scrollTop = 0;
  };
  refreshList(view);
  while (
    view.position < view.groups.length &&
    view.page.scrollHeight < (showList.y || 0) + view.page.clientHeight + 200
  )
    moreRows(view, 120);
  listClicks(view);
  if (games) byId('hb').onclick = goBack;
  else
    byId('hn').onclick = function () {
      state.tab = 'defi';
      state.fromTab = 'col';
      showList.y = 0;
      showList();
    };
  view.page.scrollTop = showList.y || 0;
}

function moreRows(view, n) {
  var o = '';
  for (var z = Math.min(view.groups.length, view.position + n); view.position < z; view.position++)
    o +=
      typeof view.groups[view.position] === 'string'
        ? '<h3>' + view.groups[view.position] + '</h3>'
        : view.groups[view.position][0](view.groups[view.position][1]);
  if (o) byId('hr').insertAdjacentHTML('beforeend', o);
}

function refreshList(view) {
  var k0 = byId('hk');
  if (k0) view.section = k0.scrollLeft;
  var searching = !!state.query.trim();
  byId('hs').hidden = searching || state.tab === 'defi';
  byId('hs')
    .querySelectorAll('button')
    .forEach(function (b) {
      b.className = b.dataset.t === state.tab ? 'on' : '';
    });
  byId('hnv').innerHTML = shortName();
  view.groups = listRows();
  view.position = 0;
  var n = view.groups.filter(function (x) {
    return typeof x !== 'string';
  }).length;
  byId('hl').innerHTML =
    progressHeader(n) +
    '<div id="hr" class="gr' +
    (state.tab === 'vus' && !searching ? ' jr1' : '') +
    '"></div>' +
    (n || (state.tab === 'defi' && !searching)
      ? ''
      : searching
        ? '<p class="none-yet">No results for “' +
          escapeHtml(state.query) +
          '”. Try a model (A320) or a registration.</p>'
        : emptyText());
  moreRows(view, 60);
  if (byId('hl').querySelector('.pinned')) fillStamps(byId('hg'), Play.places().slice(0, 3).reverse());
  var k = byId('hk');
  if (k) {
    k.scrollLeft = view.section;
    var b = k.querySelector('.on');
    if (b && (b.offsetLeft < k.scrollLeft || b.offsetLeft + b.offsetWidth + 20 > k.scrollLeft + k.clientWidth))
      k.scrollLeft = b.offsetLeft - (k.clientWidth - b.offsetWidth) / 2;
  }
}

function showTab(view, t) {
  state.tab = t;
  Guides.visit('tab/' + t);
  state.query = '';
  byId('hq').value = '';
  refreshList(view);
  view.page.scrollTop = 0;
}

function listClicks(view) {
  byId('hq').oninput = function () {
    state.query = this.value;
    refreshList(view);
  };
  byId('hs').onclick = function (e) {
    var b = e.target.closest('button');
    if (b) showTab(view, b.dataset.t);
  };
  byId('hl').addEventListener('click', function (event) {
    var g = event.target.closest('[data-g]'),
      x = event.target.closest('[data-rx]'),
      moreButton = event.target.closest('[data-vt]');
    /* Changing category removes the previous filters: never an invisible or impossible filter. */
    if (g) {
      state.category = g.dataset.g;
      ['col', 'todo', 'vus'].forEach(function (t) {
        tabFilters[t] = Object.assign(noFilters(), { tri: tabFilters[t].tri });
      });
      refreshList(view);
    } else if (x) {
      var f = tabFilters[state.tab],
        k = x.dataset.rx;
      if (k === '*') clearItem();
      else if (k === 'r') f.r.splice(f.r.indexOf(+x.dataset.rv), 1);
      else f[k] = k === 'd3' || k === 'nv' ? false : '';
      refreshList(view);
    } else if (moreButton) showTab(view, moreButton.dataset.vt);
    else if (event.target.closest('#htr')) sheet('tri');
    else if (event.target.closest('#hft')) sheet('filtre');
    else if (event.target.closest('#hvt')) openPage({ k: 'vit' });
    else if (event.target.closest('#habs')) openPage({ k: 'abs' });
  });
  byId('hnv').onclick = function (e) {
    if (e.target.closest('#hr0')) openPage({ k: 'rev' });
  };
}

export function title(id, t) {
  ZENITH.big1(
    byId(id),
    t,
    Object.assign({}, ZENITH.FIT[ZENITH.cfg.theme], {
      cut: id === 'hh' ? (byId('hn') ? 122 : byId('hx') ? 60 : 0) : 0,
    }),
  );
}
