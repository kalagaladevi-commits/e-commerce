/**
 * ShopSphere Wishlist Module — LocalStorage Persistence
 */

import { STORAGE_KEYS, readStorage, writeStorage, showToast } from './utils.js';

function isValidWishlistArray(data) {
  return (
    Array.isArray(data) &&
    data.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        Number.isFinite(Number(item.id)) &&
        typeof item.title === 'string'
    )
  );
}

export function getWishlist() {
  return readStorage(STORAGE_KEYS.WISHLIST, [], isValidWishlistArray);
}

function saveWishlist(list) {
  writeStorage(STORAGE_KEYS.WISHLIST, list);
  window.dispatchEvent(new CustomEvent('shopsphere:wishlist-updated', { detail: { wishlist: list } }));
}

export function isInWishlist(productId) {
  const id = Number(productId);
  return getWishlist().some((item) => Number(item.id) === id);
}

export function toggleWishlist(product) {
  if (!product || !Number.isFinite(Number(product.id))) return false;
  const id = Number(product.id);
  const list = getWishlist();
  const idx = list.findIndex((item) => Number(item.id) === id);

  if (idx >= 0) {
    list.splice(idx, 1);
    saveWishlist(list);
    showToast('Removed from your saved wishlist.');
    return false;
  }

  list.push({
    id,
    title: product.title,
    brand: product.brand || 'ShopSphere',
    categoryLabel: product.categoryLabel || 'Curated',
    priceInr: Number(product.priceInr),
    originalPriceInr: Number(product.originalPriceInr || product.priceInr),
    discountPct: Number(product.discountPct || 0),
    rating: Number(product.rating || 4.5),
    reviewCount: Number(product.reviewCount || 20),
    thumbnail: product.thumbnail
  });
  saveWishlist(list);
  showToast('Saved to your wishlist! Come back anytime.', 'success');
  return true;
}

export function removeFromWishlist(productId) {
  const id = Number(productId);
  const next = getWishlist().filter((item) => Number(item.id) !== id);
  saveWishlist(next);
  showToast('Removed from your saved wishlist.');
}

export function getWishlistCount() {
  return getWishlist().length;
}
