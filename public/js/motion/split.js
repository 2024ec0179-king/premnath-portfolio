/**
 * Text splitting for masked reveals.
 *
 * The reference draws its wordmark into a glyph atlas because the video has to
 * be clipped inside the letters. Nothing that elaborate is needed here: the
 * text stays real DOM text, each unit is wrapped in its own clipping box, and
 * CSS does the masking. That keeps the copy selectable, searchable and
 * translatable.
 *
 * Two rules this file follows, because splitting text is easy to get wrong:
 *
 *   1. Never destroy words. Whitespace is emitted back as real text nodes, so
 *      wrapping, copy/paste and screen readers behave exactly as before.
 *   2. Never split inside an element that carries markup we do not own
 *      (`.highlight-madder`, `<strong>`); the walker only rewrites the text
 *      nodes and leaves every element in place.
 */

const WHITESPACE = /^[\s\u00a0]+$/;

/**
 * Walks the text nodes under `root` and wraps every word in a masked span.
 *
 * @returns {HTMLElement[]} the inner spans, in document order
 */
export function splitWords(root) {
  if (!root || root.dataset.split === 'words') {
    return root ? [...root.querySelectorAll('.sx-wi')] : [];
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.nodeValue && node.nodeValue.trim()
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT,
  });

  // Collect first: mutating during traversal invalidates the walker.
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  for (const node of textNodes) {
    const fragment = document.createDocumentFragment();

    for (const part of node.nodeValue.split(/(\s+)/)) {
      if (!part) continue;

      if (WHITESPACE.test(part)) {
        // Keep the original spacing so line breaking is unchanged.
        fragment.appendChild(document.createTextNode(part));
        continue;
      }

      const outer = document.createElement('span');
      outer.className = 'sx-w';

      const inner = document.createElement('span');
      inner.className = 'sx-wi';
      inner.textContent = part;

      outer.appendChild(inner);
      fragment.appendChild(outer);
    }

    node.parentNode.replaceChild(fragment, node);
  }

  root.dataset.split = 'words';

  return [...root.querySelectorAll('.sx-wi')];
}

/**
 * Splits `el` into per-character masked spans.
 *
 * Character splitting breaks the reading order for assistive tech, so the
 * original copy is preserved verbatim on `aria-label` and the generated spans
 * are hidden from the accessibility tree.
 *
 * @returns {HTMLElement[]} the inner spans, in visual order
 */
export function splitChars(el) {
  if (!el || el.dataset.split === 'chars') {
    return el ? [...el.querySelectorAll('.sx-ci')] : [];
  }

  const text = el.textContent || '';
  if (!text.trim()) return [];

  const label = text.replace(/[\u00a0]/g, ' ').replace(/\s+/g, ' ').trim();

  const line = document.createElement('span');
  line.className = 'sx-line';
  line.setAttribute('aria-hidden', 'true');

  const fragment = document.createDocumentFragment();

  for (const char of Array.from(text)) {
    if (/\s/.test(char)) {
      fragment.appendChild(document.createTextNode(' '));
      continue;
    }

    const outer = document.createElement('span');
    outer.className = 'sx-c';

    const inner = document.createElement('span');
    inner.className = 'sx-ci';
    inner.textContent = char;

    outer.appendChild(inner);
    fragment.appendChild(outer);
  }

  line.appendChild(fragment);

  el.textContent = '';
  el.appendChild(line);
  el.setAttribute('aria-label', label);
  el.dataset.split = 'chars';

  return [...line.querySelectorAll('.sx-ci')];
}

/**
 * Orders elements centre-outward.
 *
 * This is the detail that makes the reference's wordmark read as one gesture:
 * the type grows out of the middle rather than sweeping left to right like a
 * marquee.
 */
export function centerOut(elements) {
  const total = elements.length;
  return elements
    .map((el, i) => ({ el, distance: Math.abs((i + 0.5) / total - 0.5) }))
    .sort((a, b) => a.distance - b.distance)
    .map((entry) => entry.el);
}

/**
 * Writes the per-unit stagger delay into `--d` (read by CSS as `calc(--d * 1ms)`).
 */
export function stagger(elements, stepMs = 40, cap = 900) {
  elements.forEach((el, i) => {
    el.style.setProperty('--d', String(Math.min(i * stepMs, cap)));
  });
  return elements;
}
