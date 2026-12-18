/**
 * Pointer light on project cards.
 *
 * The reference moves its whole card deck by depth under the cursor. On a flat
 * light layout the equivalent gesture is light rather than displacement: a
 * madder pool that follows the pointer inside each card.
 *
 * The rect is measured inside the animation frame, not in the event handler —
 * measuring on every pointermove is how card hovers become janky.
 */

import { finePointer, reducedMotion } from './env.js';

export function createSpotlight() {
  if (!finePointer || reducedMotion) return { destroy() {} };

  const cards = [...document.querySelectorAll('.project-card')];
  if (!cards.length) return { destroy() {} };

  const pending = new Map();
  let queued = false;

  function flush() {
    queued = false;

    for (const [card, point] of pending) {
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;

      const x = ((point.x - rect.left) / rect.width) * 100;
      const y = ((point.y - rect.top) / rect.height) * 100;

      card.style.setProperty('--x', `${x.toFixed(2)}%`);
      card.style.setProperty('--y', `${y.toFixed(2)}%`);
    }

    pending.clear();
  }

  function onMove(event) {
    const card = event.currentTarget;
    pending.set(card, { x: event.clientX, y: event.clientY });

    if (!queued) {
      queued = true;
      requestAnimationFrame(flush);
    }
  }

  function onLeave(event) {
    pending.delete(event.currentTarget);
  }

  for (const card of cards) {
    card.addEventListener('pointermove', onMove, { passive: true });
    card.addEventListener('pointerleave', onLeave, { passive: true });
  }

  return {
    destroy() {
      for (const card of cards) {
        card.removeEventListener('pointermove', onMove);
        card.removeEventListener('pointerleave', onLeave);
      }
    },
  };
}
