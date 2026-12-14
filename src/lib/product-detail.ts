/**
 * View model for the product detail page (/products/[id]).
 *
 * The page renders only from `ProductDetail`, which `product-api.ts` (server only) builds from the URBIX API.
 * This file holds the shared types plus the option, stock and pricing rules, so Client Components can import it.
 * The pricing mirrors forever-backend's utils/variantPricing.ts: the page must show exactly what checkout charges.
 */

import { formatRupees, unitPriceLabel } from "./catalog";

export type ImageRef = { src: string; alt: string };

export type Spec = { label: string; value: string };

/** One attribute the shopper picks a value for (e.g. Weight → 150 g, 300 g). */
export type DetailOption = {
  name: string;
  /** `image` is the photo for that value, when the admin linked one. */
  values: { value: string; image: string | null }[];
};

/**
 * A purchasable combination of option values, with its own price, stock, photos and content
 * (draft and hidden variants are left out by the loader, see variant-api.ts).
 */
export type DetailVariant = {
  /** Option values in attribute order joined with " / "; the cart line's option. */
  label: string;
  options: Record<string, string>;
  /** The admin's name for this variant, shown under the product name; null when blank or the same as it. */
  title: string | null;
  /** Selling price. */
  price: number;
  /** Set only when above the selling price; then the shopper pays exactly `price`. */
  mrp: number | null;
  /** Units available; null when inventory isn't tracked or backorders are allowed. */
  stock: number | null;
  /** At or below this many units the page says how many are left. */
  lowStockThreshold: number;
  isDefault: boolean;
  minOrderQty: number;
  maxOrderQty: number | null;
  /** e.g. "150 g", for the per-100 g price. */
  netWeight: string | null;

  /* ---- content: empty means "use the product's" (see variantView) ---- */
  /** In display order; the first is the cover. May include photos uploaded for this variant only. */
  images: ImageRef[];
  /** Short description that replaces the product description. */
  description: string | null;
  highlights: string[];
  specs: Spec[];
  ingredients: string | null;
  /** Per 100 g (or 100 ml). */
  nutrition: Spec[];
};

export type BundleItem = {
  id: string;
  name: string;
  image: string;
  price: number;
  size: string;
};

export type Review = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  author: string;
  /** ISO date the review was written. */
  date: string | null;
  verified: boolean;
  avatar?: string;
  helpfulCount?: number;
};

export type Question = {
  id: string;
  question: string;
  answer: string;
  answeredBy: string;
  answeredAgo: string;
};

export type ProductDetail = {
  id: string;
  brand: string | null;
  name: string;
  description: string;
  /** Links to the listing filtered to this category. */
  category: { label: string; href: string } | null;
  bestseller: boolean;
  /** The product gallery; a variant with photos of its own shows those instead. */
  images: ImageRef[];

  /* ---- specifications shared by every variant (the API's `specifications`); a variant's own win ---- */
  /** Net weight, servings, shelf life: each only when the admin filled it in. */
  specs: Spec[];
  /** In label order, comma-separated. */
  ingredients: string | null;
  benefits: string[];

  /* ---- buying ---- */
  /** Base price before option adjustments and discount. */
  price: number;
  /** Product-wide discount, percent. */
  discount: number;
  /** Price adjustment per option value, for products without variants. */
  variantPrices: { attribute: string; value: string; priceDelta: number }[];
  /** Every attribute in attribute order: together they make the cart label. */
  options: DetailOption[];
  /** When non-empty, only these combinations can be bought; each has its own price, stock, photos and content. */
  variants: DetailVariant[];
  /** Stock per size for legacy products without variants. */
  sizeStock: Record<string, number>;
  stock: number;

  /* ---- reviews ---- */
  rating: {
    average: number;
    count: number;
    tag?: string;
    /** Share of reviews per star level, 5 → 1, as whole percentages. */
    distribution: { stars: number; percent: number }[];
    attributes: { label: string; score: number }[];
  };
  reviews: Review[];
  reviewPhotos: ImageRef[];
  reviewPhotoCount: number;

  /* ---- not in the API yet: the page hides each of these while it's empty ---- */
  offers: { title: string; detail: string }[];
  coupon: { code: string; description: string } | null;
  delivery: {
    defaultPincode: string;
    eta: { title: string; detail: string };
    cod: { title: string; detail: string };
  } | null;
  deliveryAndReturns: string[];
  questions: Question[];
  bundle: BundleItem[];
};

/* ------------------------------------------------------------- options */

