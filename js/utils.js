/**
 * ShopSphere Utilities — Formatting, Safe Storage, DOM Helpers & Notifications
 */

export const STORAGE_KEYS = {
  CART: 'shopsphere_cart',
  WISHLIST: 'shopsphere_wishlist',
  THEME: 'shopsphere_theme',
  RECENTLY_VIEWED: 'shopsphere_recently_viewed',
  LAST_ORDER: 'shopsphere_last_order',
  NEWSLETTER: 'shopsphere_newsletter_email'
};

/**
 * Resolve relative paths reliably whether called from root (index.html) or /pages/*.html
 */
export function getBasePath() {
  const path = window.location.pathname.replace(/\\/g, '/');
  return path.includes('/pages/') ? '..' : '.';
}

export function resolvePath(relativePath) {
  const clean = relativePath.replace(/^\/+/, '');
  return `${getBasePath()}/${clean}`;
}

/**
 * Format a numeric value as Indian Rupees (INR)
 */
export function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Math.round(num));
}

/**
 * Safe LocalStorage JSON reader with validator
 */
export function readStorage(key, fallback, validator = null) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    if (typeof validator === 'function' && !validator(parsed)) {
      return fallback;
    }
    return parsed;
  } catch {
    return fallback;
  }
}

/**
 * Safe LocalStorage JSON writer
 */
export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Escape HTML entities for safe DOM rendering
 */
export function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Debounce helper for live search
 */
export function debounce(fn, delay = 240) {
  let timerId;
  return (...args) => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(() => fn(...args), delay);
  };
}

/**
 * Render Bootstrap Icon star markup for a rating out of 5
 */
export function renderStarsHTML(rating) {
  const score = Math.max(0, Math.min(5, Number(rating) || 0));
  let html = '';
  for (let i = 1; i <= 5; i += 1) {
    if (score >= i - 0.25) {
      html += '<i class="bi bi-star-fill"></i>';
    } else if (score >= i - 0.75) {
      html += '<i class="bi bi-star-half"></i>';
    } else {
      html += '<i class="bi bi-star"></i>';
    }
  }
  return html;
}

/**
 * Friendly toast notifications
 */
export function showToast(message, variant = 'default') {
  let container = document.getElementById('ssToastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'ssToastContainer';
    container.className = 'ss-toast-container';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }

  const iconMap = {
    success: 'bi-check-circle-fill text-success',
    error: 'bi-exclamation-circle-fill text-danger',
    default: 'bi-bag-heart-fill text-warning'
  };

  const toast = document.createElement('div');
  toast.className = `ss-toast ${variant === 'success' ? 'is-success' : variant === 'error' ? 'is-error' : ''}`;
  toast.innerHTML = `
    <i class="bi ${iconMap[variant] || iconMap.default} fs-5 flex-shrink-0"></i>
    <span class="flex-grow-1">${escapeHTML(message)}</span>
    <button type="button" class="btn-close btn-close-white btn-sm ms-1" aria-label="Close"></button>
  `;

  const closeBtn = toast.querySelector('.btn-close');
  const removeToast = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'all 0.2s ease';
    window.setTimeout(() => toast.remove(), 200);
  };

  closeBtn.addEventListener('click', removeToast);
  container.appendChild(toast);
  window.setTimeout(removeToast, 3400);
}

/**
 * Read URL query parameter
 */
export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name) || '';
}
