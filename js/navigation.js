/**
 * ShopSphere Shared Navigation, Offcanvas Shopping Bag, Account/Policy Modals & Footer
 */

import {
  STORAGE_KEYS,
  resolvePath,
  formatINR,
  escapeHTML,
  debounce,
  readStorage,
  writeStorage,
  showToast
} from './utils.js';
import {
  getCart,
  getCartCount,
  getCartTotals,
  updateCartQuantity,
  removeFromCart
} from './cart.js';
import { getWishlistCount } from './wishlist.js';
import { fetchAllProducts, filterProducts } from './products.js';

const POLICY_CONTENT = {
  faqs: {
    title: 'Frequently Asked Questions',
    body: `
      <div class="mb-3">
        <h6 class="fw-semibold mb-1">Are prices and payments live on ShopSphere?</h6>
        <p class="text-muted small mb-0">ShopSphere is a curated frontend luxury storefront demo. All INR (₹) prices are sample catalog prices, and checkout payment options are simulated for demonstration purposes only.</p>
      </div>
      <div class="mb-3">
        <h6 class="fw-semibold mb-1">How does free shipping work?</h6>
        <p class="text-muted small mb-0">Demo orders of ₹999 or more qualify automatically for complimentary express delivery across India. Orders under ₹999 include a ₹99 standard shipping fee.</p>
      </div>
      <div>
        <h6 class="fw-semibold mb-1">Will my shopping bag and wishlist stay saved?</h6>
        <p class="text-muted small mb-0">Yes. Your bag, saved wishlist items, and recently viewed pieces are stored locally in your browser so they remain intact when you refresh.</p>
      </div>
    `
  },
  shipping: {
    title: 'Shipping Policy',
    body: `
      <p class="text-muted small">Orders above ₹999 ship free across major Indian cities including Mumbai, Bengaluru, Delhi NCR, Hyderabad, Chennai, Pune, and Kolkata.</p>
      <ul class="text-muted small mb-0 ps-3">
        <li class="mb-1">Estimated standard dispatch: 1–2 business days (simulated).</li>
        <li class="mb-1">Protective eco-linen and kraft luxury packaging on every parcel.</li>
        <li>Real-time order confirmation summary generated upon demo checkout.</li>
      </ul>
    `
  },
  returns: {
    title: 'Returns & Refunds (7 Days Hassle-Free)',
    body: `
      <p class="text-muted small">We offer a seamless 7-day return window on unworn, unused items in their original ShopSphere packaging.</p>
      <p class="text-muted small mb-0">Simply reach out via our Contact page with your demo order reference to initiate an exchange or refund walkthrough.</p>
    `
  },
  privacy: {
    title: 'Privacy Policy',
    body: `
      <p class="text-muted small">ShopSphere respects your privacy. All cart, wishlist, and demo checkout details remain exclusively within your browser's LocalStorage—no personal or payment data is transmitted to external payment servers.</p>
      <p class="text-muted small mb-0">We never collect, request, or store actual credit/debit card numbers, CVVs, or banking PINs.</p>
    `
  },
  terms: {
    title: 'Terms & Conditions',
    body: `
      <p class="text-muted small">This storefront is built as a portfolio-ready luxury retail demonstration powered by DummyJSON sample catalog data and sample INR pricing.</p>
      <p class="text-muted small mb-0">All brand names, product visuals, and simulated checkout flows are provided purely for interactive design demonstration.</p>
    `
  }
};

function getCurrentPageKey() {
  const path = window.location.pathname.replace(/\\/g, '/').toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (path.endsWith('/products.html')) {
    return params.get('filter') === 'offers' ? 'offers' : 'products';
  }
  if (path.endsWith('/about.html')) return 'about';
  if (path.endsWith('/contact.html')) return 'contact';
  if (path.endsWith('/wishlist.html')) return 'wishlist';
  if (path.endsWith('/cart.html')) return 'cart';
  if (path.endsWith('/checkout.html') || path.endsWith('/order-success.html')) return 'checkout';
  if (path.endsWith('/product-details.html')) return 'products';
  return 'home';
}

