/**
 * Cinematic background stage.
 *
 * One transparent, fixed canvas behind the content. It paints three things and
 * nothing else, because a background must never cost more than the page it
 * sits behind:
 *
 *   1. AMBIENT LIGHT — three slow madder embers, painted at ~28% resolution
 *      into an offscreen canvas and scaled up, so the radial gradients never
 *      touch viewport pixels.
 *   2. FLOATING PARTICLES — a low-density drift, drawn from a pre-tinted
 *      sprite so no per-particle gradient is ever created.
 *   3. SCROLL-LINKED LIGHT — the embers brighten and lift as the visitor
 *      descends, and switch to their dark-surface tint once the charcoal
 *      footer becomes the backdrop.
 *
 * The perspective grid is deliberately NOT drawn here: it is a CSS 3D plane
 * (see `cine-grid` in cinematic.css), because a plane of thin lines belongs on
 * the compositor, not in a 2D raster.
 *
 * Cost: embers repaint ~8x a second, the whole frame is capped at 30fps (20 on
 * constrained devices), touch / reduced-motion devices receive a static frame,
 * and the loop stops entirely while the tab is hidden.
 */

import { reducedMotion, finePointer, lowPower } from './env.js';

/* ---------- ambient light ---------- */
const EMBERS = [
  { x: 0.22, y: 0.25, r: 0.55, a: 0.18, sx: 0.04, sy: 0.03, sp: 0.00042, ph: 0.0, color: '163, 22, 33' },
  { x: 0.82, y: 0.35, r: 0.46, a: 0.14, sx: 0.03, sy: 0.035, sp: 0.00031, ph: 2.1, color: '185, 28, 28' },
  { x: 0.50, y: 0.80, r: 0.52, a: 0.10, sx: 0.035, sy: 0.022, sp: 0.00025, ph: 4.2, color: '99, 102, 241' },
];

const GLOW_SCALE = 0.28;
const GLOW_INTERVAL = 120;

/** Embers drift this slowly; 30fps is invisible, 20 is enough on weak devices. */
const FRAME_INTERVAL = 1000 / (lowPower ? 20 : 30);

/* ---------- particles ---------- */
const PARTICLE_COUNT = lowPower ? 18 : 34;
const SPRITE_PX = 32;

/**
 * The accent as a raw RGB triple, matching the site's madder token.
 */
const TINT = '163, 22, 33';

function makeSprite(rgb) {
  const sprite = document.createElement('canvas');
  sprite.width = SPRITE_PX;
  sprite.height = SPRITE_PX;

  const ctx = sprite.getContext('2d');
  const half = SPRITE_PX / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);

  gradient.addColorStop(0, `rgba(${rgb}, 0.95)`);
  gradient.addColorStop(0.35, `rgba(${rgb}, 0.4)`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX);

  return sprite;
}

function makeParticles() {
  return Array.from({ length: PARTICLE_COUNT }, () => ({
    // Normalised, so resizing needs no re-seeding.
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.000013,
    vy: -0.000006 - Math.random() * 0.000009,
    r: 0.8 + Math.random() * 1.7,
    a: 0.09 + Math.random() * 0.16,
    ph: Math.random() * Math.PI * 2,
  }));
}

