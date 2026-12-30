/* The day at a glance: when it was busy, what stood out, what is new, where the challenges are. Only facts already recorded. */
import { byId } from './base.js';
import { gauge, smallCard } from './challenges.js';
import { seenOnes } from './filters.js';
import { openHangar } from './navigation.js';
import { rankOf, seenRow } from './rows.js';
import { header } from './travel.js';

function midnight() {
  return new Date().setHours(0, 0, 0, 0);
}

export function passesToday() {
  const start = midnight();
  return seenOnes().filter((v) => v.l >= start);
}

function newToday() {
  const start = midnight(),
    list = [];
  ['t', 's'].forEach((k) => {
    const all = Col.all(k);
    Object.keys(all).forEach((id) => {
      if (all[id].f >= start) list.push({ k, id, z: Game.r(k, id) });
    });
  });
  return list.sort((a, b) => b.z - a.z);
}

export function dayTile() {
  const passes = passesToday();
  return Scenes.tile(
    {
      name: 'day',
      title: 'Your day',
      line: passes.length
        ? PHR(passes.length > 1 ? '{0} passes' : '{0} pass', ZENITH.fr(passes.length))
        : 'Nothing yet',
      attributes: 'data-page="day"',
    },
    Scenes.hours(byHour(passes)),
  );
}

function byHour(passes) {
  const hours = Array(24).fill(0);
  passes.forEach((v) => hours[new Date(v.l).getHours()]++);
  return hours;
}

/* One bar an hour, from midnight to midnight; the hours still to come stay empty. */
function hoursHtml(passes) {
  const hours = byHour(passes),
    most = Math.max(...hours),
    peak = hours.indexOf(most);
  return (
    `<div class="hrs" role="img" aria-label="${hourText(peak, most)}">` +
    hours
      .map(
        (n, h) =>
          `<i class="${h === peak ? 'hot' : ''}" style="--v:${n ? Math.max(8, Math.round((n / most) * 100)) : 0}%"></i>`,
      )
      .join('') +
    '</div><div class="hrl" aria-hidden="true">' +
    [0, 6, 12, 18, 24].map((h) => `<span>${h}</span>`).join('') +
    `</div><p class="su">${hourText(peak, most)}</p>`
  );
}

function hourText(hour, n) {
  const at = (h) => new Date(2026, 0, 1, h).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
  return PHR('Busiest between {0} and {1}: {2}', at(hour), at((hour + 1) % 24), n);
}

/* What stands out, never the same aircraft twice. */
function highlights(passes) {
  const taken = {},
    chosen = [],
    add = (label, list) => {
      const v = list.find((x) => !taken[x.id]);
      if (!v) return;
      taken[v.id] = 1;
      chosen.push([label, v]);
    },
    by = (f) => [...passes].sort((a, b) => f(b) - f(a));
  add(
    'The rarest',
    by(rankOf).filter((v) => (v.sp || v.type) && rankOf(v) > 1),
  );
  add(
    'The closest',
    by((v) => -v.d).filter((v) => v.d != null && !v.sp),
  );
  add(
    'An old acquaintance',
    by((v) => v.n).filter((v) => !v.sp && v.n > 2),
  );
  return chosen;
}

function squadronLine() {
  const squadron = Play.squadron(),
    chosen = squadron.L.filter(Boolean).length;
  return ['Squadron', Play.flown(squadron), chosen || Play.SLOTS];
}

function challengeLines() {
  const missions = Game.missions(),
    g = Play.guesses(),
    lines = [squadronLine(), ['Missions', missions.filter((m) => m.ok).length, missions.length]];
  if (g.L.length) lines.push(['Models recognised', g.a.filter(Boolean).length, g.L.length]);
  return lines
    .map(
      ([name, done, total]) =>
        `<div class="df tf${done === total ? ' ok' : ''}"><div><div class="dt"><b>${name}</b><span>${PHR('{0} out of {1}', done, total)}</span></div>${gauge(done, total)}</div></div>`,
    )
    .join('');
}

export function dayPage() {
  const passes = passesToday(),
    news = newToday(),
    airlines = new Set(passes.map((v) => !v.sp && Col.airlineCode(v)).filter(Boolean)).size,
    page = header(
      'Your day',
      passes.length
        ? ''
        : 'Nothing has passed above you since midnight. The day fills up by itself, even when the app is closed.',
    ),
    cell = (n, one, many) => `<div><b>${ZENITH.fr(n)}</b><small>${n > 1 ? many : one}</small></div>`;
  page.insertAdjacentHTML(
    'beforeend',
    (passes.length
      ? '<div class="sp day">' +
        cell(passes.length, 'passed today¦one', 'passed today¦many') +
        cell(airlines, 'airline¦counted', 'airlines¦counted') +
        cell(news.length, 'new find', 'new finds') +
        '</div>' +
        hoursHtml(passes) +
        highlights(passes)
          .map(([label, v]) => `<h3>${label}</h3><div class="gr">${seenRow(v)}</div>`)
          .join('')
      : '') +
      (news.length
        ? `<h3>New today<small>${news.length}</small></h3><div class="vt">${news.slice(0, 20).map(smallCard).join('')}</div>`
        : '') +
      '<h3>Challenges</h3>' +
      challengeLines() +
      (passes.length ? '<button class="btn" id="dlg">See the whole log</button>' : ''),
  );
  if (byId('dlg')) byId('dlg').onclick = () => openHangar({ tab: 'vus' });
}
