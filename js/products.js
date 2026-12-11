/**
 * ShopSphere Products Module — DummyJSON API + Curated Storefront Mapping
 * Note: Prices are deterministic sample/demo INR catalog prices for the Indian storefront demo.
 */

import { resolvePath } from './utils.js';

const API_BASE = 'https://dummyjson.com/products';

export const STOREFRONT_CATEGORIES = [
  {
    slug: 'electronics',
    name: 'Electronics',
    image: 'assets/images/categories/electronics.jpg',
    apiCategories: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'],
    priceBand: [1499, 64999]
  },
  {
    slug: 'fashion',
    name: 'Fashion',
    image: 'assets/images/categories/fashion.jpg',
    apiCategories: ['mens-shirts', 'womens-dresses', 'tops'],
    priceBand: [1299, 7999]
  },
  {
    slug: 'home-living',
    name: 'Home & Living',
    image: 'assets/images/categories/home-living.webp',
    isCutout: true,
    apiCategories: ['home-decoration', 'furniture', 'kitchen-accessories'],
    priceBand: [799, 34999]
  },
  {
    slug: 'beauty',
    name: 'Beauty & Personal Care',
    image: 'assets/images/categories/beauty.webp',
    isCutout: true,
    apiCategories: ['beauty', 'skin-care', 'fragrances'],
    priceBand: [699, 8999]
  },
  {
    slug: 'footwear',
    name: 'Footwear',
    image: 'assets/images/categories/footwear.jpg',
    apiCategories: ['mens-shoes', 'womens-shoes'],
    priceBand: [2199, 9499]
  },
  {
    slug: 'accessories',
    name: 'Accessories',
    image: 'assets/images/categories/accessories.jpg',
    apiCategories: ['mens-watches', 'womens-watches', 'womens-jewellery', 'sunglasses', 'womens-bags'],
    priceBand: [1199, 24999]
  },
  {
    slug: 'gaming',
    name: 'Gaming',
    image: 'assets/images/categories/gaming.webp',
    isCutout: true,
    apiCategories: ['sports-accessories', 'laptops', 'mobile-accessories'],
    priceBand: [1499, 54999]
  },
  {
    slug: 'books-more',
    name: 'Books & More',
    image: 'assets/images/categories/books-more.jpg',
    apiCategories: ['home-decoration', 'kitchen-accessories', 'groceries'],
    priceBand: [499, 4499]
  }
];

let cachedCatalog = null;

/**
 * Determine which ShopSphere storefront category a DummyJSON product belongs to
 */
export function mapApiCategoryToStorefront(apiCategory) {
  const lower = String(apiCategory || '').toLowerCase();
  const match = STOREFRONT_CATEGORIES.find((cat) => cat.apiCategories.includes(lower));
  return match ? match.slug : 'books-more';
}

export function getStorefrontCategoryLabel(slug) {
  const match = STOREFRONT_CATEGORIES.find((c) => c.slug === slug);
  return match ? match.name : 'Curated Goods';
}

/**
 * Compute deterministic sample/demo INR retail pricing (never misrepresented as live FX conversion)
 */
function buildSampleInrPricing(rawProduct, storefrontSlug) {
  const band = STOREFRONT_CATEGORIES.find((c) => c.slug === storefrontSlug)?.priceBand || [999, 9999];
  const minP = band[0];
  const maxP = band[1];
  const rawVal = Number(rawProduct.price) || 25;
  // Normalize within a realistic catalog curve
  const ratio = Math.min(1, Math.max(0.04, Math.log10(rawVal + 2) / 3.4));
  const rawInr = minP + (maxP - minP) * ratio;
  const roundedCurrent = Math.max(299, Math.round(rawInr / 100) * 100 - 1); // e.g., ₹2,499
  const discountPct = Math.max(10, Math.min(48, Math.round(Number(rawProduct.discountPercentage) || 18)));
  const originalInr = Math.round((roundedCurrent / (1 - discountPct / 100)) / 100) * 100 - 1;

  return {
    priceInr: roundedCurrent,
    originalPriceInr: Math.max(roundedCurrent + 200, originalInr),
    discountPct
  };
}

