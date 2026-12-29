/* App update: the latest version published on GitHub, compared with the one on the phone. Android downloads, checks and installs it natively; on iPhone the app opens the page of the version. */
var Updates = (function () {
  var API = 'https://api.github.com/repos/nicolas-dev-toolbox/zenith/releases/latest',
    PAGE = 'https://github.com/nicolas-dev-toolbox/zenith/releases/latest',
    status = {},
    inProgress = 0,
    failures = 0;
  try {
    status = JSON.parse(localStorage.getItem('maj')) || {};
  } catch (e) {}
  function statusText() {
    try {
      return N.updateState ? JSON.parse(N.updateState()) : null;
    } catch (e) {
      return null;
    }
  }
  function isHigher(a, b) {
    a = String(a).split('.');
    b = String(b).split('.');
    return (+a[0] - +b[0] || (+a[1] || 0) - (+b[1] || 0)) > 0;
  }
  /* Newer version than the installed one, or ''. */
  function isNew(e) {
    e = e || statusText();
    return e && status.v && isHigher(status.v, e.v) ? status.v : '';
  }
  /** Translated notes hidden in the release page by tools/changelog.js. */
  function releaseNotes(body) {
    try {
      var all = JSON.parse(/<!-- zenith-notes (\{.*\}) -->/.exec(body)[1]),
        list = all[LG] || all.en;
      return list.map(String).slice(0, 12);
    } catch (e) {
      return [];
    }
  }
  function noteList(title, notes) {
    return (
      '<h3>' +
      title +
      '</h3><ul class="notes">' +
      notes
        .map(function (note) {
          return '<li>' + ZENITH.esc(note) + '</li>';
        })
        .join('') +
      '</ul>'
    );
  }
  /** What the waiting version brings, then what this version and the previous ones brought. */
  function changes(waiting) {
    var next =
      waiting && status.notes && status.notes.length ? noteList(PHR('In version {0}', waiting), status.notes) : '';
    return (
      next +
      CHANGELOG.map(function (entry) {
        return noteList(PHR('Version {0}', entry.version), entry.notes[LG] || entry.notes.en);
      }).join('')
    );
  }
  function parse(j) {
    var m = /^v(\d{1,3}\.\d{1,3})$/.exec(j.tag_name || ''),
      a = (j.assets || []).find(function (x) {
        return x.name === 'zenith.apk';
      }),
      d = /^sha256:([0-9a-f]{64})$/.exec((a && a.digest) || '');
    if (!m || j.draft || j.prerelease) throw 0;
    return { v: m[1], sha: d ? d[1] : '', mo: a ? Math.round(a.size / 1048576) : 0, notes: releaseNotes(j.body) };
  }
  function isLoading() {
    if (status.sha) N.updateDownload('v' + status.v, status.sha);
    else N.open(PAGE);
  }
  /* On opening, on return, then every 3 min while the app is open; at once when opening the settings. Never more than one request per 2 min (1 min in the settings), GitHub accepts 60 an hour. App closed: the background watch does it, every quarter of an hour. */
  function check(force, wait) {
    var e = statusText();
    if (!e || inProgress) return;
    if (!force && Math.abs(Date.now() - (status.t || 0)) < (wait || 12e4)) return nextPart(e);
    inProgress = 1;
    failures = 0;
    if (force) window.__updated();
    ZENITH.get(API)
      .then(function (j) {
        var r = parse(j);
        r.t = Date.now();
        r.describe = status.describe;
        status = r;
        keep();
      })
      .catch(function () {
        failures = 1;
      })
      .then(function () {
        inProgress = 0;
        var e = statusText();
        nextPart(e);
        if (force && !isNew(e)) ZENITH.toast(failures ? 'GitHub is not answering' : 'Zénith is up to date');
        window.__updated();
      });
  }
  function keep() {
    try {
      localStorage.setItem('maj', JSON.stringify(status));
    } catch (e) {}
  }
  /* Badge on "Settings" while a version is waiting. */
  function badge() {
    var b = document.getElementById('gear'),
      v = isNew();
    if (!b) return;
    if (v) b.dataset.n = '1';
    else delete b.dataset.n;
    b.setAttribute('aria-label', v ? 'Settings, an update is waiting' : 'Settings');
  }
  /* At the top of the settings. */
  function icon(ico, chevron) {
    var e = statusText(),
      v = isNew(e);
    return v
      ? '<button class="notice update" data-pg="updates">' +
          ico +
          '<span><b>' +
          PHR('Zénith {0} is available', v) +
          '</b><small>' +
          (e.pct >= 0 ? PHR('Downloading: {0}%', e.pct) : e.ready === v ? 'Ready, tap to install' : 'Tap to see') +
          '</small></span>' +
          chevron +
          '</button>'
      : '';
  }
  function nextPart(e) {
    badge();
    var v = isNew(e);
    if (!v) return;
    if (!e.ios && ZENITH.cfg.majAuto && e.wifi && e.ready !== v && e.pct < 0 && status.sha) isLoading();
    if (status.describe !== v) {
      status.describe = v;
      keep();
      ZENITH.toast(PHR('Zénith {0} is available', v));
    }
  }
  function resume() {
    var e = statusText(),
      v = isNew(e);
    return v ? PHR('Version {0} is available', v) : e ? PHR('Version {0}', e.v) : '';
  }
  function page(act, switchRow, right) {
    var now = statusText(),
      version = isNew(now);
    /* The phone does not answer: the page of versions stays reachable. */ if (!now)
      return '<div class="bx grl">' + act('mjo', 'Open the versions page', 'GitHub') + '</div>';
    var html = '<p class="txt0">' + PHR('Installed version: {0}', now.v) + '</p><div class="bx grl">';
    if (now.ios)
      html += version
        ? act('mjo', PHR('See version {0}', version), 'On iPhone, install it the same way as the first time')
        : act(
            'mjc',
            inProgress ? 'Checking…' : 'Check now',
            failures ? 'GitHub is not answering' : 'Zénith is up to date',
          );
    else {
      html +=
        now.pct >= 0
          ? '<div class="ln"><span><b>' + PHR('Downloading: {0}%', now.pct) + '</b></span></div>'
          : version && now.ready === version
            ? act('mjp', PHR('Install version {0}', version), 'Zénith closes for a few seconds, your cards stay')
            : version
              ? act('mjt', PHR('Download version {0}', version), status.mo ? PHR('{0} Mo', status.mo) : '')
              : act(
                  'mjc',
                  inProgress ? 'Checking…' : 'Check now',
                  failures ? 'GitHub is not answering' : 'Zénith is up to date',
                );
      html +=
        right(now.allowed, 'mjd', 'Installation by Zénith', 'Android asks only once', 'Allowed') +
        switchRow('majNotif', 'Alert me', 'A notification when a version is available') +
        switchRow('majAuto', 'Automatic update', 'Downloaded on Wi-Fi, installed when Zénith is closed');
    }
    return (
      html +
      '</div>' +
      (now.fault
        ? '<p class="txt0 al">' +
          (now.fault === 'network'
            ? 'The download failed. Try again with a better connection.'
            : now.fault === 'file'
              ? 'The file received was not the right one: it was deleted.'
              : 'Android refused the installation.') +
          '</p>'
        : '') +
      changes(version)
    );
  }
  function bindClicks(on) {
    on('mjo', function () {
      N.open(PAGE);
    });
    on('mjc', function () {
      check(true);
    });
    on('mjt', isLoading);
    on('mjp', function () {
      var e = statusText();
      if (e.allowed) N.updateInstall();
      else N.updatePermission();
    });
    on('mjd', function () {
      N.updatePermission();
    });
  }
  return {
    badge: badge,
    notices: icon,
    check: check,
    isNew: isNew,
    resume: resume,
    page: page,
    clicks: bindClicks,
    statusText: statusText,
    parse: parse,
    plus: isHigher,
  };
})();