export function renderHeaderAndChrome() {
  const headerMount = document.getElementById('ssHeaderMount');
  if (!headerMount) return;

  const active = getCurrentPageKey();
  const currentTheme = readStorage(STORAGE_KEYS.THEME, 'ivory');

  headerMount.innerHTML = `
    <!-- Announcement Bar -->
    <div class="ss-announcement">
      <div class="ss-container ss-announcement-inner">
        <div class="ss-announcement-left">
          <span class="ss-announcement-item">
            <i class="bi bi-truck"></i>
            <span>Free Shipping on orders above ₹999</span>
          </span>
          <span class="ss-announcement-sep">|</span>
          <span class="ss-announcement-item ss-announcement-hide-sm">
            <i class="bi bi-arrow-repeat"></i>
            <span>Easy Returns</span>
          </span>
          <span class="ss-announcement-sep">|</span>
          <span class="ss-announcement-item ss-announcement-hide-sm">
            <i class="bi bi-headset"></i>
            <span>24/7 Customer Support</span>
          </span>
        </div>
        <div class="ss-announcement-right">
          <span class="ss-announcement-promo">New Year Sale – Up to 50% OFF</span>
          <a href="${resolvePath('pages/products.html?filter=offers')}" class="ss-announcement-cta">
            Shop Now <i class="bi bi-arrow-right"></i>
          </a>
        </div>
      </div>
    </div>

    <!-- Main Sticky Navbar -->
    <header class="ss-navbar" id="ssMainNavbar">
      <div class="ss-container ss-navbar-inner">
        <div class="d-flex align-items-center gap-2">
          <button
            class="ss-icon-btn d-lg-none"
            type="button"
            data-bs-toggle="offcanvas"
            data-bs-target="#ssMobileNavOffcanvas"
            aria-label="Open navigation menu"
          >
            <i class="bi bi-list fs-5"></i>
          </button>
          <a href="${resolvePath('index.html')}" class="ss-brand" aria-label="ShopSphere Home">
            <span class="ss-brand-icon"><i class="bi bi-bag-heart-fill"></i></span>
            <span class="ss-brand-text">Shop<span>Sphere</span></span>
          </a>
        </div>

        <nav aria-label="Main navigation" class="d-none d-lg-block">
          <ul class="ss-nav-links ss-nav-links-desktop">
            <li><a href="${resolvePath('index.html')}" class="ss-nav-link ${active === 'home' ? 'active' : ''}">Home</a></li>
            <li><a href="${resolvePath('pages/products.html')}" class="ss-nav-link ${active === 'products' ? 'active' : ''}">Products</a></li>
            <li><a href="${resolvePath('pages/products.html?filter=offers')}" class="ss-nav-link ${active === 'offers' ? 'active' : ''}">Offers</a></li>
            <li><a href="${resolvePath('pages/about.html')}" class="ss-nav-link ${active === 'about' ? 'active' : ''}">About</a></li>
            <li><a href="${resolvePath('pages/contact.html')}" class="ss-nav-link ${active === 'contact' ? 'active' : ''}">Contact</a></li>
          </ul>
        </nav>

        <div class="ss-search-wrap ss-search-desktop">
          <form class="ss-search-form" data-ss-search-form role="search">
            <i class="bi bi-search ss-search-icon"></i>
            <input
              type="search"
              class="ss-search-input"
              data-ss-search-input
              placeholder="Search for products, brands and more..."
              aria-label="Search for products, brands and more"
              autocomplete="off"
            />
            <button type="button" class="ss-search-clear" data-ss-search-clear aria-label="Clear search">
              <i class="bi bi-x-lg"></i>
            </button>
          </form>
          <div class="ss-search-dropdown" data-ss-search-dropdown></div>
        </div>

        <div class="ss-nav-actions">
          <a
            href="${resolvePath('pages/wishlist.html')}"
            class="ss-icon-btn"
            aria-label="Wishlist"
            title="Wishlist"
          >
            <i class="bi bi-heart"></i>
            <span class="ss-count-badge is-gold is-empty" data-ss-wishlist-count>0</span>
          </a>

          <button
            type="button"
            class="ss-icon-btn"
            data-bs-toggle="offcanvas"
            data-bs-target="#ssCartOffcanvas"
            aria-label="Open shopping bag"
            title="Shopping Bag"
          >
            <i class="bi bi-bag"></i>
            <span class="ss-count-badge is-empty" data-ss-cart-count>0</span>
          </button>

          <div class="dropdown">
            <button
              type="button"
              class="ss-icon-btn"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              aria-label="Account and preferences"
              title="Account & Preferences"
            >
              <i class="bi bi-person"></i>
            </button>
            <ul class="dropdown-menu dropdown-menu-end shadow-sm border" style="min-width: 220px;">
              <li class="px-3 py-2 border-bottom">
                <div class="small fw-semibold">Guest Shopper</div>
                <div class="text-muted" style="font-size: 0.74rem;">India Storefront (INR Demo)</div>
              </li>
              <li><a class="dropdown-item py-2 small" href="${resolvePath('pages/wishlist.html')}"><i class="bi bi-heart me-2 text-warning"></i>Saved Wishlist</a></li>
              <li><a class="dropdown-item py-2 small" href="${resolvePath('pages/cart.html')}"><i class="bi bi-bag me-2"></i>View Full Bag</a></li>
              <li><a class="dropdown-item py-2 small" href="${resolvePath('pages/checkout.html')}"><i class="bi bi-credit-card me-2"></i>Demo Checkout</a></li>
              <li><hr class="dropdown-divider"></li>
              <li class="px-3 py-1">
                <button type="button" class="btn btn-sm btn-outline-secondary w-100" id="ssThemeToggleBtn">
                  <i class="bi bi-palette me-1"></i>
                  Tone: ${currentTheme === 'linen' ? 'Warm Linen' : 'Warm Ivory'}
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Mobile Search Bar -->
      <div class="ss-container ss-mobile-search-bar">
        <div class="ss-search-wrap w-100 mw-100">
          <form class="ss-search-form" data-ss-search-form role="search">
            <i class="bi bi-search ss-search-icon"></i>
            <input
              type="search"
              class="ss-search-input"
              data-ss-search-input
              placeholder="Search for products, brands and more..."
              aria-label="Search products on mobile"
              autocomplete="off"
            />
            <button type="button" class="ss-search-clear" data-ss-search-clear aria-label="Clear search">
              <i class="bi bi-x-lg"></i>
            </button>
          </form>
          <div class="ss-search-dropdown" data-ss-search-dropdown></div>
        </div>
      </div>
    </header>

    <!-- Mobile Navigation Offcanvas -->
    <div class="offcanvas offcanvas-start" tabindex="-1" id="ssMobileNavOffcanvas" aria-labelledby="ssMobileNavLabel" style="background-color: var(--ss-ivory); max-width: 300px;">
      <div class="offcanvas-header border-bottom bg-white">
        <h5 class="offcanvas-title font-heading fw-bold" id="ssMobileNavLabel">Shop<span style="color: var(--ss-gold);">Sphere</span></h5>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close menu"></button>
      </div>
      <div class="offcanvas-body d-flex flex-column justify-content-between">
        <ul class="list-unstyled d-flex flex-column gap-2 fs-6">
          <li><a href="${resolvePath('index.html')}" class="d-block py-2 px-3 rounded ${active === 'home' ? 'bg-white fw-semibold' : ''}">Home</a></li>
          <li><a href="${resolvePath('pages/products.html')}" class="d-block py-2 px-3 rounded ${active === 'products' ? 'bg-white fw-semibold' : ''}">Products</a></li>
          <li><a href="${resolvePath('pages/products.html?filter=offers')}" class="d-block py-2 px-3 rounded ${active === 'offers' ? 'bg-white fw-semibold' : ''}">Offers &amp; New Year Sale</a></li>
          <li><a href="${resolvePath('pages/wishlist.html')}" class="d-block py-2 px-3 rounded ${active === 'wishlist' ? 'bg-white fw-semibold' : ''}">Wishlist</a></li>
          <li><a href="${resolvePath('pages/cart.html')}" class="d-block py-2 px-3 rounded ${active === 'cart' ? 'bg-white fw-semibold' : ''}">Shopping Bag</a></li>
          <li><a href="${resolvePath('pages/about.html')}" class="d-block py-2 px-3 rounded ${active === 'about' ? 'bg-white fw-semibold' : ''}">About Us</a></li>
          <li><a href="${resolvePath('pages/contact.html')}" class="d-block py-2 px-3 rounded ${active === 'contact' ? 'bg-white fw-semibold' : ''}">Contact</a></li>
        </ul>
        <div class="p-3 rounded border bg-white small text-muted">
          <div class="fw-semibold text-dark mb-1">Complimentary Shipping</div>
          Free delivery across India on demo orders above ₹999.
        </div>
      </div>
    </div>

    <!-- Offcanvas Shopping Bag -->
    <div class="offcanvas offcanvas-end ss-offcanvas" tabindex="-1" id="ssCartOffcanvas" aria-labelledby="ssCartOffcanvasLabel">
      <div class="offcanvas-header">
        <div>
          <h5 class="offcanvas-title font-heading mb-0" id="ssCartOffcanvasLabel">Your Shopping Bag</h5>
          <span class="small text-muted" id="ssOffcanvasBagSubtitle">Curated luxury essentials</span>
        </div>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close bag"></button>
      </div>
      <div class="offcanvas-body" id="ssCartOffcanvasBody"></div>
    </div>

    <!-- Policy / Support Info Modal -->
    <div class="modal fade" id="ssPolicyModal" tabindex="-1" aria-labelledby="ssPolicyModalTitle" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg" style="background-color: var(--ss-ivory);">
          <div class="modal-header bg-white border-bottom">
            <h5 class="modal-title font-heading" id="ssPolicyModalTitle">Information</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body p-4" id="ssPolicyModalBody"></div>
          <div class="modal-footer bg-white border-top">
            <button type="button" class="ss-btn ss-btn-primary ss-btn-sm" data-bs-dismiss="modal">Got it</button>
          </div>
        </div>
      </div>
    </div>
  `;

  setupNavbarInteractions();
  setupSearchBars();
  updateBadges();
  renderOffcanvasCart();
}

