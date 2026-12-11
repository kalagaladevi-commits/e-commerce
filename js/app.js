/**
 * ShopSphere Main Application Module
 */

import {
  STORAGE_KEYS,
  resolvePath,
  formatINR,
  escapeHTML,
  renderStarsHTML,
  readStorage,
  writeStorage,
  getQueryParam,
  showToast
} from './utils.js';
import {
  STOREFRONT_CATEGORIES,
  fetchAllProducts,
  fetchProductById,
  filterProducts,
  sortProducts,
  getStorefrontCategoryLabel
} from './products.js';
import {
  getCart,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  getCartTotals
} from './cart.js';
import {
  getWishlist,
  isInWishlist,
  toggleWishlist,
  removeFromWishlist
} from './wishlist.js';
import { renderHeaderAndChrome, renderFooter } from './navigation.js';
import { initCheckoutPage } from './checkout.js';

let catalogCache = [];

/**
 * Initialize saved theme tone before rendering
 */
function applySavedTheme() {
  const theme = readStorage(STORAGE_KEYS.THEME, 'ivory', (v) => v === 'ivory' || v === 'linen');
  document.documentElement.setAttribute('data-ss-theme', theme);
}

/**
 * Shared Skeleton Loader Grid
 */
function renderSkeletonGrid(container, count = 6) {
  if (!container) return;
  container.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <div class="ss-skeleton-card">
        <div class="ss-skeleton mb-3" style="aspect-ratio: 1 / 1; width: 100%;"></div>
        <div class="ss-skeleton mb-2" style="height: 10px; width: 45%;"></div>
        <div class="ss-skeleton mb-2" style="height: 15px; width: 90%;"></div>
        <div class="ss-skeleton mb-3" style="height: 12px; width: 60%;"></div>
        <div class="ss-skeleton" style="height: 34px; width: 100%;"></div>
      </div>
    `
    )
    .join('');
}

/**
 * Shared Product Card Markup
 */
function createProductCardHTML(product) {
  const wished = isInWishlist(product.id);
  const detailsUrl = resolvePath(`pages/product-details.html?id=${product.id}`);

  return `
    <article class="ss-product-card ss-fade-in" data-product-id="${product.id}">
      <div class="ss-product-media">
        <span class="ss-discount-badge">-${product.discountPct}%</span>
        <button
          type="button"
          class="ss-wishlist-btn ${wished ? 'is-active' : ''}"
          data-ss-wishlist-toggle="${product.id}"
          aria-label="${wished ? 'Remove from wishlist' : 'Save to wishlist'}"
          title="${wished ? 'Saved in Wishlist' : 'Save to Wishlist'}"
        >
          <i class="bi ${wished ? 'bi-heart-fill' : 'bi-heart'}"></i>
        </button>
        <a href="${detailsUrl}" class="d-block w-100 h-100" aria-label="${escapeHTML(product.title)}">
          <img
            src="${escapeHTML(product.thumbnail)}"
            alt="${escapeHTML(product.title)}"
            class="ss-product-img"
            loading="lazy"
          />
        </a>
      </div>

      <div class="ss-product-body">
        <div class="ss-product-cat">${escapeHTML(product.categoryLabel)}</div>
        <a href="${detailsUrl}" class="ss-product-title">${escapeHTML(product.title)}</a>

        <div class="ss-rating-row">
          <span class="ss-stars" aria-label="Rated ${product.rating} out of 5">
            ${renderStarsHTML(product.rating)}
          </span>
          <span class="ss-rating-val">${product.rating}</span>
          <span class="ss-review-count">(${product.reviewCount})</span>
        </div>

        <div class="ss-price-row">
          <span class="ss-price-current">${formatINR(product.priceInr)}</span>
          <span class="ss-price-original">${formatINR(product.originalPriceInr)}</span>
          <span class="ss-price-save">${product.discountPct}% off</span>
        </div>

        <button
          type="button"
          class="ss-add-btn"
          data-ss-add-cart="${product.id}"
        >
          <i class="bi bi-bag-plus"></i>
          <span>Add to Bag</span>
        </button>
      </div>
    </article>
  `;
}

/**
 * Delegated click listener for product cards (Add to Bag & Wishlist Heart)
 */
function setupProductGridDelegation() {
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-ss-add-cart]');
    if (addBtn) {
      const id = Number(addBtn.getAttribute('data-ss-add-cart'));
      const product = catalogCache.find((p) => p.id === id);
      if (product) {
        addToCart(product, 1);
        const origHTML = addBtn.innerHTML;
        addBtn.classList.add('added');
        addBtn.innerHTML = '<i class="bi bi-check2"></i><span>Added</span>';
        window.setTimeout(() => {
          addBtn.classList.remove('added');
          addBtn.innerHTML = origHTML;
        }, 1200);
      }
      return;
    }

    const wishBtn = e.target.closest('[data-ss-wishlist-toggle]');
    if (wishBtn) {
      const id = Number(wishBtn.getAttribute('data-ss-wishlist-toggle'));
      const product = catalogCache.find((p) => p.id === id);
      if (product) {
        const active = toggleWishlist(product);
        wishBtn.classList.toggle('is-active', active);
        const icon = wishBtn.querySelector('i');
        if (icon) {
          icon.className = `bi ${active ? 'bi-heart-fill' : 'bi-heart'}`;
        }
      }
    }
  });
}

/* ==========================================================================
   HOMEPAGE INITIALIZATION
   ========================================================================== */
async function initHomePage() {
  const catGrid = document.getElementById('ssCategoryGrid');
  const featuredGrid = document.getElementById('ssFeaturedGrid');
  const tabButtons = document.querySelectorAll('[data-ss-featured-tab]');
  if (!catGrid || !featuredGrid) return;

  // Render 8 Shop by Category cards
  catGrid.innerHTML = STOREFRONT_CATEGORIES.map(
    (cat) => `
    <div
      class="ss-category-card"
      role="button"
      tabindex="0"
      data-ss-home-category="${cat.slug}"
      aria-label="Filter ${escapeHTML(cat.name)} products"
    >
      <div class="ss-category-thumb-wrap">
        <img
          src="${resolvePath(cat.image)}"
          alt="${escapeHTML(cat.name)}"
          class="ss-category-thumb ${cat.isCutout ? 'is-cutout' : ''}"
          loading="lazy"
        />
      </div>
      <div class="ss-category-name">${escapeHTML(cat.name)}</div>
    </div>
  `
  ).join('');

  renderSkeletonGrid(featuredGrid, 12);
  catalogCache = await fetchAllProducts();

  const renderFeatured = (categorySlug = 'all') => {
    let filtered = filterProducts(catalogCache, { category: categorySlug });
    filtered = sortProducts(filtered, 'featured').slice(0, 12);

    if (!filtered.length) {
      featuredGrid.innerHTML = `
        <div class="ss-empty-state" style="grid-column: 1 / -1;">
          <div class="ss-empty-icon mx-auto"><i class="bi bi-search"></i></div>
          <h5 class="font-heading">We couldn't find items in this category right now.</h5>
          <button type="button" class="ss-btn ss-btn-outline mt-3" id="ssResetHomeFeatured">Show All Featured</button>
        </div>
      `;
      document.getElementById('ssResetHomeFeatured')?.addEventListener('click', () => activateCategory('all'));
      return;
    }

    featuredGrid.innerHTML = filtered.map(createProductCardHTML).join('');
  };

  const activateCategory = (slug) => {
    tabButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-ss-featured-tab') === slug);
    });
    catGrid.querySelectorAll('[data-ss-home-category]').forEach((card) => {
      card.classList.toggle('active', card.getAttribute('data-ss-home-category') === slug);
    });
    renderFeatured(slug);
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activateCategory(btn.getAttribute('data-ss-featured-tab'));
    });
  });

  catGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-ss-home-category]');
    if (!card) return;
    const slug = card.getAttribute('data-ss-home-category');
    activateCategory(slug);
    document.getElementById('featuredProductsSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  catGrid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const card = e.target.closest('[data-ss-home-category]');
      if (!card) return;
      e.preventDefault();
      card.click();
    }
  });

  renderFeatured('all');
}

/* ==========================================================================
   PRODUCTS DISCOVERY PAGE
   ========================================================================== */
async function initProductsPage() {
  const grid = document.getElementById('ssCatalogGrid');
  const tabsWrap = document.getElementById('ssCatalogCategoryTabs');
  const sortSelect = document.getElementById('ssCatalogSort');
  const countLabel = document.getElementById('ssCatalogCount');
  const headingEl = document.getElementById('ssCatalogHeading');
  const clearBtn = document.getElementById('ssClearFiltersBtn');
  if (!grid || !tabsWrap) return;

  const state = {
    category: getQueryParam('category') || 'all',
    query: getQueryParam('q') || '',
    offersOnly: getQueryParam('filter') === 'offers',
    sort: getQueryParam('sort') || 'featured'
  };

  if (sortSelect) sortSelect.value = state.sort;

  const renderCategoryTabs = () => {
    const pills = [{ slug: 'all', name: 'All Collections' }, ...STOREFRONT_CATEGORIES];
    tabsWrap.innerHTML = pills
      .map(
        (c) => `
      <button
        type="button"
        class="ss-tab-btn ${state.category === c.slug ? 'active' : ''}"
        data-ss-cat-filter="${c.slug}"
      >
        ${escapeHTML(c.name)}
      </button>
    `
      )
      .join('');
  };

  const applyAndRender = () => {
    let items = filterProducts(catalogCache, state);
    items = sortProducts(items, state.sort);

    if (headingEl) {
      if (state.offersOnly) {
        headingEl.textContent = 'New Year Offers & Curated Deals';
      } else if (state.category !== 'all') {
        headingEl.textContent = getStorefrontCategoryLabel(state.category);
      } else if (state.query) {
        headingEl.textContent = `Search Results for "${state.query}"`;
      } else {
        headingEl.textContent = 'All Curated Collections';
      }
    }

    if (countLabel) {
      countLabel.textContent = `Showing ${items.length} ${items.length === 1 ? 'product' : 'products'}`;
    }

    if (!items.length) {
      grid.innerHTML = `
        <div class="ss-empty-state" style="grid-column: 1 / -1;">
          <div class="ss-empty-icon mx-auto"><i class="bi bi-search"></i></div>
          <h4 class="font-heading mb-2">We couldn't find that item. Let's try something else.</h4>
          <p class="small text-muted mb-4">Try adjusting your search keywords or clearing active category filters.</p>
          <button type="button" class="ss-btn ss-btn-primary" id="ssEmptyResetBtn">Clear Filters</button>
        </div>
      `;
      document.getElementById('ssEmptyResetBtn')?.addEventListener('click', resetAll);
      return;
    }

    grid.innerHTML = items.map(createProductCardHTML).join('');
  };

  const resetAll = () => {
    state.category = 'all';
    state.query = '';
    state.offersOnly = false;
    state.sort = 'featured';
    if (sortSelect) sortSelect.value = 'featured';
    document.querySelectorAll('[data-ss-search-input]').forEach((inp) => {
      inp.value = '';
    });
    document.querySelectorAll('[data-ss-search-clear]').forEach((btn) => btn.classList.remove('visible'));
    renderCategoryTabs();
    applyAndRender();
  };

  renderCategoryTabs();
  renderSkeletonGrid(grid, 12);
  catalogCache = await fetchAllProducts();
  applyAndRender();

  tabsWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ss-cat-filter]');
    if (!btn) return;
    state.category = btn.getAttribute('data-ss-cat-filter');
    renderCategoryTabs();
    applyAndRender();
  });

  sortSelect?.addEventListener('change', () => {
    state.sort = sortSelect.value;
    applyAndRender();
  });

  clearBtn?.addEventListener('click', resetAll);

  window.addEventListener('shopsphere:search-submitted', (e) => {
    state.query = e.detail?.query || '';
    applyAndRender();
  });

  document.addEventListener('ss:cleared', () => {
    state.query = '';
    applyAndRender();
  });
}

/* ==========================================================================
   PRODUCT DETAILS PAGE
   ========================================================================== */
async function initProductDetailsPage() {
  const container = document.getElementById('ssPdpContainer');
  const relatedGrid = document.getElementById('ssRelatedGrid');
  if (!container) return;

  const id = Number(getQueryParam('id')) || 1;
  catalogCache = await fetchAllProducts();
  const product = await fetchProductById(id);

  if (!product) {
    container.innerHTML = `
      <div class="ss-empty-state">
        <div class="ss-empty-icon mx-auto"><i class="bi bi-exclamation-diamond"></i></div>
        <h3 class="font-heading mb-2">We couldn't locate that piece.</h3>
        <p class="text-muted small mb-4">It may have moved or is temporarily unavailable in the catalog.</p>
        <a href="${resolvePath('pages/products.html')}" class="ss-btn ss-btn-primary">Browse All Products</a>
      </div>
    `;
    return;
  }

  document.title = `${product.title} — ShopSphere`;

  // Persist Recently Viewed
  const recent = readStorage(STORAGE_KEYS.RECENTLY_VIEWED, [], Array.isArray);
  const nextRecent = [product.id, ...recent.filter((rid) => rid !== product.id)].slice(0, 6);
  writeStorage(STORAGE_KEYS.RECENTLY_VIEWED, nextRecent);

  const stockClass =
    product.stock <= 0 ? 'out-stock' : product.stock <= 6 ? 'low-stock' : 'in-stock';
  const stockText =
    product.stock <= 0
      ? 'Out of Stock'
      : product.stock <= 6
      ? `Only ${product.stock} left in stock`
      : `In Stock (${product.stock} available)`;

  const wished = isInWishlist(product.id);
  const images = product.images.filter(Boolean);
  if (!images.length) images.push(product.thumbnail);

  container.innerHTML = `
    <div class="ss-breadcrumb mb-3">
      <a href="${resolvePath('index.html')}">Home</a>
      <span>/</span>
      <a href="${resolvePath(`pages/products.html?category=${product.categorySlug}`)}">${escapeHTML(product.categoryLabel)}</a>
      <span>/</span>
      <span class="text-dark fw-medium">${escapeHTML(product.title)}</span>
    </div>

    <div class="row g-4 align-items-start">
      <div class="col-lg-6">
        <div class="ss-pdp-gallery">
          <div class="ss-pdp-main-img-wrap">
            <img src="${escapeHTML(images[0])}" alt="${escapeHTML(product.title)}" id="ssPdpMainImg" class="ss-pdp-main-img" />
          </div>
          <div class="ss-pdp-thumbs">
            ${images
              .map(
                (src, idx) => `
              <button type="button" class="ss-pdp-thumb ${idx === 0 ? 'active' : ''}" data-ss-pdp-thumb="${escapeHTML(src)}" aria-label="View image ${idx + 1}">
                <img src="${escapeHTML(src)}" alt="${escapeHTML(product.title)} view ${idx + 1}" />
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="col-lg-6">
        <div class="ss-pdp-info-card">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <span class="ss-eyebrow mb-0">${escapeHTML(product.brand)} &bull; ${escapeHTML(product.categoryLabel)}</span>
            <span class="ss-stock-pill ${stockClass}">
              <i class="bi bi-circle-fill" style="font-size: 0.45rem;"></i>
              ${stockText}
            </span>
          </div>

          <h1 class="font-heading h2 mb-3">${escapeHTML(product.title)}</h1>

          <div class="d-flex align-items-center gap-3 mb-3">
            <span class="ss-stars fs-6">${renderStarsHTML(product.rating)}</span>
            <span class="fw-semibold">${product.rating} / 5</span>
            <span class="text-muted small">(${product.reviewCount} verified demo reviews)</span>
          </div>

          <div class="p-3 rounded-3 border mb-4" style="background-color: var(--ss-ivory-soft);">
            <div class="d-flex align-items-baseline flex-wrap gap-2">
              <span class="font-heading fs-2 fw-bold">${formatINR(product.priceInr)}</span>
              <span class="text-muted text-decoration-line-through fs-6">${formatINR(product.originalPriceInr)}</span>
              <span class="badge bg-success-subtle text-success border border-success-subtle">Save ${product.discountPct}%</span>
            </div>
            <div class="small text-muted mt-1">
              <i class="bi bi-info-circle me-1 text-warning"></i>
              Sample/demo INR catalog price for preview purposes. Inclusive of demo taxes.
            </div>
          </div>

          <p class="text-muted mb-4">${escapeHTML(product.description)}</p>

          <div class="d-flex flex-wrap align-items-center gap-3 mb-4">
            <span class="small fw-semibold text-uppercase" style="letter-spacing: 0.08em;">Quantity</span>
            <div class="ss-qty-stepper">
              <button type="button" class="ss-qty-btn" id="ssPdpQtyDec" aria-label="Decrease quantity">-</button>
              <span class="ss-qty-val px-2" id="ssPdpQtyVal">1</span>
              <button type="button" class="ss-qty-btn" id="ssPdpQtyInc" aria-label="Increase quantity">+</button>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-2 mb-4">
            <button type="button" class="ss-btn ss-btn-primary flex-grow-1 py-3" id="ssPdpAddBtn">
              <i class="bi bi-bag-plus"></i> Add to Bag
            </button>
            <button type="button" class="ss-btn ss-btn-gold flex-grow-1 py-3" id="ssPdpBuyBtn">
              Buy Now <i class="bi bi-arrow-right"></i>
            </button>
            <button
              type="button"
              class="ss-btn ss-btn-outline px-3"
              id="ssPdpWishBtn"
              aria-label="Toggle wishlist"
              title="Save to Wishlist"
            >
              <i class="bi ${wished ? 'bi-heart-fill text-danger' : 'bi-heart'} fs-5"></i>
            </button>
          </div>

          <div class="row g-2 pt-3 border-top small text-muted">
            <div class="col-sm-6"><i class="bi bi-truck me-2 text-warning"></i>Free shipping above ₹999</div>
            <div class="col-sm-6"><i class="bi bi-arrow-repeat me-2 text-warning"></i>7-day easy returns</div>
          </div>
        </div>
      </div>
    </div>

    ${
      product.reviews.length
        ? `
      <section class="mt-5">
        <h3 class="font-heading mb-3">Customer Impressions</h3>
        <div class="row g-3">
          ${product.reviews
            .slice(0, 3)
            .map(
              (rev) => `
            <div class="col-md-4">
              <div class="ss-surface-card h-100 p-3">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <span class="fw-semibold small">${escapeHTML(rev.reviewerName || 'Verified Shopper')}</span>
                  <span class="ss-stars small">${renderStarsHTML(rev.rating)}</span>
                </div>
                <p class="small text-muted mb-0">"${escapeHTML(rev.comment || 'Thoughtfully crafted and exactly as pictured.')}"</p>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
    `
        : ''
    }
  `;

  // Gallery thumbnail click
  const mainImg = document.getElementById('ssPdpMainImg');
  container.querySelectorAll('[data-ss-pdp-thumb]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (mainImg) mainImg.src = btn.getAttribute('data-ss-pdp-thumb');
      container.querySelectorAll('[data-ss-pdp-thumb]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Quantity stepper
  let qty = 1;
  const qtyEl = document.getElementById('ssPdpQtyVal');
  document.getElementById('ssPdpQtyDec')?.addEventListener('click', () => {
    qty = Math.max(1, qty - 1);
    if (qtyEl) qtyEl.textContent = String(qty);
  });
  document.getElementById('ssPdpQtyInc')?.addEventListener('click', () => {
    qty = Math.min(10, qty + 1);
    if (qtyEl) qtyEl.textContent = String(qty);
  });

  document.getElementById('ssPdpAddBtn')?.addEventListener('click', () => {
    addToCart(product, qty);
  });

  document.getElementById('ssPdpBuyBtn')?.addEventListener('click', () => {
    addToCart(product, qty);
    window.location.href = resolvePath('pages/checkout.html');
  });

  const wishBtn = document.getElementById('ssPdpWishBtn');
  wishBtn?.addEventListener('click', () => {
    const active = toggleWishlist(product);
    const icon = wishBtn.querySelector('i');
    if (icon) {
      icon.className = `bi ${active ? 'bi-heart-fill text-danger' : 'bi-heart'} fs-5`;
    }
  });

  // Related Products
  if (relatedGrid) {
    const related = catalogCache
      .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
      .slice(0, 6);
    const fallbackRelated = related.length >= 4 ? related : catalogCache.filter((p) => p.id !== product.id).slice(0, 6);
    relatedGrid.innerHTML = fallbackRelated.map(createProductCardHTML).join('');
  }
}

/* ==========================================================================
   WISHLIST PAGE
   ========================================================================== */
async function initWishlistPage() {
  const mount = document.getElementById('ssWishlistMount');
  if (!mount) return;

  catalogCache = await fetchAllProducts();

  const render = () => {
    const list = getWishlist();
    if (!list.length) {
      mount.innerHTML = `
        <div class="ss-empty-state">
          <div class="ss-empty-icon mx-auto"><i class="bi bi-heart"></i></div>
          <h3 class="font-heading mb-2">Save the things you love and come back anytime.</h3>
          <p class="text-muted small mb-4">Tap the heart icon on any item to build your personal luxury edit.</p>
          <a href="${resolvePath('pages/products.html')}" class="ss-btn ss-btn-primary">Explore Collections</a>
        </div>
      `;
      return;
    }

    mount.innerHTML = `
      <div class="d-flex align-items-center justify-content-between mb-4">
        <span class="text-muted small">${list.length} saved ${list.length === 1 ? 'item' : 'items'}</span>
        <span class="ss-demo-note"><i class="bi bi-info-circle"></i> Sample Demo INR Pricing</span>
      </div>
      <div class="ss-product-grid">
        ${list
          .map(
            (item) => `
          <article class="ss-product-card ss-fade-in">
            <div class="ss-product-media">
              ${item.discountPct ? `<span class="ss-discount-badge">-${item.discountPct}%</span>` : ''}
              <button type="button" class="ss-wishlist-btn is-active" data-ss-wish-remove="${item.id}" aria-label="Remove from wishlist">
                <i class="bi bi-x-lg"></i>
              </button>
              <a href="${resolvePath(`pages/product-details.html?id=${item.id}`)}" class="d-block w-100 h-100">
                <img src="${escapeHTML(item.thumbnail)}" alt="${escapeHTML(item.title)}" class="ss-product-img" loading="lazy" />
              </a>
            </div>
            <div class="ss-product-body">
              <div class="ss-product-cat">${escapeHTML(item.categoryLabel)}</div>
              <a href="${resolvePath(`pages/product-details.html?id=${item.id}`)}" class="ss-product-title">${escapeHTML(item.title)}</a>
              <div class="ss-price-row">
                <span class="ss-price-current">${formatINR(item.priceInr)}</span>
                <span class="ss-price-original">${formatINR(item.originalPriceInr)}</span>
              </div>
              <button type="button" class="ss-add-btn" data-ss-move-to-bag="${item.id}">
                <i class="bi bi-bag-plus"></i> Move to Bag
              </button>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    `;

    mount.querySelectorAll('[data-ss-wish-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        removeFromWishlist(btn.getAttribute('data-ss-wish-remove'));
        render();
      });
    });

    mount.querySelectorAll('[data-ss-move-to-bag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-ss-move-to-bag'));
        const item = list.find((w) => Number(w.id) === id);
        if (item) {
          addToCart(item, 1);
          removeFromWishlist(id);
          render();
        }
      });
    });
  };

  render();
}

