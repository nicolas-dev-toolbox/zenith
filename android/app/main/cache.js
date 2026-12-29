/* Answers kept on the phone for a while. */

/* A rejected picture must not come back from the cache either. */
export function photoGet(k, ms) {
  var c = cacheGet(k, ms);
  return c && c.src && Rejected.non(c.src) ? null : c;
}

export function isGood(o) {
  if (Rejected.non(o.src)) throw 0;
  return o;
}

export function cacheGet(k, ms) {
  try {
    var o = JSON.parse(localStorage.getItem(k));
    return o && Date.now() - o.t < ms ? o.v : null;
  } catch (e) {
    return null;
  }
}

export function cachePut(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify({ t: Date.now(), v: v }));
  } catch (e) {
    if (/quota/i.test(e.name)) {
      Object.keys(localStorage).forEach(function (q) {
        if (/^(c3|c4|cm|w3|ac|acx|md):/.test(q)) localStorage.removeItem(q);
      });
      try {
        localStorage.setItem(k, JSON.stringify({ t: Date.now(), v: v }));
      } catch (f) {}
    }
  }
}
