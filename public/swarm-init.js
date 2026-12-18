/**
 * swarm-init.js — boots the Agentic Swarm Rebuild engine on Premnath's Portfolio.
 * 
 * Inspired by the "Agentic Build" reel (@sahirveerancheri / Joel Califa / Dhvanil Patel).
 * 
 * Behaviour:
 *   1. Captures the page elements into an architectural blueprint when started.
 *   2. Blanks the canvas and spawns autonomous multiplayer cursor agents.
 *   3. Agents crosshair-draw cards, snap ruler guides, type code and text.
 *   4. "Go Live" or ESC smoothly dissolves the canvas and reveals the live cinematic portfolio.
 *
 * The engine is opt-in so it never blocks the portfolio, steals scrolling, or
 * competes with the page for CPU on initial load.
 */
(function () {
  'use strict';

  var KEY = '__swarmRebuild';

  var opts = {
    auto: false,
    delayMs: 300,
    waitFonts: true,
    visibilityTimeoutMs: 8000,
    // Kept for explicit session-triggered runs
    oncePerSession: false
  };

  function q(name) {
    try {
      return new URLSearchParams(location.search).get(name);
    } catch (_) {
      return null;
    }
  }

  function mode() {
    var v = q('swarm');
    if (v === 'off' || v === '0') return 'off';
    if (v === 'once' || v === 'session') return 'once';
    if (v === '1' || v === 'on') return 'always';
    return opts.oncePerSession ? 'once' : 'always';
  }

  function disabled() {
    return mode() === 'off';
  }

  function alreadyDone() {
    if (mode() !== 'once') return false;
    try {
      return sessionStorage.getItem('swarm:done') === '1';
    } catch (_) {
      return false;
    }
  }

  function prefersReducedMotion() {
    if (mode() === 'always') return false;
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (_) {
      return false;
    }
  }

  function markDone() {
    try {
      sessionStorage.setItem('swarm:done', '1');
    } catch (_) {}
  }

  function waitVisible(timeoutMs) {
    if (document.visibilityState === 'visible') return Promise.resolve(true);
    return new Promise(function (resolve) {
      var done = false;
      var onVis = function () {
        if (document.visibilityState === 'visible' && !done) {
          done = true;
          document.removeEventListener('visibilitychange', onVis);
          resolve(true);
        }
      };
      document.addEventListener('visibilitychange', onVis);
      setTimeout(function () {
        if (done) return;
        done = true;
        document.removeEventListener('visibilitychange', onVis);
        resolve(document.visibilityState === 'visible');
      }, timeoutMs);
    });
  }

  function loadEngine() {
    return new Promise(function (resolve, reject) {
      if (window[KEY]) return resolve(window[KEY]);
      var s = document.createElement('script');
      s.src = 'swarm/swarm.js';
      s.async = false;
      s.onload = function () {
        if (window[KEY]) resolve(window[KEY]);
        else reject(new Error('Swarm engine did not register'));
      };
      s.onerror = function () {
        reject(new Error('Failed to load swarm/swarm.js'));
      };
      document.head.appendChild(s);
    });
  }

  async function boot() {
    if (!opts.auto) return;
    if (disabled()) return;
    if (prefersReducedMotion()) return;
    if (alreadyDone()) return;
    if (window[KEY]) return;

    await new Promise(function (r) {
      if (document.readyState === 'complete') r();
      else window.addEventListener('load', r, { once: true });
    });

    var visible = await waitVisible(opts.visibilityTimeoutMs);
    if (!visible) return;

    if (opts.waitFonts) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise(function (r) { setTimeout(r, 1000); })
        ]);
      } catch (_) {}
    }

    await new Promise(function (r) { setTimeout(r, opts.delayMs); });

    if (disabled() || alreadyDone()) return;
    if (document.visibilityState !== 'visible') return;

    try {
      await loadEngine();
      markDone();

      // Auto-start Tour so visitors get the smooth scroll-driven build immediately
      if (window[KEY] && window[KEY].app && !window[KEY].app.tour) {
        var started = false;
        var startTour = function () {
          if (started) return;
          started = true;
          setTimeout(function () {
            try {
              var host = document.querySelector('swarm-rebuild');
              var btn = host && host.shadowRoot && host.shadowRoot.querySelector('[data-a="tour"]');
              if (btn && !btn.hidden) btn.click();
            } catch (_) {}
          }, 400);
        };
        var cancelTour = function () {
          if (!window[KEY] || !window[KEY].app) return;
          try { window[KEY].app.tour = false; } catch (_) {}
        };
        if (document.readyState === 'complete') startTour();
        else window.addEventListener('load', startTour, { once: true });

        window.addEventListener('wheel', cancelTour, { passive: true });
        window.addEventListener('touchstart', cancelTour, { passive: true });
        document.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' ||
              e.key === 'PageDown' || e.key === 'PageUp' ||
              e.key === ' ' || e.key === 'Home' || e.key === 'End') cancelTour();
        });
      }
    } catch (err) {
      console.warn('[swarm] boot failed:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  // Operator escape hatch: ESC reveals live site
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && window[KEY] && window[KEY].app) {
      try { window[KEY].stop(true); } catch (_) {}
    }
  });

  // Global trigger function to run or replay anytime
  window.triggerAgenticBuild = function () {
    if (window[KEY]) {
      if (window[KEY].app) {
        window[KEY].stop(false);
      } else {
        window[KEY].start();
      }
    } else {
      loadEngine().then(function () {
        if (window[KEY]) window[KEY].start();
      }).catch(function (err) {
        console.error('[swarm] failed to start:', err);
      });
    }
  };
})();
