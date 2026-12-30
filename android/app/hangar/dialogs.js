/* Dialogs that slide from the bottom. */
import { byId, escapeHtml } from './base.js';
import { PERIODS, SORTS, baseItems, filterCount, level, noFilters, passesFilters, tabFilters } from './filters.js';
import { silhouette } from './silhouettes.js';
import { state } from './state.js';
import { ALL_TYPES } from './world.js';

export function sheet(what) {
  var view = { what: what };

  view.openTab = state.tab;
  view.chosen = tabFilters[view.openTab];
  view.sheetBox = document.createElement('div');
  closeDialog();
  view.sheetBox.id = 'fs';

  view.sheetBox.onclick = function (event) {
    event.stopPropagation();
    var tr = event.target.closest('[data-tr]');
    if (tr) {
      view.chosen.tri = tr.dataset.tr;
      closeDialog();
      state.update();
      return;
    }
    if (event.target === view.sheetBox || event.target.closest('[data-fok]')) {
      closeDialog();
      return;
    }
    if (event.target.closest('[data-fz]')) {
      clearItem();
      view.chosen = tabFilters[view.openTab];
      paintSheet(view);
      state.update();
      return;
    }
    var b = event.target.closest('[data-fk]');
    if (!b) return;
    var k = b.dataset.fk,
      v = b.dataset.fv;
    if (k === 'r') {
      v = +v;
      var i = view.chosen.r.indexOf(v);
      if (i < 0) view.chosen.r.push(v);
      else view.chosen.r.splice(i, 1);
    } else if (k === 'd3') view.chosen.d3 = !view.chosen.d3;
    else if (k === 'nv') view.chosen.nv = !view.chosen.nv;
    else view.chosen[k] = view.chosen[k] === v ? '' : v;
    paintSheet(view);
    state.update();
  };
  view.sheetBox.onchange = function (e) {
    if (e.target.dataset.fs) {
      view.chosen[e.target.dataset.fs] = e.target.value;
      paintSheet(view);
      state.update();
    }
  };
  paintSheet(view);
  byId('hg').appendChild(view.sheetBox);
}

/* Possible choices with their number, taking the other filters into account. */
function tally(view, k, fn) {
  var m = {};
  baseItems(view.openTab, state.category)
    .filter(passesFilters(view.chosen, k))
    .forEach(function (x) {
      [].concat(fn(x)).forEach(function (c) {
        if (c) m[c] = (m[c] || 0) + 1;
      });
    });
  return m;
}

function choiceButton(view, k, v, label, count, on, z) {
  return (
    '<button data-fk="' +
    k +
    '" data-fv="' +
    escapeHtml(v) +
    '" aria-pressed="' +
    on +
    '" class="' +
    (on ? 'on' : '') +
    (z ? ' z' + z : '') +
    '"' +
    (count || on ? '' : ' disabled') +
    '>' +
    (z ? '<i class="pt"></i>' : '') +
    escapeHtml(label) +
    (count == null ? '' : '<small>' + ZENITH.fr(count) + '</small>') +
    '</button>'
  );
}