export function renderFooter() {
  const footerMount = document.getElementById('ssFooterMount');
  if (!footerMount) return;

  footerMount.innerHTML = `
    <footer class="ss-footer">
      <div class="ss-container">
        <div class="row g-4 g-lg-5">
          <div class="col-lg-4 col-md-6">
            <div class="ss-footer-brand">Shop<span>Sphere</span></div>
            <p class="ss-footer-desc">
              Discover Your Style. Experience Better Shopping. Curated lifestyle, tech, home, and wardrobe essentials crafted for modern Indian shoppers.
            </p>
            <div class="ss-social-row">
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" class="ss-social-link" aria-label="Instagram"><i class="bi bi-instagram"></i></a>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" class="ss-social-link" aria-label="Facebook"><i class="bi bi-facebook"></i></a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" class="ss-social-link" aria-label="Twitter"><i class="bi bi-twitter-x"></i></a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" class="ss-social-link" aria-label="YouTube"><i class="bi bi-youtube"></i></a>
            </div>
          </div>

          <div class="col-lg-2 col-md-6 col-6">
            <h6 class="ss-footer-heading">Quick Links</h6>
            <ul class="ss-footer-links">
              <li><a href="${resolvePath('index.html')}">Home</a></li>
              <li><a href="${resolvePath('pages/products.html')}">Products</a></li>
              <li><a href="${resolvePath('pages/products.html?filter=offers')}">Offers</a></li>
              <li><a href="${resolvePath('pages/about.html')}">About Us</a></li>
              <li><a href="${resolvePath('pages/contact.html')}">Contact</a></li>
            </ul>
          </div>

          <div class="col-lg-3 col-md-6 col-6">
            <h6 class="ss-footer-heading">Customer Support</h6>
            <ul class="ss-footer-links">
              <li><button type="button" data-ss-policy="faqs">FAQs</button></li>
              <li><button type="button" data-ss-policy="shipping">Shipping Policy</button></li>
              <li><button type="button" data-ss-policy="returns">Returns &amp; Refunds</button></li>
              <li><button type="button" data-ss-policy="privacy">Privacy Policy</button></li>
              <li><button type="button" data-ss-policy="terms">Terms &amp; Conditions</button></li>
            </ul>
          </div>

          <div class="col-lg-3 col-md-6">
            <h6 class="ss-footer-heading">Private Newsletter</h6>
            <p class="small mb-3" style="color: rgba(247, 241, 233, 0.72);">
              Receive seasonal collection previews, member offers, and editorial stories.
            </p>
            <form id="ssNewsletterForm" class="d-flex flex-column gap-2" novalidate>
              <input
                type="email"
                id="ssNewsletterEmail"
                class="form-control ss-newsletter-input"
                placeholder="Enter your email address"
                aria-label="Newsletter email address"
                required
              />
              <button type="submit" class="ss-btn ss-btn-gold w-100">
                Subscribe <i class="bi bi-arrow-right"></i>
              </button>
              <div id="ssNewsletterFeedback" class="small" style="min-height: 18px;"></div>
            </form>
          </div>
        </div>

        <div class="ss-footer-bottom">
          <div>Copyright &copy; 2026 ShopSphere. All rights reserved.</div>
          <div>Demo Storefront &bull; Sample INR (₹) Pricing &bull; Simulated Checkout</div>
        </div>
      </div>
    </footer>
  `;

  // Policy modal triggers
  footerMount.querySelectorAll('[data-ss-policy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-ss-policy');
      const data = POLICY_CONTENT[key];
      if (!data) return;
      document.getElementById('ssPolicyModalTitle').textContent = data.title;
      document.getElementById('ssPolicyModalBody').innerHTML = data.body;
      const modalEl = document.getElementById('ssPolicyModal');
      if (window.bootstrap && modalEl) {
        window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
      }
    });
  });

  // Newsletter form
  const form = document.getElementById('ssNewsletterForm');
  const emailInput = document.getElementById('ssNewsletterEmail');
  const feedback = document.getElementById('ssNewsletterFeedback');
  if (form && emailInput && feedback) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = emailInput.value.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
      if (!valid) {
        feedback.style.color = '#F3B6AE';
        feedback.textContent = 'Please enter a valid email address.';
        return;
      }
      writeStorage(STORAGE_KEYS.NEWSLETTER, val);
      feedback.style.color = '#8BD8B2';
      feedback.textContent = 'Welcome to ShopSphere! Watch your inbox for curated updates.';
      emailInput.value = '';
      showToast('Subscribed to the ShopSphere newsletter!', 'success');
    });
  }
}

