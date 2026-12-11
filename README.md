# ShopSphere — Luxury Lifestyle E-Commerce Storefront

> **Discover Your Style. Experience Better Shopping.**

ShopSphere is a curated, editorial-grade luxury multi-category e-commerce storefront designed for modern shoppers in India. Built strictly with **HTML5, CSS3, Bootstrap 5.3, Vanilla JavaScript (ES6+ Modules), Bootstrap Icons, Google Fonts, DummyJSON Products API, and LocalStorage**.

---

## Design System

- **Color Palette**:
  - Warm Ivory `#F7F1E9` (Primary Canvas)
  - Champagne Gold `#C49A52` (Luxury Accents & Active Highlights)
  - Espresso Black `#211C18` (Primary Ink & Announcement Bar)
  - Soft Beige `#E8DCCB` (Product & Category Card Studio Framing)
  - Pure White `#FFFFFF` (Elevated Surfaces)
  - Muted Text `#786F66` | Border `#E7DED3` | Success `#3C8060` | Danger `#B42318`
- **Typography**: `Playfair Display` for editorial headings + `Inter` for clean UI & body copy.

---

## Key Features

- **Editorial Homepage**: Announcement bar, sticky luxury navbar with live search dropdown, 3-slide lifestyle Hero Carousel, 4 Service Benefit cards, 8 Shop by Category cards (horizontally scrollable on mobile), and 6-column desktop / 3-column tablet / 2-column mobile Featured Products grid.
- **Dynamic Catalog Discovery (`pages/products.html`)**: Fetches live product data from the [DummyJSON Products API](https://dummyjson.com/products) with graceful offline fallback, category filtering, sorting (Featured, Price Low–High, Price High–Low, Highest Rated, Biggest Savings), live search, loading skeletons, and friendly empty states.
- **Product Details Page (`pages/product-details.html`)**: Interactive image thumbnail gallery, stock indicators, sample/demo INR pricing badge, quantity stepper, Add to Bag, Buy Now, Wishlist toggle, customer reviews, and related pieces.
- **Shopping Bag (`Offcanvas` & `pages/cart.html`)**: Live badge counters, free shipping progress tracker (free above ₹999), quantity increment/decrement validation, estimated savings, and `LocalStorage` persistence (`shopsphere_cart`).
- **Wishlist (`pages/wishlist.html`)**: Save/remove items, move items directly into the shopping bag, and `LocalStorage` persistence (`shopsphere_wishlist`).
- **Demo Checkout & Confirmation (`pages/checkout.html`, `pages/order-success.html`)**: Indian 10-digit mobile number validation, 6-digit Indian PIN code validation, simulated payment options (Cash on Delivery, UPI Demo, Card Demo — no real payment processing or card/CVV collection), and demo order confirmation summary.

---

## Project Structure

```text
Frontend/
├── index.html
├── pages/
│   ├── products.html
│   ├── product-details.html
│   ├── wishlist.html
│   ├── cart.html
│   ├── checkout.html
│   ├── order-success.html
│   ├── about.html
│   └── contact.html
├── css/
│   ├── variables.css
│   ├── style.css
│   ├── components.css
│   ├── pages.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── products.js
│   ├── cart.js
│   ├── wishlist.js
│   ├── checkout.js
│   ├── navigation.js
│   └── utils.js
├── assets/
│   ├── images/
│   │   ├── hero/
│   │   ├── categories/
│   │   ├── products/
│   │   └── banners/
│   ├── icons/
│   └── logo/
├── README.md
└── .gitignore
```

---

## Running Locally

Because ShopSphere uses native ES6 JavaScript modules (`<script type="module">`), serve the folder over HTTP rather than opening `index.html` directly via `file://`.

```bash
# Option 1: Python 3
python -m http.server 8080

# Option 2: Node.js
npx serve -l 8080
```

Then visit `http://localhost:8080` in your browser.

---

## Demo & Pricing Notice

- All INR (`₹`) prices shown across ShopSphere are **deterministic sample/demo catalog prices** created for the Indian storefront preview and do not represent live currency conversions of DummyJSON USD figures.
- All payment options on the checkout page are **simulated frontend demos**; no actual payments are processed and no card numbers or CVVs are collected or stored.
