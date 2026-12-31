/* Opening, closing and going back, taps. */
import { airlinePage } from './airline-page.js';
import { awayBanner } from './away.js';
import { BACK_ICON, byId } from './base.js';
import { showSpan, smallCard } from './challenges.js';
import { dayPage } from './day.js';
import { recapPage } from './recap.js';
import { details } from './details.js';
import { closeDialog } from './dialogs.js';
import { vibrate } from './effects.js';
import { leave } from './enter.js';
import { guessClick, guessPage } from './guess.js';
import { SPACE_LIGHTS } from './lights.js';
import { showList, title } from './list.js';
import { revealCards } from './reveal.js';
import { cardFamily, spaceCatalogue } from './rows.js';
import { ownWindow, showcase, showcasePage } from './showcase.js';
import { enlistPage, removeFromSquadron } from './squadron.js';
import { state } from './state.js';
import { fleetsPage } from './travel.js';
import { placesPage } from './logbook.js';

function pickDialog(slot) {
  state.drawToken++;
  var page = byId('hg'),
    chosen = showcasePage(),
    candidates = ownWindow().filter(function (x) {
      return chosen.indexOf(x.k + '|' + x.id) < 0;
    }),
    shown = 0;
  page.className = 'page';
  page.innerHTML =
    '<div class="hd" style="padding-left:8px;justify-content:flex-start"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    '</button></div><h2><span class="big" id="hh"></span></h2><p class="su">' +
    (candidates.length ? 'Rarest first.' : 'All your cards are already in the showcase.') +
    '</p><div class="gr" id="vli"></div>';
  title('hh', 'Choose a card');
  byId('hb').onclick = goBack;
  function more() {
    byId('vli').insertAdjacentHTML(
      'beforeend',
      candidates
        .slice(shown, shown + 30)
        .map(smallCard)
        .join(''),
    );
    shown += 30;
  }
  more();
  page.onscroll = function () {
    if (byId('vli') && shown < candidates.length && page.scrollTop + page.clientHeight > page.scrollHeight - 900)
      more();
  };
  page.scrollTop = 0;
  byId('vli').addEventListener('click', function (e) {
    e.stopPropagation();
    var b = e.target.closest('[data-ca]');
    if (!b) return;
    chosen[slot.i] = b.dataset.ca;
    Col.game().vt = chosen;
    Col.save();
    vibrate('0,14');
    setTimeout(function () {
      Friends.publishProfile();
    }, 3000);
    goBack();
  });
}

function showPage() {
  closeDialog();
  setTimeout(ZENITH.paint, 0);
  var s = state.pageStack[state.pageStack.length - 1];
  if (!s) return showList();
  Guides.visit('hangar/' + (s.k || (cardFamily(s.esp, s.sid).own && s.esp ? 'night' : 'page')));
  if (s.k === 'abs') awayBanner();
  else if (s.k === 'vit') showcase();
  else if (s.k === 'vch') pickDialog(s);
  else if (s.k === 'rev') revealCards(s);
  else if (s.k === 'cie') airlinePage(s.a);
  else if (s.k === 'squad') enlistPage(s);
  else if (s.k === 'day') dayPage();
  else if (s.k === 'recap') recapPage(s.period);
  else if (s.k === 'guess') guessPage();
  else if (s.k === 'fleets') fleetsPage();
  else if (s.k === 'places') placesPage();
  else details(s);
}

export function openPage(o) {
  var h = byId('hg');
  if (state.pageStack.length && state.pageStack[state.pageStack.length - 1].k === 'abs') awayBanner.y = h.scrollTop;
  if (!state.pageStack.length) showList.y = h.scrollTop;
  else state.pageStack[state.pageStack.length - 1].y = 0;
  state.pageStack.push(o);
  showPage();
}

export function goBack() {
  if (byId('hg').hidden) return false;
  if (closeDialog() || leave()) return true;
  if (!state.pageStack.length) {
    if (state.tab === 'defi' && state.fromTab) {
      state.tab = state.fromTab;
      state.fromTab = '';
      showList();
    } else closeHangar();
    return true;
  }
  var s = state.pageStack.pop();
  if (!state.pageStack.length && s.direct) {
    closeHangar();
    if (s.k === 'vit') Friends.open();
    return true;
  }
  showPage();
  return true;
}

export function closeHangar() {
  /* Pack left closed: what joined it meanwhile waits with the rest, instead of offering the pack again at once. */
  if (byId('pq')) ZENITH.propose();
  window.Plane && window.Plane.stop();
  state.drawToken++;
  state.pageStack = [];
  byId('hg').hidden = true;
  byId('hg').innerHTML = '';
  Guides.visit('sky/map');
  ZENITH.paint();
  setTimeout(ZENITH.present, 250);
}

