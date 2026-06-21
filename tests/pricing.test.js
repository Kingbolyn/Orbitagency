import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PRICING_JS = readFileSync(resolve(__dirname, '../pricing.js'), 'utf-8')

const BASE_HTML = `
  <button id="billing-toggle" aria-pressed="false"></button>
  <span class="toggle-label" data-mode="monthly">Monthly</span>
  <span class="toggle-label" data-mode="annual">Annual</span>
  <span class="price-value" data-onetime="$500" data-retainer="$800">$500</span>
  <span class="price-value" data-onetime="$1200" data-retainer="$900">$1200</span>
`

// Runs the IIFE in global scope so it picks up jsdom's window/document
function loadPricing() {
  // eslint-disable-next-line no-new-func
  new Function(PRICING_JS)()
}

describe('pricing.js', () => {
  beforeEach(() => {
    document.body.innerHTML = BASE_HTML
    vi.useFakeTimers()
    loadPricing()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  // ── Initial state ──────────────────────────────────────────────────────────

  describe('initial state', () => {
    it('marks monthly label as active on load', () => {
      const monthly = document.querySelector('[data-mode="monthly"]')
      const annual = document.querySelector('[data-mode="annual"]')
      expect(monthly.classList.contains('active')).toBe(true)
      expect(annual.classList.contains('active')).toBe(false)
    })

    it('sets aria-pressed to "false" on the toggle button', () => {
      expect(document.getElementById('billing-toggle').getAttribute('aria-pressed')).toBe('false')
    })

    it('toggle button does not have the "on" class', () => {
      expect(document.getElementById('billing-toggle').classList.contains('on')).toBe(false)
    })
  })

  // ── Toggle button click ────────────────────────────────────────────────────

  describe('toggle button click', () => {
    it('adds "on" class and sets aria-pressed to "true" on first click', () => {
      const btn = document.getElementById('billing-toggle')
      btn.click()
      expect(btn.classList.contains('on')).toBe(true)
      expect(btn.getAttribute('aria-pressed')).toBe('true')
    })

    it('switches active label from monthly to annual', () => {
      document.getElementById('billing-toggle').click()
      expect(document.querySelector('[data-mode="monthly"]').classList.contains('active')).toBe(false)
      expect(document.querySelector('[data-mode="annual"]').classList.contains('active')).toBe(true)
    })

    it('adds "updating" class to all price values immediately on click', () => {
      document.getElementById('billing-toggle').click()
      document.querySelectorAll('.price-value').forEach(p => {
        expect(p.classList.contains('updating')).toBe(true)
      })
    })

    it('updates prices to retainer values after the 180ms fade timeout', () => {
      document.getElementById('billing-toggle').click()
      vi.advanceTimersByTime(180)
      const prices = document.querySelectorAll('.price-value')
      expect(prices[0].textContent).toBe('$800')
      expect(prices[1].textContent).toBe('$900')
    })

    it('removes "updating" class after the 180ms timeout', () => {
      document.getElementById('billing-toggle').click()
      vi.advanceTimersByTime(180)
      document.querySelectorAll('.price-value').forEach(p => {
        expect(p.classList.contains('updating')).toBe(false)
      })
    })

    it('reverts to one-time state on second click', () => {
      const btn = document.getElementById('billing-toggle')
      btn.click()
      btn.click()
      expect(btn.classList.contains('on')).toBe(false)
      expect(btn.getAttribute('aria-pressed')).toBe('false')
    })

    it('reverts prices to one-time values after two clicks', () => {
      const btn = document.getElementById('billing-toggle')
      btn.click()
      vi.advanceTimersByTime(180)
      btn.click()
      vi.advanceTimersByTime(180)
      const prices = document.querySelectorAll('.price-value')
      expect(prices[0].textContent).toBe('$500')
      expect(prices[1].textContent).toBe('$1200')
    })
  })

  // ── Label clicks ───────────────────────────────────────────────────────────

  describe('label clicks', () => {
    it('clicking annual label switches to retainer mode', () => {
      document.querySelector('[data-mode="annual"]').click()
      expect(document.getElementById('billing-toggle').getAttribute('aria-pressed')).toBe('true')
      expect(document.querySelector('[data-mode="annual"]').classList.contains('active')).toBe(true)
    })

    it('clicking annual label twice stays in retainer mode — no toggle-back', () => {
      const annual = document.querySelector('[data-mode="annual"]')
      annual.click()
      annual.click()
      expect(document.getElementById('billing-toggle').getAttribute('aria-pressed')).toBe('true')
    })

    it('clicking monthly label when already in monthly mode does nothing', () => {
      document.querySelector('[data-mode="monthly"]').click()
      expect(document.getElementById('billing-toggle').getAttribute('aria-pressed')).toBe('false')
    })

    it('clicking monthly after annual switches back to one-time', () => {
      document.querySelector('[data-mode="annual"]').click()
      document.querySelector('[data-mode="monthly"]').click()
      const btn = document.getElementById('billing-toggle')
      expect(btn.getAttribute('aria-pressed')).toBe('false')
      expect(document.querySelector('[data-mode="monthly"]').classList.contains('active')).toBe(true)
      expect(document.querySelector('[data-mode="annual"]').classList.contains('active')).toBe(false)
    })
  })

  // ── Keyboard support ───────────────────────────────────────────────────────

  describe('keyboard support', () => {
    it('Enter key toggles the switch on', () => {
      const btn = document.getElementById('billing-toggle')
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      expect(btn.getAttribute('aria-pressed')).toBe('true')
    })

    it('Space key toggles the switch on', () => {
      const btn = document.getElementById('billing-toggle')
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
      expect(btn.getAttribute('aria-pressed')).toBe('true')
    })

    it('Space key prevents the default page scroll', () => {
      const btn = document.getElementById('billing-toggle')
      const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
      btn.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
    })

    it('unrelated keys do not toggle the switch', () => {
      const btn = document.getElementById('billing-toggle')
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
      expect(btn.getAttribute('aria-pressed')).toBe('false')
    })
  })

  // ── Graceful degradation ───────────────────────────────────────────────────

  describe('graceful degradation', () => {
    it('does not throw when the toggle button element is absent', () => {
      document.body.innerHTML = ''
      expect(() => loadPricing()).not.toThrow()
    })
  })
})
