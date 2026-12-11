/**
 * ShopSphere Shopping Cart Module — LocalStorage Persistence & Calculations
 */

import { STORAGE_KEYS, readStorage, writeStorage, showToast } from './utils.js';

const FREE_SHIPPING_THRESHOLD = 999;
const SHIPPING_FEE = 99;
const MAX_ITEM_QTY = 10;

function isValidCartArray(data) {
  return (
    Array.isArray(data) &&
    data.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        Number.isFinite(Number(item.id)) &&
        typeof item.title === 'string' &&
        Number.isFinite(Number(item.priceInr)) &&
        Number.isFinite(Number(item.quantity)) &&
        Number(item.quantity) >= 1
    )
  );
}

export function getCart() {
  return readStorage(STORAGE_KEYS.CART, [], isValidCartArray);
}

function saveCart(cart) {
  writeStorage(STORAGE_KEYS.CART, cart);
  window.dispatchEvent(new CustomEvent('shopsphere:cart-updated', { detail: { cart } }));
}

export function addToCart(product, quantity = 1) {
  if (!product || !Number.isFinite(Number(product.id))) return;
  const qty = Math.max(1, Math.min(MAX_ITEM_QTY, Math.floor(Number(quantity) || 1)));
  const cart = getCart();
  const idx = cart.findIndex((item) => Number(item.id) === Number(product.id));

  if (idx >= 0) {
    const nextQty = Math.min(MAX_ITEM_QTY, cart[idx].quantity + qty);
    if (nextQty === cart[idx].quantity) {
      showToast(`Maximum ${MAX_ITEM_QTY} units per item allowed in one order.`, 'error');
      return;
    }
    cart[idx].quantity = nextQty;
  } else {
    cart.push({
      id: Number(product.id),
      title: product.title,
      categoryLabel: product.categoryLabel || 'Curated',
      priceInr: Number(product.priceInr),
      originalPriceInr: Number(product.originalPriceInr || product.priceInr),
      thumbnail: product.thumbnail,
      quantity: qty
    });
  }

  saveCart(cart);
  showToast('Lovely choice! Added to your shopping bag.', 'success');
}

export function updateCartQuantity(productId, deltaOrExact, isExact = false) {
  const id = Number(productId);
  const cart = getCart();
  const idx = cart.findIndex((item) => Number(item.id) === id);
  if (idx === -1) return;

  const targetQty = isExact ? Number(deltaOrExact) : cart[idx].quantity + Number(deltaOrExact);
  if (!Number.isFinite(targetQty) || targetQty <= 0) {
    cart.splice(idx, 1);
    saveCart(cart);
    showToast('Item removed from your shopping bag.');
    return;
  }

  if (targetQty > MAX_ITEM_QTY) {
    showToast(`You can order up to ${MAX_ITEM_QTY} units of this item.`, 'error');
    return;
  }

  cart[idx].quantity = Math.floor(targetQty);
  saveCart(cart);
}

export function removeFromCart(productId) {
  const id = Number(productId);
  const cart = getCart().filter((item) => Number(item.id) !== id);
  saveCart(cart);
  showToast('Item removed from your shopping bag.');
}

export function clearCart() {
  saveCart([]);
}

export function getCartCount() {
  return getCart().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

export function getCartTotals() {
  const cart = getCart();
  const subtotal = cart.reduce((sum, item) => sum + item.priceInr * item.quantity, 0);
  const originalTotal = cart.reduce(
    (sum, item) => sum + (item.originalPriceInr || item.priceInr) * item.quantity,
    0
  );
  const savings = Math.max(0, originalTotal - subtotal);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const finalTotal = subtotal + shipping;
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return {
    itemCount: getCartCount(),
    subtotal,
    originalTotal,
    savings,
    shipping,
    finalTotal,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    freeShippingRemaining
  };
}