function setupNavbarInteractions() {
  const navbar = document.getElementById('ssMainNavbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('is-scrolled', window.scrollY > 18);
    }, { passive: true });
  }

  const themeBtn = document.getElementById('ssThemeToggleBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = readStorage(STORAGE_KEYS.THEME, 'ivory');
      const next = current === 'ivory' ? 'linen' : 'ivory';
      writeStorage(STORAGE_KEYS.THEME, next);
      document.documentElement.setAttribute('data-ss-theme', next);
      themeBtn.innerHTML = `<i class="bi bi-palette me-1"></i> Tone: ${next === 'linen' ? 'Warm Linen' : 'Warm Ivory'}`;
      showToast(`Switched background tone to ${next === 'linen' ? 'Warm Linen' : 'Warm Ivory'}.`);
    });
  }
}

function setupSearchBars() {
  const forms = document.querySelectorAll('[data-ss-search-form]');
  forms.forEach((form) => {
    const wrap = form.closest('.ss-search-wrap');
    const input = form.querySelector('[data-ss-search-input]');
    const clearBtn = form.querySelector('[data-ss-search-clear]');
    const dropdown = wrap ? wrap.querySelector('[data-ss-search-dropdown]') : null;
    if (!input) return;

    const currentQuery = new URLSearchParams(window.location.search).get('q') || '';
    if (currentQuery && !input.value) {
      input.value = currentQuery;
      if (clearBtn) clearBtn.classList.add('visible');
    }

    const updateDropdown = debounce(async () => {
      const q = input.value.trim();
      if (clearBtn) clearBtn.classList.toggle('visible', q.length > 0);
      if (!dropdown) return;

      if (q.length < 2) {
        dropdown.classList.remove('open');
        dropdown.innerHTML = '';
        return;
      }

      const products = await fetchAllProducts();
      const matches = filterProducts(products, { query: q }).slice(0, 6);

      if (!matches.length) {
        dropdown.innerHTML = `
          <div class="p-3 text-center small text-muted">
            We couldn't find that item. Press Enter to browse all products.
          </div>
        `;
        dropdown.classList.add('open');
        return;
      }

      dropdown.innerHTML = matches
        .map(
          (p) => `
          <a href="${resolvePath(`pages/product-details.html?id=${p.id}`)}" class="ss-search-result-item">
            <img src="${escapeHTML(p.thumbnail)}" alt="${escapeHTML(p.title)}" class="ss-search-result-thumb" loading="lazy" />
            <div class="flex-grow-1 overflow-hidden">
              <div class="small fw-semibold text-truncate">${escapeHTML(p.title)}</div>
              <div class="text-muted" style="font-size: 0.75rem;">${escapeHTML(p.categoryLabel)}</div>
            </div>
            <div class="small fw-bold text-nowrap">${formatINR(p.priceInr)}</div>
          </a>
        `
        )
        .join('') +
        `<a href="${resolvePath(`pages/products.html?q=${encodeURIComponent(q)}`)}" class="d-block text-center py-2 small fw-semibold bg-light" style="color: var(--ss-gold);">View all results for "${escapeHTML(q)}" &rarr;</a>`;
      dropdown.classList.add('open');
    }, 220);

    input.addEventListener('input', updateDropdown);

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        input.value = '';
        clearBtn.classList.remove('visible');
        if (dropdown) dropdown.classList.remove('open');
        input.dispatchEvent(new Event('ss:cleared', { bubbles: true }));
        input.focus();
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      const onProductsPage = window.location.pathname.replace(/\\/g, '/').toLowerCase().endsWith('/products.html');
      if (onProductsPage) {
        window.dispatchEvent(new CustomEvent('shopsphere:search-submitted', { detail: { query: q } }));
        if (dropdown) dropdown.classList.remove('open');
      } else {
        const target = q
          ? resolvePath(`pages/products.html?q=${encodeURIComponent(q)}`)
          : resolvePath('pages/products.html');
        window.location.href = target;
      }
    });

    document.addEventListener('click', (e) => {
      if (dropdown && wrap && !wrap.contains(e.target)) {
        dropdown.classList.remove('open');
      }
    });
  });
}

