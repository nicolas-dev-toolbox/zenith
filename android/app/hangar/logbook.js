/* The logbook: a map of the world that fills up, and one postage stamp per region where something passed above. */
import { byId, escapeHtml } from './base.js';
import { shownName } from './catalog.js';
import { header } from './travel.js';
import { SILHOUETTES, silhouetteKey } from './silhouettes.js';
import { regionsOf, worldMap } from './world-map.js';

const IMAGERY = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/',
  PAPER = '#fdf9ee',
  /* Ink of the stamp: always the same for a region. */
  INKS = ['#0b3c6f', '#7a2a4d', '#14543f', '#2b2560', '#8a3b12', '#0a5560'],
  /* Picture of the stamp. */
  LEFT = 10,
  TOP = 10,
  WIDTH = 140,
  HEIGHT = 134;

/* Name of a country in the language of the app. */
function countryName(code) {
  try {
    return new Intl.DisplayNames([LG], { type: 'region' }).of(code);
  } catch (e) {
    return code || '';
  }
}

/* Paper with its teeth. */
function teeth(width, height) {
  let holes = '';
  for (let x = 0; x <= width; x += 10)
    holes += `<circle cx="${x}" cy="0" r="3"/><circle cx="${x}" cy="${height}" r="3"/>`;
  for (let y = 10; y < height; y += 10)
    holes += `<circle cx="0" cy="${y}" r="3"/><circle cx="${width}" cy="${y}" r="3"/>`;
  return holes;
}

function postmark(place) {
  const date = new Date(place.t),
    part = (o) => date.toLocaleDateString(LOC, o);
  return (
    '<g class="pmk" transform="translate(128 34) rotate(-14)"><circle r="23"/><circle r="17.500"/><path d="M-60-9q6-5 12 0t12 0t12 0M-60 0q6-5 12 0t12 0t12 0M-60 9q6-5 12 0t12 0t12 0"/>' +
    `<text y="-3">${escapeHtml(part({ day: 'numeric', month: 'short' }))}</text><text y="8">${part({ year: 'numeric' })}</text></g>`
  );
}

/* The region seen from space: satellite images behind, everything outside its outline in the shade. */
function pictureHtml(region, ink) {
  const { rings, units } = region,
    main = rings[0],
    xs = [],
    ys = [];
  for (let i = 0; i < main.length; i += 2) {
    xs.push(Sky.wx(main[i] / units));
    ys.push(Sky.wy(main[i + 1] / units));
  }
  const west = Math.min(...xs),
    north = Math.min(...ys),
    w = Math.max(...xs) - west,
    h = Math.max(...ys) - north,
    scale = Math.min((WIDTH - 22) / w, (HEIGHT - 46) / h),
    x0 = LEFT + WIDTH / 2 - (west + w / 2) * scale,
    y0 = TOP + HEIGHT / 2 + 14 - (north + h / 2) * scale,
    /* Images about three times finer than the drawing: sharp on a phone, five or six of them. */
    zoom = Math.max(1, Math.min(15, Math.round(Math.log2((scale * 2.2) / 256)))),
    n = 2 ** zoom,
    side = scale / n;
  let images = '',
    outline = '';
  for (let X = Math.floor((LEFT - x0) / side); X * side + x0 < LEFT + WIDTH; X++)
    for (let Y = Math.max(0, Math.floor((TOP - y0) / side)); Y < n && Y * side + y0 < TOP + HEIGHT; Y++)
      images += `<image href="${IMAGERY}${zoom}/${Y}/${((X % n) + n) % n}" x="${(X * side + x0).toFixed(2)}" y="${(Y * side + y0).toFixed(2)}" width="${(side + 0.3).toFixed(2)}" height="${(side + 0.3).toFixed(2)}" preserveAspectRatio="none"/>`;
  rings.forEach((ring) => {
    for (let i = 0; i < ring.length; i += 2)
      outline +=
        (i ? 'L' : 'M') +
        (Sky.wx(ring[i] / units) * scale + x0).toFixed(1) +
        ' ' +
        (Sky.wy(ring[i + 1] / units) * scale + y0).toFixed(1);
    outline += 'Z';
  });
  return (
    images +
    `<path d="M${LEFT} ${TOP}h${WIDTH}v${HEIGHT}h-${WIDTH}Z${outline}" fill="${ink}" class="pln" fill-opacity=".62" fill-rule="evenodd"/>` +
    `<path class="edge" d="${outline}"/>`
  );
}

