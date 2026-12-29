/* The N bridge, as on Android. iOS has no direct call: those that return a value go through prompt(), which the app intercepts and answers at once; the others are messages. */
(function () {
  var P = window.prompt.bind(window),
    M = window.webkit.messageHandlers.zenith,
    N = { ios: true };
  'getCfg setCfg getModels services hasFi setFi modelsProgress getCol setCol watchStats takeGap takeCaught tracks knownTypes takeTarget lastPos inset declination focal vault setVault takeRestored phoneLanguage health mutedUntil unmute updateState'
    .split(' ')
    .forEach(function (k) {
      N[k] = function () {
        var r = P('zenith:' + k, JSON.stringify([].slice.call(arguments)));
        return r == null ? '' : JSON.parse(r);
      };
    });
  'get retryServices syncModels follow bars askAlways details askCamera vibe buzz copyText shareText shareImage saveBackup openBackup open askNotif appSettings testNotif'
    .split(' ')
    .forEach(function (k) {
      N[k] = function () {
        M.postMessage([k].concat([].slice.call(arguments)));
      };
    });
  var rot = '';
  window.__rot = function (s) {
    rot = s;
  };
  N.sensors = function (on) {
    if (!on) rot = '';
    M.postMessage(['sensors', !!on]);
  };
  N.rot = function () {
    return rot;
  };
  window.N = N;
})();
