/* Amis : montrer ses cartes, suivre celles des autres, comparer. Le profil part chiffré sur des relais publics (relais.js) ; seul qui a le lien peut le lire.
   Ne quittent jamais le téléphone : la position, l'heure des passages, la distance, l'immatriculation. Avec plusieurs passages datés et mesurés, on retrouverait l'adresse. */
var Amis = (function () {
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
    dep = 0,
    err = '';
  /* S = secrets (clés, liens), chiffrés par le téléphone ; D = ce qu'on a reçu, relisible hors ligne */
  function charge() {
    var j = '';
    try {
      j = N.coffre ? N.coffre() : localStorage.getItem('potes') || '';
    } catch (x) {}
    try {
      if (j) S = JSON.parse(j);
    } catch (x) {}
    S.L = S.L || [];
    try {
      D = Object.assign(D, JSON.parse(localStorage.getItem('potes_d') || '{}'));
    } catch (x) {}
  }
  function garde() {
    var j = JSON.stringify(S);
    if (!(N.coffre && N.setCoffre(j)))
      try {
        localStorage.setItem('potes', j);
      } catch (x) {}
  }
  function gardeD() {
    try {
      localStorage.setItem('potes_d', JSON.stringify(D));
    } catch (x) {}
  }
  function jour(t) {
    return Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / J);
  }
  function dit(j) {
    return new Date(j * J + J / 2).toLocaleDateString(LOC, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  }
  function quand(j) {
    var d = jour(Date.now()) - j;
    return d <= 0 ? 'aujourd\u2019hui' : d === 1 ? 'hier' : dit(j);
  }
  function maCle() {
    return Nobl.pub(S.sk);
  }
  function monLien(c) {
    return (
      SITE +
      '#p/' +
      Relais.b64(Nobl.un(maCle() + hexK(S.K))) +
      '/' +
      encodeURIComponent(S.n) +
      (c ? '/' + encodeURIComponent(c) : '')
    );
  }
  function hexK(K) {
    return Nobl.hex(Relais.de64(K));
  }
  function litLien(t) {
    var m = /(?:#|zenith:\/\/)p\/([\w-]{64})\/([^\/\s?#]*)/.exec(t || '');
    if (!m) return null;
    var h = Nobl.hex(Relais.de64(m[1])),
      n = '';
    try {
      n = decodeURIComponent(m[2]);
    } catch (x) {}
    return { p: h.slice(0, 64), K: Relais.b64(Nobl.un(h.slice(64))), n: propreN(n) };
  }
  function propreN(n) {
    return String(n || '')
      .replace(/[\u0000-\u001f<>\u200b-\u200f\u202a-\u202e]/g, '')
      .trim()
      .slice(0, 20);
  }
  /* ── mon profil ── */
  function profil() {
    var o = { v: 1, n: S.n, pt: Jeu.points(), t: {}, s: {}, vt: Hangar.vitr().filter(Boolean), x: {} },
      T = Col.all('t'),
      P = Col.all('s');
    Object.keys(T).forEach(function (i) {
      var c = T[i];
      o.t[i] = [c.n, jour(c.f), Hangar.last(i) || '', c.e || 0];
    });
    Object.keys(P).forEach(function (i) {
      var c = P[i];
      o.s[i] = [c.n, jour(c.f), c.name || '', c.kind || ''];
    });
    /* de quoi dessiner la vitrine et les dernières cartes dans un navigateur, sans l'appli */
    var L = liste(o),
      V = o.vt.length ? o.vt : L.slice().sort(rare).slice(0, 9).map(cle);
    if (!o.vt.length) o.vt = V;
    if (
      S.av &&
      L.some(function (c) {
        return cle(c) === S.av;
      })
    )
      o.av = S.av;
    V.concat(o.av || [], L.slice().sort(recent).slice(0, 12).map(cle)).forEach(function (k) {
      if (o.x[k]) return;
      var c = L.filter(function (c) {
        return cle(c) === k;
      })[0];
      if (c) o.x[k] = [Hangar.pnom(c), Hangar.pimg(c), c.z];
    });
    return o;
  }
  function cle(c) {
    return c.k + '|' + c.id;
  }
  function rare(a, b) {
    return b.z - a.z || b.n - a.n;
  }
  function recent(a, b) {
    return b.j - a.j || b.z - a.z;
  }
  /* cartes d'un profil, prêtes à montrer */
  function liste(o) {
    var R = [];
    if (!o) return R;
    Object.keys(o.t || {}).forEach(function (i) {
      var c = o.t[i];
      if (GLO[i] && Array.isArray(c))
        R.push(
          fini({
            k: 't',
            id: i,
            n: +c[0] || 1,
            j: +c[1] || 0,
            a: /^[A-Z]{3}$/.test(c[2]) ? c[2] : '',
            e: +c[3] || 0,
            z: Jeu.r('t', i),
          }),
        );
    });
    Object.keys(o.s || {}).forEach(function (i) {
      var c = o.s[i];
      if (/^sat:\d{1,6}$/.test(i) && Array.isArray(c))
        R.push(
          fini({
            k: 's',
            id: i,
            n: +c[0] || 1,
            j: +c[1] || 0,
            nm: TN(String(c[2] || '').slice(0, 60)),
            kd: /^[a-z0-9]{1,20}$/i.test(c[3]) ? c[3] : 'satellite',
            z: Jeu.r('s', i, c[3]),
          }),
        );
    });
    return R;
  }
  function fini(c) {
    c.m = Jeu.medN(c.z, c.n);
    return c;
  }
  function moi() {
    return { moi: 1, p: '', n: S.n || 'Moi', d: profil() };
  }
  function amis() {
    return S.L.map(function (a) {
      return { p: a.p, n: (D.p[a.p] || {}).n || a.n || 'Ami', d: D.p[a.p], K: a.K };
    });
  }
  function semaine(L) {
    var j = jour(Date.now()) - 6;
    return L.filter(function (c) {
      return c.j >= j;
    });
  }
  function ptsDe(L) {
    return L.reduce(function (s, c) {
      return s + Jeu.NIV[c.z].x;
    }, 0);
  }
  /* ── échanges ── */
  function envoie(force) {
    if (!S.n || dep) return Promise.resolve();
    var o = profil(),
      h = Nobl.hash(JSON.stringify(o));
    if (!force && S.h === h && Date.now() - (S.t || 0) < 5 * J) return Promise.resolve();
    dep = 1;
    return Relais.chiffre(S.K, o)
      .then(function (c) {
        return Relais.depose(Relais.signe(S.sk, [['d', 'zenith']], c));
      })
      .then(function (n) {
        dep = 0;
        err = n ? '' : 'envoi';
        if (n) {
          S.h = h;
          S.t = Date.now();
          garde();
        }
        ici();
      })
      .catch(function () {
        dep = 0;
        err = 'envoi';
      });
  }
  /* un mot à un ami, chiffré avec sa clé : mon lien (pour qu'il puisse me suivre) et mes bravos */
  function mot(a) {
    if (!S.n) return Promise.resolve();
    var B = (S.b && S.b[a.p]) || {};
    return Relais.chiffre(a.K, { v: 1, n: S.n, l: Relais.b64(Nobl.un(maCle() + hexK(S.K))), b: B })
      .then(function (c) {
        return Relais.depose(
          Relais.signe(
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
  function relis() {
    if (enc || (!S.n && !S.L.length)) return Promise.resolve();
    enc = 1;
    ici();
    var F = [];
    if (S.L.length)
      F.push({
        kinds: [Relais.GENRE],
        authors: S.L.map(function (a) {
          return a.p;
        }),
        '#d': ['zenith'],
      });
    if (S.n) F.push({ kinds: [Relais.GENRE], '#p': [maCle()], limit: 200 });
    return Relais.lit(F)
      .then(function (R) {
        err = R.n ? '' : 'lecture';
        return Promise.all(
          R.L.map(function (v) {
            var a = S.L.filter(function (q) {
                return q.p === v.pubkey;
              })[0],
              d = Relais.nom(v);
            if (d === 'zenith' && a) {
              if (D.p[a.p] && D.p[a.p].at >= v.created_at) return;
              return Relais.dechiffre(a.K, v.content)
                .then(function (o) {
                  if (o && o.v === 1) {
                    o.n = propreN(o.n) || a.n;
                    o.at = v.created_at;
                    D.p[a.p] = o;
                  }
                })
                .catch(function () {});
            }
            if (S.n && d === 'zenith-' + maCle().slice(0, 32) && (S.non || []).indexOf(v.pubkey) < 0) {
              if (D.r[v.pubkey] && D.r[v.pubkey].at >= v.created_at) return;
              return Relais.dechiffre(S.K, v.content)
                .then(function (o) {
                  if (!o || o.v !== 1 || !/^[\w-]{64}$/.test(o.l || '')) return;
                  var q = litLien('#p/' + o.l + '/x');
                  if (q.p !== v.pubkey) return;
                  var B = {};
                  Object.keys(o.b || {})
                    .slice(0, 400)
                    .forEach(function (k) {
                      if (/^[ts]\|[\w:]{2,12}$/.test(k)) B[k] = +o.b[k] || 1;
                    });
                  D.r[v.pubkey] = { n: propreN(o.n) || 'Ami', K: q.K, b: B, at: v.created_at };
                  var su = S.L.filter(function (z) {
                    return z.p === v.pubkey;
                  })[0];
                  if (su && su.K !== q.K) {
                    su.K = q.K;
                    garde();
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
        gardeD();
        badge();
        ici();
      })
      .catch(function () {
        enc = 0;
        err = 'lecture';
        ici();
      });
  }
  var tm;
  function tourne() {
    clearTimeout(tm);
    if (!S.n && !S.L.length) return;
    envoie();
    relis();
  }
  /* ── ce qui est nouveau ── */
  function fil() {
    var R = [];
    amis().forEach(function (a) {
      liste(a.d).forEach(function (c) {
        R.push({ a: a, c: c });
      });
    });
    return R.sort(function (x, y) {
      return recent(x.c, y.c);
    });
  }
  function demandes() {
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
  function bravosDe(k) {
    return Object.keys(D.r)
      .filter(function (p) {
        return D.r[p].b[k];
      })
      .map(function (p) {
        return D.r[p].n;
      });
  }
  function bravosT() {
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
  function neufs() {
    var v = D.vuj || 0;
    return (
      fil().filter(function (x) {
        return x.c.j > v;
      }).length +
      demandes().length +
      bravosT().filter(function (b) {
        return b.t > (D.vub || 0);
      }).length
    );
  }
  function badge() {
    var b = $('amis'),
      n = $('po').hidden ? neufs() : 0;
    if (n) b.dataset.n = n > 99 ? '99' : n;
    else delete b.dataset.n;
  }
  /* ── écrans ── */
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
  function tete(t, r, d) {
    return (
      '<div class="hd">' +
      (r ? '<button class="ic" id="pb" aria-label="Retour">' + RET + '</button>' : '') +
      '<h2 aria-label="' +
      e(t) +
      '"><span class="big" id="ph1"></span></h2>' +
      (d || '') +
      '</div>'
    );
  }
  function pose(t, r, h, d) {
    var p = $('po');
    p.innerHTML = tete(t, r, d) + '<div class="rg sp0">' + h + '</div>';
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
  function ecu(c, n) {
    return (
      '<span class="ecu z' +
      (c ? c.z : 1) +
      '"' +
      (c && c.k === 't' && !Hangar.pimg(c) ? ' data-ph="' + e(c.id) + '"' : '') +
      '>' +
      (c
        ? Hangar.pimg(c)
          ? '<img alt="" loading="lazy" decoding="async" src="' + Hangar.pimg(c) + '">'
          : Hangar.silc(c)
        : '<b>' + e((n || '?').charAt(0).toUpperCase()) + '</b>') +
      '</span>'
    );
  }
  function phare(d) {
    var L = liste(d),
      v = (d && d.vt) || [],
      w =
        d &&
        L.filter(function (c) {
          return cle(c) === d.av;
        })[0],
      c =
        w ||
        L.filter(function (c) {
          return cle(c) === v[0];
        })[0] ||
        L.sort(rare).filter(function (c) {
          return Hangar.pimg(c);
        })[0] ||
        L[0];
    return c || null;
  }
  function mini(c, sous, cls) {
    return Hangar.pcarte(c, sous, cls);
  }
  function pil(a, t, m) {
    return '<button class="pil' + (m ? ' main' : '') + '" data-act="' + a + '">' + t + '</button>';
  }
  function rangee(a, i, max) {
    var L = liste(a.d),
      w = semaine(L),
      p = ptsDe(w);
    return (
      '<button class="ln qpl" data-ami="' +
      a.p +
      '">' +
      (i == null ? '' : '<em class="v qrk' + (i < 3 ? ' r' + (i + 1) : '') + '">' + (i + 1) + '</em>') +
      ecu(phare(a.d), a.n) +
      '<span><b>' +
      e(a.n) +
      (a.moi ? ' <i class="toi">toi</i>' : '') +
      '</b><small>' +
      (a.d
        ? w.length
          ? PHR(w.length > 1 ? '+{0} cartes, {1} points' : '+{0} carte, {1} points', w.length, fr(p))
          : PHR('{0} cartes', fr(L.length))
        : 'En attente de son profil') +
      '</small></span>' +
      CHV +
      '</button>'
    );
  }
  /* ma vitrine, sur l'accueil : les trois premières cartes, en éventail */
  function vitA() {
    var L = liste(profil()),
      V = Hangar.vitr().map(function (k) {
        return (
          k &&
          L.filter(function (c) {
            return cle(c) === k;
          })[0]
        );
      }),
      T = V.filter(Boolean).slice(0, 3);
    while (T.length < 3) T.push(null);
    return (
      '<div class="vac" role="button" tabindex="0" data-act="chg" aria-label="Ma vitrine"><span class="vev">' +
      T.map(function (c) {
        return '<span class="vpl">' + (c ? mini(c) : Hangar.vide) + '</span>';
      }).join('') +
      '</span><span class="vtx"><b>Ma vitrine</b>' +
      CHV +
      '</span></div>'
    );
  }
  function accueil() {
    var p = $('po');
    if (!S.n && !S.L.length) return debut();
    var A = amis(),
      M = S.n ? [moi()] : [],
      T = M.concat(A)
        .map(function (a) {
          return { a: a, s: ptsDe(semaine(liste(a.d))) };
        })
        .sort(function (x, y) {
          return y.s - x.s;
        }),
      dm = demandes(),
      bv = bravosT(),
      F = fil().slice(0, 40),
      U = {};
    M.concat(A).forEach(function (a) {
      liste(a.d).forEach(function (c) {
        U[cle(c)] = 1;
      });
    });
    var un = Object.keys(U).length;
    var h =
      (S.n
        ? ''
        : '<button class="avis" data-act="debut"><span><b>Crée ton pseudo</b><small>Pour que tes amis voient aussi tes cartes.</small></span>' +
          CHV +
          '</button>') +
      dm
        .map(function (q) {
          return (
            '<div class="bx dmd"><b>' +
            PHR('{0} te suit', e(q.n)) +
            '</b><div class="wr"><button class="on" data-oui="' +
            q.p +
            '">' +
            'Suivre aussi' +
            '</button><button data-non="' +
            q.p +
            '">' +
            'Ignorer' +
            '</button></div></div>'
          );
        })
        .join('') +
      vitA() +
      (A.length
        ? '<h3>Cette semaine</h3><div class="bx grl">' +
          T.map(function (t, i) {
            return rangee(t.a, i);
          }).join('') +
          '</div><p class="nt">' +
          PHR('Ensemble, vous avez {0} cartes.', fr(un)) +
          '</p>'
        : (S.n ? '<div class="bx grl">' + rangee(M[0]) + '</div>' : '') +
          '<div class="un1"><b>Ajoute ton premier ami</b><p>Envoie-lui ton lien, ou montre-lui ton code. Vos découvertes arriveront ensuite toutes seules.</p>' +
          pil('lien', 'Ajouter', 1) +
          '</div>') +
      (bv.length
        ? '<h3>Bravos reçus</h3><div class="bx grl">' +
          bv
            .slice(0, 5)
            .map(function (b) {
              var c = maCarte(b.k);
              return c
                ? '<button class="ln" data-mienne="' +
                    e(b.k) +
                    '">' +
                    ecu(c) +
                    '<span><b>' +
                    PHR('{0} te dit bravo', e(b.n)) +
                    '</b><small>' +
                    e(Hangar.pnom(c)) +
                    '</small></span></button>'
                : '';
            })
            .join('') +
          '</div>'
        : '') +
      (F.length
        ? '<h3>Le fil</h3>' + parJour(F)
        : A.length
          ? '<p class="nt">Rien pour l\u2019instant. Les découvertes de tes amis arriveront ici.</p>'
          : '') +
      (enc
        ? '<p class="nt" role="status">Mise à jour\u2026</p>'
        : err
          ? '<p class="nt" role="status">Relais injoignables pour l\u2019instant. Nouvel essai à la prochaine ouverture.</p>'
          : '');
    pose('Amis', 0, h, S.n ? ib('plus', 'lien', 'Ajouter un ami') : '');
    D.vuj = F.length ? Math.max(D.vuj || 0, F[0].c.j) : D.vuj;
    D.vub = Date.now();
    gardeD();
    badge();
  }
  function maCarte(k) {
    return S.n
      ? liste(profil()).filter(function (c) {
          return cle(c) === k;
        })[0]
      : null;
  }
  function parJour(F) {
    return (
      '<div class="qfil">' +
      F.map(function (x) {
        return (
          '<div class="qfi" data-cp="' +
          x.a.p +
          '" data-ck="' +
          e(cle(x.c)) +
          '">' +
          mini(x.c) +
          '<span class="ft1"><span><b>' +
          e(x.a.n) +
          '</b><small>' +
          quand(x.c.j) +
          '</small></span>' +
          bouton(x.a.p, cle(x.c)) +
          '</span></div>'
        );
      }).join('') +
      '</div>'
    );
  }
  function bouton(p, k) {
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
          '" aria-label="Bravo">' +
          BR +
          '</button>'
      : '';
  }
  function debut() {
    pose(
      'Amis',
      S.L.length ? 1 : 0,
      vitA() +
        '<p class="txt0"><b>Montre ce que tu captes, regarde ce que trouvent tes amis.</b></p><div class="lig"><input class="cle" id="pn" maxlength="20" autocomplete="off" placeholder="Ton pseudo" aria-label="Ton pseudo"><button class="pil main" id="pc">' +
        (S.n ? 'Enregistrer' : 'Créer') +
        '</button></div><p class="txt0">Tes amis voient ton pseudo, tes cartes, le jour où tu les as eues et ta vitrine. Jamais ta position, ni l\u2019heure ou la distance d\u2019un passage. Pas de compte : le profil est chiffré et passe par des relais publics gratuits.</p>',
    );
    $('pc').onclick = function () {
      var n = propreN($('pn').value);
      if (n.length < 2) {
        ZENITH.toast('Deux lettres au moins');
        return;
      }
      if (!S.sk) {
        S.sk = Nobl.hex(Relais.hasard(32));
        S.K = Relais.b64(Relais.hasard(16));
      }
      S.n = n;
      S.h = '';
      garde();
      st = [];
      accueil();
      envoie(true).then(function () {
        S.L.forEach(mot);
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
  function lienP(t) {
    pose(
      'Ajouter un ami',
      1,
      (S.n
        ? '<div class="qrb">' +
          qr(monLien()) +
          '<b>' +
          e(S.n) +
          '</b><div class="wr"><button class="pil main" id="pe">Envoyer mon lien</button><button class="pil" id="pk">Copier</button></div></div>'
        : '') +
        '<h3>Son lien</h3><div class="lig"><input class="cle" id="pl0" autocomplete="off" autocapitalize="none" placeholder="Colle le lien d\u2019un ami" aria-label="Son lien" value="' +
        e(t || '') +
        '"><button class="pil main" id="pa">Ajouter</button></div>' +
        (S.n
          ? '<p class="txt0">Ton ami vise ton code avec l\u2019appareil photo de son téléphone. Sans l\u2019appli, le lien montre ta vitrine dans le navigateur : qui l\u2019a peut la voir.</p>'
          : ''),
    );
    $('pa').onclick = function () {
      ajoute(litLien($('pl0').value));
    };
    if (!S.n) return;
    $('pe').onclick = function () {
      partage(PHR('Regarde ce que j\u2019ai capté dans le ciel : {0}', monLien()));
    };
    $('pk').onclick = function () {
      if (N.copie) N.copie(monLien());
      ZENITH.toast('Lien copié');
    };
  }
  function partage(t) {
    if (N.partage) N.partage(t);
    else if (navigator.share) navigator.share({ text: t }).catch(function () {});
  }
  function ajoute(q) {
    if (!q) {
      ZENITH.toast('Ce lien n\u2019est pas un profil Zénith');
      return;
    }
    if (S.sk && q.p === maCle()) {
      ZENITH.toast('C\u2019est ton propre lien');
      return;
    }
    var a = S.L.filter(function (x) {
      return x.p === q.p;
    })[0];
    if (!a) {
      a = { p: q.p, K: q.K, n: q.n || 'Ami', t: Date.now() };
      S.L.push(a);
    } else a.K = q.K;
    S.non = (S.non || []).filter(function (p) {
      return p !== q.p;
    });
    garde();
    st = [{ k: 'ami', p: a.p }];
    montre();
    relis();
    mot(a);
  }
  var VUE = 'vit';
  function amiP(s) {
    var a = s.p
      ? amis().filter(function (x) {
          return x.p === s.p;
        })[0]
      : moi();
    if (!a) {
      st = [];
      return accueil();
    }
    var L = liste(a.d),
      n = Jeu.niveau((a.d && +a.d.pt) || 0),
      me = a.moi;
    if (!a.d)
      return pose(
        a.n,
        1,
        '<p class="txt0">' +
          (enc
            ? 'Recherche de son profil\u2026'
            : 'Son profil n\u2019est pas encore arrivé. Il viendra dès que son téléphone l\u2019aura envoyé.') +
          '</p><div class="wr"><button data-ote="' +
          a.p +
          '">Ne plus suivre</button></div>',
      );
    var vt = (a.d.vt || [])
        .map(function (k) {
          return L.filter(function (c) {
            return cle(c) === k;
          })[0];
        })
        .filter(Boolean),
      V = me ? 'vit' : VUE,
      h =
        '<div class="pfl">' +
        (me ? '<button class="pfb" data-act="avc" aria-label="Choisir mon image de profil">' : '') +
        ecu(phare(a.d), a.n) +
        (me
          ? '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg></i></button>'
          : '') +
        '<span class="nt1"><b>' +
        PHR('{0}, niveau {1}', e(n.rang), n.n) +
        '</b><small>' +
        PHR('{0} cartes, {1} points', fr(L.length), fr(+a.d.pt || 0)) +
        '</small></span></div>';
    if (!me)
      h +=
        '<div class="opt pog">' +
        [
          ['vit', 'Vitrine'],
          ['cmp', 'Comparer'],
          ['tout', 'Ses cartes'],
        ]
          .map(function (v) {
            return '<button data-vue="' + v[0] + '" class="' + (V === v[0] ? 'on' : '') + '">' + v[1] + '</button>';
          })
          .join('') +
        '</div>';
    if (V === 'vit')
      h +=
        '<div class="vgr">' +
        vt
          .map(function (c) {
            return '<div class="vpl">' + carteB(a, c) + '</div>';
          })
          .join('') +
        '</div>' +
        (me
          ? ''
          : '<h3>Dernières découvertes</h3><div class="gr g3">' +
            L.slice()
              .sort(recent)
              .slice(0, 6)
              .map(function (c) {
                return carteB(a, c, quand(c.j));
              })
              .join('') +
            '</div>');
    else if (V === 'tout')
      h +=
        '<div class="gr g3">' +
        L.sort(rare)
          .slice(0, 120)
          .map(function (c) {
            return carteB(a, c);
          })
          .join('') +
        '</div>';
    else h += compare(a, L);
    if (!me) h += '<div class="wr fin1"><button data-ote="' + a.p + '">Ne plus suivre</button></div>';
    pose(a.n, 1, h, me ? ib('mont', 'mvit', 'Montrer ma vitrine') + ib('reg', 'reg', 'Réglages du profil') : '');
  }
  function regP() {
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
    pose(
      'Profil',
      1,
      '<div class="bx grl">' +
        l('avc', 'Image de profil', 'Une de tes cartes') +
        l('chg', 'Mes cartes en vitrine', PHR('{0} cartes', Hangar.vitr().filter(Boolean).length)) +
        l('nom', 'Pseudo', e(S.n)) +
        l('nlien', 'Changer de lien', 'L\u2019ancien ne marchera plus') +
        l('fin', 'Supprimer mon profil') +
        '</div>',
    );
  }
  /* image de profil : un appareil débloqué, en 3D */
  function avatarP() {
    var L = liste(profil()).sort(rare),
      k = cle(phare(profil()) || {});
    pose(
      'Image de profil',
      1,
      L.length
        ? '<div class="avg">' +
            L.map(function (c) {
              return (
                '<button data-av="' +
                e(cle(c)) +
                '" aria-pressed="' +
                (cle(c) === k) +
                '">' +
                ecu(c) +
                '<small>' +
                e(Hangar.pnom(c)) +
                '</small></button>'
              );
            }).join('') +
            '</div>'
        : '<p class="nt">Tes cartes arriveront ici dès la première.</p>',
    );
  }
  function carteB(a, c, s) {
    return '<div class="qfi" data-cp="' + a.p + '" data-ck="' + e(cle(c)) + '">' + mini(c, s) + '</div>';
  }
  /* le duel : par rareté, puis ce que l'un a et pas l'autre, puis qui l'a eue en premier */
  function compare(a, L) {
    var M = liste(profil()),
      A = {},
      B = {};
    M.forEach(function (c) {
      A[cle(c)] = c;
    });
    L.forEach(function (c) {
      B[cle(c)] = c;
    });
    var lui = L.filter(function (c) {
        return !A[cle(c)];
      }).sort(rare),
      seul = M.filter(function (c) {
        return !B[cle(c)];
      }).sort(rare),
      com = M.filter(function (c) {
        return B[cle(c)];
      }),
      p1 = 0,
      p2 = 0;
    com.forEach(function (c) {
      var d = B[cle(c)];
      if (c.j < d.j) p1++;
      else if (d.j < c.j) p2++;
    });
    function barre(t, x, y, z) {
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
      ecu(phare(profil()), S.n || 'Moi') +
      '<b>' +
      (S.n ? e(S.n) : 'Moi') +
      '</b></span><span>' +
      ecu(phare(a.d), a.n) +
      '<b>' +
      e(a.n) +
      '</b></span></div>' +
      barre('Cartes', M.length, L.length) +
      barre('Points', Jeu.points(), +a.d.pt || 0);
    for (var z = 6; z > 1; z--) {
      var f = function (c) {
          return c.z === z;
        },
        x = M.filter(f).length,
        y = L.filter(f).length;
      if (x + y) h += barre(Jeu.NIV[z].n, x, y, z);
    }
    h += barre('Eues en premier', p1, p2);
    function bloc(t, Q, q) {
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
                return carteB(q, c);
              })
              .join('') +
            '</div>'
          : '<p class="nt">Aucune.</p>')
      );
    }
    return h + bloc(PHR('{0} l\u2019a, pas toi', e(a.n)), lui, a) + bloc('Toi seul l\u2019as', seul, { p: '' });
  }
  /* une carte d'un ami en grand */
  function carteP(s) {
    var a = s.p
        ? amis().filter(function (x) {
            return x.p === s.p;
          })[0]
        : moi(),
      c =
        a &&
        liste(a.d).filter(function (c) {
          return cle(c) === s.c;
        })[0];
    if (!c) {
      st.pop();
      return montre();
    }
    var m = S.n || 1 ? Col.get(c.k, c.id) : null,
      mj = m ? jour(m.f) : 0,
      bv = a.moi ? bravosDe(s.c) : [];
    pose(
      Hangar.pnom(c),
      1,
      '<div class="gde">' +
        mini(c) +
        '</div><div class="bx grl"><div class="ln"><span><b>' +
        (a.moi ? 'Eue' : PHR('Eue par {0}', e(a.n))) +
        '</b><small>' +
        quand(c.j) +
        '</small></span></div><div class="ln"><span><b>Croisée</b><small>' +
        PHR(c.n > 1 ? '{0} fois' : 'une fois', fr(c.n)) +
        '</small></span></div>' +
        (a.moi
          ? ''
          : '<div class="ln"><span><b>Toi</b><small>' +
            (m
              ? mj < c.j
                ? PHR('Tu l\u2019as eue avant, {0}', quand(mj))
                : mj === c.j
                  ? 'Eue le même jour'
                  : PHR('Tu l\u2019as eue après, {0}', quand(mj))
              : 'Pas encore dans ta collection') +
            '</small></span></div>') +
        (bv.length ? '<div class="ln"><span><b>Bravos</b><small>' + e(bv.join(', ')) + '</small></span></div>' : '') +
        '</div>' +
        (a.moi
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
              (S.b && S.b[a.p] && S.b[a.p][s.c] ? 'Bravo envoyé' : 'Bravo') +
              '</span></button>'
            : ''),
      a.moi
        ? '<button class="ic aic" data-montre="' +
            e(s.c) +
            '" aria-label="Montrer cette carte"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
            IA.mont +
            '"/></svg></button>'
        : '',
    );
  }
  /* ── image à envoyer ── */
  function affiche(c, L) {
    var h = $('af'),
      z = c ? c.z : L[0] ? L[0].z : 3,
      n = Carte.N[z];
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
      (S.n
        ? e(c ? PHR('Capté par {0}', S.n) : PHR('La vitrine de {0}', S.n))
        : c
          ? 'Capté au-dessus de moi'
          : 'Ma vitrine') +
      '</b><small>' +
      (c
        ? e(dit(c.j) + ' ' + new Date(c.j * J).getUTCFullYear())
        : PHR(
            '{0} cartes, {1} points',
            fr(Object.keys(Col.all('t')).length + Object.keys(Col.all('s')).length),
            fr(Jeu.points()),
          )) +
      '</small></div></div><div class="afb"><button class="pil" id="ax">Fermer</button><button class="pil main" id="ae">Envoyer</button></div>';
    photos(h);
    $('ax').onclick = ferme;
    $('ae').onclick = function () {
      var b = h.querySelector('.afc').getBoundingClientRect(),
        r = window.devicePixelRatio || 1,
        t = S.n ? PHR('Regarde ce que j\u2019ai capté dans le ciel : {0}', monLien(c ? cle(c) : '')) : '';
      if (N.partageImage)
        N.partageImage(
          Math.round(b.left * r),
          Math.round(b.top * r),
          Math.round(b.width * r),
          Math.round(b.height * r),
          t,
        );
      else partage(t);
    };
    if (S.n) envoie();
  }
  function ferme() {
    if ($('af').hidden) return false;
    $('af').hidden = true;
    $('af').innerHTML = '';
    return true;
  }
  function montrer(k, id) {
    var c = liste(profil()).filter(function (c) {
      return c.k === k && c.id === id;
    })[0];
    if (c) affiche(c);
  }
  function montrerV() {
    var o = profil(),
      L = liste(o);
    affiche(
      null,
      o.vt
        .map(function (k) {
          return L.filter(function (c) {
            return cle(c) === k;
          })[0];
        })
        .filter(Boolean),
    );
  }
  /* pas de modèle 3D : la photo du modèle, comme dans le Hangar */
  var PH = {},
    PHF = Promise.resolve();
  function photos(o) {
    (o || $('po')).querySelectorAll('.kc[data-ph],.ecu[data-ph]').forEach(function (b) {
      var t = b.dataset.ph;
      b.removeAttribute('data-ph');
      function met(u) {
        var w = b.querySelector('.sil');
        if (w && u)
          w.outerHTML = b.classList.contains('ecu')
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
  function montre() {
    var s = st[st.length - 1],
      p = $('po');
    p.hidden = false;
    if (!s) accueil();
    else if (s.k === 'ami') amiP(s);
    else if (s.k === 'carte') carteP(s);
    else if (s.k === 'lien') lienP();
    else if (s.k === 'avc') avatarP();
    else if (s.k === 'reg') regP();
    else if (s.k === 'debut') debut();
    ZENITH.paint();
  }
  function ici() {
    var a = document.activeElement;
    if ($('po').hidden || (a && a.tagName === 'INPUT')) return;
    var y = $('po').scrollTop,
      k = (st[st.length - 1] || {}).k;
    if (k && k !== 'ami') return;
    montre();
    $('po').scrollTop = y;
  }
  function va(s) {
    s.y = $('po').scrollTop;
    st.push(s);
    montre();
    $('po').scrollTop = 0;
  }
  function back() {
    if (ferme()) return true;
    if ($('po').hidden) return false;
    var s = st.pop();
    if (!s) {
      close();
      return true;
    }
    montre();
    $('po').scrollTop = s.y || 0;
    return true;
  }
  function open() {
    st = [];
    montre();
    $('po').scrollTop = 0;
    if (Date.now() - (D.lu || 0) > 6e4) tourne();
  }
  function close() {
    ferme();
    $('po').hidden = true;
    $('po').innerHTML = '';
    ZENITH.paint();
    badge();
    setTimeout(ZENITH.montre, 250);
  }
  function lien(t) {
    ajoute(litLien(t));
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
      garde();
      b.classList.toggle('on', !!B[d.bk]);
      b.setAttribute('aria-pressed', !!B[d.bk]);
      if (b.classList.contains('brg')) b.querySelector('span').textContent = B[d.bk] ? 'Bravo envoyé' : 'Bravo';
      if (B[d.bk] && N.vibe) N.vibe('0,14,40,20');
      clearTimeout(a.x);
      a.x = setTimeout(function () {
        delete a.x;
        mot(a);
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
      garde();
      if (N.vibe) N.vibe('0,14');
      back();
      envoie(true);
    } else if (d.act === 'mvit') montrerV();
    else if (d.act === 'chg') {
      close();
      Hangar.open({ vit: 1 });
    } else if (d.act === 'nlien') {
      if (!sur(b, 'Touche encore : l\u2019ancien lien ne marchera plus')) return;
      var K0 = S.K;
      S.K = Relais.b64(Relais.hasard(16));
      S.h = '';
      garde();
      envoie(true);
      S.L.forEach(mot);
      ZENITH.toast('Nouveau lien prêt. Ceux que tu suis le reçoivent tout seuls.');
    } else if (d.act === 'fin') {
      if (!sur(b, 'Touche encore pour supprimer')) return;
      Relais.depose(Relais.signe(S.sk, [['d', 'zenith']], '')).catch(function () {});
      S.L.forEach(function (a) {
        Relais.depose(
          Relais.signe(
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
      garde();
      st = [];
      montre();
      ZENITH.toast('Profil supprimé');
    } else if (d.oui) {
      var q = D.r[d.oui];
      ajoute({ p: d.oui, K: q.K, n: q.n });
    } else if (d.non) {
      S.non = (S.non || []).concat(d.non);
      delete D.r[d.non];
      garde();
      gardeD();
      montre();
    } else if (d.ote) {
      if (!sur(b, 'Touche encore pour ne plus suivre')) return;
      S.L = S.L.filter(function (a) {
        return a.p !== d.ote;
      });
      delete D.p[d.ote];
      garde();
      gardeD();
      st = [];
      montre();
    } else if (d.vue) {
      VUE = d.vue;
      montre();
    } else if (d.montre) {
      var k = d.montre.split('|');
      montrer(k[0], k[1]);
    } else if (d.mienne) va({ k: 'carte', p: '', c: d.mienne });
    else if (d.ami !== undefined) va({ k: 'ami', p: d.ami });
    else {
      var f = b.closest('.qfi');
      if (f) va({ k: 'carte', p: f.dataset.cp, c: f.dataset.ck });
    }
  });
  function sur(b, t) {
    if (b.dataset.sur) return true;
    b.dataset.sur = 1;
    var x = b.innerHTML,
      q = b.querySelector('b') || b;
    q.textContent = t;
    setTimeout(function () {
      if (b.isConnected) {
        delete b.dataset.sur;
        b.innerHTML = x;
      }
    }, 4000);
    return false;
  }
  charge();
  badge();
  setTimeout(tourne, 6000);
  setInterval(function () {
    if (!document.hidden && S.n) envoie();
  }, 6e4);
  /* onglet ouvert : les cartes des amis arrivent toutes seules */ setInterval(function () {
    var a = document.activeElement;
    if (!document.hidden && !$('po').hidden && !(a && a.tagName === 'INPUT') && Date.now() - (D.lu || 0) > 55e3)
      relis();
  }, 2e4);
  return {
    open: open,
    close: close,
    back: back,
    lien: lien,
    montrer: montrer,
    montrerV: montrerV,
    profil: profil,
    liste: liste,
    relis: relis,
    envoie: envoie,
    etat: function () {
      return { S: S, D: D, err: err };
    },
  };
})();
