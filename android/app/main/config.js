/* Settings of the user. */
import { native } from './base.js';

export var cfg = {
  radius: 25,
  gap: 0,
  onlyNew: false,
  collect: false,
  alerts: false,
  issAlerts: false,
  quiet: true,
  azOff: 0,
  elOff: 0,
  theme: 'ciel',
  img: '3d',
  lang: '',
  majAuto: true,
  majNotif: true,
};
try {
  Object.assign(cfg, JSON.parse(native.getCfg() || '{}'));
} catch (e) {}

/* Fixed 25 km circle, not adjustable. Same value in the background watch. */
cfg.radius = window.__radius || 25;

/* Before 4.3 an accidental swipe could shift the viewfinder: start again from zero, once. */
Alerts.get(cfg);

Alerts.sync(cfg);

cfg.elOff = 0;

if (!cfg.vis43) {
  cfg.vis43 = 1;
  cfg.azOff = 0;
}

/* Everything flying inside the circle counts, even low (aircraft on approach). Same rule in the background watch. */
export function reach() {
  return cfg.radius;
}

export function saveSettings(restart) {
  native.setCfg(JSON.stringify(cfg), !!restart);
}
