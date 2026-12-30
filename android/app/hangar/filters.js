/* Tabs, filters, sorts, and the lists they give. */
import { CLOSE_ICON, escapeHtml } from './base.js';
import { shortDay } from './cards.js';
import { shownName } from './catalog.js';
import { cardFamily, nearbyRow, objectRow, rankOf, seenRow, spaceCatalogue, typeRow } from './rows.js';
import { SILHOUETTES } from './silhouettes.js';
import { state } from './state.js';
import { ALL_TYPES } from './world.js';

/* Log: aircraft and space objects together, most recent first. */
export function seenOnes() {
  var L = Col.all('v'),
    S = Col.all('s');
  return Object.keys(L)
    .map(function (k) {
      return Object.assign({ id: k }, L[k]);
    })
    .concat(
      Object.keys(S).map(function (k) {
        return Object.assign({ id: k, sp: 1 }, S[k]);
      }),
    )
    .sort(function (a, b) {
      return b.l - a.l;
    });
}

/* The tab says what is being looked at, the filters only reduce: "seen or not" is never a filter, each setting exists in one place only, and only what makes sense and has at least one result in the tab is offered. */
export var noFilters = function () {
  return { tri: '', r: [], f: '', per: '', d3: false };
};
export var tabFilters = { col: noFilters(), todo: noFilters(), vus: noFilters(), defi: noFilters() };
export var TABS = [
  ['col', 'My cards'],
  ['todo', 'To find'],
  ['vus', 'Log'],
  ['defi', 'Challenges'],
];
export var SORTS = {
  col: [
    ['', 'Last seen'],
    ['rare', 'Rarest'],
    ['n', 'Most often seen'],
    ['pres', 'Closest passes¦feminine'],
    ['nom', 'A to Z'],
  ],
  todo: [
    ['', 'Easiest to see'],
    ['rare', 'Rarest'],
    ['nom', 'A to Z'],
  ],
  vus: [
    ['', 'Newest'],
    ['anc', 'Oldest'],
    ['rare', 'Rarest'],
    ['pres', 'Closest passes¦masculine'],
  ],
};
export var PERIODS = [
  ['1', 'Today'],
  ['7', 'Last 7 days'],
  ['30', 'Last 30 days'],
];
export function filterCount(f) {
  return f.r.length + (f.f ? 1 : 0) + (f.per ? 1 : 0) + (f.d3 ? 1 : 0) + (f.nv ? 1 : 0);
}

/* An aircraft is a code ("A320"), a space object is an object {id, n, k}: a single list, filtered by category. */
export var CATEGORIES = [
  ['', 'All', 'J'],
  ['L', 'Airliners', 'J'],
  ['M', 'Military¦many', 'D'],
  ['H', 'Helicopters', 'H'],
  ['A', 'Business jets', 'J'],
  ['G', 'Light aircraft', 'P'],
  ['S', 'Space', 'S'],
];
function kindCode(x) {
  return typeof x === 'string' ? 't' : 's';
}

function idOf(x) {
  return typeof x === 'string' ? x : x.id;
}

function rarityOf(x) {
  return Game.r(kindCode(x), idOf(x), x.k);
}

function ownedEntry(x) {
  return Col.get(kindCode(x), idOf(x));
}

function every(c) {
  return (c === 'S' ? [] : ALL_TYPES).concat(c && c !== 'S' ? [] : spaceCatalogue()).filter(function (x) {
    return (
      Game.cat(x, c) &&
      (typeof x !== 'string'
        ? !(state.tab === 'todo' && tabFilters.todo.nv)
        : Col.has('t', x) || (!Col.eu(x) && !!(state.tab === 'todo' && tabFilters.todo.nv) === !!unfindable(x)))
    );
  });
}

function itemRow(x) {
  return typeof x === 'string' ? typeRow(x) : objectRow(x);
}

/* The content of a tab, for a category, before any filter. */
export function baseItems(t, c) {
  return t === 'vus'
    ? seenOnes().filter(function (v) {
        return !c || (v.sp ? c === 'S' : Game.cat(v.type, c));
      })
    : every(c).filter(function (x) {
        return !!ownedEntry(x) === (t === 'col');
      });
}

export function level(x) {
  return x && x.l ? rankOf(x) : rarityOf(x);
}

