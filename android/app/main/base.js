/* Page elements and shortcuts used everywhere. */

export var byId = function (i) {
  return document.getElementById(i);
};
export var canvas = byId('cv');
export var ctx = canvas.getContext('2d');
export var native = window.N;
export function escapeHtml(s) {
  return clean(String(s == null ? '' : s)).replace(/[&<>"']/g, function (c) {
    return '&#' + c.charCodeAt(0) + ';';
  });
}

export function formatNumber(n, d) {
  return Number(n).toLocaleString(LOC, { maximumFractionDigits: d || 0 });
}

var toastTimer;
window.__toast = toast;

export function toast(s, f) {
  if (!byId('hg').hidden && / rv/.test(byId('hg').className)) return;
  var t = byId('toast');
  t.onclick = function () {
    t.classList.remove('show');
    if (f && byId('hg').hidden && byId('set').hidden) f();
  };
  t.textContent = s;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    function () {
      t.classList.remove('show');
    },
    s.length > 70 ? 5200 : 3200,
  );
}

/* One reading at a time; after a failure the attempts are spaced out and go through the other source, so as not to be refused. */
/* Aircraft services, by order of preference (same list in the background watch). No key, except FlyItalyADSB (free key, in the settings). Budgets and pauses are handled natively; code -1 = request held back, nothing was sent.
     Removed: airplanes.live (closed to the public since August 2026) and ADSB One (refuses everybody with a 403, checked on 2026-12-29). */
export function dialog(q, km, f) {
  var a = km / 111,
    o = a / Math.cos(q[0] / 57.2958);
  return f((+q[0] - a).toFixed(2), (+q[1] - o).toFixed(2), (+q[0] + a).toFixed(2), (+q[1] + o).toFixed(2));
}