/**
 * Normalize a DummyJSON product into ShopSphere's clean product schema
 */
export function normalizeProduct(raw) {
  const storefrontCategory = mapApiCategoryToStorefront(raw.category);
  const pricing = buildSampleInrPricing(raw, storefrontCategory);
  const reviewsCount = Array.isArray(raw.reviews) && raw.reviews.length
    ? raw.reviews.length * 19 + (raw.id % 17)
    : 24 + (raw.id % 80);

  return {
    id: Number(raw.id),
    title: String(raw.title || 'ShopSphere Curated Item'),
    brand: raw.brand ? String(raw.brand) : 'ShopSphere Atelier',
    description: String(raw.description || ''),
    apiCategory: String(raw.category || ''),
    categorySlug: storefrontCategory,
    categoryLabel: getStorefrontCategoryLabel(storefrontCategory),
    priceInr: pricing.priceInr,
    originalPriceInr: pricing.originalPriceInr,
    discountPct: pricing.discountPct,
    rating: Number((Number(raw.rating) || 4.5).toFixed(1)),
    reviewCount: reviewsCount,
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
    stock: Number.isFinite(Number(raw.stock)) ? Number(raw.stock) : 15,
    thumbnail: raw.thumbnail || (Array.isArray(raw.images) && raw.images[0]) || resolvePath('assets/images/categories/electronics.jpg'),
    images: Array.isArray(raw.images) && raw.images.length ? raw.images : [raw.thumbnail],
    featuredScore: (Number(raw.rating) || 4) * 20 + pricing.discountPct * 0.5
  };
}

/**
 * Fallback curated catalog in case the network / DummyJSON API is temporarily unreachable
 */
function getFallbackProducts() {
  const items = [
    {
      id: 901,
      title: 'Aurelia Studio Wireless Headphones',
      brand: 'Aurelia Audio',
      description: 'Active noise cancelling over-ear headphones crafted in brushed champagne aluminum and supple acoustic leather.',
      category: 'mobile-accessories',
      price: 180,
      discountPercentage: 25,
      rating: 4.8,
      stock: 18,
      thumbnail: resolvePath('assets/images/categories/electronics.jpg'),
      images: [resolvePath('assets/images/categories/electronics.jpg')]
    },
    {
      id: 902,
      title: 'atelier Cashmere & Linen Ensemble',
      brand: 'Maison Ivory',
      description: 'Soft breathable knitwear and tailored outerwear designed for effortless Indian all-season layering.',
      category: 'mens-shirts',
      price: 95,
      discountPercentage: 22,
      rating: 4.7,
      stock: 14,
      thumbnail: resolvePath('assets/images/categories/fashion.jpg'),
      images: [resolvePath('assets/images/categories/fashion.jpg')]
    },
    {
      id: 903,
      title: 'Heritage Minimal Leather Sneakers',
      brand: 'Verona Craft',
      description: 'Hand-finished cream and espresso calfskin sneakers with cushioned natural crepe soles.',
      category: 'mens-shoes',
      price: 110,
      discountPercentage: 20,
      rating: 4.9,
      stock: 11,
      thumbnail: resolvePath('assets/images/categories/footwear.jpg'),
      images: [resolvePath('assets/images/categories/footwear.jpg')]
    },
    {
      id: 904,
      title: 'Solstice Champagne Chronometer & Frames',
      brand: 'Solstice',
      description: 'Slim champagne-gold timepiece paired with warm tortoiseshell acetate UV-400 eyewear.',
      category: 'mens-watches',
      price: 140,
      discountPercentage: 28,
      rating: 4.8,
      stock: 9,
      thumbnail: resolvePath('assets/images/categories/accessories.jpg'),
      images: [resolvePath('assets/images/categories/accessories.jpg')]
    },
    {
      id: 905,
      title: 'Travertine Stoneware Vase & Candle Set',
      brand: 'Kora Home',
      description: 'Matte ribbed stoneware vessel accompanied by an amber cedarwood scented soy candle.',
      category: 'home-decoration',
      price: 65,
      discountPercentage: 18,
      rating: 4.6,
      stock: 22,
      thumbnail: resolvePath('assets/images/categories/home-living.jpg'),
      images: [resolvePath('assets/images/categories/home-living.jpg')]
    },
    {
      id: 906,
      title: 'Botanical Radiance Amber Serum Elixir',
      brand: 'Veda Botanics',
      description: 'Cold-pressed saffron, squalane, and niacinamide barrier repair serum in UV-protective amber glass.',
      category: 'skin-care',
      price: 55,
      discountPercentage: 20,
      rating: 4.7,
      stock: 25,
      thumbnail: resolvePath('assets/images/categories/beauty.jpg'),
      images: [resolvePath('assets/images/categories/beauty.jpg')]
    }
  ];
  return items.map(normalizeProduct);
}

