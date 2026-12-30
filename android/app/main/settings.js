/* Settings. */
import { reportClicks, reportPage } from './report.js';
import { cacheRaw, pageMemory } from './away.js';
import { byId, escapeHtml, formatNumber, native, toast } from './base.js';
import { present } from './collecting.js';
import { cfg, saveSettings } from './config.js';
import { TEXT_SIZES, setBigText } from './fitted-text.js';
import { LANGS, languageName } from './languages.js';
import { pollSky } from './read-sky.js';
import { serviceCount, servicesPage, testServ } from './services-page.js';
import { CHEVRON, actionRow, chips, iconFor, permissionRow, settingsRow, switchRow } from './settings-rows.js';
import { render } from './sky-screen.js';
import { state } from './state.js';
import { pickTarget } from './targets.js';
import { THEMES, paint, setTheme } from './themes.js';

/* Settings: a short home page (appearance, then one line per subject with its state), and one page per subject.
     What needs an action is said at the top; nothing is repeated from one page to another. */
var themeScroll = null;
export var PAGES = {
  updates: ['Updates', ''],
  guides: ['Guides', ''],
  notif: ['Notifications', ''],
  custom: ['Customise', 'notif'],
  watch: ['App closed', ''],
  models: ['3D models', ''],
  help: ['Troubleshooting', ''],
  report: ['Report a problem', ''],
  sources: ['Credits and licences', ''],
  licence: ['Licence', 'sources'],
  life: ['Terms and privacy', ''],
  language: ['Language', ''],
  services: ['Aircraft services', ''],
  copyInfo: ['Backup', ''],
};
function missing(h) {
  return !cfg.alerts && !cfg.issAlerts && !cfg.collect
    ? 0
    : (h.notif ? 0 : 1) + (h.battery ? 0 : 1) + (h.always ? 0 : 1);
}

export function openSettingsPage(p) {
  var s = byId('set');
  if (!state.settingsPage) state.settingsScroll = s.scrollTop;
  state.settingsPage = p;
  settings();
  s.scrollTop = p ? 0 : state.settingsScroll;
  if (p === 'updates') Updates.check(false, 6e4);
}

export function settings() {
  var view = {};

  view.health = JSON.parse(native.health());
  view.panel = byId('set');
  view.any = cfg.alerts || cfg.issAlerts || cfg.collect;
  view.lacking = missing(view.health);

  var html = '';
  view.panel.hidden = false;
  if (!state.settingsPage) html = homePageHtml(view);
  else if (state.settingsPage === 'notif')
    html =
      Alerts.page() +
      (view.any && native.hideOngoing
        ? '<h3>Permanent notification</h3><p class="txt0">Android requires Zénith to show “Zénith is watching” while the app is closed. To hide it, tap the button, then turn off “Watch in progress”. Alerts keep coming.</p><div class="bx grl">' +
          actionRow('s5', 'Hide “Zénith is watching”') +
          '</div>'
        : '');
  else if (state.settingsPage === 'custom') html = Alerts.custom();
  else if (state.settingsPage === 'watch') html = watchPageHtml(view);
  else if (state.settingsPage === 'updates') html = Updates.page(actionRow, switchRow, permissionRow);
  else if (state.settingsPage === 'models')
    html =
      '<p class="txt0" id="lvst">' +
      escapeHtml(Live.text()) +
      '</p>' +
      '<div class="bx grl">' +
      actionRow('lvc', 'Check now') +
      (Rejected.n() ? actionRow('lvr', PHR('Restore removed images ({0})', Rejected.n())) : '') +
      '</div>';
  else if (state.settingsPage === 'services') html = servicesPage();
  else if (state.settingsPage === 'guides') html = Guides.list();
  else if (state.settingsPage === 'report') html = reportPage();
  else if (state.settingsPage === 'help')
    html =
      '<div class="bx grl">' +
      actionRow('s7', 'Reset the finder', 'Undoes your adjustments') +
      actionRow(
        's8',
        state.demoMode ? 'Back to real aircraft' : 'Show simulated aircraft',
        state.demoMode ? '' : 'To try it when the sky is empty',
      ) +
      '</div>';
  else if (state.settingsPage === 'copyInfo')
    html =
      '<p class="txt0">Your collection, settings and friend profile in one file. Keep it to yourself: it also holds your last position.</p><div class="bx grl">' +
      actionRow('cpe', 'Save a copy') +
      actionRow('cpr', 'Restore a copy', 'Replaces what is in the app') +
      '</div>';
  else if (state.settingsPage === 'language') html = languagePageHtml(view);
  else if (state.settingsPage === 'life') html = Credits.life();
  else if (state.settingsPage === 'licence') html = '<p class="txt0 lict" id="lict"></p>';
  else html = Credits.page();
  view.panel.innerHTML =
    '<div class="hd">' +
    (state.settingsPage
      ? '<button class="ic" id="sb" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button>'
      : '') +
    '<h2 aria-label="' +
    (state.settingsPage ? PAGES[state.settingsPage][0] : 'Settings') +
    '"><span class="big" id="st"></span></h2></div><div class="rg' +
    (state.settingsPage ? ' sp0' : '') +
    '">' +
    html +
    '</div>';
  var F0 = TEXT_SIZES[cfg.theme];
  setBigText(
    byId('st'),
    state.settingsPage ? PAGES[state.settingsPage][0] : 'Settings',
    Object.assign({ cut: state.settingsPage ? 56 : 0 }, F0, state.settingsPage ? { px: 26, top: 28 } : {}),
  );
  keepThemeScroll(view);
  paint();

  backupClicks(view);
  serviceClicks(view);
  permissionClicks(view);
}

