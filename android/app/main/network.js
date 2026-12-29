/* Requests, sent by the native side. */
import { native } from './base.js';

/* ── pont natif ── */
var callbacks = {};
var callId = 0;
window.__cb = function (i, c, t) {
  var f = callbacks[i];
  delete callbacks[i];
  if (c > 0) lastNet = Date.now();
  if (f) f(c, t);
};

export var lastNet = 0;
export function httpGet(url) {
  return new Promise(function (ok, ko) {
    var i = ++callId;
    callbacks[i] = function (c, t) {
      c === 200 ? ok(t) : ko(c);
    };
    native.get(i, url);
  });
}

export function httpGetJson(u) {
  return httpGet(u).then(function (t) {
    return /[\u00c2-\u00c5]|&[a-z#]|\\u00c[2-5]/.test(t)
      ? JSON.parse(t, function (k, v) {
          return clean(v);
        })
      : JSON.parse(t);
  });
}