/* except = ignored setting, to count what each choice would give. */
export function passesFilters(f, except) {
  var J = new Date();
  J.setHours(0, 0, 0, 0);
  var min = f.per === '1' ? +J : f.per ? Date.now() - f.per * 864e5 : 0;
  return function (x) {
    var v = !!x.l;
    return (
      (except === 'r' || !f.r.length || f.r.indexOf(v ? rankOf(x) : rarityOf(x)) >= 0) &&
      (except === 'per' || !min || !v || x.l >= min) &&
      (except === 'f' || !f.f || (!v && !!GLO[x] && GLO[x].f === f.f)) &&
      (except === 'd3' || !f.d3 || (typeof x === 'string' ? !!MODELS[x] : !v && !cardFamily(x.k).flat))
    );
  };
}

/* Models seen around by the services, never yet in the circle: the best chances, on top of the list. */
function nearbyGroup(items) {
  var nearby = Col.game().nb || {},
    list = items
      .filter(function (x) {
        return nearby[x];
      })
      .sort(function (a, b) {
        return nearby[b][0] - nearby[a][0] || nearby[a][2] - nearby[b][2];
      })
      .slice(0, 12);
  if (!list.length) return [];
  return ['Seen around you<small>' + list.length + '</small>'].concat(
    list.map(function (type) {
      return [nearbyRow, type];
    }),
  );
}

export function listOf() {
  var view = {};

  view.openTab = state.tab;
  view.filters = tabFilters[view.openTab];
  view.items = baseItems(view.openTab, state.category).filter(passesFilters(view.filters));
  view.groups = [];
  if (view.openTab === 'vus') {
    return journalGroups(view);
  }
  var nameOf = function (x) {
    return typeof x === 'string' ? shownName(x) : x.n;
  };

  view.flying = function (x) {
    var c = RARE.t[x];
    return c ? c.n : 0;
  };

  var Z = {};
  view.items.forEach(function (x) {
    Z[idOf(x)] = rarityOf(x);
  });
  view.stat = function (x) {
    return Z[idOf(x)];
  };

  var byName = function (x, y) {
    return nameOf(x).localeCompare(nameOf(y), 'fr', { numeric: true });
  };
  if (view.filters.tri === 'rare' || (view.openTab === 'todo' && !view.filters.tri)) {
    var around = view.openTab === 'todo' && !view.filters.tri ? nearbyGroup(view.items) : [];
    return around.concat(rarityGroups(view));
  }
  if (view.filters.tri === 'nom') view.items.sort(byName);
  else if (view.filters.tri === 'n')
    view.items.sort(function (x, y) {
      return ownedEntry(y).n - ownedEntry(x).n || ownedEntry(y).l - ownedEntry(x).l;
    });
  else if (view.filters.tri === 'pres')
    view.items.sort(function (x, y) {
      var a = ownedEntry(x).d,
        b = ownedEntry(y).d;
      return (a == null ? 999 : a) - (b == null ? 999 : b);
    });
  else
    view.items.sort(function (x, y) {
      return ownedEntry(y).l - ownedEntry(x).l;
    });
  return view.items.map(function (x) {
    return [itemRow, x];
  });
}

function journalGroups(view) {
  var today = new Date().toDateString(),
    yesterday = new Date(Date.now() - 864e5).toDateString(),
    jr = '';
  if (view.filters.tri === 'anc') view.items.reverse();
  if (view.filters.tri === 'rare')
    view.items.sort(function (a, b) {
      return rankOf(b) - rankOf(a) || b.l - a.l;
    });
  if (view.filters.tri === 'pres')
    view.items.sort(function (a, b) {
      return (a.d == null ? 999 : a.d) - (b.d == null ? 999 : b.d);
    });
  view.items.forEach(function (v) {
    if (!view.filters.tri || view.filters.tri === 'anc') {
      var j = new Date(v.l).toDateString();
      if (j !== jr) {
        jr = j;
        view.groups.push(j === today ? 'Today' : j === yesterday ? 'Yesterday' : shortDay(v.l));
      }
    }
    view.groups.push([seenRow, v]);
  });
  return view.groups;
}

