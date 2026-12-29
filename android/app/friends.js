/* Friends: show your cards, follow those of others, compare. The profile goes encrypted to public relays (relays.js); only who has the link can read it.
   Never leave the phone: position, time of the passes, distance, registration. Several dated and measured passes would be enough to find the address. */
var Friends = (function () {
  var $ = function (i) {
      return document.getElementById(i);
    },
    e = function (s) {
      return ZENITH.esc(s);
    },
    fr = function (n) {
      return ZENITH.fr(n);
    },
    J = 864e5,
    SITE = 'https://nicolas-dev-toolbox.github.io/zenith/';
  var S = { L: [] },
    D = { p: {}, r: {}, vu: 0 },
    st = [],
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
      if (j) S = JSON.parse(j);
    } catch (x) {}
    S.L = S.L || [];
    try {
      D = Object.assign(D, JSON.parse(localStorage.getItem('potes_d') || '{}'));
    } catch (x) {}
  }
  function keep() {
    var j = JSON.stringify(S);
    if (!(N.vault && N.setVault(j)))
      try {
        localStorage.setItem('potes', j);
      } catch (x) {}
  }
  function saveRequests() {
    try {
      localStorage.setItem('potes_d', JSON.stringify(D));
    } catch (x) {}
  }
  function day(t) {
    return Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / J);
  }
  function describe(j) {
    return new Date(j * J + J / 2).toLocaleDateString(LOC, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  }
  function whenText(j) {
    var d = day(Date.now()) - j;
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : describe(j);
  }
  function myKey() {
    return Nobl.pub(S.sk);
  }
  function myLink(c) {
    return (
      SITE +
      '#p/' +
      Relays.b64(Nobl.un(myKey() + hexK(S.K))) +
      '/' +
      encodeURIComponent(S.n) +
      (c ? '/' + encodeURIComponent(c) : '')
    );
  }
  function hexK(K) {
    return Nobl.hex(Relays.de64(K));
  }
  function readLink(t) {
    var m = /(?:#|zenith:\/\/)p\/([\w-]{64})\/([^\/\s?#]*)/.exec(t || '');
    if (!m) return null;
    var h = Nobl.hex(Relays.de64(m[1])),
      n = '';
    try {
      n = decodeURIComponent(m[2]);
    } catch (x) {}
    return { p: h.slice(0, 64), K: Relays.b64(Nobl.un(h.slice(64))), n: cleanName(n) };
  }
  function cleanName(n) {
    return String(n || '')
      .replace(/[\u0000-\u001f<>\u200b-\u200f\u202a-\u202e]/g, '')
      .trim()
      .slice(0, 20);
  }
  /* ── my profile ── */
  function profile() {
    var o = { v: 1, n: S.n, pt: Game.points(), t: {}, s: {}, vt: Hangar.showcasePage().filter(Boolean), x: {} },
      T = Col.all('t'),
      P = Col.all('s');
    Object.keys(T).forEach(function (i) {
      var c = T[i];
      o.t[i] = [c.n, day(c.f), Hangar.last(i) || '', c.e || 0];
    });
    Object.keys(P).forEach(function (i) {
      var c = P[i];
      o.s[i] = [c.n, day(c.f), c.name || '', c.kind || ''];
    });
    /* What a browser needs to draw the showcase and the latest cards, without the app. */
    var L = list(o),
      V = o.vt.length ? o.vt : L.slice().sort(rare).slice(0, 9).map(key);
    if (!o.vt.length) o.vt = V;
    if (
      S.av &&
      L.some(function (c) {
        return key(c) === S.av;
      })
    )
      o.av = S.av;
    V.concat(o.av || [], L.slice().sort(mergeRecent).slice(0, 12).map(key)).forEach(function (k) {
      if (o.x[k]) return;
      var c = L.filter(function (c) {
        return key(c) === k;
      })[0];
      if (c) o.x[k] = [Hangar.shortTitle(c), Hangar.pimg(c), c.z];
    });
    return o;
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
  function list(o) {
    var R = [];
    if (!o) return R;
    Object.keys(o.t || {}).forEach(function (i) {
      var c = o.t[i];
      if (GLO[i] && Array.isArray(c))
        R.push(
          finished({
            k: 't',
            id: i,
            n: +c[0] || 1,
            j: +c[1] || 0,
            a: /^[A-Z]{3}$/.test(c[2]) ? c[2] : '',
            e: +c[3] || 0,
            z: Game.r('t', i),
          }),
        );
    });
    Object.keys(o.s || {}).forEach(function (i) {
      var c = o.s[i];
      if (/^sat:\d{1,6}$/.test(i) && Array.isArray(c))
        R.push(
          finished({
            k: 's',
            id: i,
            n: +c[0] || 1,
            j: +c[1] || 0,
            nm: TN(String(c[2] || '').slice(0, 60)),
            kd: /^[a-z0-9]{1,20}$/i.test(c[3]) ? c[3] : 'satellite',
            z: Game.r('s', i, c[3]),
          }),
        );
    });
    return R;
  }
  function finished(c) {
    c.m = Game.medN(c.z, c.n);
    return c;
  }
  function self() {
    return { isMe: 1, p: '', n: S.n || 'Me', d: profile() };
  }
  function friends() {
    return S.L.map(function (a) {
      return { p: a.p, n: (D.p[a.p] || {}).n || a.n || 'Friend', d: D.p[a.p], K: a.K };
    });
  }
  function week(L) {
    var j = day(Date.now()) - 6;
    return L.filter(function (c) {
      return c.j >= j;
    });
  }
  function pointsOf(L) {
    return L.reduce(function (s, c) {
      return s + Game.NIV[c.z].x;
    }, 0);
  }
  /* Exchanges */
  function publishProfile(force) {
    if (!S.n || startedAt) return Promise.resolve();
    var o = profile(),
      h = Nobl.hash(JSON.stringify(o));
    if (!force && S.h === h && Date.now() - (S.t || 0) < 5 * J) return Promise.resolve();
    startedAt = 1;
    return Relays.encryptText(S.K, o)
      .then(function (c) {
        return Relays.publish(Relays.signEvent(S.sk, [['d', 'zenith']], c));
      })
      .then(function (n) {
        startedAt = 0;
        err = n ? '' : 'envoi';
        if (n) {
          S.h = h;
          S.t = Date.now();
          keep();
        }
        here();
      })
      .catch(function () {
        startedAt = 0;
        err = 'envoi';
      });
  }
  /* A word to a friend, encrypted with their key: my link (so they can follow me) and my congratulations. */
  function word(a) {
    if (!S.n) return Promise.resolve();
    var B = (S.b && S.b[a.p]) || {};
    return Relays.encryptText(a.K, { v: 1, n: S.n, l: Relays.b64(Nobl.un(myKey() + hexK(S.K))), b: B })
      .then(function (c) {
        return Relays.publish(
          Relays.signEvent(
            S.sk,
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
  function readAgain() {
    if (enc || (!S.n && !S.L.length)) return Promise.resolve();
    enc = 1;
    here();
    var F = [];
    if (S.L.length)
      F.push({
        kinds: [Relays.EVENT_KIND],
        authors: S.L.map(function (a) {
          return a.p;
        }),
        '#d': ['zenith'],
      });
    if (S.n) F.push({ kinds: [Relays.EVENT_KIND], '#p': [myKey()], limit: 200 });
    return Relays.lit(F)
      .then(function (R) {
        err = R.n ? '' : 'lecture';
        return Promise.all(
          R.L.map(function (v) {
            var a = S.L.filter(function (q) {
                return q.p === v.pubkey;
              })[0],
              d = Relays.userName(v);
            if (d === 'zenith' && a) {
              if (D.p[a.p] && D.p[a.p].at >= v.created_at) return;
              return Relays.decryptText(a.K, v.content)
                .then(function (o) {
                  if (o && o.v === 1) {
                    o.n = cleanName(o.n) || a.n;
                    o.at = v.created_at;
                    D.p[a.p] = o;
                  }
                })
                .catch(function () {});
            }
            if (S.n && d === 'zenith-' + myKey().slice(0, 32) && (S.non || []).indexOf(v.pubkey) < 0) {
              if (D.r[v.pubkey] && D.r[v.pubkey].at >= v.created_at) return;
              return Relays.decryptText(S.K, v.content)
                .then(function (o) {
                  if (!o || o.v !== 1 || !/^[\w-]{64}$/.test(o.l || '')) return;
                  var q = readLink('#p/' + o.l + '/x');
                  if (q.p !== v.pubkey) return;
                  var B = {};
                  Object.keys(o.b || {})
                    .slice(0, 400)
                    .forEach(function (k) {
                      if (/^[ts]\|[\w:]{2,12}$/.test(k)) B[k] = +o.b[k] || 1;
                    });
                  D.r[v.pubkey] = { n: cleanName(o.n) || 'Friend', K: q.K, b: B, at: v.created_at };
                  var su = S.L.filter(function (z) {
                    return z.p === v.pubkey;
                  })[0];
                  if (su && su.K !== q.K) {
                    su.K = q.K;
                    keep();
                  }
                })
                .catch(function () {});
            }
          }),
        );
      })
      .then(function () {
        enc = 0;
        D.lu = Date.now();
        saveRequests();
        badge();
        here();
      })
      .catch(function () {
        enc = 0;
        err = 'lecture';
        here();
      });
  }
  var tm;
  function turning() {
    clearTimeout(tm);
    if (!S.n && !S.L.length) return;
    publishProfile();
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
    return Object.keys(D.r)
      .filter(function (p) {
        return !S.L.some(function (a) {
          return a.p === p;
        });
      })
      .map(function (p) {
        return Object.assign({ p: p }, D.r[p]);
      });
  }
  function cheersFrom(k) {
    return Object.keys(D.r)
      .filter(function (p) {
        return D.r[p].b[k];
      })
      .map(function (p) {
        return D.r[p].n;
      });
  }
  function cheersAt() {
    var R = [];
    Object.keys(D.r).forEach(function (p) {
      Object.keys(D.r[p].b).forEach(function (k) {
        R.push({ n: D.r[p].n, k: k, t: D.r[p].b[k] });
      });
    });
    return R.sort(function (a, b) {
      return b.t - a.t;
    });
  }
  function brandNews() {
    var v = D.vuj || 0;
    return (
      feed().filter(function (x) {
        return x.c.j > v;
      }).length +
      requests().length +
      cheersAt().filter(function (b) {
        return b.t > (D.vub || 0);
      }).length
    );
  }
  function badge() {
    var b = $('friends'),
      n = $('po').hidden ? brandNews() : 0;
    if (n) b.dataset.n = n > 99 ? '99' : n;
    else delete b.dataset.n;
  }
  /* Screens */
  var CHV = '<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    RET = '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>',
    BR =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H3v-9zM7 11l4.500-8c1.800 0 2.700 1.200 2.400 2.900L13 10h6c1.300 0 2.200 1.200 1.900 2.500l-1.500 6A2 2 0 0 1 17.500 20H7"/></svg>';
  var IA = {
    plus: 'M9 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 20.500c0-4 3-6.500 7-6.500 1.700 0 3.200.4 4.400 1.200M18.500 14v7M15 17.500h7',
    mont: 'M12 15V4M8 7.500L12 3.500l4 4M5 12v8h14v-8',
    reg: 'M5 12h.01M12 12h.01M19 12h.01',
  };
  function ib(k, a, l) {
    return (
      '<button class="ic aic' +
      (k === 'reg' ? ' pts' : '') +
      '" data-act="' +
      a +
      '" aria-label="' +
      l +
      '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      IA[k] +
      '"/></svg></button>'
    );
  }
  function faceOf(t, r, d) {
    return (
      '<div class="hd">' +
      (r ? '<button class="ic" id="pb" aria-label="Back">' + RET + '</button>' : '') +
      '<h2 aria-label="' +
      e(t) +
      '"><span class="big" id="ph1"></span></h2>' +
      (d || '') +
      '</div>'
    );
  }
  function place(t, r, h, d) {
    var p = $('po');
    p.innerHTML = faceOf(t, r, d) + '<div class="rg sp0">' + h + '</div>';
    var F0 = ZENITH.FIT[ZENITH.cfg.theme];
    ZENITH.big1(
      $('ph1'),
      t,
      Object.assign(
        { cut: (r ? 56 : 0) + (d ? d.split('<button').length * 52 - 44 : 0) },
        F0,
        r ? { px: 26, top: 28 } : {},
      ),
    );
    if ($('pb')) $('pb').onclick = back;
    photos();
  }
  function crest(c, n) {
    return (
      '<span class="crest z' +
      (c ? c.z : 1) +
      '"' +
      (c && c.k === 't' && !Hangar.pimg(c) ? ' data-ph="' + e(c.id) + '"' : '') +
      '>' +
      (c
        ? Hangar.pimg(c)
          ? '<img alt="" loading="lazy" decoding="async" src="' + Hangar.pimg(c) + '">'
          : Hangar.silhouetteOf(c)
        : '<b>' + e((n || '?').charAt(0).toUpperCase()) + '</b>') +
      '</span>'
    );
  }
  function beacon(d) {
    var L = list(d),
      v = (d && d.vt) || [],
      w =
        d &&
        L.filter(function (c) {
          return key(c) === d.av;
        })[0],
      c =
        w ||
        L.filter(function (c) {
          return key(c) === v[0];
        })[0] ||
        L.sort(rare).filter(function (c) {
          return Hangar.pimg(c);
        })[0] ||
        L[0];
    return c || null;
  }
  function mini(c, below, cls) {
    return Hangar.cardPicture(c, below, cls);
  }
  function pillChoice(a, t, m) {
    return '<button class="pil' + (m ? ' main' : '') + '" data-act="' + a + '">' + t + '</button>';
  }
  function chipRow(a, i, max) {
    var L = list(a.d),
      w = week(L),
      p = pointsOf(w);
    return (
      '<button class="ln qpl" data-friend="' +
      a.p +
      '">' +
      (i == null ? '' : '<em class="v qrk' + (i < 3 ? ' r' + (i + 1) : '') + '">' + (i + 1) + '</em>') +
      crest(beacon(a.d), a.n) +
      '<span><b>' +
      e(a.n) +
      (a.isMe ? ' <i class="toi">you</i>' : '') +
      '</b><small>' +
      (a.d
        ? w.length
          ? PHR(w.length > 1 ? '+{0} cards, {1} points' : '+{0} card, {1} points', w.length, fr(p))
          : PHR('{0} cards', fr(L.length))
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
    var p = $('po');
    if (!S.n && !S.L.length) return firstSteps();
    var A = friends(),
      M = S.n ? [self()] : [],
      T = M.concat(A)
        .map(function (a) {
          return { a: a, s: pointsOf(week(list(a.d))) };
        })
        .sort(function (x, y) {
          return y.s - x.s;
        }),
      dm = requests(),
      bv = cheersAt(),
      F = feed().slice(0, 40),
      U = {};
    M.concat(A).forEach(function (a) {
      list(a.d).forEach(function (c) {
        U[key(c)] = 1;
      });
    });
    var un = Object.keys(U).length;
    var h =
      (S.n
        ? ''
        : '<button class="notice" data-act="debut"><span><b>Create your nickname</b><small>So your friends can see your cards too.</small></span>' +
          CHV +
          '</button>') +
      dm
        .map(function (q) {
          return (
            '<div class="bx dmd"><b>' +
            PHR('{0} follows you', e(q.n)) +
            '</b><div class="wr"><button class="on" data-yes="' +
            q.p +
            '">' +
            'Follow back' +
            '</button><button data-non="' +
            q.p +
            '">' +
            'Ignore' +
            '</button></div></div>'
          );
        })
        .join('') +
      friendWindow() +
      (A.length
        ? '<h3>This week</h3><div class="bx grl">' +
          T.map(function (t, i) {
            return chipRow(t.a, i);
          }).join('') +
          '</div><p class="nt">' +
          PHR('Together, you have {0} cards.', fr(un)) +
          '</p>'
        : (S.n ? '<div class="bx grl">' + chipRow(M[0]) + '</div>' : '') +
          '<div class="un1"><b>Add your first friend</b><p>Send them your link, or show them your code. Your finds will then arrive on their own.</p>' +
          pillChoice('lien', 'Add', 1) +
          '</div>') +
      (bv.length
        ? '<h3>Cheers received</h3><div class="bx grl">' +
          bv
            .slice(0, 5)
            .map(function (b) {
              var c = myCard(b.k);
              return c
                ? '<button class="ln" data-mine="' +
                    e(b.k) +
                    '">' +
                    crest(c) +
                    '<span><b>' +
                    PHR('{0} says well done', e(b.n)) +
                    '</b><small>' +
                    e(Hangar.shortTitle(c)) +
                    '</small></span></button>'
                : '';
            })
            .join('') +
          '</div>'
        : '') +
      (F.length
        ? '<h3>The feed</h3>' + perDay(F)
        : A.length
          ? '<p class="nt">Nothing yet. Your friends’ finds will show up here.</p>'
          : '') +
      (enc
        ? '<p class="nt" role="status">Updating…</p>'
        : err
          ? '<p class="nt" role="status">Relays unreachable for now. Will try again next time you open the app.</p>'
          : '');
    place('Friends', 0, h, S.n ? ib('plus', 'lien', 'Add a friend') : '');
    D.vuj = F.length ? Math.max(D.vuj || 0, F[0].c.j) : D.vuj;
    D.vub = Date.now();
    saveRequests();
    badge();
  }
  function myCard(k) {
    return S.n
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
          e(key(x.c)) +
          '">' +
          mini(x.c) +
          '<span class="ft1"><span><b>' +
          e(x.a.n) +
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
    var d = S.b && S.b[p] && S.b[p][k];
    return S.n
      ? '<button class="qbra' +
          (d ? ' on' : '') +
          '" data-br="' +
          p +
          '" data-bk="' +
          e(k) +
          '" aria-pressed="' +
          !!d +
          '" aria-label="Well done">' +
          BR +
          '</button>'
      : '';
  }
  function firstSteps() {
    place(
      'Friends',
      S.L.length ? 1 : 0,
      friendWindow() +
        '<p class="txt0"><b>Show what you catch, see what your friends find.</b></p><div class="lig"><input class="cle" id="pn" maxlength="20" autocomplete="off" placeholder="Your nickname" aria-label="Your nickname"><button class="pil main" id="pc">' +
        (S.n ? 'Save' : 'Create') +
        '</button></div><p class="txt0">Your friends see your nickname, your cards, the day you got them and your showcase. Never your position, nor the time or distance of a pass. No account: the profile is encrypted and goes through free public relays.</p>',
    );
    $('pc').onclick = function () {
      var n = cleanName($('pn').value);
      if (n.length < 2) {
        ZENITH.toast('At least two letters');
        return;
      }
      if (!S.sk) {
        S.sk = Nobl.hex(Relays.randomBytes(32));
        S.K = Relays.b64(Relays.randomBytes(16));
      }
      S.n = n;
      S.h = '';
      keep();
      st = [];
      welcome();
      publishProfile(true).then(function () {
        S.L.forEach(word);
      });
    };
  }
  function qr(t) {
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
      (S.n
        ? '<div class="qrb">' +
          qr(myLink()) +
          '<b>' +
          e(S.n) +
          '</b><div class="wr"><button class="pil main" id="pe">Send my link</button><button class="pil" id="pk">Copy</button></div></div>'
        : '') +
        '<h3>Their link</h3><div class="lig"><input class="cle" id="pl0" autocomplete="off" autocapitalize="none" placeholder="Paste a friend’s link" aria-label="Their link" value="' +
        e(t || '') +
        '"><button class="pil main" id="pa">Add</button></div>' +
        (S.n
          ? '<p class="txt0">Your friend points their phone camera at your code. Without the app, the link shows your showcase in the browser: anyone who has it can see it.</p>'
          : ''),
    );
    $('pa').onclick = function () {
      append(readLink($('pl0').value));
    };
    if (!S.n) return;
    $('pe').onclick = function () {
      sharing(PHR('Look what I caught in the sky: {0}', myLink()));
    };
    $('pk').onclick = function () {
      if (N.copyText) N.copyText(myLink());
      ZENITH.toast('Link copied');
    };
  }
  function sharing(t) {
    if (N.shareText) N.shareText(t);
    else if (navigator.share) navigator.share({ text: t }).catch(function () {});
  }
  function append(q) {
    if (!q) {
      ZENITH.toast('This link is not a Zénith profile');
      return;
    }
    if (S.sk && q.p === myKey()) {
      ZENITH.toast('This is your own link');
      return;
    }
    var a = S.L.filter(function (x) {
      return x.p === q.p;
    })[0];
    if (!a) {
      a = { p: q.p, K: q.K, n: q.n || 'Friend', t: Date.now() };
      S.L.push(a);
    } else a.K = q.K;
    S.non = (S.non || []).filter(function (p) {
      return p !== q.p;
    });
    keep();
    st = [{ k: 'friend', p: a.p }];
    show();
    readAgain();
    word(a);
  }
  var VIEW = 'vit';
  function friendPage(s) {
    var a = s.p
      ? friends().filter(function (x) {
          return x.p === s.p;
        })[0]
      : self();
    if (!a) {
      st = [];
      return welcome();
    }
    var L = list(a.d),
      n = Game.level((a.d && +a.d.pt) || 0),
      me = a.isMe;
    if (!a.d)
      return place(
        a.n,
        1,
        '<p class="txt0">' +
          (enc
            ? 'Looking for their profile…'
            : 'Their profile has not arrived yet. It will come as soon as their phone has sent it.') +
          '</p><div class="wr"><button data-removed="' +
          a.p +
          '">Unfollow</button></div>',
      );
    var vt = (a.d.vt || [])
        .map(function (k) {
          return L.filter(function (c) {
            return key(c) === k;
          })[0];
        })
        .filter(Boolean),
      V = me ? 'vit' : VIEW,
      h =
        '<div class="pfl">' +
        (me ? '<button class="pfb" data-act="avc" aria-label="Choose my profile picture">' : '') +
        crest(beacon(a.d), a.n) +
        (me
          ? '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg></i></button>'
          : '') +
        '<span class="nt1"><b>' +
        PHR('{0}, level {1}', e(n.rank), n.n) +
        '</b><small>' +
        PHR('{0} cards, {1} points', fr(L.length), fr(+a.d.pt || 0)) +
        '</small></span></div>';
    if (!me)
      h +=
        '<div class="opt pog">' +
        [
          ['vit', 'Showcase'],
          ['cmp', 'Compare'],
          ['tout', 'Their cards'],
        ]
          .map(function (v) {
            return '<button data-view="' + v[0] + '" class="' + (V === v[0] ? 'on' : '') + '">' + v[1] + '</button>';
          })
          .join('') +
        '</div>';
    if (V === 'vit')
      h +=
        '<div class="vgr">' +
        vt
          .map(function (c) {
            return '<div class="vpl">' + cardCompare(a, c) + '</div>';
          })
          .join('') +
        '</div>' +
        (me
          ? ''
          : '<h3>Latest finds</h3><div class="gr g3">' +
            L.slice()
              .sort(mergeRecent)
              .slice(0, 6)
              .map(function (c) {
                return cardCompare(a, c, whenText(c.j));
              })
              .join('') +
            '</div>');
    else if (V === 'tout')
      h +=
        '<div class="gr g3">' +
        L.sort(rare)
          .slice(0, 120)
          .map(function (c) {
            return cardCompare(a, c);
          })
          .join('') +
        '</div>';
    else h += compare(a, L);
    if (!me) h += '<div class="wr fin1"><button data-removed="' + a.p + '">Unfollow</button></div>';
    place(a.n, 1, h, me ? ib('mont', 'mvit', 'Show off my showcase') + ib('reg', 'reg', 'Profile settings') : '');
  }
  function pickPicture() {
    function l(a, t, s) {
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
        l('avc', 'Profile picture', 'One of your cards') +
        l('chg', 'My showcase cards', PHR('{0} cards', Hangar.showcasePage().filter(Boolean).length)) +
        l('nom', 'Nickname', e(S.n)) +
        l('nlien', 'Change link', 'The old one will stop working') +
        l('fin', 'Delete my profile') +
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
                e(key(c)) +
                '" aria-pressed="' +
                (key(c) === k) +
                '">' +
                crest(c) +
                '<small>' +
                e(Hangar.shortTitle(c)) +
                '</small></button>'
              );
            }).join('') +
            '</div>'
        : '<p class="nt">Your cards will show up here from the very first one.</p>',
    );
  }
  function cardCompare(a, c, s) {
    return '<div class="qfi" data-cp="' + a.p + '" data-ck="' + e(key(c)) + '">' + mini(c, s) + '</div>';
  }
  /* The duel: by rarity, then what one has and the other does not, then who got it first. */
  function compare(a, L) {
    var M = list(profile()),
      A = {},
      B = {};
    M.forEach(function (c) {
      A[key(c)] = c;
    });
    L.forEach(function (c) {
      B[key(c)] = c;
    });
    var lui = L.filter(function (c) {
        return !A[key(c)];
      }).sort(rare),
      alone = M.filter(function (c) {
        return !B[key(c)];
      }).sort(rare),
      com = M.filter(function (c) {
        return B[key(c)];
      }),
      p1 = 0,
      p2 = 0;
    com.forEach(function (c) {
      var d = B[key(c)];
      if (c.j < d.j) p1++;
      else if (d.j < c.j) p2++;
    });
    function bar(t, x, y, z) {
      var m = Math.max(1, x + y);
      return (
        '<div class="du1 z' +
        (z || 0) +
        '"><b class="' +
        (x > y ? 'gg' : '') +
        '">' +
        fr(x) +
        '</b><span><small>' +
        t +
        '</small><i><u style="flex:' +
        (x || 0.02) +
        '"></u><u style="flex:' +
        (y || 0.02) +
        '"></u></i></span><b class="' +
        (y > x ? 'gg' : '') +
        '">' +
        fr(y) +
        '</b></div>'
      );
    }
    var h =
      '<div class="qduo"><span>' +
      crest(beacon(profile()), S.n || 'Me') +
      '<b>' +
      (S.n ? e(S.n) : 'Me') +
      '</b></span><span>' +
      crest(beacon(a.d), a.n) +
      '<b>' +
      e(a.n) +
      '</b></span></div>' +
      bar('Cards', M.length, L.length) +
      bar('Points', Game.points(), +a.d.pt || 0);
    for (var z = 6; z > 1; z--) {
      var f = function (c) {
          return c.z === z;
        },
        x = M.filter(f).length,
        y = L.filter(f).length;
      if (x + y) h += bar(Game.NIV[z].n, x, y, z);
    }
    h += bar('Got first', p1, p2);
    function block(t, Q, q) {
      return (
        '<h3>' +
        t +
        '<small class="nbr">' +
        fr(Q.length) +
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
    return h + block(PHR('{0} has it, you don’t', e(a.n)), lui, a) + block('Only you have it', alone, { p: '' });
  }
  /* A friend's card, full size. */
  function cardPage(s) {
    var a = s.p
        ? friends().filter(function (x) {
            return x.p === s.p;
          })[0]
        : self(),
      c =
        a &&
        list(a.d).filter(function (c) {
          return key(c) === s.c;
        })[0];
    if (!c) {
      st.pop();
      return show();
    }
    var m = S.n || 1 ? Col.get(c.k, c.id) : null,
      mj = m ? day(m.f) : 0,
      bv = a.isMe ? cheersFrom(s.c) : [];
    place(
      Hangar.shortTitle(c),
      1,
      '<div class="gde">' +
        mini(c) +
        '</div><div class="bx grl"><div class="ln"><span><b>' +
        (a.isMe ? 'Got it' : PHR('{0} got it', e(a.n))) +
        '</b><small>' +
        whenText(c.j) +
        '</small></span></div><div class="ln"><span><b>Seen</b><small>' +
        PHR(c.n > 1 ? '{0} times' : 'once', fr(c.n)) +
        '</small></span></div>' +
        (a.isMe
          ? ''
          : '<div class="ln"><span><b>You</b><small>' +
            (m
              ? mj < c.j
                ? PHR('You got it first, {0}', whenText(mj))
                : mj === c.j
                  ? 'You got it the same day'
                  : PHR('You got it later, {0}', whenText(mj))
              : 'Not in your collection yet') +
            '</small></span></div>') +
        (bv.length ? '<div class="ln"><span><b>Cheers</b><small>' + e(bv.join(', ')) + '</small></span></div>' : '') +
        '</div>' +
        (a.isMe
          ? ''
          : S.n
            ? '<button class="pil main brg' +
              (S.b && S.b[a.p] && S.b[a.p][s.c] ? ' on' : '') +
              '" data-br="' +
              a.p +
              '" data-bk="' +
              e(s.c) +
              '">' +
              BR +
              '<span>' +
              (S.b && S.b[a.p] && S.b[a.p][s.c] ? 'Cheer sent' : 'Well done') +
              '</span></button>'
            : ''),
      a.isMe
        ? '<button class="ic aic" data-present="' +
            e(s.c) +
            '" aria-label="Show off this card"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
            IA.mont +
            '"/></svg></button>'
        : '',
    );
  }
  /* Picture to send */
  function showCard(c, L) {
    var h = $('af'),
      z = c ? c.z : L[0] ? L[0].z : 3,
      n = Card.N[z];
    h.hidden = false;
    h.style.setProperty('--h', n.c[0]);
    h.style.setProperty('--n', n.c[1]);
    h.style.setProperty('--l', n.c[2]);
    h.innerHTML =
      '<div class="afc' +
      (c ? '' : ' afv') +
      '"><svg class="afs" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#fff"><circle cx="200" cy="215" r="120" opacity=".3"/><circle cx="200" cy="215" r="180" opacity=".22"/><circle cx="200" cy="215" r="250" opacity=".14"/><circle cx="200" cy="215" r="330" opacity=".08"/></g></svg><p class="af1"><img alt="" src="logo.png"><b>Zénith</b></p>' +
      (c
        ? '<div class="afk">' + mini(c) + '</div>'
        : '<div class="af9 vgr">' +
          L.map(function (c) {
            return '<div class="vpl">' + mini(c) + '</div>';
          }).join('') +
          '</div>') +
      '<div class="af2"><b>' +
      (S.n ? e(c ? PHR('Caught by {0}', S.n) : PHR('{0}’s showcase', S.n)) : c ? 'Caught above me' : 'My showcase') +
      '</b><small>' +
      (c
        ? e(describe(c.j) + ' ' + new Date(c.j * J).getUTCFullYear())
        : PHR(
            '{0} cards, {1} points',
            fr(Object.keys(Col.all('t')).length + Object.keys(Col.all('s')).length),
            fr(Game.points()),
          )) +
      '</small></div></div><div class="afb"><button class="pil" id="ax">Close</button><button class="pil main" id="ae">Send</button></div>';
    photos(h);
    $('ax').onclick = closePage;
    $('ae').onclick = function () {
      var b = h.querySelector('.afc').getBoundingClientRect(),
        r = window.devicePixelRatio || 1,
        t = S.n ? PHR('Look what I caught in the sky: {0}', myLink(c ? key(c) : '')) : '';
      if (N.shareImage)
        N.shareImage(
          Math.round(b.left * r),
          Math.round(b.top * r),
          Math.round(b.width * r),
          Math.round(b.height * r),
          t,
        );
      else sharing(t);
    };
    if (S.n) publishProfile();
  }
  function closePage() {
    if ($('af').hidden) return false;
    $('af').hidden = true;
    $('af').innerHTML = '';
    return true;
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
  var PH = {},
    PHF = Promise.resolve();
  function photos(o) {
    (o || $('po')).querySelectorAll('.kc[data-ph],.crest[data-ph]').forEach(function (b) {
      var t = b.dataset.ph;
      b.removeAttribute('data-ph');
      function met(u) {
        var w = b.querySelector('.sil');
        if (w && u)
          w.outerHTML = b.classList.contains('crest')
            ? '<img class="phe" alt="" referrerpolicy="no-referrer" src="' + e(u) + '">'
            : '<span class="ph1"><img alt="" referrerpolicy="no-referrer" src="' + e(u) + '"></span>';
      }
      var m = Col.get('t', t);
      if (m && m.im) return met(m.im);
      (PH[t] =
        PH[t] ||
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
    var s = st[st.length - 1],
      p = $('po');
    p.hidden = false;
    if (!s) welcome();
    else if (s.k === 'friend') friendPage(s);
    else if (s.k === 'carte') cardPage(s);
    else if (s.k === 'lien') profileLink();
    else if (s.k === 'avc') avatarP();
    else if (s.k === 'reg') pickPicture();
    else if (s.k === 'debut') firstSteps();
    ZENITH.paint();
  }
  function here() {
    var a = document.activeElement;
    if ($('po').hidden || (a && a.tagName === 'INPUT')) return;
    var y = $('po').scrollTop,
      k = (st[st.length - 1] || {}).k;
    if (k && k !== 'friend') return;
    show();
    $('po').scrollTop = y;
  }
  function va(s) {
    s.y = $('po').scrollTop;
    st.push(s);
    show();
    $('po').scrollTop = 0;
  }
  function back() {
    if (closePage()) return true;
    if ($('po').hidden) return false;
    var s = st.pop();
    if (!s) {
      close();
      return true;
    }
    show();
    $('po').scrollTop = s.y || 0;
    return true;
  }
  function open() {
    st = [];
    show();
    $('po').scrollTop = 0;
    if (Date.now() - (D.lu || 0) > 6e4) turning();
  }
  function close() {
    closePage();
    $('po').hidden = true;
    $('po').innerHTML = '';
    ZENITH.paint();
    badge();
    setTimeout(ZENITH.present, 250);
  }
  function linkTo(t) {
    append(readLink(t));
  }
  $('po').addEventListener('click', function (v) {
    var b = v.target.closest('button,.qfi,.vac');
    if (!b) return;
    var d = b.dataset;
    if (d.br) {
      var a = S.L.filter(function (x) {
        return x.p === d.br;
      })[0];
      if (!a) return;
      S.b = S.b || {};
      var B = (S.b[a.p] = S.b[a.p] || {});
      if (B[d.bk]) delete B[d.bk];
      else B[d.bk] = Date.now();
      keep();
      b.classList.toggle('on', !!B[d.bk]);
      b.setAttribute('aria-pressed', !!B[d.bk]);
      if (b.classList.contains('brg')) b.querySelector('span').textContent = B[d.bk] ? 'Cheer sent' : 'Well done';
      if (B[d.bk] && N.vibe) N.vibe('0,14,40,20');
      clearTimeout(a.x);
      a.x = setTimeout(function () {
        delete a.x;
        word(a);
      }, 1500);
      return;
    }
    if (d.act === 'lien') va({ k: 'lien' });
    else if (d.act === 'reg') va({ k: 'reg' });
    else if (d.act === 'debut' || d.act === 'nom') {
      va({ k: 'debut' });
      if (S.n) $('pn').value = S.n;
    } else if (d.act === 'avc') va({ k: 'avc' });
    else if (d.av) {
      S.av = d.av;
      S.h = '';
      keep();
      if (N.vibe) N.vibe('0,14');
      back();
      publishProfile(true);
    } else if (d.act === 'mvit') revealWindow();
    else if (d.act === 'chg') {
      close();
      Hangar.open({ vit: 1 });
    } else if (d.act === 'nlien') {
      if (!onClick(b, 'Tap again: the old link will stop working')) return;
      var K0 = S.K;
      S.K = Relays.b64(Relays.randomBytes(16));
      S.h = '';
      keep();
      publishProfile(true);
      S.L.forEach(word);
      ZENITH.toast('New link ready. The friends you follow receive it on their own.');
    } else if (d.act === 'fin') {
      if (!onClick(b, 'Tap again to delete')) return;
      Relays.publish(Relays.signEvent(S.sk, [['d', 'zenith']], '')).catch(function () {});
      S.L.forEach(function (a) {
        Relays.publish(
          Relays.signEvent(
            S.sk,
            [
              ['d', 'zenith-' + a.p.slice(0, 32)],
              ['p', a.p],
            ],
            '',
          ),
        ).catch(function () {});
      });
      S = { L: S.L };
      keep();
      st = [];
      show();
      ZENITH.toast('Profile deleted');
    } else if (d.yes) {
      var q = D.r[d.yes];
      append({ p: d.yes, K: q.K, n: q.n });
    } else if (d.non) {
      S.non = (S.non || []).concat(d.non);
      delete D.r[d.non];
      keep();
      saveRequests();
      show();
    } else if (d.removed) {
      if (!onClick(b, 'Tap again to unfollow')) return;
      S.L = S.L.filter(function (a) {
        return a.p !== d.removed;
      });
      delete D.p[d.removed];
      keep();
      saveRequests();
      st = [];
      show();
    } else if (d.view) {
      VIEW = d.view;
      show();
    } else if (d.present) {
      var k = d.present.split('|');
      reveal(k[0], k[1]);
    } else if (d.mine) va({ k: 'carte', p: '', c: d.mine });
    else if (d.friend !== undefined) va({ k: 'friend', p: d.friend });
    else {
      var f = b.closest('.qfi');
      if (f) va({ k: 'carte', p: f.dataset.cp, c: f.dataset.ck });
    }
  });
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
    if (!document.hidden && S.n) publishProfile();
  }, 6e4);
  /* Tab open: the friends' cards arrive by themselves. */ setInterval(function () {
    var a = document.activeElement;
    if (!document.hidden && !$('po').hidden && !(a && a.tagName === 'INPUT') && Date.now() - (D.lu || 0) > 55e3)
      readAgain();
  }, 2e4);
  return {
    open: open,
    close: close,
    back: back,
    linkTo: linkTo,
    reveal: reveal,
    revealWindow: revealWindow,
    profil: profile,
    list: list,
    readAgain: readAgain,
    publishProfile: publishProfile,
    statusText: function () {
      return { S: S, D: D, err: err };
    },
  };
})();
