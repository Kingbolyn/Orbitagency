import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const NAV_JS = readFileSync(resolve(__dirname, '../nav.js'), 'utf-8')

// jsdom does not ship with IntersectionObserver — provide a minimal stub
class MockIntersectionObserver {
  constructor(cb) { this._cb = cb }
  observe() {}
  unobserve() {}
  disconnect() {}
}

const NAV_HTML = `
  <nav id="main-nav">
    <button id="hamburger" aria-expanded="false"></button>
    <ul class="nav-links">
      <li><a href="#services">Services</a></li>
      <li><a href="#work">Work</a></li>
    </ul>
    <div id="mobile-menu">
      <a class="mobile-link" href="#services">Services</a>
      <a class="mobile-link" href="#work">Work</a>
    </div>
  </nav>
  <section id="services"><h2>Services</h2></section>
  <section id="work"><h2>Work</h2></section>
`

function loadNav() {
  // eslint-disable-next-line no-new-func
  new Function(NAV_JS)()
}

describe('nav.js', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
    document.body.innerHTML = NAV_HTML
    loadNav()
  })

  afterEach(() => {
    // Strip 'open' class before discarding elements so accumulated document
    // click listeners from previous loadNav() calls don't invoke closeMenu()
    // (which writes to the live document.body.style) during the next test.
    const menu = document.getElementById('mobile-menu')
    if (menu) menu.classList.remove('open')

    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })

  // ── Hamburger menu — open ──────────────────────────────────────────────────

  describe('hamburger menu — open', () => {
    it('adds "open" class to mobile-menu on hamburger click', () => {
      document.getElementById('hamburger').click()
      expect(document.getElementById('mobile-menu').classList.contains('open')).toBe(true)
    })

    it('adds "open" class to the hamburger button itself', () => {
      document.getElementById('hamburger').click()
      expect(document.getElementById('hamburger').classList.contains('open')).toBe(true)
    })

    it('sets aria-expanded to "true" when the menu opens', () => {
      document.getElementById('hamburger').click()
      expect(document.getElementById('hamburger').getAttribute('aria-expanded')).toBe('true')
    })

    it('sets body overflow to "hidden" to prevent background scroll', () => {
      document.getElementById('hamburger').click()
      expect(document.body.style.overflow).toBe('hidden')
    })
  })

  // ── Hamburger menu — close ─────────────────────────────────────────────────

  describe('hamburger menu — close', () => {
    it('removes "open" class from mobile-menu on second click', () => {
      const hamburger = document.getElementById('hamburger')
      hamburger.click()
      hamburger.click()
      expect(document.getElementById('mobile-menu').classList.contains('open')).toBe(false)
    })

    it('removes "open" class from the hamburger button on second click', () => {
      const hamburger = document.getElementById('hamburger')
      hamburger.click()
      hamburger.click()
      expect(hamburger.classList.contains('open')).toBe(false)
    })

    it('sets aria-expanded back to "false" on close', () => {
      const hamburger = document.getElementById('hamburger')
      hamburger.click()
      hamburger.click()
      expect(hamburger.getAttribute('aria-expanded')).toBe('false')
    })

    it('restores body overflow to "" on close', () => {
      const hamburger = document.getElementById('hamburger')
      hamburger.click()
      hamburger.click()
      expect(document.body.style.overflow).toBe('')
    })
  })

  // ── Mobile link click ──────────────────────────────────────────────────────

  describe('mobile link click', () => {
    it('closes the menu when any mobile link is clicked', () => {
      document.getElementById('hamburger').click()
      document.querySelector('.mobile-link').click()
      expect(document.getElementById('mobile-menu').classList.contains('open')).toBe(false)
    })

    it('restores body scroll when closing via a mobile link', () => {
      document.getElementById('hamburger').click()
      document.querySelector('.mobile-link').click()
      expect(document.body.style.overflow).toBe('')
    })
  })

  // ── Outside click ──────────────────────────────────────────────────────────

  describe('outside click', () => {
    it('closes the menu when clicking outside the nav element', () => {
      document.getElementById('hamburger').click()
      // bubbles up to the document click listener; target is outside nav
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      expect(document.getElementById('mobile-menu').classList.contains('open')).toBe(false)
    })

    it('keeps the menu open when clicking inside the nav element', () => {
      document.getElementById('hamburger').click()
      document.getElementById('main-nav').dispatchEvent(new MouseEvent('click', { bubbles: true }))
      expect(document.getElementById('mobile-menu').classList.contains('open')).toBe(true)
    })

    it('does nothing when the menu is already closed and an outside click occurs', () => {
      expect(() => {
        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      }).not.toThrow()
    })
  })

  // ── ESC key ────────────────────────────────────────────────────────────────

  describe('ESC key', () => {
    it('closes the menu on Escape keydown', () => {
      document.getElementById('hamburger').click()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      expect(document.getElementById('mobile-menu').classList.contains('open')).toBe(false)
    })

    it('returns focus to the hamburger button after Escape', () => {
      const hamburger = document.getElementById('hamburger')
      hamburger.focus = vi.fn()
      hamburger.click()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      expect(hamburger.focus).toHaveBeenCalledOnce()
    })

    it('does not close the menu on other keys', () => {
      document.getElementById('hamburger').click()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
      expect(document.getElementById('mobile-menu').classList.contains('open')).toBe(true)
    })

    it('does not throw when Escape is pressed while the menu is already closed', () => {
      expect(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      }).not.toThrow()
    })
  })

  // ── Scroll-based nav styling ───────────────────────────────────────────────

  describe('scroll-based nav styling', () => {
    it('adds "scrolled" class when scrollY exceeds 60px', () => {
      vi.stubGlobal('scrollY', 61)
      window.dispatchEvent(new Event('scroll'))
      expect(document.getElementById('main-nav').classList.contains('scrolled')).toBe(true)
    })

    it('removes "scrolled" class when scrollY drops back to 60px or below', () => {
      vi.stubGlobal('scrollY', 61)
      window.dispatchEvent(new Event('scroll'))
      vi.stubGlobal('scrollY', 60)
      window.dispatchEvent(new Event('scroll'))
      expect(document.getElementById('main-nav').classList.contains('scrolled')).toBe(false)
    })

    it('does not add "scrolled" class at exactly 60px', () => {
      vi.stubGlobal('scrollY', 60)
      window.dispatchEvent(new Event('scroll'))
      expect(document.getElementById('main-nav').classList.contains('scrolled')).toBe(false)
    })

    it('runs the scroll check once on load (applies "scrolled" if already scrolled past 60px)', () => {
      // Re-load the script when already scrolled past threshold
      vi.stubGlobal('scrollY', 100)
      document.body.innerHTML = NAV_HTML
      loadNav()
      expect(document.getElementById('main-nav').classList.contains('scrolled')).toBe(true)
    })
  })
})
