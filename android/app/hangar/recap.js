/* Summary of a month or a year: how much passed, what was new, what stood out; shown once when the period ends, and ready to be sent as a picture. */
import { byId, escapeHtml } from './base.js';
import { smallCard } from './challenges.js';
import { shownName } from './catalog.js';
import { hoursChart } from './day.js';
import { cardPicture } from './pictures.js';
import { objectRow, typeRow } from './rows.js';
import { header } from './travel.js';
import { fullTitle } from './world.js';

/* Fewer passes than this do not make a summary. */
const ENOUGH = 5,
  SHOWN_ALONE_DAYS = 10;

const isYear = (period) => period.length === 4;

function inSentence(period) {
  if (isYear(period)) return period;
  const [year, month] = period.split('-');
  return new Date(+year, month - 1, 1).toLocaleDateString(LOC, { month: 'long', year: 'numeric' });
}

export function periodName(period) {
  const name = inSentence(period);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function monthsOf(period) {
  const all = Col.months();
  return Object.keys(all)
    .filter((m) => m.startsWith(period))
    .map((m) => all[m]);
}

/* A year is worth its own summary from two months on: with a single one, it would repeat it. */
export function periods() {
  const all = Col.months(),
    months = Object.keys(all)
      .filter((m) => all[m].n >= ENOUGH)
      .sort()
      .reverse(),
    years = [...new Set(months.map((m) => m.slice(0, 4)))].filter(
      (y) => months.filter((m) => m.startsWith(y)).length > 1,
    );
  return [...years, ...months];
}

function addUp(list) {
  const total = {};
  list.forEach((counts) =>
    Object.keys(counts || {}).forEach((id) => {
      total[id] = (total[id] || 0) + counts[id];
    }),
  );
  return total;
}

const first = (counts) => Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];

function newOnes(period) {
  return ['t', 's']
    .flatMap((k) =>
      Object.keys(Col.all(k))
        .filter((id) => Col.monthOf(Col.get(k, id).f).startsWith(period))
        .map((id) => ({ k, id, z: Game.r(k, id) })),
    )
    .sort((a, b) => b.z - a.z);
}

export function summaryOf(period) {
  const months = monthsOf(period),
    types = addUp(months.map((m) => m.t)),
    airlines = addUp(months.map((m) => m.a)),
    objects = addUp(months.map((m) => m.s)),
    hours = Array.from({ length: 24 }, (_, h) => months.reduce((n, m) => n + (m.h[h] || 0), 0)),
    met = [
      ...Object.keys(types).map((id) => ({ k: 't', id, z: Game.r('t', id) })),
      ...Object.keys(objects).map((id) => ({ k: 's', id, z: Game.r('s', id) })),
    ].filter((c) => Col.has(c.k, c.id)),
    news = newOnes(period),
    isNew = (c) => news.some((x) => x.k === c.k && x.id === c.id);
  met.sort((a, b) => b.z - a.z || isNew(b) - isNew(a));
  return {
    period,
    passes: months.reduce((n, m) => n + m.n, 0),
    types,
    airlines,
    hours,
    news,
    rarest: met[0],
    usual: first(types),
    airline: first(airlines),
    closest: months
      .map((m) => m.d)
      .filter(Boolean)
      .sort((a, b) => a[0] - b[0])[0],
    regions: Play.places().filter((p) => Col.monthOf(p.t).startsWith(period)),
  };
}

const times = (n) => PHR(n > 1 ? '{0} passes' : '{0} pass', ZENITH.fr(n));

function line(name, value, detail) {
  return `<div class="ln"><span><b>${name}</b><small>${escapeHtml(value)}</small></span><span class="va">${escapeHtml(detail)}</span></div>`;
}

function factLines(s) {
  return (
    '<div class="bx grl rcf">' +
    (s.usual ? line('Seen the most', shownName(s.usual), times(s.types[s.usual])) : '') +
    (s.airline ? line('First airline', fullTitle(s.airline), times(s.airlines[s.airline])) : '') +
    (s.closest
      ? line(
          'The closest',
          shownName(s.closest[1]) + (s.closest[2] ? ', ' + fullTitle(s.closest[2]) : ''),
          ZENITH.sideText(s.closest[0]),
        )
      : '') +
    (s.regions.length ? line('New regions', s.regions.map((r) => r.m).join(', '), ZENITH.fr(s.regions.length)) : '') +
    '</div>'
  );
}

