/* First opening: why the position is needed. */
import { byId, native } from './base.js';
import { cfg } from './config.js';
import { TEXT_SIZES, setBigText } from './fitted-text.js';

/* ── pages ── */
export function showWelcome(err) {
  byId('welcome').hidden = false;
  byId('welcome').innerHTML =
    '<img src="logo.png" alt="Zénith" width="72" height="72" style="margin-bottom:auto"><h2 aria-label="Look up"><span class="big" id="wa"></span><span class="big" id="wb"></span></h2><p>' +
    (err === 'off'
      ? 'Location is turned off on this phone. Turn it on, then try again.'
      : err === 'denied'
        ? 'Without your location, there is no way to know what passes above you. Allow it in the app settings.'
        : 'Finding your location.') +
    '</p>' +
    (err
      ? '<button class="btn main" id="w1">Try again</button><button class="btn" id="w2">Open the app settings</button>'
      : '');
  document.fonts
    .load('800 40px Anybody')
    .catch(function () {})
    .then(function () {
      if (byId('wa')) {
        var WF = { px: 48, top: 60, a: TEXT_SIZES[cfg.theme].a, b: TEXT_SIZES[cfg.theme].b };
        setBigText(byId('wa'), 'Look', WF);
        setBigText(byId('wb'), 'up', WF);
      }
    });
  if (err) {
    byId('w1').onclick = function () {
      native.follow();
    };
    byId('w2').onclick = function () {
      native.details();
    };
  }
}
