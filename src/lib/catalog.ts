/**
 * Shapes and helpers for the product listing page, shared by server and client code.
 * Every piece of content on that page comes from the URBIX API (see catalog-api.ts); nothing here is
 * catalogue data, only UI wiring: URL state, pricing maths and formatting.
 */

/**
 * A product's total stock when the API leaves it out: the API's own default (its product schema and cart checks
 * use 50), so pages agree with what the cart will accept.
 */
export const DEFAULT_PRODUCT_STOCK = 50;

export type VariantPrice = { attribute: string; value: string; priceDelta: number };

export type ProductOption = { name: string; values: string[] };

/** One purchasable combination with its own price, stock and photo (from the API's `variants`; see variant-api.ts). */
export type CatalogVariant = {
  /** Option values joined with " / "; what the cart and checkout identify the variant by. */
  label: string;
  /** Attribute name → chosen value. */
  options: Record<string, string>;
  /** Selling price. Without an MRP the product discount still applies to it. */
  price: number;
  /** Set only when above the selling price; then the shopper pays exactly `price`. */
  mrp: number | null;
  /** Units available; null when inventory isn't tracked or backorders are allowed. */
  stock: number | null;
  isDefault: boolean;
  /** The variant's cover photo. */
  image: string | null;
  /** e.g. "150 g", for the per-100 g price. */
  netWeight: string | null;
};

export type CatalogProduct = {
  id: string;
  name: string;
  /** Plain text from the admin; cards show a shortened copy (see truncateText). */
  description: string;
  brand: string | null;
  image: string | null;
  category: string;
  /** Base price before variant adjustments and discount. */
  price: number;
  discount: number;
  bestseller: boolean;
  inStock: boolean;
  rating: number;
  ratingCount: number;
  /** The pack-size style option shown as chips on the card, if the product has one. */
  option: ProductOption | null;
  variantPrices: VariantPrice[];
  /** When non-empty, each combination's own price and stock win over `price` and `variantPrices`. */
  variants: CatalogVariant[];
};

export type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  productCount: number | null;
};

export type FacetOption = { value: string; label: string; count: number | null };

export type FacetGroup = {
  key: string;
  title: string;
  /** "range" marks where the price slider sits among the groups (only key "price"). */
  display: "checkbox" | "chips" | "range";
  options: FacetOption[];
};

export type ListingBanner = {
  eyebrow: string | null;
  title: string;
  description: string | null;
  image: string | null;
};

export type ListingPromo = {
  id: string;
  title: string;
  image: string;
  ctaLabel: string;
  href: string;
};

export type ListingContent = {
  banner: ListingBanner | null;
  /** Thumbnail for the "All Products" category pill. */
  allProductsImage: string | null;
  promos: ListingPromo[];
};

export type PriceBounds = { min: number; max: number };

/** 3 × 3 grid, as in the design. */
export const PAGE_SIZE = 9;

/** Sort keys the API's /product/list understands. */
export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "low-high", label: "Price: Low to High" },
  { value: "high-low", label: "Price: High to Low" },
] as const;

export const DEFAULT_SORT = "newest";

export type ListingView = "grid" | "list";

export type ListingParams = {
  category: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  sort: string;
  page: number;
  view: ListingView;
  /** Facet filters from the API's facet groups, keyed by group key (e.g. brand → ["URBIX"]). */
  facets: Record<string, string[]>;
};

export const LISTING_PATH = "/products";

const RESERVED_KEYS = new Set(["category", "minPrice", "maxPrice", "sort", "page", "view"]);
const FACET_KEY = /^[a-zA-Z][\w-]{0,39}$/;
const MAX_FACET_KEYS = 10;
const MAX_FACET_VALUES = 20;

type RawSearchParams = Record<string, string | string[] | undefined>;

export function parseListingParams(raw: RawSearchParams): ListingParams {
  const first = (key: string) => {
    const value = raw[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() || null;
  };
  const price = (key: string) => {
    const value = first(key);
    if (value === null) return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  const sort = first("sort");
  const page = Math.floor(Number(first("page")));

  const facets: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (RESERVED_KEYS.has(key) || !FACET_KEY.test(key) || value === undefined) continue;
    if (Object.keys(facets).length >= MAX_FACET_KEYS) break;
    // One key per value (?flavour=A&flavour=B), so values may contain commas
    const values = (Array.isArray(value) ? value : [value])
      .map((v) => v.trim())
      .filter(Boolean);
    if (values.length > 0) facets[key] = [...new Set(values)].slice(0, MAX_FACET_VALUES);
  }

  return {
    category: first("category"),
    minPrice: price("minPrice"),
    maxPrice: price("maxPrice"),
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as string) : DEFAULT_SORT,
    page: Number.isFinite(page) && page > 1 ? page : 1,
    view: first("view") === "list" ? "list" : "grid",
    facets,
  };
}