function rarestRow(card) {
  if (card.k === 't') return typeRow(card.id);
  const object = Col.get('s', card.id);
  return objectRow({ id: card.id, k: object.kind, n: object.name });
}

function cells(s) {
  const cell = (n, one, many) => `<div><b>${ZENITH.fr(n)}</b><small>${n > 1 ? many : one}</small></div>`;
  return (
    '<div class="sp day">' +
    cell(s.passes, 'pass¦counted', 'passes¦counted') +
    cell(Object.keys(s.airlines).length, 'airline¦counted', 'airlines¦counted') +
    cell(s.news.length, 'new find', 'new finds') +
    '</div>'
  );
}

export function recapPage(period) {
  const list = periods(),
    chosen = list.includes(period) ? period : list[0],
    page = header('Your summary', chosen ? '' : 'Nothing to sum up yet: come back after a few passes.');
  if (!chosen) return;
  const s = summaryOf(chosen);
  markSeen(chosen);
  page.insertAdjacentHTML(
    'beforeend',
    '<div class="chp rcp">' +
      list
        .map((p) => `<button data-recap="${p}" class="${p === chosen ? 'on' : ''}">${periodName(p)}</button>`)
        .join('') +
      '</div>' +
      cells(s) +
      '<button class="btn main rcs" id="rcs">Share this summary</button>' +
      (s.rarest ? `<h3>The rarest</h3><div class="gr">${rarestRow(s.rarest)}</div>` : '') +
      factLines(s) +
      '<h3>Your hours</h3>' +
      hoursChart(s.hours) +
      (s.news.length
        ? `<h3>New finds<small>${s.news.length}</small></h3><div class="vt">${s.news.slice(0, 30).map(smallCard).join('')}</div>`
        : ''),
  );
  byId('rcs').onclick = () => shareRecap(s);
}

export function shareRecap(s) {
  const card = s.rarest,
    figure = (n, one, many) => `<span><b>${ZENITH.fr(n)}</b><small>${n > 1 ? many : one}</small></span>`;
  Poster.show({
    level: card ? card.z : 3,
    look: 'afr',
    content:
      (card ? `<div class="afk">${cardPicture(card)}</div>` : '') +
      '<div class="af3">' +
      figure(s.passes, 'pass¦counted', 'passes¦counted') +
      figure(Object.keys(s.types).length, 'model¦counted', 'models¦counted') +
      figure(s.news.length, 'new find', 'new finds') +
      '</div>',
    title: PHR('My sky, {0}', escapeHtml(inSentence(s.period))),
    line: s.usual ? PHR('Seen the most: {0}', escapeHtml(shownName(s.usual))) : '',
    text: PHR('Everything that flew above me, {0}: {1}', inSentence(s.period), Poster.SITE),
  });
}

/* The last period that ended, as long as it was not looked at: the year first, when January opens. */
function ended() {
  const now = Col.monthOf(Date.now()),
    seen = Col.game().rv || {},
    before = (p) => (isYear(p) ? p < now.slice(0, 4) : p < now);
  return periods().filter((p) => before(p) && !seen[p]);
}

function markSeen(period) {
  const seen = (Col.game().rv = Col.game().rv || {});
  if (seen[period]) return;
  seen[period] = 1;
  Col.save();
}

/* Opened by itself once, in the first days of the month, for the period that has just ended. */
export function recapDue() {
  const due = ended()[0];
  if (!due || new Date().getDate() > SHOWN_ALONE_DAYS) return '';
  const now = new Date(),
    last = Col.monthOf(new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime());
  return due === last || due === last.slice(0, 4) ? due : '';
}

export function recapTile() {
  const list = periods();
  if (!list.length) return '';
  const chosen = ended()[0] || list.find((p) => !isYear(p)),
    s = summaryOf(chosen);
  return Scenes.tile(
    {
      name: 'recap',
      wide: 1,
      title: 'Your summary',
      line: escapeHtml(periodName(chosen)) + ', ' + times(s.passes),
      attributes: `data-recap="${chosen}"`,
    },
    Scenes.hours(s.hours),
  );
}
