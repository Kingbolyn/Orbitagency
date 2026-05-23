/* ─────────────────────────────────────────────
   pricing.js  —  Orbit Creative Agency
   Handles: one-time ↔ retainer billing toggle,
   animates price values on switch
───────────────────────────────────────────── */

(function () {
  'use strict';

  const toggleBtn   = document.getElementById('billing-toggle');
  const toggleLabels = document.querySelectorAll('.toggle-label');
  const priceValues  = document.querySelectorAll('.price-value');

  if (!toggleBtn) return;

  let isRetainer = false;

  /* ── Update all price values ──────────────── */
  function updatePrices() {
    priceValues.forEach(function (el) {
      // Fade out
      el.classList.add('updating');

      setTimeout(function () {
        el.textContent = isRetainer
          ? el.dataset.retainer
          : el.dataset.onetime;

        // Fade back in
        el.classList.remove('updating');
      }, 180);
    });
  }

  /* ── Update toggle visual state ───────────── */
  function updateToggle() {
    toggleBtn.classList.toggle('on', isRetainer);
    toggleBtn.setAttribute('aria-pressed', isRetainer.toString());

    toggleLabels.forEach(function (label) {
      const mode = label.dataset.mode;
      label.classList.toggle('active',
        (mode === 'monthly' && !isRetainer) ||
        (mode === 'annual'  &&  isRetainer)
      );
    });
  }

  /* ── Toggle on button click ───────────────── */
  toggleBtn.addEventListener('click', function () {
    isRetainer = !isRetainer;
    updateToggle();
    updatePrices();
  });

  /* ── Allow clicking the labels too ────────── */
  toggleLabels.forEach(function (label) {
    label.addEventListener('click', function () {
      const mode = label.dataset.mode;
      const shouldBeRetainer = (mode === 'annual');

      if (isRetainer !== shouldBeRetainer) {
        isRetainer = shouldBeRetainer;
        updateToggle();
        updatePrices();
      }
    });
  });

  /* ── Keyboard support ─────────────────────── */
  toggleBtn.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      isRetainer = !isRetainer;
      updateToggle();
      updatePrices();
    }
  });

  /* ── Set initial active label ─────────────── */
  updateToggle();

})();
