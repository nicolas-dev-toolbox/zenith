/**
 * Swaps a still picture for the turning 3D model, after a short calm.
 * Cards and the Sky screen share this code: same delay, same retries, same handling of a canvas taken by another view.
 */
var LiveView = (function () {
  'use strict';

  var CALM_MS = 700; // stillness before the model replaces its picture
  var RETRY_MS = 400; // the 3D engine or the screen was busy: look again

  /**
   * @param {object} host
   * @param {function(): Element} host.box      where the canvas goes
   * @param {function(): boolean} host.isAlive  false once the screen is gone: everything stops for good
   * @param {function(): boolean} host.isReady  false while something else needs the screen: try again later
   * @param {function(boolean)=} host.onLive    called when the model appears (true) or leaves (false)
   */
  function create(host) {
    var player = { host: host };

    player.target = null; // {key, load, wait}
    player.status = 'idle'; // idle, loading, live, failed
    player.timer = 0;

    return {
      /**
       * Declares what to show. Safe to call on every refresh: nothing happens while the key stays the same.
       * @param {string} key
       * @param {function(): ({def: object, file: string, light: object, options: object}|null)} load
       * @param {(number|false)=} wait  milliseconds before starting (default: the calm), false to start only on request
       */
      show: function (key, load, wait) {
        if (player.target && player.target.key === key) {
          player.target.load = load;
          if (player.status === 'live' && !player.host.box().querySelector('canvas')) lost(player);
          return;
        }
        release(player);
        player.target = { key: key, load: load, wait: wait };
        setStatus(player, 'idle');
        schedule(player, wait || CALM_MS);
      },
      /** Starts at once. Returns false when there is nothing to start. */
      startNow: function () {
        if (!player.target || player.status === 'live' || player.status === 'loading') return false;
        startLive(player);
        return true;
      },
      hide: function () {
        clearTimeout(player.timer);
        release(player);
        player.target = null;
        setStatus(player, 'idle');
      },
      lost: lost.bind(null, player),
    };
  }

  function startLive(player) {
    var current = player.target;
    var view = window.Plane && current.load();
    clearTimeout(player.timer);
    if (!view) return;
    setStatus(player, 'loading');
    Plane.live(player.host.box(), view.def, view.file, view.light, view.options).then(
      function (shown) {
        if (current !== player.target) return;
        setStatus(player, shown ? 'live' : 'idle');
        if (!shown) schedule(player, RETRY_MS);
      },
      function () {
        if (current === player.target) setStatus(player, 'failed');
      },
    );
  }

  function schedule(player, ms) {
    clearTimeout(player.timer);
    if (player.target && player.target.wait !== false) player.timer = setTimeout(attempt.bind(null, player), ms);
  }

  function attempt(player) {
    if (!player.target || player.status !== 'idle' || !player.host.isAlive()) return;
    if (player.host.isReady()) startLive(player);
    else schedule(player, RETRY_MS);
  }

  /** Frees the 3D engine, only if it is drawing in our box. */
  function release(player) {
    if (window.Plane && Plane.box() === player.host.box()) Plane.stop();
  }

  /** Another view took the engine: the picture is back, the model returns after a calm. */
  function lost(player) {
    setStatus(player, 'idle');
    schedule(player, CALM_MS);
  }

  function setStatus(player, next) {
    var wasLive = player.status === 'live';
    player.status = next;
    if (player.host.onLive && wasLive !== (next === 'live')) player.host.onLive(next === 'live');
  }

  return { CALM_MS: CALM_MS, create: create };
})();
