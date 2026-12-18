/**
 * PREMNATH N — PORTFOLIO INTERACTION ENGINE
 * Handles:
 *  - Responsive navigation & drawer
 *  - High-precision parallax tracking for the hero halo & portrait
 *  - Active section navigation highlighting
 *  - Project case-study modal dialog
 *  - Contact form submission with live validation & honeypot protection
 *  - Visitor counter via /api/visit and /api/visits
 *  - Reduced-motion accessibility support
 *
 * Scroll reveals and the cinematic opening live in js/cinematic.js — this file
 * deliberately does not observe `.reveal`, so the two can never double-fire.
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ==========================================================================
     1. NAVIGATION & MOBILE DRAWER
     ========================================================================== */
  const navToggleBtn = document.getElementById('navToggleBtn');
  const mobileNavDrawer = document.getElementById('mobileNavDrawer');
  const mobileNavClose = document.getElementById('mobileNavClose');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const agenticBuildButtons = document.querySelectorAll('.agentic-pill-btn');

  /* Lock the root scroller and compensate for the scrollbar only while a
     modal/drawer is open. Reserving a permanent scrollbar gutter here shrinks
     the page content even when no overlay is shown. A counter stops nested
     overlays from unlocking each other. */
  let scrollLocks = 0;
  let originalBodyPaddingRight = '';

  function lockScroll() {
    if (scrollLocks++ > 0) return;
    originalBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      const currentPadding = parseFloat(getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
    }
    document.documentElement.style.overflow = 'hidden';
  }

  function unlockScroll() {
    if (scrollLocks === 0) return;
    if (--scrollLocks > 0) return;
    document.documentElement.style.overflow = '';
    document.body.style.paddingRight = originalBodyPaddingRight;
  }

  function openMobileNav() {
    if (!mobileNavDrawer) return;
    mobileNavDrawer.classList.add('open');
    mobileNavDrawer.setAttribute('aria-hidden', 'false');
    lockScroll();
    if (navToggleBtn) navToggleBtn.setAttribute('aria-expanded', 'true');
    const closeButton = mobileNavDrawer.querySelector('.mobile-nav-close');
    if (closeButton) closeButton.focus();
  }

  function closeMobileNav(restoreFocus = true) {
    if (!mobileNavDrawer) return;
    mobileNavDrawer.classList.remove('open');
    mobileNavDrawer.setAttribute('aria-hidden', 'true');
    unlockScroll();
    if (navToggleBtn) navToggleBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus && navToggleBtn) navToggleBtn.focus({ preventScroll: true });
  }

  if (navToggleBtn) {
    navToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (mobileNavDrawer && mobileNavDrawer.classList.contains('open')) {
        closeMobileNav(false);
      } else {
        openMobileNav();
      }
    });
  }

  if (mobileNavClose) {
    mobileNavClose.addEventListener('click', closeMobileNav);
  }

  agenticBuildButtons.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.id === 'mobileAgenticBuildBtn') closeMobileNav();

      if (typeof window.triggerAgenticBuild === 'function') {
        window.triggerAgenticBuild();
      } else {
        console.error('[swarm] Agentic Build is unavailable because its script did not load.');
      }
    });
  });

  if (mobileNavDrawer) {
    mobileNavDrawer.addEventListener('click', (e) => {
      if (e.target === mobileNavDrawer) {
        closeMobileNav();
      }
    });
  }

  mobileNavLinks.forEach((link) => {
    link.addEventListener('click', () => closeMobileNav(false));
  });

  window.addEventListener('keydown', (e) => {
    if (!mobileNavDrawer || !mobileNavDrawer.classList.contains('open')) return;

    if (e.key === 'Escape') {
      closeMobileNav();
      return;
    }

    if (e.key === 'Tab') {
      const focusable = [...mobileNavDrawer.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )].filter((element) => element.getClientRects().length > 0);

      if (!focusable.length) {
        e.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !mobileNavDrawer.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !mobileNavDrawer.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 820 && mobileNavDrawer && mobileNavDrawer.classList.contains('open')) {
      closeMobileNav();
    }
  }, { passive: true });

  /* ==========================================================================
     2. ACTIVE SECTION SPY
     ========================================================================== */
  let ticking = false;
  function updateActiveNav() {
    ticking = false;
    const scrollPos = window.scrollY + 160;

    let currentSectionId = '';
    for (let i = 0; i < sections.length; i++) {
      const sec = sections[i];
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      if (scrollPos >= top && scrollPos < top + height) {
        currentSectionId = sec.getAttribute('id');
        break;
      }
    }

    if (!currentSectionId && sections.length > 0) {
      if (window.scrollY < sections[0].offsetTop) {
        currentSectionId = sections[0].getAttribute('id');
      }
    }

    navLinks.forEach((link) => {
      const target = link.getAttribute('href').replace('#', '');
      link.classList.toggle('active', target === currentSectionId);
    });

    mobileNavLinks.forEach((link) => {
      const target = link.getAttribute('href').replace('#', '');
      link.classList.toggle('active', target === currentSectionId);
    });
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateActiveNav);
    }
  }, { passive: true });

  updateActiveNav();

  /* ==========================================================================
     3. HERO ANIMATED HALO & PORTRAIT PARALLAX
     ========================================================================== */
  const haloSvgWrapper = document.getElementById('haloSvgWrapper');
  const portraitContainer = document.getElementById('portraitContainer');

  if (!isReducedMotion && isFinePointer && haloSvgWrapper && portraitContainer) {
    let mouseX = 0;
    let mouseY = 0;
    let currentHaloX = 0;
    let currentHaloY = 0;
    let currentPortraitX = 0;
    let currentPortraitY = 0;
    let isMoving = false;

    window.addEventListener('mousemove', (e) => {
      const halfWidth = window.innerWidth / 2;
      const halfHeight = window.innerHeight / 2;
      mouseX = (e.clientX - halfWidth) / halfWidth;
      mouseY = (e.clientY - halfHeight) / halfHeight;

      if (!isMoving) {
        isMoving = true;
        requestAnimationFrame(renderParallax);
      }
    }, { passive: true });

    function renderParallax() {
      // Linear interpolation (Lerp) for ultra-smooth movement
      currentHaloX += (mouseX * 18 - currentHaloX) * 0.08;
      currentHaloY += (mouseY * 18 - currentHaloY) * 0.08;

      currentPortraitX += (mouseX * 9 - currentPortraitX) * 0.08;
      currentPortraitY += (mouseY * 9 - currentPortraitY) * 0.08;

      haloSvgWrapper.style.transform = `translate3d(${currentHaloX}px, ${currentHaloY}px, 0) rotateX(${-mouseY * 8}deg) rotateY(${mouseX * 8}deg)`;
      portraitContainer.style.transform = `translate3d(${currentPortraitX}px, ${currentPortraitY}px, 20px) rotateX(${-mouseY * 12}deg) rotateY(${mouseX * 12}deg)`;

      if (Math.abs(mouseX * 18 - currentHaloX) > 0.05 || Math.abs(mouseY * 18 - currentHaloY) > 0.05) {
        requestAnimationFrame(renderParallax);
      } else {
        isMoving = false;
      }
    }
  }

  /* ==========================================================================
     4. SCROLL REVEALS — owned by js/cinematic.js

     The reveal engine moved to the motion layer so the hero's opening sequence
     and the scroll reveals share one schedule, and so sibling groups can
     stagger instead of snapping in together. Running an observer here as well
     would fire `.in` on the hero immediately and destroy the intro timing.

     Nothing breaks if that module never runs: `.reveal` is only hidden under
     `html.js-motion`, a class the page drops when the layer fails.
     ========================================================================== */

  /* ==========================================================================
     5. PROJECT MODAL DIALOGS
     ========================================================================== */
  const projectCards = document.querySelectorAll('.project-card');
  const projectModalBackdrop = document.getElementById('projectModal');
  const projectModalDialog = projectModalBackdrop
    ? projectModalBackdrop.querySelector('.project-modal-dialog')
    : null;
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalBody = document.getElementById('modalBody');

  /* ---- focus management for the dialog ----
     A modal that leaves focus on the page behind it is unusable by keyboard:
     Tab walks into the content underneath and never reaches the dialog. So
     opening moves focus in, Tab is trapped inside, and closing returns focus
     to the exact card that opened it. */

  const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'textarea:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');

  let lastFocusedElement = null;

  /** Visible focusable descendants of the dialog, in document order. */
  function dialogFocusables() {
    if (!projectModalDialog) return [];
    return [...projectModalDialog.querySelectorAll(FOCUSABLE_SELECTOR)]
      .filter((el) => el.getClientRects().length > 0);
  }

  /** Wraps Tab / Shift+Tab at the dialog's edges. */
  function trapFocus(event) {
    if (event.key !== 'Tab') return;

    const focusables = dialogFocusables();
    if (!focusables.length) {
      event.preventDefault();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    const inside = projectModalDialog && projectModalDialog.contains(active);

    if (event.shiftKey && (!inside || active === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (!inside || active === last)) {
      event.preventDefault();
      first.focus();
    }
  }

  /**
   * Moves focus into the dialog, retrying briefly.
   *
   * The dialog is toggled with `visibility`. Until a rendering update has
   * committed since it stopped being hidden, Chrome does not yet consider its
   * children focusable, and focus() silently no-ops — synchronously and even
   * after a single frame. So we retry across a few short ticks and stop the
   * moment focus actually lands (observed to settle around 40–120ms).
   */
  function focusDialog(attempt = 0) {
    if (!projectModalBackdrop || !projectModalBackdrop.classList.contains('open')) return;

    const target = modalCloseBtn || projectModalDialog;
    if (!target) return;

    target.focus();

    const landed = projectModalDialog
      ? projectModalDialog.contains(document.activeElement)
      : document.activeElement === target;

    if (!landed && attempt < 5) {
      window.setTimeout(() => focusDialog(attempt + 1), 32);
    }
  }

  const projectDetailsData = {
    'oilseed': {
      title: 'Oilseed Farmers Digital Market Platform',
      category: 'SIH 2025 Grand Finale Nominee · Agritech & AI Platform',
      role: 'Team Lead & Frontend Architect (Team BIOMETRIX)',
      summary: 'A comprehensive AI-driven agricultural value-chain platform created during the Smart India Hackathon 2025. The platform empowers Indian oilseed farmers by hedging against extreme price volatility and disintermediating predatory middlemen.',
      stack: ['Python', 'FastAPI', 'Node.js', 'Express', 'SQLite', 'REST APIs', 'Chart.js', 'Responsive UI'],
      highlights: [
        'Selected as Grand Finale Nominee at Smart India Hackathon 2025 after rigorous national evaluation.',
        'Engineered an intuitive, multilingual interface tailored for accessibility across mobile browsers.',
        'Integrated real-time crop market analytics and predictive pricing indicators based on historical APMC mandi data.',
        'Architected end-to-end data pipeline connecting localized buyer bids with farmer cooperatives.'
      ]
    },
    'cybercrime': {
      title: 'Cyber Crime Reporting & Awareness System',
      category: 'Public Safety · Web Portal & Educational Platform',
      role: 'Frontend Developer & Content Strategist',
      summary: 'A public digital initiative that combines an incident reporting engine with interactive cyber safety awareness modules. Helps users identify online fraud, phishing vectors, and identity theft before reporting with clear evidentiary logs.',
      stack: ['HTML5 Semantic', 'CSS3 Architecture', 'Vanilla JavaScript', 'UX Research', 'Information Architecture'],
      highlights: [
        'Streamlined multi-step reporting workflows into a guided 3-stage incident form that minimizes user friction during distress.',
        'Curated interactive security modules teaching practical safety hygiene against UPI scams and phishing.',
        'Designed lightweight, high-contrast, fully responsive layouts accessible to citizens across diverse hardware devices.'
      ]
    },
    'facerecog': {
      title: 'Face Recognition Attendance Management System',
      category: 'Computer Vision & Automation · Academic Project',
      role: 'Team Lead & Computer Vision / Frontend Integration',
      summary: 'An automated attendance logging solution engineered with OpenCV and facial embedding recognition. Replaces error-prone and time-consuming manual paper roll-calls with fast, contactless classroom verification.',
      stack: ['Python', 'OpenCV', 'Face Embeddings', 'SQLite', 'HTML5/CSS3', 'REST APIs'],
      highlights: [
        'Led student team in building a real-time video capture and facial alignment pipeline.',
        'Developed synchronous attendance record logging into an SQLite database with instant export capabilities.',
        'Designed an administrative dashboard displaying daily attendance metrics, section logs, and absence alerts.'
      ]
    },
    'altcred': {
      title: 'AltCredAI — Alternative Credit Intelligence',
      category: 'Fintech & Explainable AI · Machine Learning Engine',
      role: 'Full-Stack & ML Engineer',
      summary: 'An alternative creditworthiness evaluation platform designed for unbanked and gig-economy workers who lack traditional credit bureau (CIBIL) histories. Evaluates UPI transaction velocities, recurring utility bill health, and cash-flow consistency.',
      stack: ['FastAPI', 'XGBoost', 'SHAP Explainability', 'React', 'TailwindCSS', 'Chart.js'],
      highlights: [
        'Trained and optimized XGBoost gradient-boosted decision trees on transaction behavior indicators.',
        'Integrated SHAP (SHapley Additive exPlanations) to provide transparent, interpretable reasons for credit decisions to users.',
        'Built fast REST microservices handling customer financial telemetry with interactive data visualization.'
      ]
    }
  };
  projectDetailsData['altcredai'] = projectDetailsData['altcred'];

  function openProjectModal(projectId) {
    const data = projectDetailsData[projectId];
    if (!data || !projectModalBackdrop || !modalBody) return;

    // The dialog's aria-labelledby points at this heading.
    modalBody.innerHTML = `
      <h3 id="modalTitle">${data.title}</h3>
      <span class="modal-subtitle">${data.category}</span>
      <p><strong>My Role:</strong> ${data.role}</p>
      <p>${data.summary}</p>
      
      <div class="modal-spec-block">
        <h4>Core Architecture & Technologies</h4>
        <div class="project-stack-tags" style="margin-top: 0.5rem; margin-bottom: 0;">
          ${data.stack.map(s => `<span class="stack-tag">${s}</span>`).join('')}
        </div>
      </div>

      <div class="modal-spec-block">
        <h4>Key Implementations & Milestones</h4>
        <ul style="padding-left: 1.25rem; font-size: 0.9rem; color: var(--text-secondary); line-height: 1.7;">
          ${data.highlights.map(h => `<li>${h}</li>`).join('')}
        </ul>
      </div>
    `;

    lastFocusedElement = document.activeElement;

    projectModalBackdrop.classList.add('open');
    projectModalBackdrop.setAttribute('aria-hidden', 'false');
    lockScroll();

    // Focus must enter the dialog, or the trap has nothing to hold.
    requestAnimationFrame(() => focusDialog());
  }

  function closeProjectModal() {
    if (!projectModalBackdrop) return;
    projectModalBackdrop.classList.remove('open');
    projectModalBackdrop.setAttribute('aria-hidden', 'true');
    unlockScroll();

    // Send focus back where it came from. preventScroll matters: a plain
    // focus() scrolls the card into view and the page jumps on close.
    if (lastFocusedElement && document.contains(lastFocusedElement)) {
      lastFocusedElement.focus({ preventScroll: true });
    }
    lastFocusedElement = null;
  }

  projectCards.forEach((card) => {
    card.addEventListener('click', () => {
      const projectId = card.dataset.project;
      if (projectId) openProjectModal(projectId);
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const projectId = card.dataset.project;
        if (projectId) openProjectModal(projectId);
      }
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeProjectModal);
  }

  if (projectModalBackdrop) {
    projectModalBackdrop.addEventListener('click', (e) => {
      if (e.target === projectModalBackdrop) closeProjectModal();
    });
  }

  /* Self-healing guard. The browser's own "focus fixup" after a click can hand
     focus back to the card that was clicked a frame after we move it into the
     dialog, and a pointer user could click something behind the overlay. Rather
     than fight that with timing, pull focus back whenever it lands outside. */
  document.addEventListener('focusin', (e) => {
    if (!projectModalBackdrop || !projectModalBackdrop.classList.contains('open')) return;
    if (projectModalDialog && projectModalDialog.contains(e.target)) return;

    const target = dialogFocusables()[0] || projectModalDialog;
    if (target) target.focus();
  });

  // Escape closes; Tab is confined to the dialog while it is open.
  window.addEventListener('keydown', (e) => {
    if (!projectModalBackdrop || !projectModalBackdrop.classList.contains('open')) return;

    if (e.key === 'Escape') {
      closeProjectModal();
      return;
    }

    trapFocus(e);
  });

  /* ==========================================================================
     6. CONTACT FORM SUBMISSION & VALIDATION
     ========================================================================== */
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  const formSubmitBtn = document.getElementById('formSubmitBtn');

  if (contactForm && formStatus && formSubmitBtn) {
    const emailRegex = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,24}$/;

    function showStatus(type, message) {
      formStatus.className = `form-status ${type}`;
      formStatus.textContent = message;
      formStatus.style.display = 'block';
    }

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = (contactForm.name.value || '').trim();
      const email = (contactForm.email.value || '').trim();
      const subject = (contactForm.subject.value || '').trim();
      const message = (contactForm.message.value || '').trim();
      const website = (contactForm.website.value || '').trim(); // Honeypot

      // Validation
      if (name.length < 2) {
        showStatus('err', 'Please enter your name (minimum 2 characters).');
        contactForm.name.focus();
        return;
      }

      if (!emailRegex.test(email)) {
        showStatus('err', 'Please enter a valid email address.');
        contactForm.email.focus();
        return;
      }

      if (message.length < 10) {
        showStatus('err', 'Please write a message with at least 10 characters.');
        contactForm.message.focus();
        return;
      }

      // UI Loading state
      formSubmitBtn.disabled = true;
      const originalBtnText = formSubmitBtn.innerHTML;
      formSubmitBtn.innerHTML = 'Sending Message…';

      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            email,
            subject,
            message,
            website // Honeypot field for bot filtering
          })
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok && data.ok) {
          showStatus('ok', data.message || 'Thank you! Your message has been sent successfully. Premnath will reach out soon.');
          contactForm.reset();
        } else {
          showStatus('err', data.error || 'Unable to deliver message at this time. Please email me directly at 17prem17@gmail.com.');
        }
      } catch (err) {
        showStatus('err', 'Network error encountered. Please check your connection or contact me directly via email.');
      } finally {
        formSubmitBtn.disabled = false;
        formSubmitBtn.innerHTML = originalBtnText;
      }
    });
  }

  /* ==========================================================================
     7. VISITOR COUNTER
     ========================================================================== */
  const visitCounterEl = document.getElementById('visitCounter');
  if (visitCounterEl && window.fetch) {
    const hasVisited = sessionStorage.getItem('prem_visited');
    const endpoint = hasVisited ? '/api/visits' : '/api/visit';
    const method = hasVisited ? 'GET' : 'POST';

    fetch(endpoint, { method })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.ok && typeof data.count === 'number') {
          visitCounterEl.textContent = ` · ${data.count.toLocaleString()} VISITS`;
          try { sessionStorage.setItem('prem_visited', '1'); } catch (e) {}
        }
      })
      .catch(() => {
        // Fail silently for visitor counter
      });
  }

  /* ==========================================================================
     8. BACK TO TOP BUTTON
     ========================================================================== */
  const backToTopBtn = document.getElementById('backToTopBtn');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: isReducedMotion ? 'auto' : 'smooth'
      });
    });
  }

});
