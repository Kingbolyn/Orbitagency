/* ─────────────────────────────────────────────
   counters.js  —  Orbit Creative Agency
   Handles: animated number counters in the
   stats section, triggered on scroll entry
───────────────────────────────────────────── */

(function () {
  'use strict';

  /**
   * Animate a single element's text content from 0 → target
   * using requestAnimationFrame for smooth 60fps counting.
   *
   * @param {HTMLElement} el       - The element to update
   * @param {number}      target   - The final number to count to
   * @param {number}      duration - Animation duration in ms
   */
  function animateCounter(el, target, duration) {
    const startTime = performance.now();

    function step(currentTime) {
      const elapsed  = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease-out cubic: decelerates toward end
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentValue  = Math.round(easedProgress * target);

      el.textContent = currentValue;

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        // Snap to exact target and play a small pop animation
        el.textContent = target;
        el.classList.add('counter-popped');
        setTimeout(function () {
          el.classList.remove('counter-popped');
        }, 350);
      }
    }

    requestAnimationFrame(step);
  }

  /* ── Observe the stats section ───────────── */
  const statsSection = document.getElementById('stats');

  if (!statsSection) return;

  const counterEls = statsSection.querySelectorAll('[data-target]');

  // Respect reduced-motion preference — show final values instantly
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefersReducedMotion) {
    counterEls.forEach(function (el) {
      el.textContent = el.dataset.target;
    });
    return;
  }

  const statsObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          counterEls.forEach(function (el, i) {
            const target   = parseInt(el.dataset.target, 10);
            const duration = 1400 + i * 120; // slight stagger per counter

            // Small delay so each counter starts after the previous
            setTimeout(function () {
              animateCounter(el, target, duration);
            }, i * 80);
          });

          // Fire once only
          statsObserver.unobserve(statsSection);
        }
      });
    },
    { threshold: 0.35 }
  );

  statsObserver.observe(statsSection);

})();
