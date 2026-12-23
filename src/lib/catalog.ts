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
  /** The admin's sub-categories of this category, in the API's order. */
  subCategories: { name: string; slug: string }[];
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

/**
 * Best match first: only while searching, and then the default. The API ranks a search by relevance when no sort is
 * sent, so this value is never sent to it.
 */
export const RELEVANCE_SORT = "relevance";

const RELEVANCE_OPTION = { value: RELEVANCE_SORT, label: "Best match" } as const;

/** The sorts offered for these params: "Best match" first while searching. */
export function sortOptions(params: Pick<ListingParams, "q">): readonly { value: string; label: string }[] {
  return params.q ? [RELEVANCE_OPTION, ...SORT_OPTIONS] : SORT_OPTIONS;
}

/** The sort used when none is chosen: best match while searching, otherwise newest. */
export function defaultSortFor(params: Pick<ListingParams, "q">): string {
  return params.q ? RELEVANCE_SORT : DEFAULT_SORT;
}

/* ---------------------------------------------------------------- search */

/** The API searches at most this many characters of a query. */
export const MAX_QUERY_LENGTH = 100;

/** Shorter queries don't fetch suggestions: one letter matches most of the catalogue. */
export const MIN_SUGGEST_LENGTH = 2;

/** A query as searched: inner spaces collapsed, trimmed, at most MAX_QUERY_LENGTH characters. */
export function cleanQuery(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH).trim();
}

/** The listing searched for `query`, every filter and the sort left at their defaults. */
export function searchHref(query: string): string {
  const q = cleanQuery(query);
  return q ? `${LISTING_PATH}?${new URLSearchParams({ q })}` : LISTING_PATH;
}

export type ListingView = "grid" | "list";

export type ListingParams = {
  /** What the shopper searched for, cleaned (see cleanQuery); "" when not searching. */
  q: string;
  /** Category names; one is a category page (its banner and breadcrumb), several are a filter across them. */
  categories: string[];
  /** Sub-category names; only applied while exactly one category is chosen. */
  subCategories: string[];
  minPrice: number | null;
  maxPrice: number | null;
  sort: string;
  page: number;
  /** Only the admin's bestsellers. */
  bestseller: boolean;
  /** Average rating at least this many stars (1–4). */
  minRating: number | null;
  /** On sale by at least this many percent; ANY_DISCOUNT means anything on sale. */
  minDiscount: number | null;
  /** Facet filters from the API's facet groups, keyed by group key (e.g. brand → ["URBIX"]). */
  facets: Record<string, string[]>;
};

export const LISTING_PATH = "/products";

// "view" is no longer used (the listing is grid-only) but stays reserved, so old ?view=list links aren't read as a facet
const RESERVED_KEYS = new Set(["q", "category", "sub", "minPrice", "maxPrice", "sort", "page", "view", "bestseller", "rating", "discount"]);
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

  // One key per value (?category=A&category=B), so names may contain commas
  const all = (key: string) => {
    const value = raw[key];
    const values = (Array.isArray(value) ? value : value === undefined ? [] : [value]).map((v) => v.trim()).filter(Boolean);
    return [...new Set(values)].slice(0, MAX_FACET_VALUES);
  };

  const q = cleanQuery(first("q") ?? "");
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
    q,
    categories: all("category"),
    subCategories: all("sub"),
    minPrice: price("minPrice"),
    maxPrice: price("maxPrice"),
    sort: sortOptions({ q }).some((o) => o.value === sort) ? (sort as string) : defaultSortFor({ q }),
    page: Number.isFinite(page) && page > 1 ? page : 1,
    bestseller: first("bestseller") === "1" || first("bestseller") === "true",
    minRating: wholeNumberIn(first("rating"), 1, 4),
    minDiscount: wholeNumberIn(first("discount"), ANY_DISCOUNT, 90),
    facets,
  };
}

