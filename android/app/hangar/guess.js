/* Guess the model: only its shape is shown, then its picture and one fact. */
import { BACK_ICON, byId, escapeHtml } from './base.js';
import { shownName } from './catalog.js';
import { vibrate } from './effects.js';
import { title } from './list.js';
import { goBack } from './navigation.js';
import { thumbnailFor } from './silhouettes.js';
import { state } from './state.js';

/* One sentence that helps to recognise it next time: only facts of the database. */
function fact(type) {
  const spec = SPEC[type],
    real = MODELS[type] && MODELS[type].real;
  return [
    real && ZENITH.fr(real[0], 1) + ' m long, ' + ZENITH.fr(real[1], 1) + ' m wide',
    spec && 'first flight in ' + spec[3],
  ]
    .filter(Boolean)
    .join(', ');
}

export function guessPage() {
  state.drawToken++;
  const page = byId('hg'),
    g = Play.guesses(),
    question = g.L[g.a.length];
  page.className = 'page';
  page.innerHTML =
    '<div class="hd" style="padding-left:8px;justify-content:flex-start"><button class="ic" id="hb" aria-label="Back¦go back">' +
    BACK_ICON +
    '</button></div><h2><span class="big" id="hh"></span></h2>' +
    `<div class="gdots">` +
    g.L.map(
      (_, i) => `<i class="${i < g.a.length ? (g.a[i] ? 'ok' : 'ko') : i === g.a.length ? 'now' : ''}"></i>`,
    ).join('') +
    '</div>' +
    (question
      ? `<div class="gss" id="gss"><img alt="" src="${thumbnailFor(question[0])}"><i style="--shape:url(${thumbnailFor(question[0])})"></i></div>` +
        `<p class="su" id="gst">${question[2] ? 'You missed it last time. Which model is it?' : 'Which model is it?'}</p>` +
        '<div class="gch">' +
        question[1].map((t) => `<button data-guess="${escapeHtml(t)}">${escapeHtml(shownName(t))}</button>`).join('') +
        '</div>'
      : endHtml(g));
  title('hh', 'Guess');
  byId('hb').onclick = goBack;
  page.scrollTop = 0;
}

function endHtml(g) {
  const right = g.a.filter(Boolean).length;
  return (
    '<p class="gend"><b>' +
    right +
    ' of ¦out of' +
    g.L.length +
    '</b></p><p class="nt">' +
    (right === g.L.length
      ? 'All of them! +' + (right * Play.GUESSED + Play.PERFECT) + ' points.'
      : right
        ? '+' + right * Play.GUESSED + ' points.'
        : 'It will come with practice.') +
    ' Five new shapes tomorrow.</p><div class="gr">' +
    g.L.map(
      ([type], i) =>
        `<button class="hr li z${Game.r('t', type)}" data-go="type" data-v="${escapeHtml(type)}"><span class="nw"><img alt="" src="${thumbnailFor(type)}"></span><span class="tx"><b>${escapeHtml(shownName(type))}</b><small>${g.a[i] ? 'Recognised' : 'Missed'}</small></span></button>`,
    ).join('') +
    '</div>'
  );
}

export function guessClick(button) {
  const g = Play.guesses(),
    question = g.L[g.a.length];
  if (!question || byId('gss').classList.contains('seen')) return;
  const type = question[0],
    right = Play.answer(button.dataset.guess);
  vibrate(right ? '0,14' : '0,40');
  byId('gss').classList.add('seen');
  document.querySelectorAll('.gch button').forEach((b) => {
    b.classList.add(b.dataset.guess === type ? 'ok' : b === button ? 'ko' : 'off');
  });
  byId('gst').textContent =
    (right ? 'Yes, +' + Play.GUESSED + ' points. ' : PHR('It was {0}. ', shownName(type))) + fact(type);
  document.querySelector('.gch').insertAdjacentHTML('afterend', '<button class="btn main" id="gnx"></button>');
  byId('gnx').textContent = g.a.length < g.L.length ? 'Next' : 'See the result';
  byId('gnx').onclick = guessPage;
  document.querySelectorAll('.gdots i')[g.a.length - 1].className = right ? 'ok' : 'ko';
}
