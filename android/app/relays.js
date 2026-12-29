/* Public Nostr relays: we drop an encrypted, signed text and read it back. No account, no server of ours. Used by the app and the web page (docs/). */
var Relays = (function () {
  var RELAYS = window.__relais || [
    'wss://relay.damus.io',
    'wss://relay.primal.net',
    'wss://relay.ditto.pub',
    'wss://relay.coinos.io',
    'wss://nos.lol',
    'wss://offchain.pub',
  ];
  var EVENT_KIND = 30078; /* Application data, replaced by the next one from the same author with the same name (NIP-78). */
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
  function randomBytes(n) {
    return crypto.getRandomValues(new Uint8Array(n));
  }
  function flux(u, f) {
    return new Response(new Blob([u]).stream().pipeThrough(f)).arrayBuffer().then(function (b) {
      return new Uint8Array(b);
    });
  }
  function key(K, q) {
    return crypto.subtle.importKey('raw', de64(K), 'AES-GCM', false, [q]);
  }
  /* object → compressed, encrypted (AES-GCM, 16-byte key in base 64) */
  function encryptText(K, o) {
    return flux(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate')).then(function (z) {
      return key(K, 'encrypt').then(function (c) {
        var iv = randomBytes(12);
        return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, c, z).then(function (b) {
          var r = new Uint8Array(12 + b.byteLength);
          r.set(iv);
          r.set(new Uint8Array(b), 12);
          return b64(r);
        });
      });
    });
  }
  function decryptText(K, s) {
    if (typeof s !== 'string' || s.length > 300000) return Promise.reject();
    var u = de64(s);
    return key(K, 'decrypt')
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
  function signEvent(sk, tags, txt) {
    var e = {
      pubkey: Nobl.pub(sk),
      created_at: Math.floor(Date.now() / 1000),
      kind: EVENT_KIND,
      tags: tags,
      content: txt,
    };
    e.id = fingerprint(e);
    e.sig = Nobl.sign(e.id, sk);
    return e;
  }
  function fingerprint(e) {
    return Nobl.hash(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]));
  }
  function real(e) {
    return (
      e &&
      e.kind === EVENT_KIND &&
      /^[0-9a-f]{64}$/.test(e.pubkey || '') &&
      fingerprint(e) === e.id &&
      Nobl.ok(e.sig, e.id, e.pubkey)
    );
  }
  function userName(e) {
    var t = (e.tags || []).filter(function (t) {
      return t[0] === 'd';
    })[0];
    return t ? t[1] : '';
  }
  /* One relay: opens, talks, closes. Never more than ms milliseconds. */
  function talk(address, say, listener, timeout) {
    return new Promise(function (finish) {
      var socket,
        f = false,
        T;
      function closeSocket(v) {
        if (f) return;
        f = true;
        clearTimeout(T);
        try {
          socket.close();
        } catch (e) {}
        finish(v);
      }
      T = setTimeout(function () {
        closeSocket(false);
      }, timeout);
      try {
        socket = new WebSocket(address);
      } catch (e) {
        return closeSocket(false);
      }
      socket.onopen = function () {
        say(socket);
      };
      socket.onmessage = function (m) {
        var j;
        try {
          j = JSON.parse(m.data);
        } catch (e) {
          return;
        }
        var r = listener(j, socket);
        if (r !== undefined) closeSocket(r);
      };
      socket.onerror = socket.onclose = function () {
        closeSocket(false);
      };
    });
  }
  /* Drops on every relay; returns the number of those that accepted. */
  function publish(e) {
    return Promise.all(
      RELAYS.map(function (u) {
        return talk(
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
  /* Asks all of them; keeps, per author and name, the most recent one with a valid signature. n = relays that answered. */
  function lit(filters) {
    var messages = {},
      answered = 0;
    return Promise.all(
      RELAYS.map(function (u) {
        return talk(
          u,
          function (w) {
            w.send(JSON.stringify(['REQ', 'z'].concat(filters)));
          },
          function (j) {
            if (j[0] === 'EVENT' && j[2]) {
              var e = j[2],
                k = e.pubkey + '|' + userName(e);
              if (
                (!messages[k] || messages[k].created_at < e.created_at) &&
                e.created_at < Date.now() / 1000 + 600 &&
                real(e)
              )
                messages[k] = e;
            } else if (j[0] === 'EOSE' || j[0] === 'CLOSED') {
              if (j[0] === 'EOSE') answered++;
              return true;
            }
          },
          8000,
        );
      }),
    ).then(function () {
      return {
        n: answered,
        L: Object.keys(messages).map(function (k) {
          return messages[k];
        }),
      };
    });
  }
  return {
    U: RELAYS,
    EVENT_KIND: EVENT_KIND,
    b64: b64,
    de64: de64,
    randomBytes: randomBytes,
    encryptText: encryptText,
    decryptText: decryptText,
    signEvent: signEvent,
    publish: publish,
    lit: lit,
    userName: userName,
  };
})();
