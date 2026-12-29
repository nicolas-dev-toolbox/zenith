/* App update: the latest version published on GitHub, compared with the one on the phone. Android downloads, checks and installs it natively; on iPhone the app opens the page of the version. */
var Maj = (function () {
  var API = 'https://api.github.com/repos/nicolas-dev-toolbox/zenith/releases/latest',
    PAGE = 'https://github.com/nicolas-dev-toolbox/zenith/releases/latest',
    S = {},
    cours = 0,
    ko = 0;
  try {
    S = JSON.parse(localStorage.getItem('maj')) || {};
  } catch (e) {}
  function etat() {
    try {
      return N.majEtat ? JSON.parse(N.majEtat()) : null;
    } catch (e) {
      return null;
    }
  }
  function plus(a, b) {
    a = String(a).split('.');
    b = String(b).split('.');
    return (+a[0] - +b[0] || (+a[1] || 0) - (+b[1] || 0)) > 0;
  }
  /* Newer version than the installed one, or ''. */
  function neuve(e) {
    e = e || etat();
    return e && S.v && plus(S.v, e.v) ? S.v : '';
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
  function lis(j) {
    var m = /^v(\d{1,3}\.\d{1,3})$/.exec(j.tag_name || ''),
      a = (j.assets || []).find(function (x) {
        return x.name === 'zenith.apk';
      }),
      d = /^sha256:([0-9a-f]{64})$/.exec((a && a.digest) || '');
    if (!m || j.draft || j.prerelease) throw 0;
    return { v: m[1], sha: d ? d[1] : '', mo: a ? Math.round(a.size / 1048576) : 0, notes: releaseNotes(j.body) };
  }
  function charge() {
    if (S.sha) N.majCharge('v' + S.v, S.sha);
    else N.open(PAGE);
  }
  /* On opening, on return, then every 3 min while the app is open; at once when opening the settings. Never more than one request per 2 min (1 min in the settings), GitHub accepts 60 an hour. App closed: the background watch does it, every quarter of an hour. */
  function check(force, delai) {
    var e = etat();
    if (!e || cours) return;
    if (!force && Math.abs(Date.now() - (S.t || 0)) < (delai || 12e4)) return suite(e);
    cours = 1;
    ko = 0;
    if (force) window.__maj();
    ZENITH.get(API)
      .then(function (j) {
        var r = lis(j);
        r.t = Date.now();
        r.dit = S.dit;
        S = r;
        garde();
      })
      .catch(function () {
        ko = 1;
      })
      .then(function () {
        cours = 0;
        var e = etat();
        suite(e);
        if (force && !neuve(e)) ZENITH.toast(ko ? 'GitHub ne répond pas' : 'Zénith est à jour');
        window.__maj();
      });
  }
  function garde() {
    try {
      localStorage.setItem('maj', JSON.stringify(S));
    } catch (e) {}
  }
  /* Badge on "Settings" while a version is waiting. */
  function badge() {
    var b = document.getElementById('gear'),
      v = neuve();
    if (!b) return;
    if (v) b.dataset.n = '1';
    else delete b.dataset.n;
    b.setAttribute('aria-label', v ? 'Réglages, une mise à jour attend' : 'Réglages');
  }
  /* At the top of the settings. */
  function avis(ico, chv) {
    var e = etat(),
      v = neuve(e);
    return v
      ? '<button class="avis maj" data-pg="maj">' +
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
          chv +
          '</button>'
      : '';
  }
  function suite(e) {
    badge();
    var v = neuve(e);
    if (!v) return;
    if (!e.ios && ZENITH.cfg.majAuto && e.wifi && e.pret !== v && e.pct < 0 && S.sha) charge();
    if (S.dit !== v) {
      S.dit = v;
      garde();
      ZENITH.toast(PHR('Zénith {0} est disponible', v));
    }
  }
  function resume() {
    var e = etat(),
      v = neuve(e);
    return v ? PHR('La version {0} est disponible', v) : e ? PHR('Version {0}', e.v) : '';
  }
  function page(act, sw, droit) {
    var e = etat(),
      v = neuve(e);
    /* The phone does not answer: the page of versions stays reachable. */ if (!e)
      return '<div class="bx grl">' + act('mjo', 'Ouvrir la page des versions', 'GitHub') + '</div>';
    var o = '<p class="txt0">' + PHR('Version installée : {0}', e.v) + '</p><div class="bx grl">';
    if (e.ios)
      o += v
        ? act('mjo', PHR('Voir la version {0}', v), 'Sur iPhone, elle s\u2019installe comme la première fois')
        : act(
            'mjc',
            cours ? 'Vérification…' : 'Vérifier maintenant',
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
                  cours ? 'Vérification…' : 'Vérifier maintenant',
                  ko ? 'GitHub ne répond pas' : 'Zénith est à jour',
                );
      o +=
        droit(e.droit, 'mjd', 'Installation par Zénith', 'Android le demande une seule fois', 'Autorisée') +
        sw('majNotif', 'Me prévenir', 'Une notification quand une version est disponible') +
        sw('majAuto', 'Mise à jour automatique', 'Téléchargée en Wi-Fi, installée quand Zénith est fermée');
    }
    return (
      o +
      '</div>' +
      (e.faute
        ? '<p class="txt0 al">' +
          (e.faute === 'reseau'
            ? 'Le téléchargement a échoué. Réessaie avec une meilleure connexion.'
            : e.faute === 'fichier'
              ? 'Le fichier reçu n\u2019était pas le bon : il a été effacé.'
              : 'Android a refusé l\u2019installation.') +
          '</p>'
        : '') +
      changes(v)
    );
  }
  function clics(on) {
    on('mjo', function () {
      N.open(PAGE);
    });
    on('mjc', function () {
      check(true);
    });
    on('mjt', charge);
    on('mjp', function () {
      var e = etat();
      if (e.droit) N.majPose();
      else N.majDroit();
    });
    on('mjd', function () {
      N.majDroit();
    });
  }
  return {
    badge: badge,
    avis: avis,
    check: check,
    neuve: neuve,
    resume: resume,
    page: page,
    clics: clics,
    etat: etat,
    lis: lis,
    plus: plus,
  };
})();