function filterChoices(view) {
  var R = tally(view, 'r', level),
    html =
      '<h3>Rarity</h3><div class="wr">' +
      [1, 2, 3, 4, 5, 6]
        .map(function (z) {
          return choiceButton(view, 'r', z, Game.NIV[z].n, R[z] || 0, view.chosen.r.indexOf(z) >= 0, z);
        })
        .join('') +
      '</div>';
  if (view.openTab === 'vus') {
    html += periodChoices(view);
    return html;
  }
  if (state.category !== 'S') {
    var makers = tally(view, 'f', function (x) {
        return GLO[x] ? GLO[x].f : '';
      }),
      K = Object.keys(makers).sort(function (a, b) {
        return a.localeCompare(b, 'fr');
      });
    if (view.chosen.f && K.indexOf(view.chosen.f) < 0) K.unshift(view.chosen.f);
    if (K.length > 1 || view.chosen.f)
      html +=
        '<h3>Manufacturer</h3><select data-fs="f" aria-label="Manufacturer"><option value="">All</option>' +
        K.map(function (c) {
          return (
            '<option value="' +
            escapeHtml(c) +
            '"' +
            (view.chosen.f === c ? ' selected' : '') +
            '>' +
            escapeHtml(c) +
            ' (' +
            (makers[c] || 0) +
            ')</option>'
          );
        }).join('') +
        '</select>';
  }
  return (
    html +
    '<h3>Image</h3><div class="wr">' +
    choiceButton(
      view,
      'd3',
      '1',
      'With a 3D model',
      baseItems(view.openTab, state.category).filter(passesFilters(Object.assign({}, view.chosen, { d3: true })))
        .length,
      view.chosen.d3,
    ) +
    '</div>' +
    (view.openTab === 'todo' && state.category !== 'S'
      ? '<h3>Not findable</h3><p class="nt">Those that no longer fly, or that no tracker has ever picked up. They are left out of what you still have to find.</p><div class="wr">' +
        choiceButton(
          view,
          'nv',
          '1',
          'Show only these',
          ALL_TYPES.filter(function (x) {
            return unfindable(x) && !Col.has('t', x) && Game.cat(x, state.category);
          }).length,
          view.chosen.nv,
        ) +
        '</div>'
      : '')
  );
}

function periodChoices(view) {
  return (
    '<h3>Period</h3><div class="wr">' +
    PERIODS.map(function (p) {
      var g = Object.assign({}, view.chosen, { per: p[0] });
      return choiceButton(
        view,
        'per',
        p[0],
        p[1],
        baseItems(view.openTab, state.category).filter(passesFilters(g)).length,
        view.chosen.per === p[0],
      );
    }).join('') +
    '</div>'
  );
}

function paintSheet(view) {
  var scrolled = view.sheetBox.firstChild ? view.sheetBox.querySelector('.fb').scrollTop : 0,
    count = baseItems(view.openTab, state.category).filter(passesFilters(view.chosen)).length;
  view.sheetBox.innerHTML =
    view.what === 'tri'
      ? '<div class="fc" role="dialog" aria-label="Sort"><div class="fh"><b>Sort by</b></div><div class="fb tl">' +
        SORTS[view.openTab]
          .map(function (c) {
            return (
              '<button data-tr="' +
              c[0] +
              '" aria-pressed="' +
              (view.chosen.tri === c[0]) +
              '" class="' +
              (view.chosen.tri === c[0] ? 'on' : '') +
              '">' +
              c[1] +
              '</button>'
            );
          })
          .join('') +
        '</div></div>'
      : '<div class="fc" role="dialog" aria-label="Filter"><div class="fh"><b>Filter</b>' +
        (filterCount(view.chosen) ? '<button data-fz>Clear all</button>' : '') +
        '</div><div class="fb">' +
        filterChoices(view) +
        '</div><button class="btn main" data-fok>' +
        (count ? 'Show ' + (count > 1 ? 'the ' + ZENITH.fr(count) + ' results' : 'the result') : 'No results') +
        '</button></div>';
  view.sheetBox.querySelector('.fb').scrollTop = scrolled;
}

export function clearItem() {
  tabFilters[state.tab] = Object.assign(noFilters(), { tri: tabFilters[state.tab].tri });
}

/* Card photo not found: the silhouette, never a broken image. */
document.addEventListener(
  'error',
  function (e) {
    var i = e.target,
      b = i.tagName === 'IMG' && i.closest && i.closest('#hg .hr[data-v]');
    if (b && b.dataset.go === 'type') {
      var tp = Col.get('t', b.dataset.v);
      if (tp && tp.im === i.getAttribute('src')) Col.photo(b.dataset.v, '');
    }
    if (b)
      (i.closest('.ph1') || i).outerHTML = silhouette(
        b.dataset.go === 'type' ? b.dataset.v : b.dataset.go === 'obj' ? '*' : '',
      );
  },
  true,
);

export function closeDialog() {
  var o = byId('fs');
  if (!o) return false;
  o.remove();
  return true;
}

state.update = function () {};