function homePageHtml(view) {
  return (
    (native.updateState ? Updates.notices(iconFor('updates'), CHEVRON) : '') +
    (view.lacking
      ? '<button class="notice" data-pg="watch">' +
        iconFor('ko') +
        '<span><b>Zénith may miss some passes</b><small>' +
        (view.lacking > 1 ? view.lacking + ' permissions are missing' : 'One permission is missing') +
        ' to work when the app is closed.</small></span>' +
        CHEVRON +
        '</button>'
      : '') +
    '<h3>Appearance</h3><div id="ths">' +
    THEMES.map(function (t, i) {
      return (
        '<button data-th="' +
        t[0] +
        '" class="' +
        (cfg.theme === t[0] ? 'on' : '') +
        '" aria-pressed="' +
        (cfg.theme === t[0]) +
        '"><img alt="" src="th' +
        (i + 1) +
        '.webp">' +
        t[1] +
        '</button>'
      );
    }).join('') +
    '</div>' +
    '<div class="bx grl"><div class="ln du"><span><b>Aircraft image</b></span>' +
    chips('img', [
      ['3d', '3D'],
      ['photo', 'Photo'],
    ]) +
    '</div>' +
    settingsRow('language', cfg.lang ? languageName(cfg.lang) : PHR('Automatic, {0}', languageName(LG))) +
    '</div>' +
    '<h3>Passes</h3><div class="bx grl">' +
    settingsRow('notif', Alerts.resume()) +
    settingsRow(
      'watch',
      !view.any
        ? 'Zénith stops when you close it'
        : view.lacking
          ? view.lacking > 1
            ? view.lacking + ' permissions are missing'
            : 'One permission is missing'
          : 'Zénith is watching, everything is allowed',
      view.lacking,
    ) +
    '</div>' +
    '<h3>App</h3><div class="bx grl">' +
    (native.updateState ? settingsRow('updates', Updates.resume(), Updates.isNew()) : '') +
    settingsRow('guides', 'What each part is for, and how to play') +
    settingsRow('models', 'Updated automatically') +
    settingsRow('help', 'Finder and simulated aircraft') +
    settingsRow('report', 'A bug, a wrong picture, an idea') +
    settingsRow('services', native.services ? serviceCount() : '') +
    settingsRow('copyInfo', 'For when you change phones') +
    settingsRow('sources', 'Sources, authors and software') +
    settingsRow('life', 'Free, non-commercial, no account') +
    '</div>'
  );
}

