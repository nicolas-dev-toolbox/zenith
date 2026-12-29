/* Notification centre: what, when, how many, how. The native code applies the same rules when the app is closed; both must stay identical. */
(function () {
  var DEF = {
    on: false,
    neuf: true,
    rare: 0,
    prox: 0,
    cat: 'LMHAG',
    esp: 1,
    de: 9,
    a: 20,
    jours: '1234567',
    gap: 0,
    max: 0,
    fort: false,
    bilan: 0,
    style: 0,
  };
  var PRE = [
    ['Nouveautés', { neuf: true, rare: 0, prox: 0, esp: 1 }],
    ['Nouveautés et raretés', { neuf: true, rare: 3, prox: 0, esp: 2 }],
    ['Tout ce qui passe', { neuf: true, rare: 3, prox: 7, esp: 3 }],
  ];
  var CAT = [
      ['L', 'Ligne'],
      ['M', 'Militaires'],
      ['H', 'Hélicos'],
      ['A', 'Affaires'],
      ['G', 'Légers'],
    ],
    NJ = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
    JR = NJ.map(function (j) {
      return j[0];
    });
  function get(c) {
    if (!c.n) {
      c.n = Object.assign({}, DEF, { on: !!(c.alerts || c.issAlerts) });
      if (c.quiet === false) {
        c.n.de = 0;
        c.n.a = 24;
      }
    }
    return (c.n = Object.assign({}, DEF, c.n));
  }
  /* The background watch also reads these two fields to know whether it has to run. */
  function sync(c) {
    var n = get(c);
    c.alerts = n.on && !!(n.neuf || n.rare || n.prox || n.fort);
    c.issAlerts = n.on && n.esp > 0;
    c.onlyNew = false;
    c.gap = n.gap;
  }
  function opened(n, t) {
    var d = new Date(t),
      h = d.getHours(),
      j = ((d.getDay() + 6) % 7) + 1;
    return n.jours.indexOf(j) >= 0 && (n.de < n.a ? h >= n.de && h < n.a : h >= n.de || h < n.a);
  }
  /* 0: no; 1: yes, within the minimum time; 2: always (new, legendary). */
  function wants(n, t, nu, rare, km, cats) {
    if (!n.on) return 0;
    if (n.fort && rare >= 5) return 2;
    if (!opened(n, t)) return 0;
    if (
      n.cat.length < 5 &&
      !cats.split('').some(function (c) {
        return n.cat.indexOf(c) >= 0;
      })
    )
      return 0;
    if (n.neuf && nu) return 2;
    if ((n.rare && rare >= n.rare) || (n.prox && km <= n.prox)) return rare >= 5 ? 2 : 1;
    return 0;
  }
  function spaceItem(n, nu, iss, km) {
    return n.on && ((n.esp >= 1 && nu) || (n.esp >= 2 && iss) || (n.esp === 3 && km <= 7));
  }
  /* Replays the real last 24 hours with these settings. */
  function replay(n) {
    var now = Date.now(),
      J = now - 864e5,
      V = Col.all('v'),
      T = Col.all('t'),
      S = Col.all('s'),
      L = [],
      seen = {},
      k = 0,
      latest = 0,
      done = 0;
    Object.keys(V).forEach(function (i) {
      if (V[i].l > J && V[i].type) L.push(V[i]);
    });
    L.sort(function (a, b) {
      return a.l - b.l;
    });
    L.forEach(function (v) {
      var e = T[v.type],
        nu = !!e && e.f > J && !seen[v.type];
      seen[v.type] = 1;
      var r = wants(
        n,
        v.l,
        nu,
        Jeu.r('t', v.type),
        v.d == null ? 99 : v.d,
        CAT.map(function (c) {
          return Jeu.cat(v.type, c[0]) ? c[0] : '';
        }).join(''),
      );
      if (!r || (r === 1 && v.l - latest < n.gap * 6e4)) return;
      if (n.max && k >= n.max && Jeu.r('t', v.type) < 5) return;
      latest = v.l;
      k++;
    });
    Object.keys(S).forEach(function (i) {
      var e = S[i];
      if (e.l > J && opened(n, e.l) && spaceItem(n, e.f > J, i === 'sat:25544', e.d == null ? 99 : e.d)) k++;
    });
    return { k: k, sur: L.length };
  }
  function sw(k, t, d) {
    return (
      '<button class="row" role="switch" aria-checked="' +
      !!ZENITH.cfg.n[k] +
      '" data-nb="' +
      k +
      '"><span><b>' +
      t +
      '</b>' +
      (d || '') +
      '</span><span class="sw"></span></button>'
    );
  }
  function multi(k, A) {
    return (
      '<div class="opt mu' +
      (k === 'jours' ? ' jr' : '') +
      '">' +
      A.map(function (v) {
        var o = ZENITH.cfg.n[k].indexOf(v[0]) >= 0;
        return (
          '<button data-nm="' +
          k +
          '" data-nv="' +
          v[0] +
          '" aria-pressed="' +
          o +
          '"' +
          (v[2] ? ' aria-label="' + v[2] + '"' : '') +
          ' class="' +
          (o ? 'on' : '') +
          '">' +
          v[1] +
          '</button>'
        );
      }).join('') +
      '</div>'
    );
  }
  function pre() {
    var n = ZENITH.cfg.n;
    return PRE.findIndex(function (p) {
      return (
        n.cat.length === 5 &&
        Object.keys(p[1]).every(function (k) {
          return n[k] === p[1][k];
        })
      );
    });
  }
  function describe(n) {
    var q = [];
    if (n.neuf) q.push('un appareil jamais croisé');
    if (n.rare)
      q.push(
        ['', '', '', 'un appareil rare ou mieux', 'un appareil épique ou mieux', 'un légendaire ou un mythique'][
          n.rare
        ],
      );
    if (n.prox) q.push('tout ce qui passe à moins de ' + n.prox + '\u00a0km à côté de toi');
    if (n.esp)
      q.push(
        [
          '',
          'un objet spatial jamais vu',
          'un objet spatial jamais vu ou l\u2019ISS',
          'un objet spatial au-dessus de toi',
        ][n.esp],
      );
    return q.length
      ? 'Tu es prévenu pour ' + (q.length > 1 ? q.slice(0, -1).join(', ') + ' et ' + q[q.length - 1] : q[0]) + '.'
      : 'Rien n\u2019est coché : tu ne recevras aucune annonce.';
  }
  var DP = [
    'Un appareil ou un objet spatial jamais croisé',
    'Aussi les rares déjà croisés, et l\u2019ISS',
    'En plus, tout ce qui passe à moins de 7 km à côté de toi',
  ];
  function hr(h) {
    return h === 24 || h === 0 ? 'minuit' : h === 12 ? 'midi' : PHR('{0}\u00a0h', h);
  }
  /* The state in one line, for the settings home page. */
  function resume() {
    var n = get(ZENITH.cfg),
      i = pre(),
      mu = N.mutedUntil ? N.mutedUntil() : 0;
    return !n.on
      ? 'Coupées'
      : mu > Date.now()
        ? 'En pause jusqu\u2019à minuit'
        : (i < 0 ? 'Sur mesure' : PRE[i][0]) +
          (n.de === 0 && n.a === 24 ? ', à toute heure' : ', de ' + hr(n.de) + ' à ' + hr(n.a));
  }
  function page() {
    var n = get(ZENITH.cfg),
      mu = N.mutedUntil ? N.mutedUntil() : 0,
      o = '<div class="bx grl">' + sw('on', 'Me prévenir', 'Même quand l\u2019appli est fermée') + '</div>';
    if (!n.on) return o;
    var i = pre(),
      r = replay(n);
    if (mu > Date.now())
      o +=
        '<div class="bx grl"><button class="ln" id="nrep"><span><b>En pause jusqu\u2019à minuit</b></span><em>Reprendre</em></button></div>';
    o +=
      '<h3>Quand me prévenir</h3><div class="bx grl" id="npre" role="radiogroup">' +
      PRE.map(function (p, j) {
        return (
          '<button class="ln" role="radio" data-np="' +
          j +
          '" aria-checked="' +
          (i === j) +
          '"><i class="rd"></i><span><b>' +
          p[0] +
          '</b><small>' +
          DP[j] +
          '</small></span></button>'
        );
      }).join('') +
      '<button class="ln" data-pg="custom"><i class="rd' +
      (i < 0 ? ' on' : '') +
      '"></i><span><b>Personnaliser</b><small>' +
      (i < 0 ? describe(n) : 'Raretés, distance, heures, son') +
      '</small></span><svg class="ch" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>';
    return (
      o +
      '<p class="txt0"><b>' +
      (r.sur
        ? r.k
          ? 'Environ ' + r.k + ' notification' + (r.k > 1 ? 's' : '') + ' ces dernières 24 h'
          : 'Aucune notification ces dernières 24 h'
        : 'Pas encore de passage à rejouer') +
      '</b>' +
      (r.sur ? ' avec ces réglages, pour ' + ZENITH.fr(r.sur) + ' appareils passés.' : '.') +
      '</p><button class="btn" id="ntest">Envoyer un exemple</button>'
    );
  }
  /* One line, one question, one answer on the right. */
  function list(k, t, d, A) {
    return (
      '<label class="ln"><span><b>' +
      t +
      '</b>' +
      (d ? '<small>' + d + '</small>' : '') +
      '</span><select data-ns="' +
      k +
      '">' +
      A.map(function (v) {
        return (
          '<option value="' + v[0] + '"' + (ZENITH.cfg.n[k] === v[0] ? ' selected' : '') + '>' + v[1] + '</option>'
        );
      }).join('') +
      '</select></label>'
    );
  }
  function hours(a, b) {
    var o = [];
    for (var h = a; h <= b; h++) o.push([h, hr(h)]);
    return o;
  }
  function custom() {
    get(ZENITH.cfg);
    return (
      '<h3>Quoi</h3><div class="bx grl">' +
      sw('neuf', 'Nouveautés', 'Un appareil jamais croisé') +
      list('rare', 'Raretés', 'Même déjà croisées', [
        [0, 'Non'],
        [3, 'Rares et plus'],
        [4, 'Épiques et plus'],
        [5, 'Légendaires'],
      ]) +
      list('prox', 'Près de moi', 'Tout ce qui passe à moins de', [
        [0, 'Non'],
        [2, '2 km'],
        [4, '4 km'],
        [7, '7 km'],
      ]) +
      list('esp', 'Espace', '5 minutes avant le passage', [
        [0, 'Non'],
        [1, 'Nouveaux'],
        [2, 'Nouveaux et ISS'],
        [3, 'Tous'],
      ]) +
      '</div>' +
      '<h3>Quels appareils</h3>' +
      multi('cat', CAT) +
      '<h3>Quand</h3><div class="bx grl">' +
      list('de', 'À partir de', '', hours(0, 23)) +
      list('a', 'Jusqu\u2019à', '', hours(1, 24)) +
      sw('fort', 'Légendaires à toute heure', 'Même hors de ces horaires') +
      '</div>' +
      multi(
        'jours',
        JR.map(function (l, j) {
          return [String(j + 1), l, NJ[j]];
        }),
      ) +
      '<h3>Combien</h3><div class="bx grl">' +
      list('gap', 'Temps entre deux annonces', 'Sauf nouveautés', [
        [0, 'Aucun'],
        [15, '15 min'],
        [60, '1 h'],
        [180, '3 h'],
      ]) +
      list('max', 'Maximum par jour', '', [
        [0, 'Sans limite'],
        [3, '3'],
        [10, '10'],
        [20, '20'],
      ]) +
      '</div>' +
      '<h3>Comment</h3><div class="bx grl">' +
      list('style', 'Alerte', '', [
        [0, 'Sonore'],
        [1, 'Discrète'],
      ]) +
      list('bilan', 'Résumé du jour', '', [[0, 'Jamais']].concat(hours(1, 23))) +
      '</div>'
    );
  }
  /* Returns true if the click was for us. */
  function handleClick(e) {
    var n = ZENITH.cfg.n,
      b = e.target.closest('[data-nb],[data-nk],[data-nm],[data-np],#ntest,#nrep');
    if (!b) return 0;
    var d = b.dataset;
    if (b.id === 'ntest') {
      N.testNotif();
      return 1;
    }
    if (b.id === 'nrep') {
      N.unmute();
      return 2;
    }
    if (d.nb) n[d.nb] = !n[d.nb];
    else if (d.nk) n[d.nk] = +d.nv;
    else if (d.np) Object.assign(n, PRE[+d.np][1], { cat: 'LMHAG' });
    else {
      var s = n[d.nm];
      s = s.indexOf(d.nv) >= 0 ? s.replace(d.nv, '') : s + d.nv;
      if (!s) return 3;
      n[d.nm] = d.nm === 'jours' ? s.split('').sort().join('') : s;
    }
    sync(ZENITH.cfg);
    return 4;
  }
  function choice(e) {
    var k = e.target.dataset.ns;
    if (!k) return false;
    ZENITH.cfg.n[k] = +e.target.value;
    sync(ZENITH.cfg);
    return true;
  }
  window.Notif = {
    get: get,
    sync: sync,
    wants: wants,
    opened: opened,
    espace: spaceItem,
    replay: replay,
    resume: resume,
    page: page,
    custom: custom,
    handleClick: handleClick,
    choice: choice,
  };
})();