/** Attribute name → chosen value. */
export type Selection = Record<string, string>;

const SEPARATOR = " / ";

/** The cart line's option label; products without options sell as "Standard" (as the API expects). */
export function selectionLabel(product: ProductDetail, selection: Selection): string {
  if (product.options.length === 0) return "Standard";
  return product.options.map((o) => selection[o.name] ?? "").join(SEPARATOR);
}

/** The variant this selection buys; undefined without variants or when the combination isn't sold. */
export function findVariant(product: ProductDetail, selection: Selection): DetailVariant | undefined {
  if (product.variants.length === 0) return undefined;
  const label = selectionLabel(product, selection);
  return product.variants.find((v) => v.label === label);
}

const inStock = (v: DetailVariant) => v.stock === null || v.stock > 0;

/** Preselected options: the admin's default variant, else the first in stock, else each attribute's first value. */
export function defaultSelection(product: ProductDetail): Selection {
  const variant =
    product.variants.find((v) => v.isDefault && inStock(v)) ??
    product.variants.find(inStock) ??
    product.variants.find((v) => v.isDefault) ??
    product.variants[0];
  if (variant) return { ...variant.options };
  return Object.fromEntries(product.options.map((o) => [o.name, o.values[0]?.value ?? ""]));
}

/**
 * The selection after picking `value` for `name`. If the other choices no longer make a combination that
 * is sold, they move to the closest variant that has `value`, preferring one in stock.
 */
export function selectValue(product: ProductDetail, selection: Selection, name: string, value: string): Selection {
  const next = { ...selection, [name]: value };
  if (product.variants.length === 0 || findVariant(product, next)) return next;

  const candidates = product.variants.filter((v) => v.options[name] === value);
  const shared = (v: DetailVariant) => Object.entries(next).filter(([k, val]) => v.options[k] === val).length;
  const best = [...candidates].sort((a, b) => Number(inStock(b)) - Number(inStock(a)) || shared(b) - shared(a))[0];
  return best ? { ...best.options } : next;
}

/** Whether any sold combination has this value. */
export function isValueOffered(product: ProductDetail, name: string, value: string): boolean {
  return product.variants.length === 0 || product.variants.some((v) => v.options[name] === value);
}

/** The selection that buys the variant with this label; null when no sold variant has it. */
export function selectionForLabel(product: ProductDetail, label: string | null): Selection | null {
  const variant = label ? product.variants.find((v) => v.label === label) : undefined;
  return variant ? { ...variant.options } : null;
}

/**
 * The selection a cart label stands for (the API's parseVariantLabel): with variants, the variant with that label;
 * otherwise each attribute's value from the label's " / " parts, by position or else wherever it appears.
 * "Standard" for products without options. Null when the label doesn't name a full, sold combination.
 */
export function selectionFromLabel(product: ProductDetail, label: string): Selection | null {
  if (product.options.length === 0) return label === "Standard" ? {} : null;
  if (product.variants.length > 0) return selectionForLabel(product, label);

  const parts = label.split(SEPARATOR).map((p) => p.trim());
  const selection: Selection = {};
  for (const [i, option] of product.options.entries()) {
    const values = option.values.map((v) => v.value);
    const value = values.includes(parts[i]) ? parts[i] : parts.find((p) => values.includes(p));
    if (value === undefined) return null;
    selection[option.name] = value;
  }
  return selection;
}

/** Search parameter that carries the chosen variant's label into the product page (e.g. from a listing card). */
export const VARIANT_PARAM = "variant";

/** Link to a product page, opening on the variant with this label when there is one. */
export function productHref(id: string, variantLabel?: string | null): string {
  const path = `/products/${id}`;
  return variantLabel ? `${path}?${new URLSearchParams({ [VARIANT_PARAM]: variantLabel })}` : path;
}

/* ------------------------------------------------------------- content */

/** What the page shows for the current selection: the variant's own content, falling back to the product's. */
export type VariantView = {
  /** Subtitle under the product name. */
  title: string | null;
  description: string;
  images: ImageRef[];
  highlights: string[];
  /** The brand, the variant's specs, then the product's specifications the variant doesn't override. */
  specs: Spec[];
  ingredients: string | null;
  /** The product's "good to know" points. */
  benefits: string[];
  nutrition: Spec[];
};

/** Net weight, net volume and net quantity are one fact: a variant's replaces the product's whichever it's called. */
const specKey = (label: string) => label.toLowerCase().replace(/^net (weight|volume|quantity)$/, "net");