/**
 * Fetch full catalog from DummyJSON API with in-memory caching and fallback
 */
export async function fetchAllProducts({ forceRefresh = false } = {}) {
  if (cachedCatalog && !forceRefresh) {
    return cachedCatalog;
  }

  try {
    const response = await fetch(`${API_BASE}?limit=194`);
    if (!response.ok) {
      throw new Error(`API returned status ${response.status}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.products)) {
      throw new Error('Unexpected API payload format');
    }
    cachedCatalog = data.products
      .filter((p) => p.category !== 'groceries' && p.category !== 'vehicle' && p.category !== 'motorcycle')
      .map(normalizeProduct);
    return cachedCatalog;
  } catch (err) {
    console.warn('ShopSphere: Falling back to offline demo catalog.', err);
    cachedCatalog = getFallbackProducts();
    return cachedCatalog;
  }
}

/**
 * Fetch a single product by ID
 */
export async function fetchProductById(id) {
  const numericId = Number(id);
  if (!Number.isFinite(numericId) || numericId <= 0) {
    return null;
  }

  if (cachedCatalog) {
    const existing = cachedCatalog.find((p) => p.id === numericId);
    if (existing) return existing;
  }

  try {
    const response = await fetch(`${API_BASE}/${numericId}`);
    if (!response.ok) throw new Error('Product fetch failed');
    const raw = await response.json();
    return normalizeProduct(raw);
  } catch {
    const all = await fetchAllProducts();
    return all.find((p) => p.id === numericId) || null;
  }
}

/**
 * Filter products by category slug, query, or offer flag
 */
export function filterProducts(products, { category = 'all', query = '', offersOnly = false } = {}) {
  let list = [...products];

  if (category && category !== 'all') {
    const targetCat = STOREFRONT_CATEGORIES.find((c) => c.slug === category);
    if (targetCat) {
      list = list.filter(
        (p) => p.categorySlug === category || targetCat.apiCategories.includes(p.apiCategory)
      );
    } else {
      list = list.filter((p) => p.categorySlug === category);
    }
  }

  if (offersOnly) {
    list = list.filter((p) => p.discountPct >= 15);
  }

  const trimmed = String(query || '').trim().toLowerCase();
  if (trimmed) {
    list = list.filter(
      (p) =>
        p.title.toLowerCase().includes(trimmed) ||
        p.brand.toLowerCase().includes(trimmed) ||
        p.categoryLabel.toLowerCase().includes(trimmed) ||
        p.apiCategory.toLowerCase().includes(trimmed) ||
        p.description.toLowerCase().includes(trimmed)
    );
  }

  return list;
}

/**
 * Sort products
 */
export function sortProducts(products, sortBy = 'featured') {
  const list = [...products];
  switch (sortBy) {
    case 'price-asc':
      return list.sort((a, b) => a.priceInr - b.priceInr);
    case 'price-desc':
      return list.sort((a, b) => b.priceInr - a.priceInr);
    case 'rating-desc':
      return list.sort((a, b) => b.rating - a.rating);
    case 'discount-desc':
      return list.sort((a, b) => b.discountPct - a.discountPct);
    case 'featured':
    default:
      return list.sort((a, b) => b.featuredScore - a.featuredScore);
  }
}