/* ==========================================================================
   FULL CART PAGE
   ========================================================================== */
function initCartPage() {
  const mount = document.getElementById('ssCartPageMount');
  if (!mount) return;

  const render = () => {
    const cart = getCart();
    const totals = getCartTotals();

    if (!cart.length) {
      mount.innerHTML = `
        <div class="ss-empty-state">
          <div class="ss-empty-icon mx-auto"><i class="bi bi-bag"></i></div>
          <h3 class="font-heading mb-2">Your shopping bag is waiting for something special.</h3>
          <p class="text-muted small mb-4">Discover thoughtfully curated products across tech, fashion, and living.</p>
          <a href="${resolvePath('pages/products.html')}" class="ss-btn ss-btn-primary">Continue Shopping</a>
        </div>
      `;
      return;
    }

    mount.innerHTML = `
      <div class="row g-4">
        <div class="col-lg-8">
          <div class="ss-surface-card">
            <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <h4 class="font-heading mb-0">Bag Items (${totals.itemCount})</h4>
              <span class="ss-demo-note"><i class="bi bi-info-circle"></i> Demo INR Pricing</span>
            </div>
            <div class="d-flex flex-column gap-3">
              ${cart
                .map(
                  (item) => `
                <div class="d-flex flex-wrap align-items-center gap-3 pb-3 border-bottom">
                  <img src="${escapeHTML(item.thumbnail)}" alt="${escapeHTML(item.title)}" class="ss-cart-item-img" />
                  <div class="flex-grow-1">
                    <div class="text-muted" style="font-size: 0.72rem; text-transform: uppercase;">${escapeHTML(item.categoryLabel)}</div>
                    <a href="${resolvePath(`pages/product-details.html?id=${item.id}`)}" class="fw-semibold d-block mb-1">${escapeHTML(item.title)}</a>
                    <div class="small text-muted">${formatINR(item.priceInr)} each</div>
                  </div>
                  <div class="ss-qty-stepper">
                    <button type="button" class="ss-qty-btn" data-ss-page-dec="${item.id}">-</button>
                    <span class="ss-qty-val">${item.quantity}</span>
                    <button type="button" class="ss-qty-btn" data-ss-page-inc="${item.id}">+</button>
                  </div>
                  <div class="fw-bold text-end" style="min-width: 90px;">${formatINR(item.priceInr * item.quantity)}</div>
                  <button type="button" class="btn btn-link text-danger p-1" data-ss-page-remove="${item.id}" aria-label="Remove item">
                    <i class="bi bi-trash3"></i>
                  </button>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="col-lg-4">
          <div class="ss-surface-card sticky-top" style="top: 96px;">
            <h4 class="font-heading mb-3">Bag Summary</h4>
            <div class="d-flex justify-content-between small mb-2">
              <span class="text-muted">Subtotal</span>
              <span>${formatINR(totals.subtotal)}</span>
            </div>
            <div class="d-flex justify-content-between small mb-2">
              <span class="text-muted">Discount Savings</span>
              <span class="text-success">-${formatINR(totals.savings)}</span>
            </div>
            <div class="d-flex justify-content-between small mb-3">
              <span class="text-muted">Shipping Fee</span>
              <span>${totals.shipping === 0 ? '<span class="text-success fw-semibold">Free</span>' : formatINR(totals.shipping)}</span>
            </div>
            <div class="d-flex justify-content-between fw-bold fs-5 pt-3 border-top mb-4">
              <span>Final Total</span>
              <span>${formatINR(totals.finalTotal)}</span>
            </div>
            <div class="d-grid gap-2">
              <a href="${resolvePath('pages/checkout.html')}" class="ss-btn ss-btn-primary py-3">
                Proceed to Checkout <i class="bi bi-arrow-right"></i>
              </a>
              <a href="${resolvePath('pages/products.html')}" class="ss-btn ss-btn-outline">
                Continue Shopping
              </a>
            </div>
          </div>
        </div>
      </div>
    `;

    mount.querySelectorAll('[data-ss-page-dec]').forEach((btn) =>
      btn.addEventListener('click', () => updateCartQuantity(btn.getAttribute('data-ss-page-dec'), -1))
    );
    mount.querySelectorAll('[data-ss-page-inc]').forEach((btn) =>
      btn.addEventListener('click', () => updateCartQuantity(btn.getAttribute('data-ss-page-inc'), 1))
    );
    mount.querySelectorAll('[data-ss-page-remove]').forEach((btn) =>
      btn.addEventListener('click', () => removeFromCart(btn.getAttribute('data-ss-page-remove')))
    );
  };

  render();
  window.addEventListener('shopsphere:cart-updated', render);
}

/* ==========================================================================
   ORDER SUCCESS PAGE
   ========================================================================== */
function initOrderSuccessPage() {
  const mount = document.getElementById('ssOrderSuccessMount');
  if (!mount) return;

  const order = readStorage(STORAGE_KEYS.LAST_ORDER, null);
  if (!order) {
    mount.innerHTML = `
      <div class="ss-empty-state">
        <div class="ss-empty-icon mx-auto"><i class="bi bi-bag-check"></i></div>
        <h3 class="font-heading mb-2">No recent demo order found</h3>
        <p class="text-muted small mb-4">Add items to your shopping bag and complete the demo checkout to see your order summary here.</p>
        <a href="${resolvePath('pages/products.html')}" class="ss-btn ss-btn-primary">Start Shopping</a>
      </div>
    `;
    return;
  }

  mount.innerHTML = `
    <div class="ss-success-card text-center">
      <div class="ss-success-check mx-auto"><i class="bi bi-check-lg"></i></div>
      <span class="ss-eyebrow">Simulated Order Confirmed</span>
      <h1 class="font-heading h2 mb-2">Thank you for shopping with ShopSphere!</h1>
      <p class="text-muted mb-4">
        Your demo order <strong>#${escapeHTML(order.orderId)}</strong> has been recorded locally for preview. No real payment was charged.
      </p>

      <div class="row g-3 text-start mb-4">
        <div class="col-md-6">
          <div class="p-3 rounded-3 border h-100" style="background-color: var(--ss-ivory-soft);">
            <div class="small fw-semibold text-uppercase text-muted mb-2">Delivery Details</div>
            <div class="fw-semibold">${escapeHTML(order.customer.fullName)}</div>
            <div class="small text-muted">${escapeHTML(order.address.houseNo)}, ${escapeHTML(order.address.street)}</div>
            <div class="small text-muted">${escapeHTML(order.address.city)}, ${escapeHTML(order.address.state)} — ${escapeHTML(order.address.pinCode)}</div>
            <div class="small text-muted mt-1">${escapeHTML(order.customer.phone)} &bull; ${escapeHTML(order.customer.email)}</div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="p-3 rounded-3 border h-100" style="background-color: var(--ss-ivory-soft);">
            <div class="small fw-semibold text-uppercase text-muted mb-2">Payment &amp; Total</div>
            <div class="small fw-medium mb-2">${escapeHTML(order.paymentMethodLabel)}</div>
            <div class="d-flex justify-content-between small">
              <span class="text-muted">Items (${order.totals.itemCount})</span>
              <span>${formatINR(order.totals.subtotal)}</span>
            </div>
            <div class="d-flex justify-content-between small">
              <span class="text-muted">Shipping</span>
              <span>${order.totals.shipping === 0 ? 'Free' : formatINR(order.totals.shipping)}</span>
            </div>
            <div class="d-flex justify-content-between fw-bold pt-2 mt-2 border-top">
              <span>Demo Order Total</span>
              <span>${formatINR(order.totals.finalTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="d-flex flex-wrap justify-content-center gap-2">
        <a href="${resolvePath('pages/products.html')}" class="ss-btn ss-btn-primary">Continue Shopping</a>
        <a href="${resolvePath('index.html')}" class="ss-btn ss-btn-outline">Return to Home</a>
      </div>
    </div>
  `;
}

/* ==========================================================================
   CONTACT PAGE FORM
   ========================================================================== */
function initContactPage() {
  const form = document.getElementById('ssContactForm');
  const statusEl = document.getElementById('ssContactStatus');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.contactName.value.trim();
    const email = form.contactEmail.value.trim();
    const msg = form.contactMessage.value.trim();

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || msg.length < 8) {
      if (statusEl) {
        statusEl.innerHTML = '<div class="alert alert-danger py-2 small mb-0">Please fill in your name, a valid email, and a short message.</div>';
      }
      return;
    }

    if (statusEl) {
      statusEl.innerHTML = '<div class="alert alert-success py-2 small mb-0">Thank you for reaching out! Our concierge team has logged your demo inquiry.</div>';
    }
    form.reset();
    showToast('Message received! We will respond shortly.', 'success');
  });
}

/* ==========================================================================
   BOOT APPLICATION
   ========================================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  applySavedTheme();
  renderHeaderAndChrome();
  renderFooter();
  setupProductGridDelegation();

  await Promise.all([
    initHomePage(),
    initProductsPage(),
    initProductDetailsPage(),
    initWishlistPage()
  ]);

  initCartPage();
  initCheckoutPage();
  initOrderSuccessPage();
  initContactPage();
});
