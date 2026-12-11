/**
 * ShopSphere Checkout Module — Indian Form Validation & Simulated Order Confirmation
 * Note: This is a frontend demo. No real payments are processed and no actual card numbers or CVVs are collected or stored.
 */

import {
  STORAGE_KEYS,
  formatINR,
  escapeHTML,
  resolvePath,
  writeStorage,
  showToast
} from './utils.js';
import { getCart, getCartTotals, clearCart } from './cart.js';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Delhi',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra',
  'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
];

export function initCheckoutPage() {
  const form = document.getElementById('ssCheckoutForm');
  const summaryMount = document.getElementById('ssCheckoutSummary');
  const emptyMount = document.getElementById('ssCheckoutEmpty');
  const contentMount = document.getElementById('ssCheckoutContent');
  const stateSelect = document.getElementById('ssState');

  if (!form || !summaryMount) return;

  const cart = getCart();
  if (!cart.length) {
    if (emptyMount) emptyMount.classList.remove('d-none');
    if (contentMount) contentMount.classList.add('d-none');
    return;
  }

  if (stateSelect && stateSelect.options.length <= 1) {
    INDIAN_STATES.forEach((st) => {
      const opt = document.createElement('option');
      opt.value = st;
      opt.textContent = st;
      stateSelect.appendChild(opt);
    });
  }

  renderCheckoutSummary(summaryMount);
  setupPaymentOptionToggle();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateCheckoutForm(form)) {
      showToast('Please review the highlighted fields before placing your demo order.', 'error');
      return;
    }

    const totals = getCartTotals();
    const paymentMethod = form.querySelector('input[name="paymentMethod"]:checked')?.value || 'cod';
    const paymentLabels = {
      cod: 'Cash on Delivery (Simulated)',
      upi: 'UPI Demo Payment (Simulated)',
      card: 'Card Demo Payment (Simulated — No Card Details Collected)'
    };

    const orderId = `SS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const orderRecord = {
      orderId,
      createdAt: new Date().toISOString(),
      customer: {
        fullName: form.fullName.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim()
      },
      address: {
        houseNo: form.houseNo.value.trim(),
        street: form.street.value.trim(),
        city: form.city.value.trim(),
        state: form.state.value.trim(),
        pinCode: form.pinCode.value.trim()
      },
      paymentMethodLabel: paymentLabels[paymentMethod] || paymentLabels.cod,
      items: getCart(),
      totals
    };

    writeStorage(STORAGE_KEYS.LAST_ORDER, orderRecord);
    clearCart();
    window.location.href = resolvePath('pages/order-success.html');
  });
}

function renderCheckoutSummary(container) {
  const cart = getCart();
  const totals = getCartTotals();

  container.innerHTML = `
    <div class="ss-surface-card sticky-top" style="top: 96px;">
      <div class="d-flex align-items-center justify-content-between mb-3">
        <h4 class="font-heading mb-0">Order Summary</h4>
        <span class="ss-demo-note"><i class="bi bi-info-circle"></i> Demo INR Pricing</span>
      </div>
      <div class="d-flex flex-column gap-3 mb-4" style="max-height: 310px; overflow-y: auto;">
        ${cart
          .map(
            (item) => `
          <div class="d-flex align-items-center gap-3 pb-2 border-bottom">
            <img src="${escapeHTML(item.thumbnail)}" alt="${escapeHTML(item.title)}" class="rounded border p-1" style="width: 54px; height: 54px; object-fit: contain; background: var(--ss-beige-light);" />
            <div class="flex-grow-1 overflow-hidden">
              <div class="small fw-semibold text-truncate">${escapeHTML(item.title)}</div>
              <div class="text-muted" style="font-size: 0.78rem;">Qty: ${item.quantity}</div>
            </div>
            <div class="small fw-semibold text-nowrap">${formatINR(item.priceInr * item.quantity)}</div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="d-flex justify-content-between small mb-2">
        <span class="text-muted">Subtotal (${totals.itemCount} items)</span>
        <span>${formatINR(totals.subtotal)}</span>
      </div>
      <div class="d-flex justify-content-between small mb-2">
        <span class="text-muted">Catalog Discount Savings</span>
        <span class="text-success">-${formatINR(totals.savings)}</span>
      </div>
      <div class="d-flex justify-content-between small mb-3">
        <span class="text-muted">Delivery Charge</span>
        <span>${totals.shipping === 0 ? '<span class="text-success fw-semibold">Free</span>' : formatINR(totals.shipping)}</span>
      </div>
      <div class="d-flex justify-content-between align-items-center pt-3 border-top mb-3">
        <span class="fw-semibold fs-6">Final Amount</span>
        <span class="fs-5 fw-bold font-heading">${formatINR(totals.finalTotal)}</span>
      </div>

      <button type="submit" form="ssCheckoutForm" class="ss-btn ss-btn-primary w-100 py-3">
        Place Demo Order <i class="bi bi-shield-check"></i>
      </button>
      <p class="text-muted text-center mt-2 mb-0" style="font-size: 0.74rem;">
        Frontend demonstration only. No real payment or charge is processed.
      </p>
    </div>
  `;
}

function setupPaymentOptionToggle() {
  const options = document.querySelectorAll('.ss-payment-option');
  const detailsBox = document.getElementById('ssPaymentDemoNote');

  const descriptions = {
    cod: 'Simulated Cash on Delivery: pay upon simulated doorstep arrival.',
    upi: 'Simulated UPI Demo Option: instant mock authorization (no UPI app or real transfer needed).',
    card: 'Simulated Card Demo Option: mocks card checkout confirmation without collecting or storing any card number or CVV.'
  };

  options.forEach((opt) => {
    opt.addEventListener('click', () => {
      const radio = opt.querySelector('input[type="radio"]');
      if (!radio) return;
      radio.checked = true;
      options.forEach((o) => o.classList.remove('selected'));
      opt.classList.add('selected');
      if (detailsBox) {
        detailsBox.textContent = descriptions[radio.value] || descriptions.cod;
      }
    });
  });
}

function setFieldError(input, message) {
  const feedback = input.parentElement?.querySelector('.invalid-feedback');
  if (message) {
    input.classList.add('is-invalid');
    input.classList.remove('is-valid');
    if (feedback) feedback.textContent = message;
    return false;
  }
  input.classList.remove('is-invalid');
  input.classList.add('is-valid');
  return true;
}

function validateCheckoutForm(form) {
  let valid = true;

  const fullName = form.fullName;
  if (fullName.value.trim().length < 2) {
    valid = setFieldError(fullName, 'Please enter your full name (at least 2 characters).') && valid;
  } else {
    setFieldError(fullName, '');
  }

  const email = form.email;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
    valid = setFieldError(email, 'Please enter a valid email address.') && valid;
  } else {
    setFieldError(email, '');
  }

  // Indian mobile number validation (10 digits starting 6-9, optional +91 / 0 prefix)
  const phone = form.phone;
  const cleanedPhone = phone.value.trim().replace(/[\s-]/g, '');
  if (!/^(?:\+?91|0)?[6-9]\d{9}$/.test(cleanedPhone)) {
    valid = setFieldError(phone, 'Enter a valid 10-digit Indian mobile number (e.g. 9876543210).') && valid;
  } else {
    setFieldError(phone, '');
  }

  const houseNo = form.houseNo;
  if (!houseNo.value.trim()) {
    valid = setFieldError(houseNo, 'Please enter your house, flat, or apartment number.') && valid;
  } else {
    setFieldError(houseNo, '');
  }

  const street = form.street;
  if (street.value.trim().length < 3) {
    valid = setFieldError(street, 'Please enter your street or locality name.') && valid;
  } else {
    setFieldError(street, '');
  }

  const city = form.city;
  if (city.value.trim().length < 2) {
    valid = setFieldError(city, 'Please enter your city.') && valid;
  } else {
    setFieldError(city, '');
  }

  const state = form.state;
  if (!state.value.trim()) {
    valid = setFieldError(state, 'Please select your state.') && valid;
  } else {
    setFieldError(state, '');
  }

  // Six-digit Indian PIN code validation (cannot start with 0)
  const pinCode = form.pinCode;
  if (!/^[1-9][0-9]{5}$/.test(pinCode.value.trim())) {
    valid = setFieldError(pinCode, 'Enter a valid 6-digit Indian PIN code (e.g. 400001).') && valid;
  } else {
    setFieldError(pinCode, '');
  }

  return valid;
}