export function updateBadges() {
  const cartCount = getCartCount();
  const wishlistCount = getWishlistCount();

  document.querySelectorAll('[data-ss-cart-count]').forEach((el) => {
    el.textContent = String(cartCount);
    el.classList.toggle('is-empty', cartCount === 0);
  });

  document.querySelectorAll('[data-ss-wishlist-count]').forEach((el) => {
    el.textContent = String(wishlistCount);
    el.classList.toggle('is-empty', wishlistCount === 0);
  });
}

export function renderOffcanvasCart() {
  const body = document.getElementById('ssCartOffcanvasBody');
  const subtitle = document.getElementById('ssOffcanvasBagSubtitle');
  if (!body) return;

  const cart = getCart();
  const totals = getCartTotals();

  if (subtitle) {
    subtitle.textContent =
      totals.itemCount === 0
        ? 'Your bag is currently empty'
        : `${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'} in your bag`;
  }

  if (!cart.length) {
    body.innerHTML = `
      <div class="my-auto text-center px-3 py-5">
        <div class="ss-empty-icon mx-auto"><i class="bi bi-bag-heart"></i></div>
        <h5 class="font-heading mb-2">Your shopping bag is waiting for something special.</h5>
        <p class="small text-muted mb-4">Explore curated collections and add pieces you love.</p>
        <a href="${resolvePath('pages/products.html')}" class="ss-btn ss-btn-primary" data-bs-dismiss="offcanvas">
          Continue Shopping
        </a>
      </div>
    `;
    return;
  }

  const shippingProgressMsg =
    totals.freeShippingRemaining > 0
      ? `Add <strong>${formatINR(totals.freeShippingRemaining)}</strong> more for Free Shipping`
      : `<i class="bi bi-check-circle-fill text-success me-1"></i>You've unlocked <strong>Free Shipping!</strong>`;

  body.innerHTML = `
    <div class="p-2 px-3 rounded border bg-white small mb-3">${shippingProgressMsg}</div>
    <div class="d-flex flex-column gap-2 overflow-auto pe-1 flex-grow-1" style="max-height: 52vh;">
      ${cart
        .map(
          (item) => `
        <div class="ss-cart-item" data-cart-item-id="${item.id}">
          <img src="${escapeHTML(item.thumbnail)}" alt="${escapeHTML(item.title)}" class="ss-cart-item-img" />
          <div class="flex-grow-1 overflow-hidden">
            <a href="${resolvePath(`pages/product-details.html?id=${item.id}`)}" class="small fw-semibold d-block text-truncate">${escapeHTML(item.title)}</a>
            <div class="small text-muted mb-2">${formatINR(item.priceInr)} <span style="font-size: 0.7rem;">(Demo)</span></div>
            <div class="d-flex align-items-center justify-content-between">
              <div class="ss-qty-stepper">
                <button type="button" class="ss-qty-btn" data-ss-bag-dec="${item.id}" aria-label="Decrease quantity">-</button>
                <span class="ss-qty-val">${item.quantity}</span>
                <button type="button" class="ss-qty-btn" data-ss-bag-inc="${item.id}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="btn btn-link btn-sm text-danger p-0 text-decoration-none" data-ss-bag-remove="${item.id}" aria-label="Remove item">
                <i class="bi bi-trash3"></i>
              </button>
            </div>
          </div>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="mt-auto pt-3 border-top bg-white rounded-3 p-3 mt-3 border">
      <div class="d-flex justify-content-between small mb-1">
        <span class="text-muted">Subtotal</span>
        <span class="fw-medium">${formatINR(totals.subtotal)}</span>
      </div>
      <div class="d-flex justify-content-between small mb-1">
        <span class="text-muted">Estimated Savings</span>
        <span class="text-success fw-medium">-${formatINR(totals.savings)}</span>
      </div>
      <div class="d-flex justify-content-between small mb-2">
        <span class="text-muted">Shipping Fee</span>
        <span class="fw-medium">${totals.shipping === 0 ? '<span class="text-success">Free</span>' : formatINR(totals.shipping)}</span>
      </div>
      <div class="d-flex justify-content-between fw-bold pt-2 border-top mb-3">
        <span>Total</span>
        <span>${formatINR(totals.finalTotal)}</span>
      </div>
      <div class="d-grid gap-2">
        <a href="${resolvePath('pages/checkout.html')}" class="ss-btn ss-btn-primary">
          Proceed to Checkout <i class="bi bi-arrow-right"></i>
        </a>
        <div class="d-flex gap-2">
          <a href="${resolvePath('pages/cart.html')}" class="ss-btn ss-btn-outline ss-btn-sm flex-grow-1">View Full Bag</a>
          <button type="button" class="ss-btn ss-btn-outline ss-btn-sm flex-grow-1" data-bs-dismiss="offcanvas">Continue Shopping</button>
        </div>
      </div>
    </div>
  `;

  body.querySelectorAll('[data-ss-bag-dec]').forEach((btn) => {
    btn.addEventListener('click', () => updateCartQuantity(btn.getAttribute('data-ss-bag-dec'), -1));
  });
  body.querySelectorAll('[data-ss-bag-inc]').forEach((btn) => {
    btn.addEventListener('click', () => updateCartQuantity(btn.getAttribute('data-ss-bag-inc'), 1));
  });
  body.querySelectorAll('[data-ss-bag-remove]').forEach((btn) => {
    btn.addEventListener('click', () => removeFromCart(btn.getAttribute('data-ss-bag-remove')));
  });
}

// Listen for global cart/wishlist updates
window.addEventListener('shopsphere:cart-updated', () => {
  updateBadges();
  renderOffcanvasCart();
});

window.addEventListener('shopsphere:wishlist-updated', () => {
  updateBadges();
});