export function stampHtml(place, index, still) {
  const seed = [...place.i].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7),
    ink = INKS[(seed >> 5) % INKS.length],
    name = place.m || place.i,
    size = Math.min(15, 128 / (name.length * 0.56)),
    text = (y, px, weight, content) =>
      `<text x="10" y="${y}" font-size="${px}" font-weight="${weight}" fill="${ink}">${escapeHtml(content)}</text>`;
  return (
    `<${still ? 'span' : 'button'} class="stp" data-stamp="${index}" data-ink="${ink}"><svg viewBox="0 0 160 190" role="img" aria-label="${escapeHtml(name)}"><defs>` +
    `<mask id="stm${index}"><rect width="160" height="190" fill="#fff"/><g fill="#000">${teeth(160, 190)}</g></mask>` +
    `<clipPath id="stc${index}"><rect x="${LEFT}" y="${TOP}" width="${WIDTH}" height="${HEIGHT}"/></clipPath></defs>` +
    `<g mask="url(#stm${index})"><rect width="160" height="190" fill="${PAPER}"/></g><rect x="${LEFT}" y="${TOP}" width="${WIDTH}" height="${HEIGHT}" fill="${ink}"/>` +
    `<g class="scn" clip-path="url(#stc${index})"></g>` +
    `<path class="pln" transform="translate(16 14) scale(.300)" d="${SILHOUETTES[silhouetteKey(place.y || 'A320')]}" fill="${PAPER}"/>` +
    text(161, size.toFixed(1), 800, name) +
    text(177, 10.5, 500, countryName(place.c)) +
    postmark(place) +
    (still
      ? '</svg></span>'
      : `</svg><small>${PHR(place.n > 1 ? '{0} passes' : '{0} pass', ZENITH.fr(place.n))}</small></button>`)
  );
}

/* Pictures arrive when their stamp comes into view. */
export function fillStamps(page, places) {
  const seen = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        seen.unobserve(e.target);
        const place = places[e.target.dataset.stamp.replace('tile', '')];
        regionsOf(place.c).then((regions) => {
          const region = regions && regions[place.i];
          if (region) e.target.querySelector('.scn').innerHTML = pictureHtml(region, e.target.dataset.ink);
        });
      }),
    { root: page, rootMargin: '300px' },
  );
  page.querySelectorAll('.stp').forEach((s) => seen.observe(s));
}

function progressText(code, mine, total) {
  return total ? PHR('{0} of {1} regions', mine, total) : PHR(mine > 1 ? '{0} regions' : '{0} region', mine);
}

/* What this region has given: the first model, how many, the rarest. */
function historyText(place) {
  const types = place.k || [],
    rarest = [...types].sort((a, b) => Game.r('t', b) - Game.r('t', a))[0];
  return [
    PHR('found on {0}', new Date(place.t).toLocaleDateString(LOC)),
    place.y && PHR('first model: {0}', shownName(place.y)),
    types.length > 1 && PHR('{0} models, the rarest: {1}', types.length, shownName(rarest)),
  ]
    .filter(Boolean)
    .join(', ');
}

export function placesPage() {
  const places = Play.places(),
    codes = [...new Set(places.map((p) => p.c || ''))],
    page = header(
      'Logbook',
      places.length
        ? 'Travelling? Open the app there: the first aircraft that passes above you earns the stamp of the region. No need to aim at it.'
        : 'Keep the app open: the next aircraft that passes above you earns the stamp of your region. No need to aim at it.',
    );
  page.insertAdjacentHTML(
    'beforeend',
    '<div class="wmap"><canvas id="wmc" role="img" aria-label="Map of the regions found"></canvas><i class="ink sea"></i><i class="ink land"></i><i class="ink near"></i><i class="ink found"></i><i class="ink mark"></i><p id="wmt" role="status"></p></div>' +
      (places.length
        ? '<div class="chp wmb"><button class="on" data-land="*">World</button>' +
          codes.map((c) => `<button data-land="${escapeHtml(c)}">${escapeHtml(countryName(c))}</button>`).join('') +
          '</div>'
        : '') +
      '<div class="stps">' +
      places.map(stampHtml).join('') +
      '</div>' +
      (places.length ? '<p class="nt">Images: Esri, Vantor, Earthstar Geographics.</p>' : ''),
  );
  const caption = byId('wmt'),
    map = worldMap(byId('wmc'), places, (hit) => {
      if (hit && hit.country) {
        light(hit.country);
        caption.textContent = countryText(hit.country);
        return;
      }
      caption.textContent = !hit ? worldText() : hit.name + ', ' + (hit.place ? historyText(hit.place) : 'not yet');
    }),
    worldText = () => {
      const all = Object.values(map.totals()).reduce((s, n) => s + n, 0);
      return progressText('', places.length, all && ZENITH.fr(all));
    },
    countryText = (code) =>
      countryName(code) +
      ', ' +
      progressText(code, places.filter((p) => (p.c || '') === code).length, map.totals()[code]),
    light = (code) =>
      page.querySelectorAll('[data-land]').forEach((b) => b.classList.toggle('on', b.dataset.land === code));
  map.ready.then(() => {
    if (caption.isConnected) caption.textContent = worldText();
  });
  const taps = (e) => {
    const land = e.target.closest('[data-land]'),
      stamp = e.target.closest('[data-stamp]');
    if (land) {
      const code = land.dataset.land;
      light(code);
      if (code === '*') {
        map.everything();
        caption.textContent = worldText();
      } else {
        map.country(code);
        caption.textContent = countryText(code);
      }
    } else if (stamp) {
      const place = places[stamp.dataset.stamp];
      light(place.c || '');
      page.scrollTo({ top: 0, behavior: 'smooth' });
      map.region(place);
      caption.textContent = place.m + ', ' + historyText(place);
    }
  };
  [...page.children].slice(-3).forEach((b) => b.addEventListener('click', taps));
  fillStamps(page, places);
}