/** Spec rows in the order given; a row is left out when an earlier one has the same label. */
function mergeSpecs(...groups: Spec[][]): Spec[] {
  const seen = new Set<string>();
  return groups.flat().filter((spec) => {
    const key = specKey(spec.label);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function variantView(product: ProductDetail, selection: Selection): VariantView {
  const variant = findVariant(product, selection);
  const own = variant?.specs ?? [];
  // The brand leads the list, unless the variant names one of its own
  const brand: Spec[] =
    product.brand && !own.some((s) => specKey(s.label) === "brand") ? [{ label: "Brand", value: product.brand }] : [];
  return {
    title: variant?.title ?? null,
    description: variant?.description ?? product.description,
    images: variant && variant.images.length > 0 ? variant.images : product.images,
    highlights: variant?.highlights ?? [],
    specs: mergeSpecs(brand, own, product.specs),
    ingredients: variant?.ingredients ?? product.ingredients,
    benefits: product.benefits,
    nutrition: variant?.nutrition ?? [],
  };
}

/** The photo badge: "Bestseller", else the selection's discount. */
export function selectionBadge(product: ProductDetail, selection: Selection): string | null {
  if (product.bestseller) return "Bestseller";
  const was = listPrice(product, selection);
  const pays = unitPrice(product, selection);
  const percent = was > 0 ? Math.round((1 - pays / was) * 100) : 0;
  return percent > 0 ? `${percent}% off` : null;
}

/* ------------------------------------------------------------- pricing */

/** Price before discount (the API's getVariantListPrice). */
export function listPrice(product: ProductDetail, selection: Selection): number {
  const variant = findVariant(product, selection);
  if (variant) return Math.max(0, roundMoney(variant.mrp ?? variant.price));
  const delta = product.variantPrices.reduce(
    (sum, vp) => (selection[vp.attribute] === vp.value ? sum + vp.priceDelta : sum),
    0,
  );
  return Math.max(0, roundMoney(product.price + delta));
}

/** What the shopper pays per unit (the API's getUnitPrice). */
export function unitPrice(product: ProductDetail, selection: Selection): number {
  const variant = findVariant(product, selection);
  if (variant && variant.mrp !== null) return Math.max(0, roundMoney(variant.price));
  const discount = Math.min(100, Math.max(0, product.discount));
  return roundMoney(listPrice(product, selection) * (1 - discount / 100));
}

/** "₹100 / 100 g" style comparison price, from the variant's net weight or a weight-like option value. */
export function comparisonPrice(product: ProductDetail, selection: Selection, price: number): string | null {
  const quantity = findVariant(product, selection)?.netWeight;
  if (quantity) return unitPriceLabel(price, quantity);
  for (const option of product.options) {
    const label = unitPriceLabel(price, selection[option.name] ?? null);
    if (label) return label;
  }
  return null;
}

/* ---------------------------------------------------------- inventory */

export type Availability = {
  /** False when the selection isn't a combination that's sold. */
  offered: boolean;
  /** Units available; null = no limit. */
  stock: number | null;
  /** In stock but at or below the variant's low-stock threshold. */
  low: boolean;
  minQty: number;
  maxQty: number | null;
};

const SIZE_ATTRIBUTE = /^sizes?$/i;

export function availability(product: ProductDetail, selection: Selection): Availability {
  if (product.variants.length > 0) {
    const variant = findVariant(product, selection);
    if (!variant) return { offered: false, stock: 0, low: false, minQty: 1, maxQty: null };
    const low = variant.stock !== null && variant.stock > 0 && variant.stock <= variant.lowStockThreshold;
    return { offered: true, stock: variant.stock, low, minQty: variant.minOrderQty, maxQty: variant.maxOrderQty };
  }
  // Legacy products track stock per size when they have one
  const sizeOption = product.options.find((o) => SIZE_ATTRIBUTE.test(o.name));
  const size = sizeOption ? selection[sizeOption.name] : undefined;
  const stock = size !== undefined && size in product.sizeStock ? product.sizeStock[size] : product.stock;
  return { offered: true, stock, low: false, minQty: 1, maxQty: null };
}

/* ---------------------------------------------------------- formatting */

export function formatPrice(rupees: number) {
  return formatRupees(rupees);
}

export function formatCount(n: number) {
  return new Intl.NumberFormat("en-IN").format(n);
}

const reviewDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function formatReviewDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : reviewDate.format(date);
}

function roundMoney(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}
