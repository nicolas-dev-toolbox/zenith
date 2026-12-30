/* Lines and icons of the settings. */
import { cfg } from './config.js';
import { PAGES } from './settings.js';

export function switchRow(k, t, d) {
  return (
    '<button class="row" role="switch" aria-checked="' +
    !!cfg[k] +
    '" data-sw="' +
    k +
    '"><span><b>' +
    t +
    '</b>' +
    (d || '') +
    '</span><span class="sw"></span></button>'
  );
}

export function chips(k, a) {
  return (
    '<div class="opt">' +
    a
      .map(function (v) {
        return (
          '<button data-k="' +
          k +
          '" data-n="' +
          v[0] +
          '" class="' +
          (cfg[k] === v[0] ? 'on' : '') +
          '">' +
          v[1] +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}

var ICONS = {
  services:
    'M12 12.500V21M8.500 21h7M12 12.500a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200M8.100 14.800a5.500 5.500 0 0 1 0-7.800M15.900 7a5.500 5.500 0 0 1 0 7.800M5.300 17.600a9.500 9.500 0 0 1 0-13.400M18.700 4.200a9.500 9.500 0 0 1 0 13.400',
  updates: 'M12 3v11M8 10.500l4 4 4-4M5 19h14',
  copyInfo: 'M4 7h16v13H4zM8 7V4h8v3M12 11v5M9.500 13.500h5',
  language:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 2.500 4 5.500 4 9s-1 6.500-4 9M12 3c-3 2.500-4 5.500-4 9s1 6.500 4 9',
  life: 'M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6zM9 12l2.200 2.200L15 10',
  notif: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21.500h4',
  custom: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4',
  watch: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z',
  models: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',
  guides: 'M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20',
  help: 'M14.500 6.500a4 4 0 0 0-5.300 5L4 16.700 7.300 20l5.200-5.200a4 4 0 0 0 5-5.300L15 12l-3-3z',
  report: 'M4 5h16v11.500h-8L7 20.500v-4H4zM12 8v4M12 14.200v.1',
  sources: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5.500M12 7.500v.1',
  ok: 'M5 12.500l5 5L19 7',
  ko: 'M12 4L2.500 20h19zM12 10v4.500M12 17.300v.1',
};
export function iconFor(k) {
  return '<svg class="li0" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[k] + '"/></svg>';
}

export var CHEVRON = '<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
export function settingsRow(k, v, w) {
  return (
    '<button class="ln" data-pg="' +
    k +
    '">' +
    iconFor(k) +
    '<span><b>' +
    PAGES[k][0] +
    '</b><small' +
    (w ? ' class="al"' : '') +
    '>' +
    v +
    '</small></span>' +
    CHEVRON +
    '</button>'
  );
}

export function actionRow(id, t, d) {
  return (
    '<button class="ln" id="' +
    id +
    '"><span><b>' +
    t +
    '</b>' +
    (d ? '<small>' + d + '</small>' : '') +
    '</span>' +
    CHEVRON +
    '</button>'
  );
}

export function permissionRow(ok, id, t, d, v) {
  return ok
    ? '<div class="ln">' + iconFor('ok') + '<span><b>' + t + '</b><small>' + v + '</small></span></div>'
    : '<button class="ln" id="' +
        id +
        '">' +
        iconFor('ko') +
        '<span><b>' +
        t +
        '</b><small class="al">' +
        d +
        '</small></span><em>Allow</em></button>';
}

export function infoRow(t, d, v) {
  return '<div class="ln"><span><b>' + t + '</b><small>' + d + '</small></span><em class="v">' + v + '</em></div>';
}