export function createAtmosphere(canvas) {
  if (!canvas) return { start() {}, stop() {} };

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return { start() {}, stop() {} };

  const glow = document.createElement('canvas');
  const gctx = glow.getContext('2d');

  const sprite = makeSprite(TINT);
  const particles = makeParticles();

  let width = 0;
  let height = 0;
  let raf = 0;
  let lastFrame = 0;
  let lastGlow = -1;
  let running = false;

  /** 0..1 down the page — drives ember intensity. */
  let progress = 0;

  const pointer = { x: 0, y: 0 };

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;

    // A 3x screen gains nothing here but pays for every pixel.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    glow.width = Math.max(2, Math.round(width * GLOW_SCALE));
    glow.height = Math.max(2, Math.round(height * GLOW_SCALE));

    lastGlow = -1;
  }

  function paintEmbers(t) {
    const gw = glow.width;
    const gh = glow.height;

    gctx.clearRect(0, 0, gw, gh);

    // Descending brightens the room very slightly.
    const lift = 1 + progress * 0.45;

    for (const ember of EMBERS) {
      const cx = (ember.x + Math.sin(t * ember.sp + ember.ph) * ember.sx + pointer.x * 0.014) * gw;
      const cy = (
        ember.y
        + Math.cos(t * ember.sp * 0.78 + ember.ph * 1.3) * ember.sy
        + pointer.y * 0.014
        - progress * 0.1
      ) * gh;

      const radius = Math.max(1, ember.r * gw);
      const alpha = Math.min(0.28, ember.a * lift);
      const col = ember.color || '163, 22, 33';

      const gradient = gctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, `rgba(${col}, ${alpha})`);
      gradient.addColorStop(0.55, `rgba(${col}, ${alpha * 0.35})`);
      gradient.addColorStop(1, `rgba(${col}, 0)`);

      gctx.fillStyle = gradient;
      gctx.fillRect(0, 0, gw, gh);
    }
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Wrap so the field never empties or clumps at an edge.
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;
    }
  }

  function drawParticles(time) {
    for (const p of particles) {
      // Gentle breathing so the field never looks like a static texture.
      const twinkle = 0.65 + 0.35 * Math.sin(time * 0.0012 + p.ph);
      ctx.globalAlpha = Math.min(1, p.a * twinkle);

      const d = p.r * 9;
      ctx.drawImage(sprite, p.x * width - d / 2, p.y * height - d / 2, d, d);
    }

    ctx.globalAlpha = 1;
  }

  function paint(t) {
    if (t - lastGlow > GLOW_INTERVAL) {
      paintEmbers(t);
      lastGlow = t;
    }

    ctx.clearRect(0, 0, width, height);

    // Oversized and nudged so the embers can breathe against the edges.
    const driftX = -width * 0.02 + pointer.x * 16;
    const driftY = -height * 0.02 + pointer.y * 12;
    ctx.drawImage(glow, driftX, driftY, width * 1.04, height * 1.04);

    drawParticles(t);
  }

  let lastTick = 0;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);

    if (now - lastFrame < FRAME_INTERVAL) return;

    // Delta clamped: a backgrounded tab must not teleport the particles.
    const dt = Math.min(64, now - (lastTick || now));
    lastTick = now;
    lastFrame = now;

    updateParticles(dt);
    paint(now);
  }

  function paintStatic() {
    paintEmbers(0);
    lastGlow = 0;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(glow, 0, 0, width, height);
    drawParticles(0);
  }

  function start() {
    if (running) return;

    resize();

    if (reducedMotion || lowPower || !finePointer) {
      // One static composite: depth without motion.
      paintStatic();
      return;
    }

    running = true;
    lastTick = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  /* ---------- environment wiring ---------- */
  if (finePointer && !reducedMotion) {
    window.addEventListener(
      'pointermove',
      (event) => {
        pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerleave',
      () => {
        pointer.x = 0;
        pointer.y = 0;
      },
      { passive: true }
    );
  }

  // Scroll drives the light. Read in the listener, not per frame: reading
  // scrollY every frame is a layout read the loop does not need.
  if (!reducedMotion) {
    window.addEventListener(
      'scroll',
      () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      },
      { passive: true }
    );
  }

  let resizeTimer = 0;
  window.addEventListener(
    'resize',
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        if (reducedMotion || lowPower || !finePointer) paintStatic();
      }, 160);
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      stop();
    } else if (!reducedMotion && !lowPower && finePointer) {
      // Always resume — low-power devices simply run at the lower frame rate.
      running = true;
      lastFrame = 0;
      lastTick = 0;
      raf = requestAnimationFrame(frame);
    }
  });

  return { start, stop };
}
