/* What is coming in the night sky: next shower of shooting stars, comets of the moment, asteroids about to pass. */
import { escapeHtml } from './base.js';
import { shortDay } from './cards.js';
import { SPACE_OBJECTS } from './catalog.js';
import { cardFamily } from './rows.js';

function line(object, id, label, detail) {
  return (
    `<button class="hr li ngt z${Game.r('s', id, object.k)}" data-go="obj" data-v="${escapeHtml(id)}|${object.k}"><span class="nw"><img alt="" loading="lazy" src="space/${cardFamily(object.k, id).x || object.k}-sun.webp"></span>` +
    `<span class="tx"><b>${escapeHtml(label)}</b><small>${escapeHtml(detail)}</small></span></button>`
  );
}

const family = (k) => SPACE_OBJECTS.find((e) => e.k === k),
  shortId = (prefix, id) => prefix + ':' + id.replace(/[^\w]/g, '').slice(0, 12);

export function comingUp() {
  const now = Date.now(),
    here = ZENITH.me(),
    { asteroids, comets } = ZENITH.upcoming(),
    code = Object.keys(SHOWERS).sort((a, b) => Heavens.peak(a, now) - Heavens.peak(b, now))[0],
    peak = Heavens.peak(code, now),
    nights = Math.max(0, Math.round((peak - now) / 864e5)),
    shower = SPACE_OBJECTS.find((e) => e.id === 'met:' + code);
  let html = line(
    shower,
    shower.id,
    shower.n,
    'Shooting stars, peak on ' + shortDay(peak) + (nights > 1 ? ', in ' + nights + ' days' : ', very soon'),
  );
  comets.slice(0, 2).forEach((c) => {
    const k = c.mag <= 6 ? 'greatcomet' : 'comet';
    html += line(
      family(k),
      shortId('com', c.id),
      c.name,
      family(k).s + ', ' + ZENITH.fr(c.km / 1e6) + ' million km away',
    );
  });
  asteroids
    .filter((a) => a.t * 1e3 > now)
    .slice(0, 2)
    .forEach((a) => {
      const height = here && Heavens.height(here, a.t * 1e3, a.ra, a.dec, a.km);
      html += line(
        family('asteroid'),
        shortId('ast', a.id),
        'Asteroid ' + a.id,
        shortDay(a.t * 1e3) +
          ', at ¦distance' +
          ZENITH.fr(a.km) +
          ' km, ' +
          (height > 0 ? 'above your horizon' : 'on the other side of the Earth'),
      );
    });
  return '<h3>Coming up in the night sky</h3><div class="gr">' + html + '</div>';
}
