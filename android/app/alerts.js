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
    ['New finds', { neuf: true, rare: 0, prox: 0, esp: 1 }],
    ['New finds and rarities', { neuf: true, rare: 3, prox: 0, esp: 2 }],
    ['Everything that passes', { neuf: true, rare: 3, prox: 7, esp: 3 }],
  ];
  var CAT = [
      ['L', 'Airliner'],
      ['M', 'Military'],
      ['H', 'Helicopters'],
      ['A', 'Business'],
      ['G', 'Light'],
    ],
    DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    DAY_LETTERS = DAY_NAMES.map(function (j) {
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
  function replay(rules) {
    var now = Date.now(),
      since = now - 864e5,
      V = Col.all('v'),
      T = Col.all('t'),
      spaceCards = Col.all('s'),
      passes = [],
      seen = {},
      skipped = 0,
      latest = 0,
      done = 0;
    Object.keys(V).forEach(function (i) {
      if (V[i].l > since && V[i].type) passes.push(V[i]);
    });
    passes.sort(function (a, b) {
      return a.l - b.l;
    });
    passes.forEach(function (pass) {
      var e = T[pass.type],
        nu = !!e && e.f > since && !seen[pass.type];
      seen[pass.type] = 1;
      var r = wants(
        rules,
        pass.l,
        nu,
        Game.r('t', pass.type),
        pass.d == null ? 99 : pass.d,
        CAT.map(function (c) {
          return Game.cat(pass.type, c[0]) ? c[0] : '';
        }).join(''),
      );
      if (!r || (r === 1 && pass.l - latest < rules.gap * 6e4)) return;
      if (rules.max && skipped >= rules.max && Game.r('t', pass.type) < 5) return;
      latest = pass.l;
      skipped++;
    });
    Object.keys(spaceCards).forEach(function (i) {
      var e = spaceCards[i];
      if (e.l > since && opened(rules, e.l) && spaceItem(rules, e.f > since, i === 'sat:25544', e.d == null ? 99 : e.d))
        skipped++;
    });
    return { k: skipped, of: passes.length };
  }
  function switchRow(k, t, d) {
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
  function describe(rules) {
    var parts = [];
    if (rules.neuf) parts.push('an aircraft never seen before');
    if (rules.rare)
      parts.push(
        ['', '', '', 'a rare or better aircraft', 'an epic or better aircraft', 'a legendary or mythic one'][
          rules.rare
        ],
      );
    if (rules.prox) parts.push('everything that passes within ' + rules.prox + ' km of you');
    if (rules.esp)
      parts.push(
        [
          '',
          'a space object never seen before',
          'a space object never seen before or the ISS',
          'a space object above you',
        ][rules.esp],
      );
    return parts.length
      ? 'You are told about ' +
          (parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0]) +
          '.'
      : 'Nothing is ticked: you will get no alerts.';
  }
  var SCOPES = [
    'An aircraft or space object never seen before',
    'Also rare ones already seen, and the ISS',
    'Plus everything that passes within 7 km of you',
  ];
  function hourList(h) {
    return h === 24 || h === 0 ? 'midnight' : h === 12 ? 'noon' : PHR('{0}:00', h);
  }
  /* The state in one line, for the settings home page. */
  function resume() {
    var n = get(ZENITH.cfg),
      i = pre(),
      mu = N.mutedUntil ? N.mutedUntil() : 0;
    return !n.on
      ? 'Off'
      : mu > Date.now()
        ? 'Paused until midnight'
        : (i < 0 ? 'Custom' : PRE[i][0]) +
          (n.de === 0 && n.a === 24 ? ', at any hour' : ', from ' + hourList(n.de) + ' to ' + hourList(n.a));
  }
  function page() {
    var rules = get(ZENITH.cfg),
      mu = N.mutedUntil ? N.mutedUntil() : 0,
      html = '<div class="bx grl">' + switchRow('on', 'Alert me', 'Even when the app is closed') + '</div>';
    if (!rules.on) return html;
    var presetIndex = pre(),
      replayed = replay(rules);
    if (mu > Date.now())
      html +=
        '<div class="bx grl"><button class="ln" id="nrep"><span><b>Paused until midnight</b></span><em>Restore</em></button></div>';
    html +=
      '<h3>When to alert me</h3><div class="bx grl" id="npre" role="radiogroup">' +
      PRE.map(function (p, j) {
        return (
          '<button class="ln" role="radio" data-np="' +
          j +
          '" aria-checked="' +
          (presetIndex === j) +
          '"><i class="rd"></i><span><b>' +
          p[0] +
          '</b><small>' +
          SCOPES[j] +
          '</small></span></button>'
        );
      }).join('') +
      '<button class="ln" data-pg="custom"><i class="rd' +
      (presetIndex < 0 ? ' on' : '') +
      '"></i><span><b>Customise</b><small>' +
      (presetIndex < 0 ? describe(rules) : 'Rarity, distance, hours, sound') +
      '</small></span><svg class="ch" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>';
    return (
      html +
      '<p class="txt0"><b>' +
      (replayed.of
        ? replayed.k
          ? 'About ' + replayed.k + ' notification' + (replayed.k > 1 ? 's' : '') + ' in the last 24 h'
          : 'No notifications in the last 24 h'
        : 'No pass to replay yet') +
      '</b>' +
      (replayed.of ? ' with these settings, out of ' + ZENITH.fr(replayed.of) + ' aircraft that passed.' : '.') +
      '</p><button class="btn" id="ntest">Send an example</button>'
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
    for (var h = a; h <= b; h++) o.push([h, hourList(h)]);
    return o;
  }
  function custom() {
    get(ZENITH.cfg);
    return (
      '<h3>What</h3><div class="bx grl">' +
      switchRow('neuf', 'New finds', 'An aircraft never seen before') +
      list('rare', 'Rarities', 'Even if already seen', [
        [0, 'No'],
        [3, 'Rare and up'],
        [4, 'Epic and up'],
        [5, 'Legendary'],
      ]) +
      list('prox', 'Near me', 'Everything that passes within', [
        [0, 'No'],
        [2, '2 km'],
        [4, '4 km'],
        [7, '7 km'],
      ]) +
      list('esp', 'Space', '5 minutes before the pass', [
        [0, 'No'],
        [1, 'New ones'],
        [2, 'New ones and ISS'],
        [3, 'All'],
      ]) +
      '</div>' +
      '<h3>Which aircraft</h3>' +
      multi('cat', CAT) +
      '<h3>When</h3><div class="bx grl">' +
      list('de', 'From', '', hours(0, 23)) +
      list('a', 'Until', '', hours(1, 24)) +
      switchRow('fort', 'Legendary at any hour', 'Even outside these hours') +
      '</div>' +
      multi(
        'jours',
        DAY_LETTERS.map(function (l, j) {
          return [String(j + 1), l, DAY_NAMES[j]];
        }),
      ) +
      '<h3>How many</h3><div class="bx grl">' +
      list('gap', 'Time between two alerts', 'Except new finds', [
        [0, 'None'],
        [15, '15 min'],
        [60, '1 h'],
        [180, '3 h'],
      ]) +
      list('max', 'Maximum per day', '', [
        [0, 'No limit'],
        [3, '3'],
        [10, '10'],
        [20, '20'],
      ]) +
      '</div>' +
      '<h3>How</h3><div class="bx grl">' +
      list('style', 'Alert', '', [
        [0, 'With sound'],
        [1, 'Discreet'],
      ]) +
      list('bilan', 'Daily summary', '', [[0, 'Never']].concat(hours(1, 23))) +
      '</div>'
    );
  }
  /* Returns true if the click was for us. */
  function handleClick(e) {
    var rules = ZENITH.cfg.n,
      b = e.target.closest('[data-nb],[data-nk],[data-nm],[data-np],#ntest,#nrep');
    if (!b) return 0;
    var data = b.dataset;
    if (b.id === 'ntest') {
      N.testNotif();
      return 1;
    }
    if (b.id === 'nrep') {
      N.unmute();
      return 2;
    }
    if (data.nb) rules[data.nb] = !rules[data.nb];
    else if (data.nk) rules[data.nk] = +data.nv;
    else if (data.np) Object.assign(rules, PRE[+data.np][1], { cat: 'LMHAG' });
    else {
      var s = rules[data.nm];
      s = s.indexOf(data.nv) >= 0 ? s.replace(data.nv, '') : s + data.nv;
      if (!s) return 3;
      rules[data.nm] = data.nm === 'jours' ? s.split('').sort().join('') : s;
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
  window.Alerts = {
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
