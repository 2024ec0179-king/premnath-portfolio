/**
 * Subtle glitch.
 *
 * Restraint is the whole point: a portfolio that glitches constantly reads as
 * broken, not cinematic. So there are exactly two triggers, both cheap:
 *
 *   · the hero wordmark glitches on a long, randomised cadence (11–19s), and
 *   · each section heading glitches exactly once, just after its mask reveal
 *     settles — which makes it read as the type "landing" rather than as an
 *     effect firing at random.
 *
 * The CSS owns the actual distortion (see glitch keyframes in cinematic.css);
 * this module only adds and removes `.is-glitch` for ~460ms.
 */

import { finePointer, reducedMotion } from './env.js';

/** Must match the animation duration in cinematic.css. */
const GLITCH_MS = 460;

const MIN_GAP = 11000;
const MAX_GAP = 19000;

/** Give the mask reveal (incl. word stagger) time to settle first. */
const REVEAL_SETTLE = 1200;

export function createGlitch() {
  if (reducedMotion || !finePointer) return { destroy() {} };

  const hero = document.querySelector('.hero-heading');
  const sectionTitles = [...document.querySelectorAll('.sec-head .sec-title')];

  let timer = 0;
  let disposed = false;

  function fire(el) {
    if (disposed || !el || el.classList.contains('is-glitch')) return;
    el.classList.add('is-glitch');
    window.setTimeout(() => el.classList.remove('is-glitch'), GLITCH_MS);
  }

  function schedule() {
    timer = window.setTimeout(() => {
      fire(hero);
      schedule();
    }, MIN_GAP + Math.random() * (MAX_GAP - MIN_GAP));
  }

  schedule();

  let observer = null;

  if ('IntersectionObserver' in window && sectionTitles.length) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target;
          observer.unobserve(target);
          window.setTimeout(() => fire(target), REVEAL_SETTLE);
        }
      },
      { threshold: 0.6 }
    );

    sectionTitles.forEach((title) => observer.observe(title));
  }

  return {
    destroy() {
      disposed = true;
      window.clearTimeout(timer);
      if (observer) observer.disconnect();
    },
  };
}