export function openHangar(request) {
  state.fromTab = '';
  /* Opened by its tab: the collection. The challenges are asked for by name. */
  if (request.tab) state.tab = request.tab;
  else if (state.tab === 'defi') state.tab = 'col';
  byId('toast').classList.remove('show');
  byId('hg').hidden = false;
  ZENITH.paint();
  state.pageStack = [];
  awayBanner.y = 0;
  if (request.abs) {
    ZENITH.absSeen();
    openPage({ k: 'rev', away: 1, direct: 1 });
  } else if (request.card)
    openPage({ k: 'rev', solo: 1, direct: 1, i: 0, L: [Game.card({ k: request.card[0], id: request.card[1] })] });
  else if (request.page) openPage({ k: request.page, period: request.period, direct: 1 });
  else if (request.rev) openPage({ k: 'rev', direct: 1, only: request.only });
  else if (request.sat) {
    openPage({
      esp: Col.kind(request.sat),
      sid: request.sat.id,
      nm: request.sat.name === 'ISS' ? '' : request.sat.name,
      direct: 1,
    });
  } else if (request.obj) openPage({ esp: request.obj.kind, sid: request.obj.id, nm: request.obj.name, direct: 1 });
  else if (request.vu) {
    var w = Col.get('v', request.vu),
      ab = Game.file().length > 0;
    if (ab) state.pageStack.push({ k: 'rev', away: 1, direct: 1 });
    openPage({
      type: w.type,
      cie: Col.airlineCode(w),
      plane: { id: request.vu, call: w.call, reg: w.reg, track: 200 },
      photo: w.pic ? { src: w.pic, cr: w.cr || '', link: w.link || '' } : null,
      direct: ab ? 0 : 1,
    });
  } else if (request.vit) openPage({ k: 'vit', direct: 1 });
  else if (request.cie) openPage({ k: 'cie', a: request.cie, direct: 1 });
  else if (request.plane) {
    var p = request.plane,
      a = Col.airlineCode(p);
    openPage({
      type: p.type,
      cie: a,
      plane: { id: p.id, call: p.call, reg: p.reg, track: p.track },
      photo: request.photo,
      direct: 1,
    });
  } else showList();
}

byId('hg').addEventListener('click', function (e) {
  var b = e.target.closest('button');
  if (!b) return;
  var data = b.dataset,
    current = state.pageStack[state.pageStack.length - 1];
  if (data.span) return showSpan(data.span);
  if (data.recap) {
    if (!current || current.k !== 'recap') return openPage({ k: 'recap', period: data.recap });
    current.period = data.recap;
    return recapPage(data.recap);
  }
  if (data.unsquad) return removeFromSquadron(b);
  if (data.squad) return openPage({ k: 'squad', slot: +data.squad });
  if (data.page) return openPage({ k: data.page });
  if (data.guess) return guessClick(b);
  if (data.ca) {
    var ca = data.ca.split('|'),
      cz = { k: ca[0], id: ca[1], z: Game.r(ca[0], ca[1]) };
    openPage({ k: 'rev', solo: 1, L: [cz], i: 0 });
    return;
  }
  if (data.go === 'type') openPage({ type: data.v });
  else if (data.go === 'cie') openPage({ k: 'cie', a: data.v });
  else if (data.go === 'obj') {
    var y = data.v.split('|'),
      ob = spaceCatalogue().find(function (z) {
        return z.id === y[0];
      });
    openPage({ esp: y[1], sid: y[0], nm: ob && ob.n });
  } else if (data.go === 'ct') {
    var z = data.v.split('|');
    openPage(Col.has('p', z[0] + '-' + z[1]) ? { type: z[1], cie: z[0] } : { type: z[1], cie: z[0], lock: 1 });
  } else if (data.go === 'vu') {
    var v = Col.get('v', data.v);
    openPage({
      type: v.type,
      cie: Col.airlineCode(v),
      plane: { id: data.v, call: v.call, reg: v.reg, track: 200 },
      photo: v.pic ? { src: v.pic, cr: v.cr || '', link: v.link || '' } : null,
    });
  } else if (data.u) N.open(data.u);
  else if (data.w)
    N.open('https://' + LG + '.wikipedia.org/w/index.php?search=' + encodeURIComponent(data.w.replace(/_/g, ' ')));
  else if (data.ci) openPage({ k: 'cie', a: data.ci });
  else if (data.c && current) {
    current.cie = data.c;
    current.plane = null;
    current.photo = null;
    current.livree = 1;
    current.y = byId('hg').scrollTop;
    details(current);
  } else if (data.l && current) {
    if (
      SPACE_LIGHTS.some(function (z) {
        return z[0] === data.l;
      })
    )
      state.chosenSpaceLight = data.l;
    else state.chosenLight = data.l;
    current.y = byId('hg').scrollTop;
    details(current);
  } else if (data.st != null && current && current.type) {
    var G = Col.game();
    (G.st = G.st || {})[current.type] = data.st;
    Col.save();
    vibrate('0,10');
    current.y = byId('hg').scrollTop;
    details(current);
  } else if (data.m && current) {
    current.mode = data.m;
    current.y = byId('hg').scrollTop;
    details(current);
  }
});

/* Back to top as soon as the page is scrolled. */
var topButton = byId('top');
function updateTopButton() {
  var h = byId('hg');
  topButton.hidden = h.hidden || h.scrollTop < 700 || !!byId('fs') || / fi| rv/.test(' ' + h.className);
}

export function isDark() {
  var h = byId('hg'),
    v = byId('hv');
  return !h.hidden && !!v && !!v.dataset.isDark && h.scrollTop < v.offsetHeight - 40;
}

byId('hg').addEventListener(
  'scroll',
  function () {
    var f = isDark();
    if (f !== state.darkTop) {
      state.darkTop = f;
      ZENITH.paint();
    }
  },
  { passive: true },
);

byId('hg').addEventListener('scroll', updateTopButton, { passive: true });

new MutationObserver(updateTopButton).observe(byId('hg'), { attributes: true, childList: true });

topButton.onclick = function () {
  var h = byId('hg');
  h.scrollTo({
    top: 0,
    behavior: h.scrollTop < 9000 && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto',
  });
};
