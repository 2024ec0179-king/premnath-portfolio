/**
 * The opening: boot gate + hero title sequence.
 *
 * Two things are taken from the reference's philosophy rather than its code:
 *
 *   · The page is not revealed until the pieces the first second depends on
 *     can actually be drawn (fonts + the portrait), so the sequence never
 *     starts half-loaded and then pops in.
 *   · The beats OVERLAP. The wordmark is still resolving when the subhead
 *     starts, and the portrait is still arriving while the headline settles.
 *     A strictly sequential list of waits reads as a slideshow; overlapping
 *     ones read as a title sequence.
 *
 * Every timing lives in BEATS so the whole opening can be retimed in one place.
 */

import { reducedMotion, wait } from './env.js';

/** Never flash the veil: the opening must be perceived, even on a warm cache. */
const MIN_VEIL_MS = 460;

/**
 * Hard ceiling on every gate below the veil.
 *
 * `document.fonts.ready` can stay pending indefinitely when the font host is
 * slow or unreachable, and the veil would then sit there waiting. The opening
 * is decorative — it must never be the thing that decides whether the
 * portfolio is readable. Past this point the veil lifts regardless.
 */
const MAX_GATE_MS = 900;

/**
 * Beat schedule in ms from the moment the veil lifts.
 *
 * `rise: true` gives a masked rise. Otherwise only the opacity fades and the
 * element's own letters/words carry the movement — doubling both would turn
 * the reveal to mush.
 */
const BEATS = [
  { selector: '.hero-heading', at: 40 },
  { selector: '.hero-eyebrow', at: 120, rise: true },
  { selector: '.halo-composition', at: 260, rise: true },
  { selector: '.hero-subhead', at: 430 },
  { selector: '.hero-desc', at: 620, rise: true },
  { selector: '.hero-capabilities', at: 780, rise: true },
  { selector: '.hero-cta', at: 940, rise: true },
];

/**
 * Holds the veil until fonts and the portrait are decodable, then lifts it.
 */
export async function holdVeil() {
  const root = document.documentElement;
  const fill = document.getElementById('bootFill');
  const startedAt = performance.now();

  let steps = 0;
  const advance = () => {
    steps += 1;
    if (fill) fill.style.width = `${Math.min(100, steps * 50)}%`;
  };

  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();

  // The portrait is the largest first-paint asset. Decoding it before the veil
  // lifts is what keeps the opening from stuttering on the image.
  const portraits = [...document.querySelectorAll('.portrait-container img, .side-avatar-thumb')];
  const images = Promise.all(
    portraits.map(async (img) => {
      try {
        if (typeof img.decode === 'function') await img.decode();
      } catch {
        // A decorative image failing to decode must never hold the page.
      }
    })
  );

  const ceiling = wait(MAX_GATE_MS).then(() => 'ceiling');

  await Promise.race([
    Promise.all([fonts.then(advance, advance), images.then(advance, advance)]),
    ceiling,
  ]);

  if (fill) fill.style.width = '100%';

  if (!reducedMotion) {
    const held = performance.now() - startedAt;
    if (held < MIN_VEIL_MS) await wait(MIN_VEIL_MS - held);
  }

  // Let the bar reach 100% before the veil starts its own fade.
  await wait(90);
  root.classList.remove('is-booting');
}

/**
 * Runs the hero beats. Resolves once the last beat has been triggered.
 */
export function runIntro() {
  const beats = BEATS.map((beat) => ({
    ...beat,
    el: document.querySelector(beat.selector),
  })).filter((beat) => beat.el);

  // The badge ripple reads its index from `--i`.
  document.querySelectorAll('.hero-capabilities .cap-badge').forEach((badge, i) => {
    badge.style.setProperty('--i', String(i));
  });

  for (const beat of beats) {
    beat.el.classList.add('cine-beat');
    if (beat.rise) beat.el.classList.add('cine-beat--rise');
  }

  if (reducedMotion) {
    beats.forEach((beat) => beat.el.classList.add('in'));
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let remaining = beats.length;
    if (!remaining) {
      resolve();
      return;
    }

    for (const beat of beats) {
      window.setTimeout(() => {
        beat.el.classList.add('in');
        remaining -= 1;
        if (remaining === 0) resolve();
      }, beat.at);
    }
  });
}
