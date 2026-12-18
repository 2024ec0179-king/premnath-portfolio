/**
 * PREMNATH N — cinematic motion entry point.
 *
 * Orchestrates the layer, in the order the page needs it:
 *
 *   1. split the headlines while they are still covered by the veil, so the
 *      masking boxes exist before anything is painted;
 *   2. attach the scroll reveal engine;
 *   3. hold the veil until type + portrait are decodable, then lift it;
 *   4. run the hero sequence, then start the ambient background and the
 *      pointer light.
 *
 * Everything here is additive. `js/main.js` still owns navigation, the project
 * modal, the contact form, the visitor counter and the hero parallax; this file
 * never touches those.
 *
 * If any step throws, the `finally` block still marks the layer ready and the
 * page falls back to fully visible content (see the `.js-motion` contract in
 * cinematic.css).
 */

import { splitChars, splitWords, centerOut, stagger } from './motion/split.js';
import { createReveal } from './motion/reveal.js';
import { createAtmosphere } from './motion/atmosphere.js';
import { createSpotlight } from './motion/spotlight.js';
import { createGlitch } from './motion/glitch.js';
import { holdVeil, runIntro } from './motion/intro.js';

/** Characters resolve centre-outward; words read left to right. */
const CHAR_STAGGER = 62;
const WORD_STAGGER = 44;
const TITLE_STAGGER = 40;

function splitHeadlines() {
  const heading = document.querySelector('.hero-heading');
  if (heading) {
    stagger(centerOut(splitChars(heading)), CHAR_STAGGER);
  }

  const subhead = document.querySelector('.hero-subhead');
  if (subhead) {
    stagger(splitWords(subhead), WORD_STAGGER);
  }

  // Section headings unmask word by word as their `.sec-head` enters.
  document.querySelectorAll('.sec-title').forEach((title) => {
    stagger(splitWords(title), TITLE_STAGGER);
  });
}

async function boot() {
  splitHeadlines();

  // The reveal engine is attached before the veil lifts: everything below the
  // fold is already registered by the time the visitor can scroll to it.
  createReveal();

  await holdVeil();

  await runIntro();

  const atmosphere = createAtmosphere(document.getElementById('atmo'));
  atmosphere.start();
  document.documentElement.classList.add('is-atmo');

  createSpotlight();
  createGlitch();
}

function start() {
  boot()
    .catch((error) => {
      // Never let a motion failure take the portfolio down.
      console.warn('[cinematic] disabled:', error && error.message);
      document.documentElement.classList.remove('js-motion');
      document.documentElement.classList.remove('is-booting');
    })
    .finally(() => {
      // Tells the inline guard in index.html that this layer is alive, so it
      // must not strip `.js-motion` on its 5s failsafe.
      window.__cineReady = true;
    });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start, { once: true });
} else {
  start();
}
