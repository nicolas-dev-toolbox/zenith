/* Themes, colours of the moment. */
import { byId, native } from './base.js';
import { badgeDot } from './collecting.js';
import { cfg, saveSettings } from './config.js';
import { settings } from './settings.js';
import { still } from './sky-actions.js';
import { ghostRequested, render } from './sky-screen.js';
import { state } from './state.js';
import { liveTarget } from './targets.js';
import { WEATHER, sunNow } from './weather.js';

export var THEMES = [
  ['ciel', 'Sky'],
  ['affiche', 'Poster'],
  ['format', 'Radar'],
  ['livree', 'Ticket'],
  ['hublot', 'Window'],
];
export var ACCENT = '#ff5a1f';
export var LABEL_BACKGROUND = 'rgba(4,12,18,.45)';
export var LABEL_HALO = 'rgba(4,12,18,.7)';
export var labelFont = 'B612';
function livery(t) {
  return (t && !t.rec && LIVERY[(t.call || '').slice(0, 3)]) || null;
}

/* Poster theme: the flat colour under the landscape takes the colour of the sun or the moon. */
var GROUND_COLORS = { day: '#ffd25e', golden: '#ffc284', night: '#f6d873', cloudy: '#cbd7da', space: '#b9c8ff' };
export function paint() {
  badgeDot();
  if (!state.position) return;
  var tint = Sky.tint(sunNow().alt, WEATHER.cloud),
    theme = cfg.theme,
    ink = tint.day ? '#061b33' : '#ffffff',
    colors = livery(liveTarget(state.selectedId)),
    vars,
    open = !byId('set').hidden || !byId('welcome').hidden || !byId('hg').hidden || !byId('po').hidden,
    night = !byId('hg').hidden && /\b(vpg|rv)\b/.test(byId('hg').className);
  var backdrop = null,
    scene = {
      el: sunNow().alt,
      cloud: WEATHER.cloud,
      rain: WEATHER.rain,
      esp: !!(liveTarget(state.selectedId) ? liveTarget(state.selectedId).rec : ghostRequested),
    };
  if (theme === 'affiche') {
    var so = GROUND_COLORS[Scene.pal(scene)],
      sb = Scene.base(scene);
    vars = open ? [sb, sb, '#ffffff'] : [so, so, sb];
    backdrop = [so, sb];
    colors = 's' + Scene.pal(scene) + Math.round(scene.el) + (scene.cloud > 0.35) + scene.rain;
  } else if (theme === 'format') vars = ['#020805', '#020805', '#b9f7cd'];
  else if (theme === 'hublot') vars = ['#e6e9e7', '#d9dddb', '#22302e'];
  else if (theme === 'livree' && colors) vars = [colors[0], colors[0], colors[1]];
  else if (theme === 'livree') vars = [tint.a, tint.a, ink];
  else vars = [tint.a, tint.b, ink];
  if (theme === 'livree') {
    backdrop = [vars[0], vars[2]];
    if (open) vars = ['#e6eaee', '#e6eaee', '#10161d'];
  }
  var isDark = !!window.Hangar && !!Hangar.isDark && Hangar.isDark();
  var k =
    theme +
    vars +
    open +
    night +
    isDark +
    state.view +
    state.mapIsBig +
    (colors || '') +
    (theme === 'hublot' ? tint.a + scene.esp : '');
  if (k === state.skyKey) return;
  state.skyKey = k;
  var rootStyle = document.documentElement.style;
  rootStyle.setProperty('--a', vars[0]);
  rootStyle.setProperty('--b', vars[1]);
  rootStyle.setProperty('--i', vars[2]);
  if (backdrop) {
    rootStyle.setProperty('--ac', backdrop[0]);
    rootStyle.setProperty('--aci', backdrop[1]);
  }
  if (theme === 'hublot') {
    rootStyle.setProperty('--wa', scene.esp ? '#02040a' : tint.a);
    rootStyle.setProperty('--wb', scene.esp ? '#0b1c38' : tint.b);
  }
  if (theme === 'affiche') rootStyle.setProperty('--sc', Scene.url(scene));
  else {
    rootStyle.setProperty('--l1', colors ? colors[2] : tint.b);
    rootStyle.setProperty('--l2', colors ? colors[3] : ink);
    rootStyle.setProperty('--l3', colors ? colors[0] : tint.a);
  }
  ACCENT = theme === 'affiche' ? '#ffb52e' : theme === 'format' ? '#5dff9b' : '#ff7a3d';
  labelFont = { ciel: 'Mona', affiche: 'Schibsted', format: 'B612', livree: 'Archivo', hublot: 'Hanken' }[theme];
  var dark = vars[2] !== '#ffffff' && theme !== 'format';
  if (native.bars)
    native.bars(
      night && byId('hg').classList.contains('rv') ? '#070b16' : vars[1],
      dark,
      night || isDark
        ? false
        : open && backdrop
          ? backdrop[1] !== '#ffffff'
          : theme === 'livree' && state.mapIsBig && state.view === 'map'
            ? dark
            : dark && (open || theme === 'hublot'),
    );
}

export function clearPictures() {
  byId('tog').className = '';
  ['c1', 'c2'].forEach(function (i) {
    byId(i).dataset.t = '';
  });
}

export function morph(f) {
  if (document.startViewTransition && !still) document.startViewTransition(f);
  else f();
}

export function setTheme(t) {
  state.mapIsBig = true;
  if (t === cfg.theme) return;
  cfg.theme = t;
  saveSettings(false);
  morph(function () {
    clearPictures();
    render();
    settings();
  });
}
