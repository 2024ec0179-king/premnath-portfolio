/**
 * Environment probes shared by every motion module.
 *
 * Read once at module-evaluation time so the rest of the layer can branch on
 * plain booleans instead of re-querying matchMedia per frame.
 */

export const reducedMotion =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True only for mice/trackpads — parallax and hover light are skipped on touch. */
export const finePointer =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export const supportsObserver = 'IntersectionObserver' in window;

/** Cheap device heuristic used to drop the ambient loop on constrained hardware. */
export const lowPower =
  (navigator.hardwareConcurrency || 8) <= 4 ||
  (navigator.deviceMemory || 8) <= 2;

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
