/* Two long collections: the fleets (every single aircraft of an airline) and the logbook (one stamp per region of the world). */
import { BACK_ICON, byId, escapeHtml } from './base.js';
import { shortDay } from './cards.js';
import { shownName } from './catalog.js';
import { gauge } from './challenges.js';
import { title } from './list.js';
import { goBack } from './navigation.js';
import { silhouette, thumbnailFor } from './silhouettes.js';
import { state } from './state.js';
import { country, fullTitle } from './world.js';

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

export function fleetsRow() {
  const fleets = Play.fleets();
  return row(
    'data-page="fleets"',
    fleets.length ? fleetPicture(fleets[0]) : silhouette('A320'),
    'Fleets',
    fleets.length
      ? PHR(fleets.length > 1 ? '{0} airlines' : '{0} airline', fleets.length) +
          ', ' +
          aircraftCount(fleets.reduce((s, f) => s + f.n, 0))
      : 'Every aircraft of an airline, by registration',
  );
}

function header(name, intro) {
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

export function fleetsPage() {
  const fleets = Play.fleets(),
    page = header(
      'Fleets',
      fleets.length
        ? 'Each aircraft has its registration. How many of each airline have flown above you?'
        : 'Each aircraft has its registration. They will line up here as soon as an airliner passes above you.',
    );
  let shown = 0;
  page.insertAdjacentHTML('beforeend', '<div class="gr" id="fll"></div>');
  const more = () => {
    byId('fll').insertAdjacentHTML(
      'beforeend',
      fleets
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
  more();
  page.onscroll = () => {
    if (byId('fll') && shown < fleets.length && page.scrollTop + page.clientHeight > page.scrollHeight - 900) more();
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

/* Name of a country in the language of the app. */
function countryName(code) {
  try {
    return new Intl.DisplayNames([LG], { type: 'region' }).of(code);
  } catch (e) {
    return code || '';
  }
}

/* An ink stamp: its shape, its colour and its tilt come from the code of the region, always the same. */
const INKS = ['#b3301f', '#165a96', '#1f6e45', '#6f3496', '#9a5a10', '#0c6a73'],
  FRAMES = [
    '<circle cx="80" cy="60" r="56" stroke-width="3"/><circle cx="80" cy="60" r="50" stroke-width="1"/>',
    '<rect x="8" y="12" width="144" height="96" rx="6" stroke-width="3"/><rect x="14" y="18" width="132" height="84" rx="2" stroke-width="1"/>',
    '<path d="M44 6H116L152 36V84L116 114H44L8 84V36Z" stroke-width="3"/><path d="M47 13H113L145 39V81L113 107H47L15 81V39Z" stroke-width="1"/>',
  ],
  /* Room for a line of text inside each frame. */
  WIDTHS = [84, 122, 112];

function wordLines(name, longest) {
  return name.split(/(?<=[ -])/).reduce((lines, word) => {
    const last = lines.length - 1;
    if (last >= 0 && (lines[last] + word).trim().length <= longest) lines[last] += word;
    else lines.push(word);
    return lines;
  }, []);
}

function stampHtml(place) {
  const seed = [...place.i].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7),
    shape = seed % FRAMES.length,
    tilt = ((seed >> 3) % 17) - 8,
    name = place.m || place.i,
    lines = wordLines(name, name.length > 20 ? 14 : 13).slice(0, 3),
    size = Math.min(lines.length > 2 ? 13 : 19, WIDTHS[shape] / (Math.max(...lines.map((l) => l.trim().length)) * 0.6)),
    text = (y, px, weight, content) =>
      `<text x="80" y="${y}" font-size="${px}" font-weight="${weight}" text-anchor="middle">${escapeHtml(content)}</text>`,
    top = 66 - ((lines.length - 1) * size * 1.05) / 2;
  return (
    `<div class="stp" style="--ink:${INKS[(seed >> 5) % INKS.length]}"><svg viewBox="0 0 160 120" role="img" aria-label="${escapeHtml(name)}" style="transform:rotate(${tilt}deg)">` +
    `<g fill="none" stroke="currentColor">${FRAMES[shape]}</g>` +
    text(35, 9.5, 600, countryName(place.c)) +
    lines.map((l, i) => text(top + i * size * 1.05, size.toFixed(1), 800, l.trim())).join('') +
    text(93, 10, 500, new Date(place.t).toLocaleDateString(LOC, { day: 'numeric', month: 'short', year: 'numeric' })) +
    `</svg><small>${PHR(place.n > 1 ? '{0} passes' : '{0} pass', ZENITH.fr(place.n))}</small></div>`
  );
}

export function placesRow() {
  const places = Play.places();
  return row(
    'data-page="places"',
    '<svg class="lgb" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12"/><circle cx="12" cy="9.500" r="3"/></svg>',
    'Logbook',
    places.length
      ? PHR(places.length > 1 ? '{0} regions stamped' : '{0} region stamped', places.length) +
          ', latest: ' +
          places[0].m
      : 'One stamp per region of the world',
  );
}

export function placesPage() {
  const places = Play.places();
  header(
    'Logbook',
    places.length
      ? 'One stamp per region where an aircraft passed above you while the app was open. Take it along when you travel.'
      : 'Your first stamp arrives with the next aircraft that passes above you while the app is open.',
  ).insertAdjacentHTML('beforeend', '<div class="stps">' + places.map(stampHtml).join('') + '</div>');
}