function rarityGroups(view) {
  var rec =
    view.openTab === 'col'
      ? function (x, y) {
          return ownedEntry(y).l - ownedEntry(x).l;
        }
      : function (x, y) {
          return view.flying(y) - view.flying(x);
        };
  view.items.sort(function (x, y) {
    return (
      (view.filters.tri === 'rare' ? view.stat(y) - view.stat(x) : view.stat(x) - view.stat(y)) ||
      (view.filters.tri === 'rare' ? (y.k === 'iss') - (x.k === 'iss') : 0) ||
      rec(x, y) ||
      0
    );
  });
  var c0 = 0;
  view.items.forEach(function (item) {
    if (view.stat(item) !== c0) {
      c0 = view.stat(item);
      view.groups.push(
        Game.NIV[c0].n +
          '<small>' +
          ZENITH.fr(
            view.items.filter(function (y) {
              return view.stat(y) === c0;
            }).length,
          ) +
          (view.openTab === 'todo' ? ' to find' : '') +
          '</small>',
      );
    }
    view.groups.push([itemRow, item]);
  });
  return view.groups;
}

/* The categories, shared by the three tabs; the number is that of the open tab. */
export function categoryBar() {
  return (
    '<div class="chp ca" id="hk" role="group" aria-label="Category">' +
    CATEGORIES.map(function (c) {
      var n = baseItems(state.tab, c[0]).length;
      return (
        '<button data-g="' +
        c[0] +
        '" aria-pressed="' +
        (state.category === c[0]) +
        '" class="' +
        (state.category === c[0] ? 'on' : '') +
        (n ? '' : ' nul') +
        '"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="' +
        SILHOUETTES[c[2]] +
        '"/></svg><span><b>' +
        c[1] +
        '</b><small>' +
        ZENITH.fr(n) +
        '</small></span></button>'
      );
    }).join('') +
    '</div>'
  );
}

function countWord(n) {
  return n > 1
    ? state.tab === 'vus'
      ? ' passes'
      : state.tab === 'todo'
        ? ' to find'
        : ' cards'
    : state.tab === 'vus'
      ? ' pass'
      : state.tab === 'todo'
        ? ' to find'
        : ' card';
}

/* One line: how many, in which order, which filters; each filter is removed with one tap. */
export function filterBar(count) {
  var filters = tabFilters[state.tab],
    total = baseItems(state.tab, state.category).length,
    active = filterCount(filters),
    parts = [];
  filters.r
    .slice()
    .sort()
    .forEach(function (z) {
      parts.push(['r', z, Game.NIV[z].n]);
    });
  if (filters.f) parts.push(['f', '', filters.f]);
  if (filters.per)
    parts.push([
      'per',
      '',
      PERIODS.find(function (p) {
        return p[0] === filters.per;
      })[1],
    ]);
  if (filters.d3) parts.push(['d3', '', 'With a 3D model']);
  if (filters.nv) parts.push(['nv', '', 'Not findable']);
  return (
    '<p class="cb"><b>' +
    (active ? ZENITH.fr(count) + ' of ¦out of' + ZENITH.fr(total) : ZENITH.fr(total)) +
    countWord(total) +
    '</b>' +
    (state.tab === 'col' && !active ? ' of ¦out of' + ZENITH.fr(every(state.category).length) + ' possible' : '') +
    '</p><div class="trf"><button id="htr"><svg viewBox="0 0 24 24"><path d="M8 5v14M4.500 15.500L8 19l3.500-3.500M16 19V5M12.500 8.500L16 5l3.500 3.500"/></svg><span>' +
    SORTS[state.tab].find(function (c) {
      return c[0] === filters.tri;
    })[1] +
    '</span></button><button id="hft" class="' +
    (active ? 'on' : '') +
    '"><svg viewBox="0 0 24 24"><path d="M4 7h16M7 12h10M10 17h4"/></svg><span>' +
    (active ? active + (active > 1 ? ' filters' : ' filter') : 'Filter') +
    '</span></button></div>' +
    (parts.length
      ? '<div class="af">' +
        parts
          .map(function (a) {
            return (
              '<button data-rx="' +
              a[0] +
              '" data-rv="' +
              a[1] +
              '" aria-label="Remove the filter ' +
              escapeHtml(a[2]) +
              '">' +
              escapeHtml(a[2]) +
              CLOSE_ICON +
              '</button>'
            );
          })
          .join('') +
        (parts.length > 1 ? '<button data-rx="*" class="tt">Clear all</button>' : '') +
        '</div>'
      : '')
  );
}
