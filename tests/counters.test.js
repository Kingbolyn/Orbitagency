import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const COUNTERS_JS = readFileSync(resolve(__dirname, '../counters.js'), 'utf-8')

// Minimal IntersectionObserver stub with manual trigger support.
// unobserve() clears the observed target so triggerIntersect() becomes a
// no-op, matching real IntersectionObserver "fire-once" semantics.
class MockIntersectionObserver {
  constructor(cb) {
    this._cb = cb
    this._observed = null
    MockIntersectionObserver.latest = this
  }
  observe(el) { this._observed = el }
  unobserve() { this._observed = null; this.unobserveCalled = true }
  disconnect() {}

  triggerIntersect(isIntersecting = true) {
    if (this._observed !== null) {
      this._cb([{ isIntersecting, target: this._observed }])
    }
  }

  static latest = null
}

const STATS_HTML = `
  <div id="stats">
    <span data-target="120">0</span>
    <span data-target="50">0</span>
    <span data-target="300">0</span>
  </div>
`

function loadCounters() {
  // eslint-disable-next-line no-new-func
  new Function(COUNTERS_JS)()
}

describe('counters.js', () => {
  beforeEach(() => {
    MockIntersectionObserver.latest = null
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
    document.body.innerHTML = STATS_HTML
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  // ── prefers-reduced-motion: reduce ────────────────────────────────────────

  describe('prefers-reduced-motion: reduce', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }))
    })

    it('immediately sets each counter to its data-target value', () => {
      loadCounters()
      const counters = document.querySelectorAll('[data-target]')
      expect(counters[0].textContent).toBe('120')
      expect(counters[1].textContent).toBe('50')
      expect(counters[2].textContent).toBe('300')
    })

    it('does not register an IntersectionObserver', () => {
      loadCounters()
      expect(MockIntersectionObserver.latest).toBeNull()
    })
  })

  // ── Normal (animated) path ────────────────────────────────────────────────

  describe('without reduced-motion', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
      vi.useFakeTimers()
      // Stub rAF so animation frames don't fire automatically
      vi.stubGlobal('requestAnimationFrame', vi.fn())
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('registers an IntersectionObserver on the stats section', () => {
      loadCounters()
      expect(MockIntersectionObserver.latest).not.toBeNull()
    })

    it('starts counter animations when stats section intersects', () => {
      loadCounters()
      MockIntersectionObserver.latest.triggerIntersect(true)
      vi.advanceTimersByTime(600) // let staggered setTimeout delays pass
      expect(globalThis.requestAnimationFrame).toHaveBeenCalled()
    })

    it('does not animate when intersection entry is not intersecting', () => {
      loadCounters()
      MockIntersectionObserver.latest.triggerIntersect(false)
      vi.advanceTimersByTime(600)
      expect(globalThis.requestAnimationFrame).not.toHaveBeenCalled()
    })

    it('unobserves the stats section after the first intersection', () => {
      loadCounters()
      MockIntersectionObserver.latest.triggerIntersect(true)
      expect(MockIntersectionObserver.latest.unobserveCalled).toBe(true)
    })

    it('does not fire counters a second time when stats section re-enters view', () => {
      loadCounters()
      const observer = MockIntersectionObserver.latest

      // First intersection — let all staggered timeouts fire
      observer.triggerIntersect(true)
      vi.advanceTimersByTime(600)
      const firstCallCount = vi.mocked(globalThis.requestAnimationFrame).mock.calls.length

      // Second intersection after unobserve should be a no-op
      observer.triggerIntersect(true)
      vi.advanceTimersByTime(600)

      expect(vi.mocked(globalThis.requestAnimationFrame).mock.calls.length).toBe(firstCallCount)
    })
  })

  // ── Graceful degradation ───────────────────────────────────────────────────

  describe('graceful degradation', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }))
    })

    it('does not throw when the stats section element is absent', () => {
      document.body.innerHTML = ''
      expect(() => loadCounters()).not.toThrow()
    })
  })
})
