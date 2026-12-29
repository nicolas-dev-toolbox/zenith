/* Le pont N, comme sur Android. iOS n'a pas d'appel direct : ceux qui rendent une valeur passent par prompt(), que l'appli intercepte et à qui elle répond aussitôt ; les autres sont des messages. */
(function () {
  var P = window.prompt.bind(window),
    M = window.webkit.messageHandlers.zenith,
    N = { ios: true };
  'getCfg setCfg getModels services hasFi setFi avanceModels getCol setCol veille takeGap takeCaught tracks connus takeTarget lastPos inset decl focal coffre setCoffre repris langTel health muet demute majEtat'
    .split(' ')
    .forEach(function (k) {
      N[k] = function () {
        var r = P('zenith:' + k, JSON.stringify([].slice.call(arguments)));
        return r == null ? '' : JSON.parse(r);
      };
    });
  'get leve syncModels follow bars askAlways details askCamera vibe buzz copie partage partageImage sauve ouvreCopie open askNotif appSettings testNotif'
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