function watchPageHtml(view) {
  return (
    '<div class="bx grl">' +
    switchRow('collect', 'Fill my collection', 'Zénith counts everything that passes, silently, day and night') +
    '</div>' +
    (view.any
      ? '<h3>Permissions</h3><div class="bx grl">' +
        permissionRow(view.health.notif, 's1', 'Notifications', 'Without it, no alerts', 'Allowed') +
        (native.ios
          ? ''
          : permissionRow(view.health.battery, 's2', 'Battery', 'Samsung may stop the watch', 'Unrestricted')) +
        permissionRow(view.health.always, 's4', 'Location', 'Choose “Allow all the time”', 'Always allowed') +
        '</div>' +
        (native.ios
          ? '<p class="txt0">Leave Zénith in the background. If you close it by swiping it up, iOS stops the watch.</p>'
          : '') +
        (cfg.alerts || cfg.collect
          ? '<h3>Battery</h3><p class="txt0">' +
            power() +
            '</p>' +
            (native.ios
              ? ''
              : '<div class="bx grl">' + actionRow('s6', 'Exact usage', 'In the Android settings') + '</div>')
          : '')
      : '')
  );
}

function languagePageHtml(view) {
  return (
    '<div class="bx grl lgs">' +
    [['', 'Automatic', languageName(native.phoneLanguage ? native.phoneLanguage() : 'fr')]]
      .concat(
        LANGS.map(function (l) {
          return [l[0], l[1], ''];
        }),
      )
      .map(function (l) {
        var a = (cfg.lang || '') === l[0];
        return (
          '<button class="ln" role="radio" aria-checked="' +
          a +
          '" data-k="lang" data-n="' +
          l[0] +
          '"><span><b lang="' +
          l[0] +
          '">' +
          l[1] +
          '</b>' +
          (l[2] ? '<small>' + PHR('Same as the phone: {0}', l[2]) + '</small>' : '') +
          '</span>' +
          (a ? iconFor('ok') : '') +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}

function keepThemeScroll(view) {
  if (byId('ths')) {
    var tx = themeScroll;
    if (tx == null) {
      var on1 = byId('ths').querySelector('.on');
      tx = on1 ? on1.offsetLeft - innerWidth / 2 + 52 : 0;
    }
    byId('ths').scrollLeft = tx;
    byId('ths').onscroll = function () {
      themeScroll = this.scrollLeft;
    };
    byId('ths').onclick = function (e) {
      var b = e.target.closest('[data-th]');
      if (b) {
        var y = view.panel.scrollTop;
        setTheme(b.dataset.th);
        view.panel.scrollTop = y;
      }
    };
  }
}

function onClick(view, i, f) {
  if (byId(i)) byId(i).onclick = f;
}

function backupClicks(view) {
  onClick(view, 'sb', function () {
    openSettingsPage(PAGES[state.settingsPage][1]);
  });
  onClick(view, 'cpe', function () {
    Col.save && Col.save();
    var o = {};
    pageMemory.forEach(function (k) {
      var v = cacheRaw(k);
      if (v) o[k] = v;
    });
    native.saveBackup(JSON.stringify(o));
  });
  onClick(view, 'cpr', function () {
    native.openBackup();
  });
}

function serviceClicks(view) {
  onClick(view, 'svt', testServ);
  onClick(view, 'lvr', function () {
    Rejected.empty();
    toast('Images restored');
    setTimeout(function () {
      location.reload();
    }, 900);
  });
  onClick(view, 'svo', function () {
    native.open('https://flyitalyadsb.com/data/api/');
  });
  onClick(view, 'svk', function () {
    var v = byId('svi').value.trim();
    if (!/^\S{12,200}$/.test(v)) {
      toast('That does not look like a key');
      return;
    }
    if (native.setFi(v) === false) {
      toast('Key not saved');
      return;
    }
    byId('svi').value = '';
    settings();
    testServ();
  });
  onClick(view, 'svx', function () {
    native.setFi('');
    settings();
    toast('Key removed');
  });
  onClick(view, 'lvc', function () {
    Live.check(true);
  });
  reportClicks(onClick.bind(null, view));
  Updates.clicks(onClick.bind(null, view));
}

function permissionClicks(view) {
  onClick(view, 's1', function () {
    native.askNotif ? native.askNotif() : native.appSettings();
  });
  onClick(view, 's2', function () {
    native.askBattery();
  });
  onClick(view, 's5', function () {
    native.hideOngoing();
  });
  onClick(view, 's6', function () {
    toast('Tap “Battery”');
    native.appSettings();
  });
  onClick(view, 's4', function () {
    native.askAlways();
  });
  onClick(view, 's7', function () {
    cfg.azOff = cfg.elOff = 0;
    saveSettings(false);
    toast('Adjustment undone');
  });
  onClick(view, 's8', function () {
    state.demoMode = !state.demoMode;
    state.planes = {};
    state.flightDetails = {};
    state.selectedId = null;
    state.lastOk = 0;
    closeSet();
    pollSky();
    pickTarget();
    render();
  });
}

byId('set').addEventListener('change', function (e) {
  if (Alerts.choice(e)) {
    saveSettings(true);
    var y = byId('set').scrollTop;
    settings();
    byId('set').scrollTop = y;
  }
});

byId('set').addEventListener('click', function (event) {
  if (state.settingsPage === 'sources' && Credits.handleClick(event, openSettingsPage)) return;
  var pb = event.target.closest('[data-pg]');
  if (pb) {
    openSettingsPage(pb.dataset.pg);
    return;
  }
  var nf = Alerts.handleClick(event);
  if (nf) {
    if (nf === 3) toast('Keep at least one choice');
    if (nf === 4) saveSettings(true);
    if (nf === 1 && event.target.id === 'ntest') toast('Example sent');
    if (nf > 1 && nf !== 3) {
      var yn = byId('set').scrollTop;
      settings();
      byId('set').scrollTop = yn;
    }
    return;
  }
  var b = event.target.closest('[data-sw],[data-k]');
  if (!b) return;
  var y = byId('set').scrollTop;
  if (b.dataset.sw) cfg[b.dataset.sw] = !cfg[b.dataset.sw];
  else cfg[b.dataset.k] = b.dataset.k === 'img' || b.dataset.k === 'lang' ? b.dataset.n : +b.dataset.n;
  saveSettings(true);
  if (b.dataset.k === 'lang') {
    try {
      sessionStorage.setItem('regl', '1');
    } catch (x) {}
    location.reload();
    return;
  }
  settings();
  byId('set').scrollTop = y;
});

/* What the background watch really did in 24 h; the battery percentage itself is only known by Android. */
function power() {
  var readings = 0,
    activity = 0,
    h0 = 1e12,
    o = {};
  try {
    o = JSON.parse(native.watchStats ? native.watchStats() : '{}');
  } catch (e) {}
  Object.keys(o).forEach(function (k) {
    readings += o[k][0];
    activity += o[k][1];
    h0 = Math.min(h0, +k);
  });
  if (readings < 2) return 'The watch has just started: come back in a few hours.';
  var h = Math.max(1, Math.min(24, Math.round(Date.now() / 36e5 - h0)));
  return (
    'Last ' +
    (h > 1 ? h + ' hours' : '60 minutes') +
    ': ' +
    formatNumber(readings) +
    ' scans, ' +
    (activity < 6e4 ? Math.round(activity / 1e3) + ' s' : formatNumber(activity / 6e4) + '\u00a0min') +
    ' of activity. The rest of the time, Zénith lets the phone sleep.'
  );
}

export function closeSet() {
  themeScroll = null;
  byId('set').hidden = true;
  render();
  setTimeout(present, 250);
}
