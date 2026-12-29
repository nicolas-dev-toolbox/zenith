/* Relais publics Nostr : on dépose un texte chiffré et signé, on le relit. Aucun compte, aucun serveur à nous. Sert à l'appli et à la page web (docs/). */
var Relais = (function () {
  var U = window.__relais || [
    'wss://relay.damus.io',
    'wss://relay.primal.net',
    'wss://relay.ditto.pub',
    'wss://relay.coinos.io',
    'wss://nos.lol',
    'wss://offchain.pub',
  ];
  var GENRE = 30078; /* donnée d'application, remplacée par la suivante du même auteur et du même nom (NIP-78) */
  function b64(u) {
    var s = '';
    for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function de64(s) {
    return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) {
      return c.charCodeAt(0);
    });
  }
  function hasard(n) {
    return crypto.getRandomValues(new Uint8Array(n));
  }
  function flux(u, f) {
    return new Response(new Blob([u]).stream().pipeThrough(f)).arrayBuffer().then(function (b) {
      return new Uint8Array(b);
    });
  }
  function cle(K, q) {
    return crypto.subtle.importKey('raw', de64(K), 'AES-GCM', false, [q]);
  }
  /* objet → comprimé, chiffré (AES-GCM, clé de 16 octets en base 64) */
  function chiffre(K, o) {
    return flux(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate')).then(function (z) {
      return cle(K, 'encrypt').then(function (c) {
        var iv = hasard(12);
        return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, c, z).then(function (b) {
          var r = new Uint8Array(12 + b.byteLength);
          r.set(iv);
          r.set(new Uint8Array(b), 12);
          return b64(r);
        });
      });
    });
  }
  function dechiffre(K, s) {
    if (typeof s !== 'string' || s.length > 300000) return Promise.reject();
    var u = de64(s);
    return cle(K, 'decrypt')
      .then(function (c) {
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, c, u.subarray(12));
      })
      .then(function (b) {
        return flux(new Uint8Array(b), new DecompressionStream('deflate'));
      })
      .then(function (z) {
        if (z.length > 2e6) throw 0;
        return JSON.parse(new TextDecoder().decode(z));
      });
  }
  function signe(sk, tags, txt) {
    var e = { pubkey: Nobl.pub(sk), created_at: Math.floor(Date.now() / 1000), kind: GENRE, tags: tags, content: txt };
    e.id = empreinte(e);
    e.sig = Nobl.sign(e.id, sk);
    return e;
  }
  function empreinte(e) {
    return Nobl.hash(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]));
  }
  function vrai(e) {
    return (
      e &&
      e.kind === GENRE &&
      /^[0-9a-f]{64}$/.test(e.pubkey || '') &&
      empreinte(e) === e.id &&
      Nobl.ok(e.sig, e.id, e.pubkey)
    );
  }
  function nom(e) {
    var t = (e.tags || []).filter(function (t) {
      return t[0] === 'd';
    })[0];
    return t ? t[1] : '';
  }
  /* un relais : ouvre, parle, ferme. Jamais plus de ms millisecondes. */
  function parle(u, dire, ecoute, ms) {
    return new Promise(function (fin) {
      var w,
        f = false,
        T;
      function clos(v) {
        if (f) return;
        f = true;
        clearTimeout(T);
        try {
          w.close();
        } catch (e) {}
        fin(v);
      }
      T = setTimeout(function () {
        clos(false);
      }, ms);
      try {
        w = new WebSocket(u);
      } catch (e) {
        return clos(false);
      }
      w.onopen = function () {
        dire(w);
      };
      w.onmessage = function (m) {
        var j;
        try {
          j = JSON.parse(m.data);
        } catch (e) {
          return;
        }
        var r = ecoute(j, w);
        if (r !== undefined) clos(r);
      };
      w.onerror = w.onclose = function () {
        clos(false);
      };
    });
  }
  /* dépose sur tous les relais ; rend le nombre de ceux qui ont accepté */
  function depose(e) {
    return Promise.all(
      U.map(function (u) {
        return parle(
          u,
          function (w) {
            w.send(JSON.stringify(['EVENT', e]));
          },
          function (j) {
            if (j[0] === 'OK' && j[1] === e.id) return !!j[2];
          },
          9000,
        );
      }),
    ).then(function (R) {
      return R.filter(Boolean).length;
    });
  }
  /* demande à tous ; garde, par auteur et par nom, le plus récent dont la signature est bonne. n = relais qui ont répondu */
  function lit(filtres) {
    var M = {},
      n = 0;
    return Promise.all(
      U.map(function (u) {
        return parle(
          u,
          function (w) {
            w.send(JSON.stringify(['REQ', 'z'].concat(filtres)));
          },
          function (j) {
            if (j[0] === 'EVENT' && j[2]) {
              var e = j[2],
                k = e.pubkey + '|' + nom(e);
              if ((!M[k] || M[k].created_at < e.created_at) && e.created_at < Date.now() / 1000 + 600 && vrai(e))
                M[k] = e;
            } else if (j[0] === 'EOSE' || j[0] === 'CLOSED') {
              if (j[0] === 'EOSE') n++;
              return true;
            }
          },
          8000,
        );
      }),
    ).then(function () {
      return {
        n: n,
        L: Object.keys(M).map(function (k) {
          return M[k];
        }),
      };
    });
  }
  return {
    U: U,
    GENRE: GENRE,
    b64: b64,
    de64: de64,
    hasard: hasard,
    chiffre: chiffre,
    dechiffre: dechiffre,
    signe: signe,
    depose: depose,
    lit: lit,
    nom: nom,
  };
})();