/** URL for the listing with `changes` applied. Any change other than `page` sends you back to page 1. */
export function listingHref(params: ListingParams, changes: Partial<ListingParams> = {}): string {
  const next: ListingParams = { ...params, page: 1, ...changes };
  const query = new URLSearchParams();

  if (next.q) query.set("q", next.q);
  for (const category of next.categories) query.append("category", category);
  if (next.categories.length === 1) {
    for (const sub of next.subCategories) query.append("sub", sub);
  }
  for (const [key, values] of Object.entries(next.facets)) {
    for (const value of values) query.append(key, value);
  }
  if (next.minPrice !== null) query.set("minPrice", String(next.minPrice));
  if (next.maxPrice !== null) query.set("maxPrice", String(next.maxPrice));
  if (next.bestseller) query.set("bestseller", "1");
  if (next.minRating !== null) query.set("rating", String(next.minRating));
  if (next.minDiscount !== null) query.set("discount", String(next.minDiscount));
  // A sort that isn't offered for the new params (Best match once the search is cleared) falls back to the default
  if (next.sort !== defaultSortFor(next) && sortOptions(next).some((o) => o.value === next.sort)) {
    query.set("sort", next.sort);
  }
  if (next.page > 1) query.set("page", String(next.page));

  const search = query.toString();
  return search ? `${LISTING_PATH}?${search}` : LISTING_PATH;
}

/** URL of the listing filtered to one category (the listing filters by category name). */
export const categoryHref = (name: string) => listingHref(parseListingParams({}), { categories: [name] });

/** The one chosen category, when exactly one is: the page is then that category's page. */
export function singleCategory(params: ListingParams): string | null {
  return params.categories.length === 1 ? params.categories[0] : null;
}

/** Sub-categories in effect: they only apply within a single category. */
export function activeSubCategories(params: ListingParams): string[] {
  return params.categories.length === 1 ? params.subCategories : [];
}

/** How many filters are on: each category, sub-category and facet value counts, the price range counts once. */
export function countActiveFilters(params: ListingParams): number {
  return (
    params.categories.length +
    activeSubCategories(params).length +
    Object.values(params.facets).reduce((n, values) => n + values.length, 0) +
    (params.minPrice !== null || params.maxPrice !== null ? 1 : 0) +
    (params.bestseller ? 1 : 0) +
    (params.minRating !== null ? 1 : 0) +
    (params.minDiscount !== null ? 1 : 0)
  );
}

/** Filters a shopper can clear (sort and page aren't filters). */
export function hasActiveFilters(params: ListingParams): boolean {
  return countActiveFilters(params) > 0;
}

export const CLEARED_FILTERS = {
  categories: [],
  subCategories: [],
  minPrice: null,
  maxPrice: null,
  bestseller: false,
  minRating: null,
  minDiscount: null,
  facets: {},
} satisfies Partial<ListingParams>;

/* ------------------------------------------------------- filter choices */

/** "4★ & up" and so on. */
export const RATING_CHOICES = [4, 3, 2] as const;

/** "10% off or more" and so on. */
export const DISCOUNT_CHOICES = [10, 25, 50] as const;

/** minDiscount for "On sale": any discount at all. */
export const ANY_DISCOUNT = 1;

export const ratingLabel = (stars: number) => `${stars}★ & up`;

export const discountLabel = (percent: number) =>
  percent <= ANY_DISCOUNT ? "On sale" : `${percent}% off or more`;

export type PricePreset = { min: number | null; max: number | null; label: string };

/**
 * Quick price ranges for the catalogue's price bounds, on the 1-2-5 retail ladder (₹100, ₹200, ₹500, ₹1,000…), so a
 * few expensive products don't push nearly everything into the first range: e.g. "Up to ₹100", "₹100 – ₹200", …,
 * "₹1,000 & above". At most five ranges; empty when no ladder step falls inside the bounds.
 */
export function pricePresets(bounds: PriceBounds): PricePreset[] {
  const ladder: number[] = [];
  for (let magnitude = 1; magnitude < bounds.max; magnitude *= 10) {
    for (const m of [1, 2, 5]) {
      const step = m * magnitude;
      if (step > bounds.min && step < bounds.max) ladder.push(step);
    }
  }
  // The top of the ladder, where the choices are worth making
  const breaks = ladder.slice(-4);
  if (breaks.length === 0) return [];

  return [
    { min: null, max: breaks[0], label: `Up to ${formatRupees(breaks[0])}` },
    ...breaks.slice(1).map((b, i) => ({
      min: breaks[i],
      max: b,
      label: `${formatRupees(breaks[i])} – ${formatRupees(b)}`,
    })),
    { min: breaks.at(-1)!, max: null, label: `${formatRupees(breaks.at(-1)!)} & above` },
  ];
}

function wholeNumberIn(value: string | null, min: number, max: number): number | null {
  if (value === null) return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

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
