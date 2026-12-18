/**
 * Scroll-triggered reveal engine.
 *
 * Replaces the single-class observer that used to live in main.js. The
 * difference that matters: siblings inside one grid get a small stagger
 * instead of all snapping at once, which is the difference between a group
 * arriving and a queue of fades.
 *
 * Elements opt in with `.reveal` (hidden, then revealed) or `data-trigger`
 * (never hidden — used where only a child, such as a drawn rule, animates).
 */

import { supportsObserver, reducedMotion } from './env.js';

/** Stagger between siblings that share a parent, in ms. */
const STAGGER_MS = 80;

/** Cap so a long grid never feels like it is loading one tile at a time. */
const MAX_STAGGER = 480;

const DELAY_CLASS = /reveal-delay-(\d)/;

/**
 * Assigns `--d` to reveal elements.
 *
 * An element that already carries an explicit `reveal-delay-*` class keeps its
 * authored delay; the stylesheet maps those classes onto `--d`, so the two
 * mechanisms can never fight over `transition-delay`.
 */
function applyStagger(elements) {
  const groups = new Map();

  for (const el of elements) {
    if (!el.classList.contains('reveal')) continue;
    const parent = el.parentElement;
    if (!parent) continue;
    if (!groups.has(parent)) groups.set(parent, []);
    groups.get(parent).push(el);
  }

  for (const siblings of groups.values()) {
    if (siblings.length < 2) continue;

    siblings.forEach((el) => {
      if (DELAY_CLASS.test(el.className)) return;
      if (el.style.getPropertyValue('--d')) return;
      const index = siblings.indexOf(el);
      el.style.setProperty('--d', String(Math.min(index * STAGGER_MS, MAX_STAGGER)));
    });
  }
}

/**
 * Attaches the reveal observer. The hidden state itself lives in CSS under
 * `.js-motion`, so this only decides *when* to add `.in`.
 */
export function createReveal() {
  const targets = [...document.querySelectorAll('.reveal, [data-trigger]')];

  const revealAll = () => targets.forEach((el) => el.classList.add('in'));

  // Reduced motion or no observer: land on the finished state, no build-up and
  // no stagger — honouring the preference completely.
  if (reducedMotion || !supportsObserver) {
    revealAll();
    return;
  }

  applyStagger(targets);

  const observer = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        obs.unobserve(entry.target);
      }
    },
    {
      // A negative bottom margin makes the reveal fire just as the element
      // clears the fold, rather than the instant its first pixel appears.
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.08,
    }
  );

  targets.forEach((el) => observer.observe(el));
}
