/* The squadron of the day: five cards chosen by the player, and the page to choose one. */
import { BACK_ICON, byId, escapeHtml } from './base.js';
import { cardLook, rarityBadge } from './cards.js';
import { matchesQuery, shownName } from './catalog.js';
import { smallCard } from './challenges.js';
import { vibrate } from './effects.js';
import { title } from './list.js';
import { goBack } from './navigation.js';
import { visualOf } from './pictures.js';
import { state } from './state.js';

const TICK = '<i class="tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l5 5L19 7"/></svg></i>',
  clock = (t) => new Date(t).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });

function slotHtml(squadron, i) {
  const type = squadron.L[i];
  if (!type)
    return (
      `<button class="hr kc sq0" data-squad="${i}"><span class="nw"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><span class="tx"><b>` +
      'Choose</b></span></button>'
    );
  const flown = squadron.f[type],
    z = Game.r('t', type);
  return (
    `<button class="hr kc z${z}${cardLook('t', type)}" ` +
    (flown ? `data-ca="t|${escapeHtml(type)}"` : `data-squad="${i}"`) +
    `><span class="nw">${visualOf({ k: 't', id: type })}${rarityBadge(z)}</span>${flown ? TICK : ''}<span class="tx"><b>${escapeHtml(shownName(type))}</b><small>` +
    (flown ? 'Flew at ' + clock(flown[0]) : '+' + Play.progress(type) + ' towards its medal') +
    '</small></span></button>'
  );
}

export function squadronHtml() {
  const squadron = Play.squadron(),
    flown = Play.flown(squadron),
    chosen = squadron.L.filter(Boolean).length;
  let slots = '';
  for (let i = 0; i < Play.SLOTS; i++) slots += slotHtml(squadron, i);
  return (
    '<h3>Your squadron today<small>' +
    flown +
    ' of ¦out of' +
    Play.SLOTS +
    '</small></h3><p class="nt">' +
    (chosen
      ? flown === Play.SLOTS
        ? 'All five have flown. Well done!'
        : 'If one of them flies above you today, its card moves forward and earns ' + Play.FLOWN + ' points.'
      : 'Choose five of your cards. If one flies above you today, it moves forward: the rarer it is here, the more it gains.') +
    `</p><div class="vt">${slots}</div>`
  );
}

/* Guessing, the other thing to do today. */
export function todayHtml() {
  const g = Play.guesses(),
    done = g.a.length,
    right = g.a.filter(Boolean).length;
  if (!g.L.length) return '';
  return (
    '<h3>Guess the model<small>' +
    (done === g.L.length ? right + ' of ¦out of' + done : '+' + Play.GUESSED + ' points each') +
    '</small></h3>' +
    (done === g.L.length
      ? '<p class="nt">Five new shapes tomorrow.</p>'
      : '<p class="nt">Five shapes among what flies here. Which model is it?</p><div class="wr"><button class="on" data-page="guess">' +
        (done ? 'Continue' : 'Play') +
        '</button></div>')
  );
}

/* Cards that can join: those seen lately first, they have the best chance of coming back. */
export function enlistPage(slot) {
  state.drawToken++;
  const page = byId('hg'),
    squadron = Play.squadron(),
    all = Col.all('t'),
    candidates = Object.keys(all)
      .filter((t) => GLO[t] && !squadron.L.includes(t))
      .sort((a, b) => all[b].l - all[a].l);
  let shown = 0,
    found = candidates;
  page.className = 'page';
  page.innerHTML =
    '<div class="hd" style="padding-left:8px;justify-content:flex-start"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    '</button></div><h2><span class="big" id="hh"></span></h2><p class="nt">Latest seen first. The rarer it is here, the more its pass counts.</p>' +
    '<input id="sqq" type="search" placeholder="Model" aria-label="Search a card"><div class="gr" id="sql"></div>';
  title('hh', 'Squadron');
  byId('hb').onclick = goBack;
  const more = () => {
    byId('sql').insertAdjacentHTML(
      'beforeend',
      found
        .slice(shown, shown + 30)
        .map((t) =>
          smallCard({ k: 't', id: t, z: Game.r('t', t) }).replace(
            '</b></span></button>',
            '</b><small>+' + Play.progress(t) + ' towards its medal</small></span></button>',
          ),
        )
        .join(''),
    );
    shown += 30;
  };
  more();
  page.onscroll = () => {
    if (byId('sql') && shown < found.length && page.scrollTop + page.clientHeight > page.scrollHeight - 900) more();
  };
  page.scrollTop = 0;
  byId('sqq').oninput = function () {
    state.query = this.value;
    found = candidates.filter((t) => matchesQuery(shownName(t) + ' ' + t + ' ' + kindOf(t)));
    state.query = '';
    shown = 0;
    byId('sql').innerHTML = '';
    more();
  };
  byId('sql').addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('[data-ca]');
    if (!b || !Play.enlist(slot.slot, b.dataset.ca.split('|')[1])) return;
    vibrate('0,14');
    goBack();
  });
}
