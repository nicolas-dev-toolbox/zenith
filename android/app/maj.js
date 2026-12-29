/* App update: the latest version published on GitHub, compared with the one on the phone. Android downloads, checks and installs it natively; on iPhone the app opens the page of the version. */
var Maj = (function () {
  var API = 'https://api.github.com/repos/nicolas-dev-toolbox/zenith/releases/latest',
    PAGE = 'https://github.com/nicolas-dev-toolbox/zenith/releases/latest',
    S = {},
    inProgress = 0,
    ko = 0;
  try {
    S = JSON.parse(localStorage.getItem('maj')) || {};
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
    return e && S.v && isHigher(S.v, e.v) ? S.v : '';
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
    var next = waiting && S.notes && S.notes.length ? noteList(PHR('Dans la version {0}', waiting), S.notes) : '';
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
    if (S.sha) N.updateDownload('v' + S.v, S.sha);
    else N.open(PAGE);
  }
  /* On opening, on return, then every 3 min while the app is open; at once when opening the settings. Never more than one request per 2 min (1 min in the settings), GitHub accepts 60 an hour. App closed: the background watch does it, every quarter of an hour. */
  function check(force, wait) {
    var e = statusText();
    if (!e || inProgress) return;
    if (!force && Math.abs(Date.now() - (S.t || 0)) < (wait || 12e4)) return nextPart(e);
    inProgress = 1;
    ko = 0;
    if (force) window.__maj();
    ZENITH.get(API)
      .then(function (j) {
        var r = parse(j);
        r.t = Date.now();
        r.describe = S.describe;
        S = r;
        keep();
      })
      .catch(function () {
        ko = 1;
      })
      .then(function () {
        inProgress = 0;
        var e = statusText();
        nextPart(e);
        if (force && !isNew(e)) ZENITH.toast(ko ? 'GitHub ne répond pas' : 'Zénith est à jour');
        window.__maj();
      });
  }
  function keep() {
    try {
      localStorage.setItem('maj', JSON.stringify(S));
    } catch (e) {}
  }
  /* Badge on "Settings" while a version is waiting. */
  function badge() {
    var b = document.getElementById('gear'),
      v = isNew();
    if (!b) return;
    if (v) b.dataset.n = '1';
    else delete b.dataset.n;
    b.setAttribute('aria-label', v ? 'Réglages, une mise à jour attend' : 'Réglages');
  }
  /* At the top of the settings. */
  function icon(ico, chevron) {
    var e = statusText(),
      v = isNew(e);
    return v
      ? '<button class="avis maj" data-pg="updates">' +
          ico +
          '<span><b>' +
          PHR('Zénith {0} est disponible', v) +
          '</b><small>' +
          (e.pct >= 0
            ? PHR('Téléchargement : {0} %', e.pct)
            : e.pret === v
              ? 'Prête, touche pour l\u2019installer'
              : 'Touche pour voir') +
          '</small></span>' +
          chevron +
          '</button>'
      : '';
  }
  function nextPart(e) {
    badge();
    var v = isNew(e);
    if (!v) return;
    if (!e.ios && ZENITH.cfg.majAuto && e.wifi && e.pret !== v && e.pct < 0 && S.sha) isLoading();
    if (S.describe !== v) {
      S.describe = v;
      keep();
      ZENITH.toast(PHR('Zénith {0} est disponible', v));
    }
  }
  function resume() {
    var e = statusText(),
      v = isNew(e);
    return v ? PHR('La version {0} est disponible', v) : e ? PHR('Version {0}', e.v) : '';
  }
  function page(act, sw, right) {
    var e = statusText(),
      v = isNew(e);
    /* The phone does not answer: the page of versions stays reachable. */ if (!e)
      return '<div class="bx grl">' + act('mjo', 'Ouvrir la page des versions', 'GitHub') + '</div>';
    var o = '<p class="txt0">' + PHR('Version installée : {0}', e.v) + '</p><div class="bx grl">';
    if (e.ios)
      o += v
        ? act('mjo', PHR('Voir la version {0}', v), 'Sur iPhone, elle s\u2019installe comme la première fois')
        : act(
            'mjc',
            inProgress ? 'Vérification…' : 'Vérifier maintenant',
            ko ? 'GitHub ne répond pas' : 'Zénith est à jour',
          );
    else {
      o +=
        e.pct >= 0
          ? '<div class="ln"><span><b>' + PHR('Téléchargement : {0} %', e.pct) + '</b></span></div>'
          : v && e.pret === v
            ? act('mjp', PHR('Installer la version {0}', v), 'Zénith se ferme quelques secondes, tes cartes restent')
            : v
              ? act('mjt', PHR('Télécharger la version {0}', v), S.mo ? PHR('{0} Mo', S.mo) : '')
              : act(
                  'mjc',
                  inProgress ? 'Vérification…' : 'Vérifier maintenant',
                  ko ? 'GitHub ne répond pas' : 'Zénith est à jour',
                );
      o +=
        right(e.droit, 'mjd', 'Installation par Zénith', 'Android le demande une seule fois', 'Autorisée') +
        sw('majNotif', 'Me prévenir', 'Une notification quand une version est disponible') +
        sw('majAuto', 'Mise à jour automatique', 'Téléchargée en Wi-Fi, installée quand Zénith est fermée');
    }
    return (
      o +
      '</div>' +
      (e.fault
        ? '<p class="txt0 al">' +
          (e.fault === 'reseau'
            ? 'Le téléchargement a échoué. Réessaie avec une meilleure connexion.'
            : e.fault === 'fichier'
              ? 'Le fichier reçu n\u2019était pas le bon : il a été effacé.'
              : 'Android a refusé l\u2019installation.') +
          '</p>'
        : '') +
      changes(v)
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
      if (e.droit) N.updateInstall();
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
    etat: statusText,
    parse: parse,
    plus: isHigher,
  };
})();
