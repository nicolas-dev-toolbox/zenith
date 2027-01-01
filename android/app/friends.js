/* Friends: show your cards, follow those of others, compare. The profile goes encrypted to public relays (relays.js); only who has the link can read it.
   Never leave the phone: position, time of the passes, distance, registration (relays send coded prints, see below). Several dated and measured passes would be enough to find the address. */
var Friends = (function () {
  var byId = function (i) {
      return document.getElementById(i);
    },
    escapeHtml = function (s) {
      return ZENITH.esc(s);
    },
    formatNumber = function (n) {
      return ZENITH.fr(n);
    },
    DAY = 864e5,
    SITE = Poster.SITE;
  var me = { L: [] },
    received = { p: {}, r: {}, vu: 0 },
    pageStack = [],
    cheersShown = {},
    enc = 0,
    startedAt = 0,
    err = '';
  /* S = secrets (keys, links), encrypted by the phone; D = what was received, readable offline. */
  function loading() {
    var j = '';
    try {
      j = N.vault ? N.vault() : localStorage.getItem('potes') || '';
    } catch (x) {}
    try {
      if (j) me = JSON.parse(j);
    } catch (x) {}
    me.L = me.L || [];
    try {
      received = Object.assign(received, JSON.parse(localStorage.getItem('potes_d') || '{}'));
    } catch (x) {}
  }
  function keep() {
    var j = JSON.stringify(me);
    if (!(N.vault && N.setVault(j)))
      try {
        localStorage.setItem('potes', j);
      } catch (x) {}
  }
  function saveRequests() {
    try {
      localStorage.setItem('potes_d', JSON.stringify(received));
    } catch (x) {}
  }
  function day(t) {
    return Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / DAY);
  }
  function describe(j) {
    return new Date(j * DAY + DAY / 2).toLocaleDateString(LOC, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  }
  function whenText(j) {
    var d = day(Date.now()) - j;
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : describe(j);
  }
  function myKey() {
    return Nobl.pub(me.sk);
  }
  function myLink(c) {
    return (
      SITE +
      '#p/' +
      Relays.b64(Nobl.un(myKey() + hexK(me.K))) +
      '/' +
      encodeURIComponent(me.n) +
      (c ? '/' + encodeURIComponent(c) : '')
    );
  }
  function hexK(K) {
    return Nobl.hex(Relays.de64(K));
  }
  function readLink(t) {
    var m = /(?:#|zenith:\/\/)p\/([\w-]{64})\/([^\/\s?#]*)(\/?)/.exec(t || '');
    if (!m) return null;
    var h = Nobl.hex(Relays.de64(m[1])),
      n = '';
    try {
      n = decodeURIComponent(m[2]);
    } catch (x) {}
    /* Without a card at the end, it is an invitation: it makes two friends. */
    return { p: h.slice(0, 64), K: Relays.b64(Nobl.un(h.slice(64))), n: cleanName(n), invited: m[3] ? 0 : 1 };
  }
  function cleanName(n) {
    return String(n || '')
      .replace(/[\u0000-\u001f<>\u200b-\u200f\u202a-\u202e]/g, '')
      .trim()
      .slice(0, 20);
  }
  /* ── my profile ── */
  function profile() {
    var shared = { v: 1, n: me.n, pt: Game.points(), t: {}, s: {}, vt: Hangar.showcasePage().filter(Boolean), x: {} },
      T = Col.all('t'),
      P = Col.all('s');
    Object.keys(T).forEach(function (i) {
      var c = T[i];
      shared.t[i] = [c.n, day(c.f), Hangar.last(i) || '', c.e || 0].concat(c.b || []);
    });
    Object.keys(P).forEach(function (i) {
      var c = P[i];
      shared.s[i] = [c.n, day(c.f), c.name || '', c.kind || ''];
    });
    /* Best times on the circuits of the Island, by aircraft. */
    var times = Col.game().rc;
    if (times && Object.keys(times).length) shared.c = times;
    /* What a browser needs to draw the showcase and the latest cards, without the app. */
    var L = list(shared),
      V = shared.vt.length ? shared.vt : L.slice().sort(rare).slice(0, 9).map(key);
    if (!shared.vt.length) shared.vt = V;
    if (
      me.av &&
      L.some(function (c) {
        return key(c) === me.av;
      })
    )
      shared.av = me.av;
    V.concat(shared.av || [], L.slice().sort(mergeRecent).slice(0, 12).map(key)).forEach(function (k) {
      if (shared.x[k]) return;
      var c = L.filter(function (c) {
        return key(c) === k;
      })[0];
      if (c) shared.x[k] = [Hangar.shortTitle(c), Hangar.pimg(c), c.z];
    });
    return shared;
  }
  function key(c) {
    return c.k + '|' + c.id;
  }
  function rare(a, b) {
    return b.z - a.z || b.n - a.n;
  }
  function mergeRecent(a, b) {
    return b.j - a.j || b.z - a.z;
  }
  /* Cards of a profile, ready to show. */
  function list(friendCards) {
    var cards = [];
    if (!friendCards) return cards;
    Object.keys(friendCards.t || {}).forEach(function (i) {
      var c = friendCards.t[i];
      if (GLO[i] && Array.isArray(c))
        cards.push(
          finished({
            k: 't',
            id: i,
            n: +c[0] || 1,
            b: +c[4] || 0,
            j: +c[1] || 0,
            a: /^[A-Z]{3}$/.test(c[2]) ? c[2] : '',
            e: +c[3] || 0,
            z: Game.r('t', i),
          }),
        );
    });
    Object.keys(friendCards.s || {}).forEach(function (i) {
      var c = friendCards.s[i];
      if (/^(sat:\d{1,6}|(met|ast|com):\w{3,12})$/.test(i) && Array.isArray(c))
        cards.push(
          finished({
            k: 's',
            id: i,
            n: +c[0] || 1,
            j: +c[1] || 0,
            nm: TN(String(c[2] || '').slice(0, 60)),
            kd: /^[a-z0-9]{1,20}$/i.test(c[3]) ? OldNames.kind(c[3]) : 'satellite',
            z: Game.r('s', i, OldNames.kind(c[3])),
          }),
        );
    });
    return cards;
  }
  function finished(c) {
    c.m = Game.medN(c.z, c.n + (c.b || 0));
    return c;
  }
  function self() {
    return { isMe: 1, p: '', n: me.n || 'Me', d: profile() };
  }
  function friends() {
    return me.L.map(function (a) {
      return { p: a.p, n: (received.p[a.p] || {}).n || a.n || 'Friend', d: received.p[a.p], K: a.K };
    });
  }
  /* ── circuits of the Island: times of my friends, challenges ── */
  function validTime(t) {
    return typeof t === 'number' && t > 5 && t < 900;
  }
  function timesOf(type, circuit) {
    return friends()
      .map(function (a) {
        return { n: a.n, t: ((a.d && a.d.c) || {})[type + '|' + circuit] };
      })
      .filter(function (a) {
        return validTime(a.t);
      });
  }
  function validChallenge(c) {
    return Array.isArray(c) && MODELS[c[0]] && c[1] >= 0 && c[1] < 5 && validTime(c[2]) ? c.slice(0, 4) : null;
  }
  function challenge(p, type, circuit, time) {
    me.ch = me.ch || {};
    me.ch[p] = [type, circuit, time, Date.now()];
    keep();
    var a = me.L.filter(function (a) {
      return a.p === p;
    })[0];
    if (a) word(a);
  }
  /* Challenges of the last week. */
  function challenges() {
    return friends()
      .map(function (a) {
        return { n: a.n, c: validChallenge((received.r[a.p] || {}).ch) };
      })
      .filter(function (a) {
        return a.c && Date.now() - a.c[3] < 7 * DAY;
      });
  }
  /* ── islands: mine for my friends, theirs to walk on, presents between us ── */
  var ISLAND_NAME = 'zenith-island',
    MOST_LAND = 60000;
  /* Encrypted with my key, like my profile: only those who have my link can read it. */
  function publishIsland(o) {
    if (!me.n || !me.L.length) return Promise.resolve(false);
    var h = Nobl.hash(JSON.stringify(o));
    if (me.ih === h || Date.now() - (me.it || 0) < 6e5) return Promise.resolve(false);
    return Relays.encryptText(me.K, o)
      .then(function (c) {
        return Relays.publish(Relays.signEvent(me.sk, [['d', ISLAND_NAME]], c));
      })
      .then(function (n) {
        if (!n) return false;
        me.ih = h;
        me.it = Date.now();
        keep();
        return true;
      });
  }
  function validThing(t) {
    return (
      Array.isArray(t) &&
      /^[a-z]{2,20}$/.test(t[0]) &&
      t.slice(1, 6).every(isFinite) &&
      Math.abs(t[1]) < 440 &&
      Math.abs(t[2]) < 440 &&
      (!t[6] || /^[a-zA-Z0-9]{2,8}$/.test(t[6]))
    );
  }
  function validIsland(o) {
    if (!o || o.v !== 1 || typeof o.land !== 'string' || o.land.length > MOST_LAND || !Array.isArray(o.things))
      return null;
    if (!Array.isArray(o.co) || o.co.length !== 4 || !o.co.every((c) => /^#[0-9a-f]{6}$/i.test(c))) return null;
    if (!Array.isArray(o.run) || o.run.length !== 4 || !o.run.every(isFinite)) return null;
    o.name = cleanName(o.name);
    o.cn = cleanName(o.cn);
    o.things = o.things.filter(validThing).slice(0, 400);
    return o;
  }
  /* The island of a friend, or null: no network, or a friend whose app has not shared one yet. */
  function islandOf(p) {
    var a = friendOf(p);
    if (!a) return Promise.resolve(null);
    return Relays.lit([{ kinds: [Relays.EVENT_KIND], authors: [p], '#d': [ISLAND_NAME], limit: 1 }])
      .then(function (R) {
        var last = R.L.filter(function (e) {
          return e.pubkey === p && Relays.userName(e) === ISLAND_NAME;
        }).sort(function (x, y) {
          return y.created_at - x.created_at;
        })[0];
        return last ? Relays.decryptText(a.K, last.content).then(validIsland) : null;
      })
      .catch(function () {
        return null;
      });
  }
  /* A present: [number, kind, how many]. Never a card. One a day for each friend; the last ones travel in every word, in case one is lost. */
  function canOffer(p) {
    var L = (me.gi || {})[p] || [];
    return !L.length || day(L[L.length - 1][0]) !== day(Date.now());
  }
  function offer(p, kind, n) {
    if (!friendOf(p) || !canOffer(p)) return false;
    me.gi = me.gi || {};
    me.gi[p] = (me.gi[p] || []).concat([[Date.now(), kind, n]]).slice(-7);
    keep();
    word(friendOf(p));
    return true;
  }
  function validPresent(g) {
    return (
      Array.isArray(g) && g[0] > 0 && g[0] < Date.now() + DAY && /^[a-z]{2,20}$/.test(g[1]) && g[2] > 0 && g[2] <= 5
    );
  }
  /* Presents received and not opened yet; opened() remembers the last one of each friend. */
  function presents() {
    return me.L.flatMap(function (a) {
      var L = ((received.r[a.p] || {}).g || []).filter(function (g) {
        return g[0] > ((me.go || {})[a.p] || 0);
      });
      return L.map(function (g) {
        return {
          p: a.p,
          n: (received.p[a.p] || {}).n || a.n || 'Friend',
          at: g[0],
          kind: g[1],
          count: Math.floor(g[2]),
        };
      });
    });
  }
  function opened(present) {
    me.go = me.go || {};
    me.go[present.p] = Math.max(me.go[present.p] || 0, present.at);
    keep();
  }
  /* Exchanges */
  function publishProfile(force) {
    if (!me.n || startedAt) return Promise.resolve();
    var o = profile(),
      h = Nobl.hash(JSON.stringify(o));
    if (!force && me.h === h && Date.now() - (me.t || 0) < 5 * DAY) return Promise.resolve();
    startedAt = 1;
    return Relays.encryptText(me.K, o)
      .then(function (c) {
        return Relays.publish(Relays.signEvent(me.sk, [['d', 'zenith']], c));
      })
      .then(function (n) {
        startedAt = 0;
        err = n ? '' : 'envoi';
        if (n) {
          me.h = h;
          me.t = Date.now();
          keep();
        }
        here();
      })
      .catch(function () {
        startedAt = 0;
        err = 'envoi';
      });
  }
  /* ── relays: the same aircraft above a friend and above me, the same day ──
     Only if I turned them on. The friend receives fingerprints of my last passes: aircraft and day, mixed with a secret that only the two of us have.
     Their app recognises those it has seen too, and nothing else: neither place, nor time, nor name of an aircraft. */
  var RELAY_DAYS = 4;
  function print(friend, id, t) {
    return Nobl.hash([me.K, friend.K].sort().join('') + '|' + Math.floor(t / DAY) + '|' + id).slice(0, 10);
  }
  function recentPasses() {
    var V = Col.all('v'),
      from = Date.now() - RELAY_DAYS * DAY;
    return Object.keys(V).filter(function (i) {
      return V[i].l > from && V[i].type;
    });
  }
  function relayPrints(friend) {
    var V = Col.all('v');
    return recentPasses().map(function (i) {
      return print(friend, i, V[i].l);
    });
  }
  function matchRelays() {
    if (!me.rel || !me.n) return;
    var V = Col.all('v'),
      recent = recentPasses(),
      found = [];
    me.L.forEach(function (a) {
      var r = received.r[a.p],
        theirs = {};
      if (!r || !r.r || !r.r.length) return;
      r.r.forEach(function (x) {
        theirs[x] = 1;
      });
      recent.forEach(function (i) {
        if (theirs[print(a, i, V[i].l)] && Play.relayed(V[i].type, a.p, r.n, day(V[i].l)))
          found.push(PHR('Relay with {0}: {1}', r.n, typeName(V[i].type)));
      });
    });
    if (found.length)
      ZENITH.toast(
        found.length > 1
          ? PHR('{0} relays with your friends', found.length)
          : found[0] + ', +' + Play.RELAY + ' points',
      );
  }
  /* My latest passes go to each friend at most every three hours, and only if something new flew. */
  function sendRelays() {
    if (!me.rel || !me.n) return;
    me.L.forEach(function (a) {
      var h = Nobl.hash(relayPrints(a).join());
      if (a.rh === h || Date.now() - (a.rt || 0) < 108e5) return;
      a.rh = h;
      a.rt = Date.now();
      word(a);
    });
    keep();
  }
  function relayScene() {
    var first = friends()[0];
    return Scenes.relay(
      crest(beacon(self().d), me.n),
      first ? crest(beacon(first.d), first.n) : crest(null, '+'),
      me.rel,
    );
  }
  function relayTile() {
    var n = (Col.game().rl || []).length;
    return Scenes.tile(
      {
        name: 'relay',
        title: 'Relays',
        line: !me.rel ? 'To turn on' : n ? PHR(n > 1 ? '{0} shared' : '{0} is shared', n) : 'Waiting for the first',
        attributes: 'data-act="relays"',
      },
      relayScene(),
    );
  }
  function relaysPage() {
    var L = (Col.game().rl || []).slice(-30).reverse();
    place(
      'Relays',
      1,
      Scenes.header('relay', relayScene()) +
        '<p class="lead">The same aircraft above a friend and above you, on the same day: you both earn a version of its card.</p><div class="bx grl"><button class="row" role="switch" aria-checked="' +
        !!me.rel +
        '" data-act="rel"><span><b>Play relays</b>Your friend must turn it on too.</span><span class="sw"></span></button></div>' +
        (L.length
          ? '<div class="bx grl">' + L.map(relayRow).join('') + '</div>'
          : '<p class="nt">Your phones compare coded prints of your last passes: neither the place nor the time.</p>'),
    );
  }
  function relayRow(r) {
    var c = myCard('t|' + r.t);
    return c
      ? '<button class="ln" data-mine="t|' +
          escapeHtml(r.t) +
          '">' +
          crest(c) +
          '<span><b>' +
          escapeHtml(typeName(r.t)) +
          '</b><small>' +
          PHR('You and {0}, {1}', escapeHtml(r.n), whenText(r.j)) +
          '</small></span></button>'
      : '';
  }
  /* A word to a friend, encrypted with their key: my link (so they can follow me), my congratulations and, if I play them, my relays. */
  function word(a) {
    if (!me.n) return Promise.resolve();
    var B = (me.b && me.b[a.p]) || {};
    return Relays.encryptText(a.K, {
      v: 1,
      n: me.n,
      i: a.i ? 1 : 0,
      l: Relays.b64(Nobl.un(myKey() + hexK(me.K))),
      b: B,
      r: me.rel ? relayPrints(a) : [],
      p: Forecasts.outgoing(a.p),
      c: (me.ch || {})[a.p],
      g: (me.gi || {})[a.p],
    })
      .then(function (c) {
        return Relays.publish(
          Relays.signEvent(
            me.sk,
            [
              ['d', 'zenith-' + a.p.slice(0, 32)],
              ['p', a.p],
            ],
            c,
          ),
        );
      })
      .catch(function () {});
  }
  /* What a follower writes to me: their link, their congratulations, their relays. */
  function readWord(cheer) {
    if (received.r[cheer.pubkey] && received.r[cheer.pubkey].at >= cheer.created_at) return;
    return Relays.decryptText(me.K, cheer.content)
      .then(function (o) {
        if (!o || o.v !== 1 || !/^[\w-]{64}$/.test(o.l || '')) return;
        var q = readLink('#p/' + o.l + '/x');
        if (q.p !== cheer.pubkey) return;
        var B = {};
        Object.keys(o.b || {})
          .slice(0, 400)
          .forEach(function (k) {
            if (/^[ts]\|[\w:]{2,16}$/.test(k)) B[k] = +o.b[k] || 1;
          });
        received.r[cheer.pubkey] = {
          ch: validChallenge(o.c),
          g: (Array.isArray(o.g) ? o.g : []).filter(validPresent).slice(-7),
          n: cleanName(o.n) || 'Friend',
          K: q.K,
          b: B,
          r: (Array.isArray(o.r) ? o.r : []).slice(0, 4000).filter(function (x) {
            return /^[0-9a-f]{10}$/.test(x);
          }),
          fc: Forecasts.readable(o.p),
          at: cheer.created_at,
        };
        var su = me.L.filter(function (z) {
          return z.p === cheer.pubkey;
        })[0];
        if (su && su.K !== q.K) {
          su.K = q.K;
          keep();
        }
        if (!su && o.i) befriend(cheer.pubkey);
      })
      .catch(function () {});
  }
  /* Someone opened my invitation: friends on both sides, nothing to accept. */
  function befriend(p) {
    var a = { p: p, K: received.r[p].K, n: received.r[p].n, t: Date.now() };
    me.L.push(a);
    keep();
    joined.push(a.n);
    word(a);
  }
  var joined = [];
  function greet() {
    if (!joined.length) return;
    ZENITH.toast(PHR('{0} is now your friend', joined.join(', ')));
    joined = [];
    /* Their cards, now that they are a friend. */
    readAgain();
  }
  function readAgain() {
    if (enc || (!me.n && !me.L.length)) return Promise.resolve();
    enc = 1;
    here();
    var F = [];
    if (me.L.length)
      F.push({
        kinds: [Relays.EVENT_KIND],
        authors: me.L.map(function (a) {
          return a.p;
        }),
        '#d': ['zenith'],
      });
    if (me.n) F.push({ kinds: [Relays.EVENT_KIND], '#p': [myKey()], limit: 200 });
    return Relays.lit(F)
      .then(function (R) {
        err = R.n ? '' : 'lecture';
        return Promise.all(
          R.L.map(function (cheer) {
            var a = me.L.filter(function (q) {
                return q.p === cheer.pubkey;
              })[0],
              d = Relays.userName(cheer);
            if (d === 'zenith' && a) {
              if (received.p[a.p] && received.p[a.p].at >= cheer.created_at) return;
              return Relays.decryptText(a.K, cheer.content)
                .then(function (o) {
                  if (o && o.v === 1) {
                    o.n = cleanName(o.n) || a.n;
                    o.at = cheer.created_at;
                    received.p[a.p] = o;
                  }
                })
                .catch(function () {});
            }
            if (me.n && d === 'zenith-' + myKey().slice(0, 32) && (me.non || []).indexOf(cheer.pubkey) < 0)
              return readWord(cheer);
          }),
        );
      })
      .then(function () {
        enc = 0;
        received.lu = Date.now();
        saveRequests();
        matchRelays();
        moveForecasts();
        badge();
        here();
        greet();
      })
      .catch(function () {
        enc = 0;
        err = 'lecture';
        here();
      });
  }
  /* Forecasts: their side has come, or their days are over. */
  function friendOf(p) {
    return me.L.filter(function (a) {
      return a.p === p;
    })[0];
  }
  function moveForecasts() {
    if (!me.n) return;
    Forecasts.advance().forEach(function (p) {
      if (friendOf(p)) word(friendOf(p));
    });
    keep();
  }
  Forecasts.start({
    me: function () {
      return me;
    },
    received: function () {
      return received.r;
    },
    friends: friends,
    nameOf: function (p) {
      return (received.p[p] || received.r[p] || friendOf(p) || {}).n || 'Friend';
    },
    keep: keep,
    word: function (p) {
      if (friendOf(p)) word(friendOf(p));
    },
    picture: function (type) {
      var c = myCard('t|' + type);
      return c ? Hangar.pimg(c) : '';
    },
    crest: function (k, friend) {
      return friend ? crest(beacon(friend.d), friend.n) : crest(myCard(k));
    },
    place: function (title, body) {
      place(title, 1, body);
    },
    goTo: goTo,
    show: show,
    home: function (page) {
      pageStack = [page];
      show();
      byId('po').scrollTop = 0;
    },
  });
  var tm;
  function turning() {
    clearTimeout(tm);
    if (!me.n && !me.L.length) return;
    publishProfile();
    sendRelays();
    moveForecasts();
    readAgain();
  }
  /* What is new */
  function feed() {
    var R = [];
    friends().forEach(function (a) {
      list(a.d).forEach(function (c) {
        R.push({ a: a, c: c });
      });
    });
    return R.sort(function (x, y) {
      return mergeRecent(x.c, y.c);
    });
  }
  function requests() {
    return Object.keys(received.r)
      .filter(function (p) {
        return !me.L.some(function (a) {
          return a.p === p;
        });
      })
      .map(function (p) {
        return Object.assign({ p: p }, received.r[p]);
      });
  }
  function cheersFrom(k) {
    return Object.keys(received.r)
      .filter(function (p) {
        return received.r[p].b[k];
      })
      .map(function (p) {
        return received.r[p].n;
      });
  }
  /* Cheers not seen yet. Those on the screen stay until the page is closed; later they are read on the card itself. */
  function cheersAt() {
    var R = [],
      seen = received.bv || {};
    Object.keys(received.r).forEach(function (p) {
      Object.keys(received.r[p].b).forEach(function (k) {
        var t = received.r[p].b[k],
          id = p.slice(0, 12) + k + t;
        if ((seen[id] || t <= (received.vub || 0)) && !cheersShown[id]) return;
        if (myCard(k)) R.push({ n: received.r[p].n, k: k, t: t, id: id });
      });
    });
    return R.sort(function (a, b) {
      return b.t - a.t;
    });
  }
  function cheersSeen(cheers) {
    received.bv = received.bv || {};
    cheers.forEach(function (b) {
      cheersShown[b.id] = received.bv[b.id] = 1;
    });
  }
  function brandNews() {
    var v = received.vuj || 0;
    return (
      feed().filter(function (x) {
        return x.c.j > v;
      }).length +
      requests().length +
      Forecasts.count() +
      cheersAt().length
    );
  }
  function badge() {
    var b = byId('friends'),
      n = byId('po').hidden ? brandNews() : 0;
    if (n) b.dataset.n = n > 99 ? '99' : n;
    else delete b.dataset.n;
  }
  /* Screens */
  var CHV = '<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    RET = '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>',
    CHEER_ICON =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H3v-9zM7 11l4.500-8c1.800 0 2.700 1.200 2.400 2.900L13 10h6c1.300 0 2.200 1.200 1.900 2.500l-1.500 6A2 2 0 0 1 17.500 20H7"/></svg>';
  var ICONS = {
    plus: 'M9 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 20.500c0-4 3-6.500 7-6.500 1.700 0 3.200.4 4.400 1.200M18.500 14v7M15 17.500h7',
    mont: 'M12 15V4M8 7.500L12 3.500l4 4M5 12v8h14v-8',
    reg: 'M5 12h.01M12 12h.01M19 12h.01',
    isle: 'M3 18.500c3 1.500 6 1.500 9 0s6-1.500 9 0M5.500 15.500c1.500-4 11.500-4 13 0M12 12.500c0-4 .5-6 1.500-8M13.500 4.500c2.500-1 4.500 0 5 2M13.500 4.500c-2.500-1.500-5-.5-5.500 1.500',
  };
  function iconButton(k, a, l) {
    return (
      '<button class="ic aic' +
      (k === 'reg' ? ' pts' : '') +
      '" data-act="' +
      a +
      '" aria-label="' +
      l +
      '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      ICONS[k] +
      '"/></svg></button>'
    );
  }
  function faceOf(t, r, d) {
    return (
      '<div class="hd">' +
      (r ? '<button class="ic" id="pb" aria-label="Back">' + RET + '</button>' : '') +
      '<h2 aria-label="' +
      escapeHtml(t) +
      '"><span class="big" id="ph1"></span></h2>' +
      (d || '') +
      '</div>'
    );
  }
  function place(t, r, h, d) {
    var p = byId('po');
    p.innerHTML = faceOf(t, r, d) + '<div class="rg sp0">' + h + '</div>';
    var F0 = ZENITH.FIT[ZENITH.cfg.theme];
    ZENITH.big1(
      byId('ph1'),
      t,
      Object.assign(
        { cut: (r ? 56 : 0) + (d ? d.split('<button').length * 52 - 44 : 0) },
        F0,
        r ? { px: 26, top: 28 } : {},
      ),
    );
    if (byId('pb')) byId('pb').onclick = back;
    photos();
  }
  function crest(c, n) {
    return (
      '<span class="crest z' +
      (c ? c.z : 1) +
      '"' +
      (c && c.k === 't' && !Hangar.pimg(c) ? ' data-ph="' + escapeHtml(c.id) + '"' : '') +
      '>' +
      (c
        ? Hangar.pimg(c)
          ? '<img alt="" loading="lazy" decoding="async" src="' + Hangar.pimg(c) + '">'
          : Hangar.silhouetteOf(c)
        : '<b>' + escapeHtml((n || '?').charAt(0).toUpperCase()) + '</b>') +
      '</span>'
    );
  }
  function beacon(d) {
    var cards = list(d),
      v = (d && d.vt) || [],
      w =
        d &&
        cards.filter(function (c) {
          return key(c) === d.av;
        })[0],
      c =
        w ||
        cards.filter(function (c) {
          return key(c) === v[0];
        })[0] ||
        cards.sort(rare).filter(function (c) {
          return Hangar.pimg(c);
        })[0] ||
        cards[0];
    return c || null;
  }
  function mini(c, below, cls) {
    return Hangar.cardPicture(c, below, cls);
  }
  function pillChoice(a, t, m) {
    return '<button class="pil' + (m ? ' main' : '') + '" data-act="' + a + '">' + t + '</button>';
  }
  function chipRow(a, i, max) {
    var cards = list(a.d);
    return (
      '<button class="ln qpl" data-friend="' +
      a.p +
      '">' +
      (i == null ? '' : '<em class="v qrk' + (i < 3 ? ' r' + (i + 1) : '') + '">' + (i + 1) + '</em>') +
      crest(beacon(a.d), a.n) +
      '<span><b>' +
      escapeHtml(a.n) +
      (a.isMe ? ' <i class="toi">you</i>' : '') +
      '</b><small>' +
      (a.d
        ? PHR(cards.length > 1 ? '{0} cards' : '{0} card', formatNumber(cards.length))
        : 'Waiting for their profile') +
      '</small></span>' +
      CHV +
      '</button>'
    );
  }
  /* My showcase, on the home page: the first three cards, fanned out. */
  function friendWindow() {
    var L = list(profile()),
      V = Hangar.showcasePage().map(function (k) {
        return (
          k &&
          L.filter(function (c) {
            return key(c) === k;
          })[0]
        );
      }),
      T = V.filter(Boolean).slice(0, 3);
    while (T.length < 3) T.push(null);
    return (
      '<div class="vac" role="button" tabindex="0" data-act="chg" aria-label="My showcase"><span class="vev">' +
      T.map(function (c) {
        return '<span class="vpl">' + (c ? mini(c) : Hangar.empty) + '</span>';
      }).join('') +
      '</span><span class="vtx"><b>My showcase</b>' +
      CHV +
      '</span></div>'
    );
  }
  function welcome() {
    var view = {};

    var p = byId('po');
    if (!me.n && !me.L.length) return firstSteps();
    var others = friends();

    var mine = me.n ? [self()] : [];

    var ranking = mine
      .concat(others)
      .map(function (a) {
        return { a: a, s: list(a.d).length };
      })
      .sort(function (x, y) {
        return y.s - x.s;
      });

    view.pending = requests();
    view.cheered = cheersAt();

    var news = feed().slice(0, 40);

    var U = {};
    mine.concat(others).forEach(function (a) {
      list(a.d).forEach(function (c) {
        U[key(c)] = 1;
      });
    });
    var unread = Object.keys(U).length;
    var html =
      (me.n
        ? ''
        : '<button class="notice" data-act="debut"><span><b>Create your nickname</b><small>So your friends can see your cards too.</small></span>' +
          CHV +
          '</button>') +
      pendingHtml(view) +
      (me.n ? Forecasts.invited() : '') +
      friendWindow() +
      (others.length
        ? '<h3>Ranking</h3><div class="bx grl">' +
          ranking
            .map(function (t, i) {
              return chipRow(t.a, i);
            })
            .join('') +
          '</div><p class="nt">' +
          PHR('Together, you have {0} cards.', formatNumber(unread)) +
          '</p>'
        : (me.n ? '<div class="bx grl">' + chipRow(mine[0]) + '</div>' : '') +
          Scenes.tile(
            {
              name: 'relay',
              wide: 1,
              title: 'Add your first friend',
              line: 'With your link or your code',
              attributes: 'data-act="lien"',
            },
            Scenes.relay(crest(beacon(mine[0] && mine[0].d), me.n), crest(null, '+'), 1),
          )) +
      (me.n && others.length
        ? '<h3>Together</h3><div class="tiles">' + Forecasts.tile() + relayTile() + '</div>'
        : '') +
      (view.cheered.length ? '<h3>Cheers received</h3><div class="bx grl">' + cheersHtml(view) + '</div>' : '') +
      (news.length
        ? '<h3>The feed</h3>' + perDay(news)
        : others.length
          ? '<p class="nt">Nothing yet. Your friends’ finds will show up here.</p>'
          : '') +
      (enc
        ? '<p class="nt" role="status">Updating…</p>'
        : err
          ? '<p class="nt" role="status">Relays unreachable for now. Will try again next time you open the app.</p>'
          : '');
    place('Friends', 0, html, me.n ? iconButton('plus', 'lien', 'Add a friend') : '');
    received.vuj = news.length ? Math.max(received.vuj || 0, news[0].c.j) : received.vuj;
    cheersSeen(view.cheered);
    saveRequests();
    badge();
  }

  function pendingHtml(view) {
    return view.pending
      .map(function (q) {
        return (
          '<div class="bx dmd"><b>' +
          PHR('{0} wants to be your friend', escapeHtml(q.n)) +
          '</b><div class="wr"><button class="on" data-yes="' +
          q.p +
          '">' +
          'Accept' +
          '</button><button data-non="' +
          q.p +
          '">' +
          'Ignore' +
          '</button></div></div>'
        );
      })
      .join('');
  }

  function cheersHtml(view) {
    return view.cheered
      .map(function (b) {
        var c = myCard(b.k);
        return c
          ? '<button class="ln" data-mine="' +
              escapeHtml(b.k) +
              '">' +
              crest(c) +
              '<span><b>' +
              PHR('{0} says well done', escapeHtml(b.n)) +
              '</b><small>' +
              escapeHtml(Hangar.shortTitle(c)) +
              '</small></span></button>'
          : '';
      })
      .join('');
  }
  function myCard(k) {
    return me.n
      ? list(profile()).filter(function (c) {
          return key(c) === k;
        })[0]
      : null;
  }
  function perDay(F) {
    return (
      '<div class="qfil">' +
      F.map(function (x) {
        return (
          '<div class="qfi" data-cp="' +
          x.a.p +
          '" data-ck="' +
          escapeHtml(key(x.c)) +
          '">' +
          mini(x.c) +
          '<span class="ft1"><span><b>' +
          escapeHtml(x.a.n) +
          '</b><small>' +
          whenText(x.c.j) +
          '</small></span>' +
          button(x.a.p, key(x.c)) +
          '</span></div>'
        );
      }).join('') +
      '</div>'
    );
  }
  function button(p, k) {
    var d = me.b && me.b[p] && me.b[p][k];
    return me.n
      ? '<button class="qbra' +
          (d ? ' on' : '') +
          '" data-br="' +
          p +
          '" data-bk="' +
          escapeHtml(k) +
          '" aria-pressed="' +
          !!d +
          '" aria-label="Well done">' +
          CHEER_ICON +
          '</button>'
      : '';
  }
  function firstSteps() {
    place(
      'Friends',
      me.L.length ? 1 : 0,
      friendWindow() +
        '<p class="txt0"><b>Show what you catch, see what your friends find.</b></p><div class="lig"><input class="cle" id="pn" maxlength="20" autocomplete="off" placeholder="Your nickname" aria-label="Your nickname"><button class="pil main" id="pc">' +
        (me.n ? 'Save' : 'Create') +
        '</button></div><p class="txt0">Your friends see your nickname, your cards, the day you got them and your showcase. Never your position, nor the time or distance of a pass. No account: the profile is encrypted and goes through free public relays.</p>',
    );
    byId('pc').onclick = function () {
      var n = cleanName(byId('pn').value);
      if (n.length < 2) {
        ZENITH.toast('At least two letters');
        return;
      }
      if (!me.sk) {
        me.sk = Nobl.hex(Relays.randomBytes(32));
        me.K = Relays.b64(Relays.randomBytes(16));
      }
      me.n = n;
      me.h = '';
      keep();
      /* Friends added before having a name learn it now. */
      me.L.forEach(word);
      pageStack = [];
      welcome();
      publishProfile(true).then(function () {
        me.L.forEach(word);
      });
    };
  }
  function qrCode(t) {
    var q = qrcode(0, 'M');
    q.addData(t);
    q.make();
    var n = q.getModuleCount(),
      d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    return (
      '<svg class="qqr" viewBox="-3 -3 ' +
      (n + 6) +
      ' ' +
      (n + 6) +
      '" role="img" aria-label="QR code"><rect x="-3" y="-3" width="' +
      (n + 6) +
      '" height="' +
      (n + 6) +
      '" fill="#fff"/><path d="' +
      d +
      '" fill="#0b1a3a"/></svg>'
    );
  }
  function profileLink(t) {
    place(
      'Add a friend',
      1,
      (me.n
        ? '<div class="qrb">' +
          qrCode(myLink()) +
          '<b>' +
          escapeHtml(me.n) +
          '</b><div class="wr"><button class="pil main" id="pe">Send my link</button><button class="pil" id="pk">Copy</button></div></div>'
        : '') +
        '<h3>Their link</h3><div class="lig"><input class="cle" id="pl0" autocomplete="off" autocapitalize="none" placeholder="Paste a friend’s link" aria-label="Their link" value="' +
        escapeHtml(t || '') +
        '"><button class="pil main" id="pa">Add</button></div>' +
        (me.n
          ? '<p class="txt0">Your friend opens your link, or points their phone camera at your code: you are then friends on both phones.</p>'
          : ''),
    );
    byId('pa').onclick = function () {
      append(readLink(byId('pl0').value));
    };
    if (!me.n) return;
    byId('pe').onclick = function () {
      sharing(PHR('Add me as a friend on Zénith: {0}', myLink()));
    };
    byId('pk').onclick = function () {
      if (N.copyText) N.copyText(myLink());
      ZENITH.toast('Link copied');
    };
  }
  function sharing(t) {
    if (N.shareText) N.shareText(t);
    else if (navigator.share) navigator.share({ text: t }).catch(function () {});
  }
  function append(message) {
    if (!message) {
      ZENITH.toast('This link is not a Zénith profile');
      return;
    }
    if (me.sk && message.p === myKey()) {
      ZENITH.toast('This is your own link');
      return;
    }
    var a = me.L.filter(function (x) {
      return x.p === message.p;
    })[0];
    if (!a) {
      a = { p: message.p, K: message.K, n: message.n || 'Friend', t: Date.now() };
      me.L.push(a);
    } else a.K = message.K;
    if (message.invited) a.i = 1;
    me.non = (me.non || []).filter(function (p) {
      return p !== message.p;
    });
    keep();
    pageStack = [{ k: 'friend', p: a.p }];
    show();
    readAgain();
    word(a);
  }
  var VIEW = 'vit';
  /* The way to the island of a friend, from their page. */
  function islandTile(friend) {
    return Scenes.tile(
      {
        name: 'isle',
        wide: 1,
        title: PHR('The island of {0}', escapeHtml(friend.n)),
        line: 'Visit it. You look at everything and change nothing',
        attributes: 'data-act="isle"',
      },
      Scenes.island(crest(beacon(friend.d), friend.n)),
    );
  }
  function friendPage(s) {
    var view = {};

    view.friend = s.p
      ? friends().filter(function (x) {
          return x.p === s.p;
        })[0]
      : self();
    if (!view.friend) {
      pageStack = [];
      return welcome();
    }
    view.cards = list(view.friend.d);
    view.level = Game.level((view.friend.d && +view.friend.d.pt) || 0);
    view.isMine = view.friend.isMe;
    if (!view.friend.d)
      return place(
        view.friend.n,
        1,
        '<p class="txt0">' +
          (enc
            ? 'Looking for their profile…'
            : 'Their profile has not arrived yet. It will come as soon as their phone has sent it.') +
          '</p><div class="wr"><button data-removed="' +
          view.friend.p +
          '">Remove this friend</button></div>',
      );
    view.showcase = (view.friend.d.vt || [])
      .map(function (k) {
        return view.cards.filter(function (c) {
          return key(c) === k;
        })[0];
      })
      .filter(Boolean);

    var openView = view.isMine ? 'vit' : VIEW;

    view.html = profileHeaderHtml(view);
    if (!view.isMine) view.html += islandTile(view.friend);
    if (!view.isMine)
      view.html +=
        '<div class="opt pog">' +
        [
          ['vit', 'Showcase'],
          ['cmp', 'Compare'],
          ['tout', 'Their cards'],
        ]
          .map(function (v) {
            return (
              '<button data-view="' + v[0] + '" class="' + (openView === v[0] ? 'on' : '') + '">' + v[1] + '</button>'
            );
          })
          .join('') +
        '</div>';
    if (openView === 'vit') windowTabHtml(view);
    else if (openView === 'tout')
      view.html +=
        '<div class="gr g3">' +
        view.cards
          .sort(rare)
          .slice(0, 120)
          .map(function (c) {
            return cardCompare(view.friend, c);
          })
          .join('') +
        '</div>';
    else view.html += compare(view.friend, view.cards);
    if (!view.isMine)
      view.html +=
        '<div class="wr fin1"><button data-removed="' + view.friend.p + '">Remove this friend</button></div>';
    place(
      view.friend.n,
      1,
      view.html,
      view.isMine
        ? iconButton('mont', 'mvit', 'Show off my showcase') + iconButton('reg', 'reg', 'Profile settings')
        : '',
    );
  }

  function profileHeaderHtml(view) {
    return (
      '<div class="pfl">' +
      (view.isMine ? '<button class="pfb" data-act="avc" aria-label="Choose my profile picture">' : '') +
      crest(beacon(view.friend.d), view.friend.n) +
      (view.isMine
        ? '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg></i></button>'
        : '') +
      '<span class="nt1"><b>' +
      PHR('{0}, level {1}', escapeHtml(view.level.rank), view.level.n) +
      '</b><small>' +
      PHR('{0} cards, {1} points', formatNumber(view.cards.length), formatNumber(+view.friend.d.pt || 0)) +
      '</small></span></div>'
    );
  }

  function windowTabHtml(view) {
    return (view.html +=
      '<div class="vgr">' +
      view.showcase
        .map(function (c) {
          return '<div class="vpl">' + cardCompare(view.friend, c) + '</div>';
        })
        .join('') +
      '</div>' +
      (view.isMine
        ? ''
        : '<h3>Latest finds</h3><div class="gr g3">' +
          view.cards
            .slice()
            .sort(mergeRecent)
            .slice(0, 6)
            .map(function (c) {
              return cardCompare(view.friend, c, whenText(c.j));
            })
            .join('') +
          '</div>'));
  }
  function pickPicture() {
    function line(a, t, s) {
      return (
        '<button class="ln" data-act="' +
        a +
        '"><span><b>' +
        t +
        '</b>' +
        (s ? '<small>' + s + '</small>' : '') +
        '</span>' +
        CHV +
        '</button>'
      );
    }
    place(
      'Profile',
      1,
      '<div class="bx grl">' +
        line('avc', 'Profile picture', 'One of your cards') +
        line('chg', 'My showcase cards', PHR('{0} cards', Hangar.showcasePage().filter(Boolean).length)) +
        line('nom', 'Nickname', escapeHtml(me.n)) +
        line('nlien', 'Change link', 'The old one will stop working') +
        line('fin', 'Delete my profile') +
        '</div>',
    );
  }
  /* Profile picture: an unlocked aircraft, in 3D. */
  function avatarP() {
    var L = list(profile()).sort(rare),
      k = key(beacon(profile()) || {});
    place(
      'Profile picture',
      1,
      L.length
        ? '<div class="avg">' +
            L.map(function (c) {
              return (
                '<button data-av="' +
                escapeHtml(key(c)) +
                '" aria-pressed="' +
                (key(c) === k) +
                '">' +
                crest(c) +
                '<small>' +
                escapeHtml(Hangar.shortTitle(c)) +
                '</small></button>'
              );
            }).join('') +
            '</div>'
        : '<p class="nt">Your cards will show up here from the very first one.</p>',
    );
  }
  function cardCompare(a, c, s) {
    return '<div class="qfi" data-cp="' + a.p + '" data-ck="' + escapeHtml(key(c)) + '">' + mini(c, s) + '</div>';
  }
  /* The duel: by rarity, then what one has and the other does not, then who got it first. */
  function compare(friend, theirs) {
    var mine = list(profile()),
      A = {},
      owned = {};
    mine.forEach(function (c) {
      A[key(c)] = c;
    });
    theirs.forEach(function (c) {
      owned[key(c)] = c;
    });
    var lui = theirs
        .filter(function (c) {
          return !A[key(c)];
        })
        .sort(rare),
      alone = mine
        .filter(function (c) {
          return !owned[key(c)];
        })
        .sort(rare),
      com = mine.filter(function (c) {
        return owned[key(c)];
      }),
      myPoints = 0,
      theirPoints = 0;
    com.forEach(function (c) {
      var d = owned[key(c)];
      if (c.j < d.j) myPoints++;
      else if (d.j < c.j) theirPoints++;
    });

    var html =
      '<div class="qduo"><span>' +
      crest(beacon(profile()), me.n || 'Me') +
      '<b>' +
      (me.n ? escapeHtml(me.n) : 'Me') +
      '</b></span><span>' +
      crest(beacon(friend.d), friend.n) +
      '<b>' +
      escapeHtml(friend.n) +
      '</b></span></div>' +
      compareBar('Cards', mine.length, theirs.length) +
      compareBar('Points', Game.points(), +friend.d.pt || 0);
    for (var z = 6; z > 1; z--) {
      var f = function (c) {
          return c.z === z;
        },
        x = mine.filter(f).length,
        y = theirs.filter(f).length;
      if (x + y) html += compareBar(Game.NIV[z].n, x, y, z);
    }
    html += compareBar('Got first', myPoints, theirPoints);

    return (
      html +
      compareBlock(PHR('{0} has it, you don’t', escapeHtml(friend.n)), lui, friend) +
      compareBlock('Only you have it', alone, { p: '' })
    );
  }

  function compareBar(t, left, right, z) {
    var m = Math.max(1, left + right);
    return (
      '<div class="du1 z' +
      (z || 0) +
      '"><b class="' +
      (left > right ? 'gg' : '') +
      '">' +
      formatNumber(left) +
      '</b><span><small>' +
      t +
      '</small><i><u style="flex:' +
      (left || 0.02) +
      '"></u><u style="flex:' +
      (right || 0.02) +
      '"></u></i></span><b class="' +
      (right > left ? 'gg' : '') +
      '">' +
      formatNumber(right) +
      '</b></div>'
    );
  }

  function compareBlock(t, Q, q) {
    return (
      '<h3>' +
      t +
      '<small class="nbr">' +
      formatNumber(Q.length) +
      '</small></h3>' +
      (Q.length
        ? '<div class="gr g3">' +
          Q.slice(0, 12)
            .map(function (c) {
              return cardCompare(q, c);
            })
            .join('') +
          '</div>'
        : '<p class="nt">None.</p>')
    );
  }
  /* A friend's card, full size. */
  function cardPage(page) {
    var friend = page.p
        ? friends().filter(function (x) {
            return x.p === page.p;
          })[0]
        : self(),
      card =
        friend &&
        list(friend.d).filter(function (c) {
          return key(c) === page.c;
        })[0];
    if (!card) {
      pageStack.pop();
      return show();
    }
    var mine = me.n || 1 ? Col.get(card.k, card.id) : null,
      metOn = mine ? day(mine.f) : 0,
      cheers = friend.isMe ? cheersFrom(page.c) : [];
    place(
      Hangar.shortTitle(card),
      1,
      '<div class="gde">' +
        mini(card) +
        '</div><div class="bx grl"><div class="ln"><span><b>' +
        (friend.isMe ? 'Got it' : PHR('{0} got it', escapeHtml(friend.n))) +
        '</b><small>' +
        whenText(card.j) +
        '</small></span></div><div class="ln"><span><b>Seen</b><small>' +
        PHR(card.n > 1 ? '{0} times' : 'once', formatNumber(card.n)) +
        '</small></span></div>' +
        (friend.isMe
          ? ''
          : '<div class="ln"><span><b>You</b><small>' +
            (mine
              ? metOn < card.j
                ? PHR('You got it first, {0}', whenText(metOn))
                : metOn === card.j
                  ? 'You got it the same day'
                  : PHR('You got it later, {0}', whenText(metOn))
              : 'Not in your collection yet') +
            '</small></span></div>') +
        (cheers.length
          ? '<div class="ln"><span><b>Cheers</b><small>' + escapeHtml(cheers.join(', ')) + '</small></span></div>'
          : '') +
        '</div>' +
        (friend.isMe
          ? ''
          : me.n
            ? '<button class="pil main brg' +
              (me.b && me.b[friend.p] && me.b[friend.p][page.c] ? ' on' : '') +
              '" data-br="' +
              friend.p +
              '" data-bk="' +
              escapeHtml(page.c) +
              '">' +
              CHEER_ICON +
              '<span>' +
              (me.b && me.b[friend.p] && me.b[friend.p][page.c] ? 'Cheer sent' : 'Well done') +
              '</span></button>'
            : ''),
      friend.isMe
        ? '<button class="ic aic" data-present="' +
            escapeHtml(page.c) +
            '" aria-label="Show off this card"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
            ICONS.mont +
            '"/></svg></button>'
        : '',
    );
  }
  /* Picture to send */
  function showCard(card, cards) {
    var frame = Poster.show({
      level: card ? card.z : cards[0] ? cards[0].z : 3,
      look: card ? '' : 'afv',
      content: card
        ? '<div class="afk">' + mini(card) + '</div>'
        : '<div class="af9 vgr">' +
          cards
            .map(function (c) {
              return '<div class="vpl">' + mini(c) + '</div>';
            })
            .join('') +
          '</div>',
      title: me.n
        ? escapeHtml(card ? PHR('Caught by {0}', me.n) : PHR('{0}’s showcase', me.n))
        : card
          ? 'Caught above me'
          : 'My showcase',
      line: card
        ? escapeHtml(describe(card.j) + ' ' + new Date(card.j * DAY).getUTCFullYear())
        : PHR(
            '{0} cards, {1} points',
            formatNumber(Object.keys(Col.all('t')).length + Object.keys(Col.all('s')).length),
            formatNumber(Game.points()),
          ),
      text: PHR('Look what I caught in the sky: {0}', me.n ? myLink(card ? key(card) : '') : SITE),
    });
    photos(frame);
    if (me.n) publishProfile();
  }
  function reveal(k, id) {
    var c = list(profile()).filter(function (c) {
      return c.k === k && c.id === id;
    })[0];
    if (c) showCard(c);
  }
  function revealWindow() {
    var o = profile(),
      L = list(o);
    showCard(
      null,
      o.vt
        .map(function (k) {
          return L.filter(function (c) {
            return key(c) === k;
          })[0];
        })
        .filter(Boolean),
    );
  }
  /* No 3D model: the photo of the model, as in the Hangar. */
  var photoSearched = {},
    PHF = Promise.resolve();
  function photos(o) {
    (o || byId('po')).querySelectorAll('.kc[data-ph],.crest[data-ph]').forEach(function (b) {
      var t = b.dataset.ph;
      b.removeAttribute('data-ph');
      function met(u) {
        var w = b.querySelector('.sil');
        if (w && u)
          w.outerHTML = b.classList.contains('crest')
            ? '<img class="phe" alt="" referrerpolicy="no-referrer" src="' + escapeHtml(u) + '">'
            : '<span class="ph1"><img alt="" referrerpolicy="no-referrer" src="' + escapeHtml(u) + '"></span>';
      }
      var m = Col.get('t', t);
      if (m && m.im) return met(m.im);
      (photoSearched[t] =
        photoSearched[t] ||
        (PHF = PHF.then(function () {
          return ZENITH.wikiq(t)
            .then(function (p) {
              return p.src;
            })
            .catch(function () {
              return '';
            });
        }))).then(met);
    });
  }
  /* ── navigation ── */
  function show() {
    var s = pageStack[pageStack.length - 1],
      p = byId('po');
    p.hidden = false;
    Guides.visit('friends/' + (s ? s.k : 'home'));
    if (!s) welcome();
    else if (s.k === 'friend') friendPage(s);
    else if (s.k === 'carte') cardPage(s);
    else if (s.k === 'lien') profileLink();
    else if (s.k === 'avc') avatarP();
    else if (s.k === 'reg') pickPicture();
    else if (s.k === 'debut') firstSteps();
    else if (s.k === 'fcast') Forecasts.page(s);
    else if (s.k === 'fhome') Forecasts.home();
    else if (s.k === 'relays') relaysPage();
    ZENITH.paint();
  }
  function here() {
    var a = document.activeElement;
    if (byId('po').hidden || (a && a.tagName === 'INPUT')) return;
    var y = byId('po').scrollTop,
      k = (pageStack[pageStack.length - 1] || {}).k;
    if (k && k !== 'friend') return;
    show();
    byId('po').scrollTop = y;
  }
  function goTo(s) {
    s.y = byId('po').scrollTop;
    pageStack.push(s);
    show();
    byId('po').scrollTop = 0;
  }
  function back() {
    if (byId('po').hidden) return false;
    var s = pageStack.pop();
    if (!s) {
      close();
      return true;
    }
    show();
    byId('po').scrollTop = s.y || 0;
    return true;
  }
  function open() {
    pageStack = [];
    cheersShown = {};
    show();
    byId('po').scrollTop = 0;
    if (Date.now() - (received.lu || 0) > 6e4) turning();
  }
  function close() {
    Poster.close();
    byId('po').hidden = true;
    byId('po').innerHTML = '';
    Guides.visit('sky/map');
    ZENITH.paint();
    badge();
    setTimeout(ZENITH.present, 250);
  }
  function linkTo(t) {
    append(readLink(t));
  }
  byId('po').addEventListener('click', function (v) {
    var view = {};

    view.button = v.target.closest('button,.qfi,.vac');
    if (!view.button) return;
    view.data = view.button.dataset;
    if (Forecasts.click(view.data, pageStack[pageStack.length - 1])) return;
    if (view.data.br) {
      return toggleCheer(view);
    }
    if (view.data.act === 'rel') {
      me.rel = !me.rel;
      me.L.forEach(function (a) {
        a.rh = '';
        a.rt = Date.now();
        word(a);
      });
      keep();
      matchRelays();
      show();
    } else if (view.data.act === 'relays') goTo({ k: 'relays' });
    else if (view.data.act === 'lien') goTo({ k: 'lien' });
    else if (view.data.act === 'reg') goTo({ k: 'reg' });
    else if (view.data.act === 'debut' || view.data.act === 'nom') {
      goTo({ k: 'debut' });
      if (me.n) byId('pn').value = me.n;
    } else if (view.data.act === 'avc') goTo({ k: 'avc' });
    else if (view.data.av) {
      me.av = view.data.av;
      me.h = '';
      keep();
      if (N.vibe) N.vibe('0,14');
      back();
      publishProfile(true);
    } else if (view.data.act === 'isle') Isle.visit(pageStack[pageStack.length - 1].p);
    else if (view.data.act === 'mvit') revealWindow();
    else if (view.data.act === 'chg') {
      close();
      Hangar.open({ vit: 1 });
    } else if (view.data.act === 'nlien') {
      return renewLink(view);
    } else if (view.data.act === 'fin') {
      return deleteProfile(view);
    } else if (view.data.yes) {
      var q = received.r[view.data.yes];
      append({ p: view.data.yes, K: q.K, n: q.n });
    } else if (view.data.non) {
      me.non = (me.non || []).concat(view.data.non);
      delete received.r[view.data.non];
      keep();
      saveRequests();
      show();
    } else if (view.data.removed) {
      return unfollow(view);
    } else if (view.data.view) {
      VIEW = view.data.view;
      show();
    } else if (view.data.present) {
      var k = view.data.present.split('|');
      reveal(k[0], k[1]);
    } else if (view.data.mine) goTo({ k: 'carte', p: '', c: view.data.mine });
    else if (view.data.friend !== undefined) goTo({ k: 'friend', p: view.data.friend });
    else {
      var f = view.button.closest('.qfi');
      if (f) goTo({ k: 'carte', p: f.dataset.cp, c: f.dataset.ck });
    }
  });

  function toggleCheer(view) {
    var friend = me.L.filter(function (x) {
      return x.p === view.data.br;
    })[0];
    if (!friend) return;
    me.b = me.b || {};
    var B = (me.b[friend.p] = me.b[friend.p] || {});
    if (B[view.data.bk]) delete B[view.data.bk];
    else B[view.data.bk] = Date.now();
    keep();
    view.button.classList.toggle('on', !!B[view.data.bk]);
    view.button.setAttribute('aria-pressed', !!B[view.data.bk]);
    if (view.button.classList.contains('brg'))
      view.button.querySelector('span').textContent = B[view.data.bk] ? 'Cheer sent' : 'Well done';
    if (B[view.data.bk] && N.vibe) N.vibe('0,14,40,20');
    clearTimeout(friend.x);
    friend.x = setTimeout(function () {
      delete friend.x;
      word(friend);
    }, 1500);
    return;
  }

  function renewLink(view) {
    if (!onClick(view.button, 'Tap again: the old link will stop working')) return;
    var K0 = me.K;
    me.K = Relays.b64(Relays.randomBytes(16));
    me.h = '';
    keep();
    publishProfile(true);
    me.L.forEach(word);
    ZENITH.toast('New link ready. The friends you follow receive it on their own.');
  }

  function deleteProfile(view) {
    if (!onClick(view.button, 'Tap again to delete')) return;
    Relays.publish(Relays.signEvent(me.sk, [['d', 'zenith']], '')).catch(function () {});
    me.L.forEach(function (a) {
      Relays.publish(
        Relays.signEvent(
          me.sk,
          [
            ['d', 'zenith-' + a.p.slice(0, 32)],
            ['p', a.p],
          ],
          '',
        ),
      ).catch(function () {});
    });
    me = { L: me.L };
    keep();
    pageStack = [];
    show();
    ZENITH.toast('Profile deleted');
  }

  function unfollow(view) {
    if (!onClick(view.button, 'Tap again to remove')) return;
    me.L = me.L.filter(function (a) {
      return a.p !== view.data.removed;
    });
    delete received.p[view.data.removed];
    delete received.r[view.data.removed];
    /* Their invitation must not bring them back. */
    me.non = (me.non || []).concat(view.data.removed);
    keep();
    saveRequests();
    pageStack = [];
    show();
  }
  function onClick(b, t) {
    if (b.dataset.armed) return true;
    b.dataset.armed = 1;
    var x = b.innerHTML,
      q = b.querySelector('b') || b;
    q.textContent = t;
    setTimeout(function () {
      if (b.isConnected) {
        delete b.dataset.armed;
        b.innerHTML = x;
      }
    }, 4000);
    return false;
  }
  loading();
  badge();
  setTimeout(turning, 6000);
  setInterval(function () {
    if (document.hidden || !me.n) return;
    publishProfile();
    sendRelays();
  }, 6e4);
  /* Tab open: the friends' cards arrive by themselves. */ setInterval(function () {
    var a = document.activeElement;
    if (
      !document.hidden &&
      !byId('po').hidden &&
      !(a && a.tagName === 'INPUT') &&
      Date.now() - (received.lu || 0) > 55e3
    )
      readAgain();
  }, 2e4);
  return {
    open: open,
    /* The page of one friend, as after a visit to their island. */
    openFriend: function (p) {
      open();
      if (!friendOf(p)) return;
      pageStack.push({ k: 'friend', p: p });
      show();
    },
    close: close,
    back: back,
    linkTo: linkTo,
    reveal: reveal,
    revealWindow: revealWindow,
    profil: profile,
    list: list,
    readAgain: readAgain,
    publishProfile: publishProfile,
    publishIsland: publishIsland,
    islandOf: islandOf,
    offer: offer,
    canOffer: canOffer,
    presents: presents,
    opened: opened,
    timesOf: timesOf,
    challenge: challenge,
    challenges: challenges,
    all: function () {
      return me.n ? friends() : [];
    },
    statusText: function () {
      return { S: me, D: received, err: err };
    },
  };
})();
