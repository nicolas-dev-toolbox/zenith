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
    var target = null; // {key, load, wait}
    var status = 'idle'; // idle, loading, live, failed
    var timer = 0;

    function setStatus(next) {
      var wasLive = status === 'live';
      status = next;
      if (host.onLive && wasLive !== (next === 'live')) host.onLive(next === 'live');
    }

    function schedule(ms) {
      clearTimeout(timer);
      if (target && target.wait !== false) timer = setTimeout(attempt, ms);
    }

    function attempt() {
      if (!target || status !== 'idle' || !host.isAlive()) return;
      if (host.isReady()) start();
      else schedule(RETRY_MS);
    }

    function start() {
      var current = target;
      var view = window.Plane && current.load();
      clearTimeout(timer);
      if (!view) return;
      setStatus('loading');
      Plane.live(host.box(), view.def, view.file, view.light, view.options).then(
        function (shown) {
          if (current !== target) return;
          setStatus(shown ? 'live' : 'idle');
          if (!shown) schedule(RETRY_MS);
        },
        function () {
          if (current === target) setStatus('failed');
        },
      );
    }

    /** Frees the 3D engine, only if it is drawing in our box. */
    function release() {
      if (window.Plane && Plane.box() === host.box()) Plane.stop();
    }

    /** Another view took the engine: the picture is back, the model returns after a calm. */
    function lost() {
      setStatus('idle');
      schedule(CALM_MS);
    }

    return {
      /**
       * Declares what to show. Safe to call on every refresh: nothing happens while the key stays the same.
       * @param {string} key
       * @param {function(): ({def: object, file: string, light: object, options: object}|null)} load
       * @param {(number|false)=} wait  milliseconds before starting (default: the calm), false to start only on request
       */
      show: function (key, load, wait) {
        if (target && target.key === key) {
          target.load = load;
          if (status === 'live' && !host.box().querySelector('canvas')) lost();
          return;
        }
        release();
        target = { key: key, load: load, wait: wait };
        setStatus('idle');
        schedule(wait || CALM_MS);
      },
      /** Starts at once. Returns false when there is nothing to start. */
      startNow: function () {
        if (!target || status === 'live' || status === 'loading') return false;
        start();
        return true;
      },
      hide: function () {
        clearTimeout(timer);
        release();
        target = null;
        setStatus('idle');
      },
      lost: lost,
    };
  }

  return { CALM_MS: CALM_MS, create: create };
})();