/** URL for the listing with `changes` applied. Any change other than `page` sends you back to page 1. */
export function listingHref(params: ListingParams, changes: Partial<ListingParams> = {}): string {
  const next: ListingParams = { ...params, page: 1, ...changes };
  const query = new URLSearchParams();

  if (next.category) query.set("category", next.category);
  for (const [key, values] of Object.entries(next.facets)) {
    for (const value of values) query.append(key, value);
  }
  if (next.minPrice !== null) query.set("minPrice", String(next.minPrice));
  if (next.maxPrice !== null) query.set("maxPrice", String(next.maxPrice));
  if (next.sort !== DEFAULT_SORT) query.set("sort", next.sort);
  if (next.view !== "grid") query.set("view", next.view);
  if (next.page > 1) query.set("page", String(next.page));

  const search = query.toString();
  return search ? `${LISTING_PATH}?${search}` : LISTING_PATH;
}

/** Filters a shopper can clear (category, sort and view are navigation, not filters). */
export function hasActiveFilters(params: ListingParams): boolean {
  return (
    params.minPrice !== null ||
    params.maxPrice !== null ||
    Object.values(params.facets).some((values) => values.length > 0)
  );
}

export const CLEARED_FILTERS = { minPrice: null, maxPrice: null, facets: {} } satisfies Partial<ListingParams>;

/* ---------------------------------------------------------------- pricing */

const variantInStock = (v: CatalogVariant) => v.stock === null || v.stock > 0;

/** The admin's default variant when it's in stock, else the first in stock, else the default, else the first. */
function preferredVariant(variants: CatalogVariant[]): CatalogVariant | undefined {
  return (
    variants.find((v) => v.isDefault && variantInStock(v)) ??
    variants.find(variantInStock) ??
    variants.find((v) => v.isDefault) ??
    variants[0]
  );
}

/**
 * The variant a card sells for the chosen option value: the preferred one among the variants with that
 * value (see preferredVariant). Undefined when the product has no variants.
 */
export function variantFor(product: CatalogProduct, optionValue: string | null): CatalogVariant | undefined {
  const option = product.option;
  return preferredVariant(product.variants.filter((v) => !option || v.options[option.name] === optionValue));
}

/**
 * The option value a card sells: the in-stock one with the lowest price (the card's "From" price), else the
 * cheapest overall. Null when the product has no option.
 */
export function startingOptionValue(product: CatalogProduct): string | null {
  const values = product.option?.values ?? [];
  const cheapest = (candidates: string[]) =>
    candidates.reduce<string | null>(
      (best, value) =>
        best === null || sellingPrice(product, value) < sellingPrice(product, best) ? value : best,
      null,
    );
  return cheapest(values.filter((value) => isOptionInStock(product, value))) ?? cheapest(values);
}

/** What to send as the cart line's option: the variant label, else the chosen value, else "Standard" (no options). */
export function cartOptionLabel(product: CatalogProduct, optionValue: string | null): string {
  return variantFor(product, optionValue)?.label ?? optionValue ?? "Standard";
}

/** Whether the chosen option can be bought right now. */
export function isOptionInStock(product: CatalogProduct, optionValue: string | null): boolean {
  if (product.variants.length === 0) return product.inStock;
  const variant = variantFor(product, optionValue);
  return variant !== undefined && variantInStock(variant);
}

/** Price before discount for the chosen option value (mirrors the API's getVariantListPrice). */
export function listPrice(product: CatalogProduct, optionValue: string | null): number {
  const variant = variantFor(product, optionValue);
  if (variant) return Math.max(0, roundMoney(variant.mrp ?? variant.price));
  const delta = product.variantPrices.reduce(
    (sum, vp) =>
      product.option && vp.attribute === product.option.name && vp.value === optionValue
        ? sum + vp.priceDelta
        : sum,
    0,
  );
  return Math.max(0, roundMoney(product.price + delta));
}

/** What the shopper pays for the chosen option (mirrors the API's getUnitPrice). */
export function sellingPrice(product: CatalogProduct, optionValue: string | null): number {
  const variant = variantFor(product, optionValue);
  if (variant && variant.mrp !== null) return Math.max(0, roundMoney(variant.price));
  const discount = Math.min(100, Math.max(0, product.discount));
  return roundMoney(listPrice(product, optionValue) * (1 - discount / 100));
}

const QUANTITY = /^\s*(\d+(?:\.\d+)?)\s*(g|gm|gms|grams?|kg|kgs?|ml|l|ltr|litres?|liters?)\s*$/i;

/** "₹100 / 100 g" style comparison price, when the option is a weight or volume. */
export function unitPriceLabel(price: number, optionValue: string | null): string | null {
  const match = optionValue?.match(QUANTITY);
  if (!match) return null;
  const amount = Number(match[1]);
  if (!(amount > 0)) return null;

  const unit = match[2].toLowerCase();
  if (unit.startsWith("k")) return `${formatRupees(price / amount)} / kg`;
  if (unit.startsWith("g")) return `${formatRupees((price / amount) * 100)} / 100 g`;
  if (unit === "ml") return `${formatRupees((price / amount) * 100)} / 100 ml`;
  return `${formatRupees(price / amount)} / L`;
}

const wholeRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const paiseRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatRupees(amount: number): string {
  const rounded = roundMoney(amount);
  return Number.isInteger(rounded) ? wholeRupees.format(rounded) : paiseRupees.format(rounded);
}

/** `text` cut to at most `max` characters, at a word break where there is one, with "..." when cut. */
export function truncateText(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.\-–—]+$/, "")}...`;
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-IN");
}

function roundMoney(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}
