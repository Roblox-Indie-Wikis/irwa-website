/**
 * TOC Sticky - Handles sticky positioning and mobile toggle functionality
 */

const TOC_ICON_SVG = `
  <svg class="toc-toggle-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="currentColor" aria-hidden="true" focusable="false">
    <circle cx="4" cy="6" r="1.25" />
    <rect x="8" y="5" width="12" height="2" rx="1" />
    <circle cx="4" cy="12" r="1.25" />
    <rect x="8" y="11" width="12" height="2" rx="1" />
    <circle cx="4" cy="18" r="1.25" />
    <rect x="8" y="17" width="12" height="2" rx="1" />
  </svg>`;

const CLOSE_ICON_SVG = `
  <svg class="toc-toggle-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>`;

const TOC_ANIMATION_MS = 300;

class TOCSticky {
  constructor(tocElement) {
    this.tocElement = tocElement;
    this.toggleBtn = tocElement.querySelector('.toc-toggle');
    this.toggleHome = this.toggleBtn ? this.toggleBtn.parentElement : null;
    this.toggleHost = document.querySelector('.site-header');
    this.tocNav = tocElement.querySelector('.toc-nav');
    this.isOpen = true;
    this.isMobile = null;
    this.closeTimer = null;

    this.init();
  }

  /**
   * Initialize event listeners
   */
  init() {
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggleToc());
    }

    // On mobile, following a section link dismisses the panel
    if (this.tocNav) {
      this.tocNav.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', () => {
          if (!this.isMobileViewport() || !this.isOpen) return;
          this.closeToc();
        });
      });
    }

    // Handle window resize for responsive behavior
    window.addEventListener('resize', () => this.handleResize());

    // Set initial state based on screen size
    this.setInitialState();

    // Handle scroll for active link highlighting
    this.setupScrollTracking();
  }

  /**
   * Keep the toggle inside the site header on mobile, back in the TOC on desktop
   */
  placeToggle(isMobile = this.isMobileViewport()) {
    if (!this.toggleBtn || !this.toggleHome) return;

    if (isMobile) {
      if (this.toggleHost && this.toggleBtn.parentElement !== this.toggleHost) {
        this.toggleHost.appendChild(this.toggleBtn);
      }
    } else if (this.toggleBtn.parentElement !== this.toggleHome) {
      this.toggleHome.appendChild(this.toggleBtn);
    }
  }

  /**
   * Determine initial state based on screen size
   */
  setInitialState() {
    const newIsMobile = this.isMobileViewport();

    // Relocate even when the breakpoint hasn't changed
    this.placeToggle(newIsMobile);

    if (newIsMobile === this.isMobile) return;

    this.isMobile = newIsMobile;
    if (this.isMobile) {
      this.closeToc({ animate: false });
    } else {
      this.openToc();
    }
  }

  /**
   * Handle window resize events
   */
  handleResize() {
    this.setInitialState();
  }

  /**
   * Toggle TOC visibility (mainly for mobile)
   */
  toggleToc() {
    if (this.isOpen) {
      this.closeToc();
    } else {
      this.openToc();
    }
  }

  /**
   * Is the mobile (slide-up panel) layout active?
   */
  isMobileViewport() {
    return window.matchMedia('(max-width: 1024px)').matches;
  }

  /**
   * Is reduced motion requested?
   */
  prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Swap the toggle button icon (TOC icon closed, X icon open)
   */
  renderToggleIcon(isOpen) {
    if (!this.toggleBtn) return;
    this.toggleBtn.innerHTML = isOpen ? CLOSE_ICON_SVG : TOC_ICON_SVG;
  }

  /**
   * Clear any pending close animation
   */
  clearCloseTimer() {
    if (this.closeTimer) {
      window.clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
  }

  /**
   * Finalize closing: restore the TOC toggle icon
   */
  finishClosing() {
    this.tocElement.classList.add('is-closed');
    this.tocElement.classList.remove('is-closing');
    this.tocNav.setAttribute('aria-hidden', 'true');
    this.toggleBtn.setAttribute('aria-expanded', 'false');
    this.renderToggleIcon(false);
  }

  /**
   * Close TOC
   */
  closeToc(options = {}) {
    const animate = options.animate !== false;

    this.clearCloseTimer();
    const wasOpen = this.isOpen;
    this.isOpen = false;

    const shouldAnimate =
      animate &&
      wasOpen &&
      !this.tocElement.classList.contains('is-closed') &&
      this.isMobileViewport() &&
      !this.prefersReducedMotion();

    if (!shouldAnimate) {
      this.finishClosing();
      return;
    }

    this.tocElement.classList.add('is-closing');
    if (this.toggleBtn) {
      this.toggleBtn.setAttribute('aria-expanded', 'false');
    }

    this.closeTimer = window.setTimeout(() => {
      this.finishClosing();
      this.closeTimer = null;
    }, TOC_ANIMATION_MS);
  }

  /**
   * Open TOC
   */
  openToc() {
    this.clearCloseTimer();
    this.isOpen = true;
    this.tocElement.classList.remove('is-closed');
    this.tocElement.classList.remove('is-closing');
    this.tocNav.setAttribute('aria-hidden', 'false');
    this.toggleBtn.setAttribute('aria-expanded', 'true');
    this.renderToggleIcon(true);
  }

  /**
   * Track scroll position and update active link highlighting
   */
  setupScrollTracking() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.setActiveLink(entry.target.id);
          }
        });
      },
      {
        rootMargin: '0px 0px -50% 0px', // Only consider top 50% as "in view"
        threshold: 0,
      }
    );

    // Observe only headings that are actually represented in the TOC
    this.tocElement.querySelectorAll('.toc-nav a[href^="#"]').forEach((link) => {
      const id = link.getAttribute('href').slice(1);
      const heading = document.getElementById(id);
      if (heading) {
        observer.observe(heading);
      }
    });
  }

  /**
   * Set the active link in TOC based on current scroll position
   */
  setActiveLink(headingId) {
    // Remove active class from all links
    this.tocElement.querySelectorAll('.toc-nav a').forEach((link) => {
      link.classList.remove('is-active');
    });

    // Add active class to the current heading's link
    const activeLink = this.tocElement.querySelector(
      `.toc-nav a[href="#${headingId}"]`
    );
    if (activeLink) {
      activeLink.classList.add('is-active');

      // Keep the active entry visible when the TOC itself has overflow.
      const navRect = this.tocNav.getBoundingClientRect();
      const linkRect = activeLink.getBoundingClientRect();
      if (linkRect.top < navRect.top || linkRect.bottom > navRect.bottom) {
        // Scroll only the TOC's own frame. `scrollIntoView()` can also move
        // the document viewport, which causes jumps during fast page scrolls.
        this.tocNav.scrollTop += linkRect.top - navRect.top;
      }
    }
  }
}
