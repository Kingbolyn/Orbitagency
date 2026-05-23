/* ─────────────────────────────────────────────
   animations.js  —  Orbit Creative Agency
   Handles: scroll-triggered reveal animations,
   project card tilt effect, service hover lines

   NOTE: Inline styles in this file are intentional — they track dynamic
   mouse coordinates for 3D tilt, magnetic buttons, and cursor glow.
   Static styles remain in CSS; dynamic transforms require JS.
───────────────────────────────────────────── */

(function () {
  'use strict';

  /* ── Respect prefers-reduced-motion globally ─
     Check once; reuse throughout the file.
     All motion-heavy effects are gated on this. */
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  /* ── Scroll Reveal ────────────────────────── */
  const revealEls = document.querySelectorAll('.reveal-up');

  const revealObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target); // fire once
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -60px 0px' }
  );

  revealEls.forEach(function (el) {
    revealObserver.observe(el);
  });

  /* ── Staggered service tiles reveal ─────── */
  const servicesGrid = document.querySelector('.services-grid');

  if (servicesGrid) {
    const serviceTiles = servicesGrid.querySelectorAll('.service');

    const serviceObserver = new IntersectionObserver(
      function (entries) {
        if (entries[0].isIntersecting) {
          serviceTiles.forEach(function (tile, i) {
            if (reducedMotion) {
              /* Skip stagger — show immediately */
              tile.style.opacity = '1';
              tile.style.transform = 'translateY(0)';
            } else {
              setTimeout(function () {
                tile.style.opacity = '1';
                tile.style.transform = 'translateY(0)';
              }, i * 80);
            }
          });
          serviceObserver.unobserve(servicesGrid);
        }
      },
      { threshold: 0.1 }
    );

    serviceTiles.forEach(function (tile) {
      if (reducedMotion) {
        /* Already visible — reduced motion skips the hidden state entirely */
        return;
      }
      tile.style.opacity = '0';
      tile.style.transform = 'translateY(24px)';
      tile.style.transition =
        'opacity 0.7s cubic-bezier(0.23, 1, 0.32, 1), transform 0.7s cubic-bezier(0.23, 1, 0.32, 1)';
    });

    serviceObserver.observe(servicesGrid);
  }

  /* ── 3D Tilt on Project Cards ─────────────── */
  /* Skipped entirely when reduced motion is on  */
  if (!reducedMotion && !('ontouchstart' in window)) {
    const projectCards = document.querySelectorAll('.project-card');

    projectCards.forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const rotateX = ((y - cy) / cy) * -4; // max ±4deg
        const rotateY = ((x - cx) / cx) * 4;

        card.style.transform =
          'perspective(900px) rotateX(' + rotateX + 'deg) rotateY(' + rotateY + 'deg) scale(1.01)';
      });

      card.addEventListener('mouseleave', function () {
        card.style.transform =
          'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
        card.style.transition =
          'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)';
      });

      card.addEventListener('mouseenter', function () {
        card.style.transition = 'transform 0.15s ease';
      });
    });
  }

  /* ── Process step entrance (about section) ── */
  const processSteps = document.querySelectorAll('.process-step');

  const processObserver = new IntersectionObserver(
    function (entries) {
      if (entries[0].isIntersecting) {
        processSteps.forEach(function (step, i) {
          if (reducedMotion) {
            step.style.opacity = '1';
            step.style.transform = 'translateX(0)';
          } else {
            setTimeout(function () {
              step.style.opacity = '1';
              step.style.transform = 'translateX(0)';
            }, i * 100);
          }
        });
        processObserver.unobserve(entries[0].target);
      }
    },
    { threshold: 0.2 }
  );

  if (processSteps.length > 0) {
    if (!reducedMotion) {
      processSteps.forEach(function (step) {
        step.style.opacity = '0';
        step.style.transform = 'translateX(-16px)';
        step.style.transition =
          'opacity 0.6s cubic-bezier(0.23, 1, 0.32, 1), transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)';
      });
    }

    const aboutRight = document.querySelector('.about-right');
    if (aboutRight) processObserver.observe(aboutRight);
  }

  /* ── Magnetic CTA button effect ─────────── */
  /* Skipped when reduced motion is on         */
  if (!reducedMotion && !('ontouchstart' in window)) {
    const ctaBtns = document.querySelectorAll(
      '.bottom-cta .btn-primary, .bottom-cta .btn-ghost, .bottom-cta a.btn-primary, .bottom-cta a.btn-ghost'
    );

    ctaBtns.forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform =
          'translate(' + x * 0.25 + 'px, ' + y * 0.25 + 'px) scale(1.04)';
      });

      btn.addEventListener('mouseleave', function () {
        btn.style.transform = '';
        btn.style.transition =
          'transform 0.5s cubic-bezier(0.23, 1, 0.32, 1)';
      });

      btn.addEventListener('mouseenter', function () {
        btn.style.transition = 'transform 0.15s ease';
      });
    });
  }

  /* ── Cursor glow ─────────────────────────── */
  /* Hidden on touch devices and reduced motion */
  if (!reducedMotion && !('ontouchstart' in window)) {
    const cursorGlow = document.createElement('div');
    cursorGlow.style.cssText = [
      'position: fixed',
      'width: 320px',
      'height: 320px',
      'border-radius: 50%',
      'pointer-events: none',
      'z-index: 0',
      'background: radial-gradient(circle, rgba(91,94,244,0.07) 0%, transparent 70%)',
      'transform: translate(-50%, -50%)',
      'transition: left 0.12s ease, top 0.12s ease',
      'will-change: left, top',
    ].join(';');
    document.body.appendChild(cursorGlow);

    window.addEventListener('mousemove', function (e) {
      cursorGlow.style.left = e.clientX + 'px';
      cursorGlow.style.top  = e.clientY + 'px';
    });
  }

})();
