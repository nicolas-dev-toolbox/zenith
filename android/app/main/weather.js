/* Weather and light of the moment. */
import { tellNews } from './collecting.js';
import { httpGetJson } from './network.js';
import { render } from './sky-screen.js';
import { state } from './state.js';

/* Local weather (Open-Meteo), for the light on the models and the colour of the sky. */
export var WEATHER = { cloud: 0.15, rain: false, t: 0, txt: '' };
var HOURS = null;
/* Versions given by the real sky (sunset, full moon, storm, snow): checked after each weather reading. */
export function skies() {
  if (state.demoMode || !state.position) return;
  try {
    Object.keys(state.planes).forEach(function (i) {
      var p = state.planes[i],
        v = Col.get('v', i);
      if (v && p.type && !p.inside && v.l > Date.now() - 36e5 && !(Col.get('t', p.type) || {}).tr)
        Col.trace(p.type, p.tr, state.position, v.l, p.call);
    });
    if (Game.skies(state.position, HOURS, Live.hist())) tellNews();
  } catch (e) {
    console.error('ciels', e && e.message);
  }
}

export function weather() {
  if (!state.position || state.demoMode || Date.now() - WEATHER.t < 9e5) return;
  WEATHER.t = Date.now();
  httpGetJson(
    'https://api.open-meteo.com/v1/forecast?latitude=' +
      state.position.lat.toFixed(2) +
      '&longitude=' +
      state.position.lon.toFixed(2) +
      '&current=cloud_cover,cloud_cover_low,cloud_cover_mid,precipitation,weather_code&hourly=weather_code,temperature_2m&past_days=5&forecast_days=1&timeformat=unixtime',
  )
    .then(function (j) {
      if (j.hourly) {
        HOURS = {};
        j.hourly.time.forEach(function (t, i) {
          if (t * 1e3 < Date.now() + 36e5 && j.hourly.weather_code[i] != null)
            HOURS[Math.floor(t / 3600)] = [j.hourly.weather_code[i], Math.round(j.hourly.temperature_2m[i])];
        });
      }
      setTimeout(skies, window.__vite ? 0 : 15e3);
      var c = j.current,
        w = c.weather_code,
        n = (c.cloud_cover || 0) / 100;
      if (w === 45 || w === 48) n = 1;
      WEATHER.cloud = n;
      WEATHER.low = w === 45 || w === 48 ? 100 : c.cloud_cover_low || 0;
      WEATHER.middle = c.cloud_cover_mid || 0;
      WEATHER.rain = c.precipitation > 0.05 || (w >= 51 && w <= 67) || (w >= 80 && w <= 82) || w >= 95;
      if (WEATHER.rain) WEATHER.cloud = Math.max(0.75, n);
      WEATHER.txt = WEATHER.rain ? 'Rain' : n > 0.8 ? 'Overcast' : n > 0.4 ? 'Cloudy' : 'Clear';
      WEATHER.storm = w >= 95;
      if (WEATHER.storm) WEATHER.txt = 'Storm';
      WEATHER.ok = 1;
      render();
    })
    .catch(function () {
      WEATHER.t = Date.now() - 78e4;
    });
}

export function sunNow() {
  var s = Sky.sunPos(state.position, Date.now());
  if (window.__sun != null) s.alt = window.__sun;
  return s;
}

export function lightFor(t) {
  var s = sunNow();
  return {
    el: s.alt,
    az: Sky.norm(s.az - (t.track || 0)),
    cloud: WEATHER.cloud,
    rain: WEATHER.rain,
    storm: WEATHER.storm,
    am: new Date().getHours() < 12,
  };
}
