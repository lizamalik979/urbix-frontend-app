/**
 * Server-side reads for the product listing page. Everything shown on the page comes from here.
 *
 * Endpoints used:
 *   GET /api/v1/product/list               products, paging, price bounds, counts, homepage bestsellers (exists)
 *                                          (filters: minPrice, maxPrice, bestseller, minRating, minDiscount;
 *                                          search: full-text, best match first when no sort is sent)
 *   GET /api/v1/category?root=true          category pills (exists)
 *   GET /api/v1/content/product-listing     banner, "All Products" thumb, sidebar promos (edited in admin "Shop content")
 *   GET /api/v1/review/featured             homepage customer reviews: approved 4-5 star ones, best first (exists)
 *   GET /api/v1/product/facets              filter groups such as Brand or Pack size (to be added)
 *   GET /api/v1/content/brands              "Our Brands" page hero and brand stories (to be added)
 *   GET /api/v1/content/about               "About Us" page hero, story, figures and values (to be added)
 *   POST /api/v1/product/single { productId } one product, for account pages ("Buy it again")
 *
 * The ones "to be added" are optional: while the API answers 404 for them, the page simply leaves those parts out.
 * Their expected response shapes are documented on `getBrandsContent`, `getAboutContent` and `getFacets` below.
 */

import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "./auth-api";
import { asArray, asNumber, asRecord, asString } from "./json";
import { parseVariants } from "./variant-api";
import type { AboutContent } from "./about";
import type { BrandStory, BrandsContent, CategoryShowcase } from "./brands";
import { productHref } from "./product-detail";
import type { FeaturedReviews } from "./reviews";
import {
  activeSubCategories,
  DEFAULT_PRODUCT_STOCK,
  listPrice,
  PAGE_SIZE,
  RELEVANCE_SORT,
  sellingPrice,
  startingOptionValue,
  variantFor,
  type CatalogCategory,
  type CatalogProduct,
  type FacetGroup,
  type ListingContent,
  type ListingParams,
  type PriceBounds,
} from "./catalog";

type Envelope = { data?: unknown; pagination?: { total?: unknown; totalPages?: unknown } };

/** GET an API path. 404 → null (endpoint or record not there); other failures throw. */
async function apiGet(path: string): Promise<Envelope | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  const res = await fetch(`${API_URL}/api/v1${path}`, { headers: { Accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`URBIX API GET ${path} responded ${res.status}`);
  return (await res.json()) as Envelope;
}

/* ------------------------------------------------------------- products */

export type ProductPage = { products: CatalogProduct[]; total: number; totalPages: number; page: number };

export async function getProducts(params: ListingParams): Promise<ProductPage> {
  const query = new URLSearchParams({ page: String(params.page), limit: String(PAGE_SIZE) });
  // With a search and no sort, the API orders by relevance (best match first)
  if (params.sort !== RELEVANCE_SORT) query.set("sort", params.sort);
  if (params.q) query.set("search", params.q);
  for (const category of params.categories) query.append("category", category);
  for (const sub of activeSubCategories(params)) query.append("subCategory", sub);
  if (params.minPrice !== null) query.set("minPrice", String(params.minPrice));
  if (params.maxPrice !== null) query.set("maxPrice", String(params.maxPrice));
  if (params.bestseller) query.set("bestseller", "true");
  if (params.minRating !== null) query.set("minRating", String(params.minRating));
  if (params.minDiscount !== null) query.set("minDiscount", String(params.minDiscount));
  for (const [key, values] of Object.entries(params.facets)) {
    for (const value of values) query.append(key, value);
  }

  const body = await apiGet(`/product/list?${query}`);
  const products = asArray(body?.data).map(normalizeProduct).filter((p) => p !== null);
  const total = asNumber(body?.pagination?.total) ?? products.length;
  return {
    products,
    total,
    totalPages: Math.max(1, asNumber(body?.pagination?.totalPages) ?? Math.ceil(total / PAGE_SIZE)),
    page: params.page,
  };
}

/** How many products the search box suggests. */
export const SUGGESTION_LIMIT = 6;

/** A product as the search box lists it: everything is ready to show, so the client needs no catalogue logic. */
export type SearchSuggestion = {
  id: string;
  name: string;
  category: string;
  image: string | null;
  href: string;
  /** What the shopper pays for the pack a card would sell (the cheapest in stock). */
  price: number;
  /** Price before discount, when it is higher than `price`. */
  was: number | null;
  /** More than one pack, so `price` is a "from" price. */
  fromPrice: boolean;
};

export type SearchSuggestions = { products: SearchSuggestion[]; total: number };

/**
 * The best matches for a search box query, ranked by the API (relevance: no sort is sent). Cached with the rest of
 * the catalogue reads, so popular queries are answered without calling the API. Throws when the API fails.
 */
export async function getSearchSuggestions(q: string): Promise<SearchSuggestions> {
  const query = new URLSearchParams({ page: "1", limit: String(SUGGESTION_LIMIT), search: q });
  const body = await apiGet(`/product/list?${query}`);
  const products = asArray(body?.data)
    .map(normalizeProduct)
    .filter((p) => p !== null)
    .map((product): SearchSuggestion => {
      const option = startingOptionValue(product);
      const variant = variantFor(product, option);
      const price = sellingPrice(product, option);
      const was = listPrice(product, option);
      return {
        id: product.id,
        name: product.name,
        category: product.category,
        image: variant?.image ?? product.image,
        href: productHref(product.id, variant?.label),
        price,
        was: was > price ? was : null,
        fromPrice: (product.option?.values.length ?? 0) > 1,
      };
    });
  return { products, total: asNumber(body?.pagination?.total) ?? products.length };
}

/**
 * The homepage's "Loved by Our Customers" products: those the admin flagged as bestsellers, newest first.
 * The homepage must render even when the API is down, so failures come back as an empty list.
 */
export async function getBestsellers(limit = 10): Promise<CatalogProduct[]> {
  const query = new URLSearchParams({ bestseller: "true", page: "1", limit: String(limit), sort: "newest" });
  const body = await apiGet(`/product/list?${query}`).catch(() => null);
  return asArray(body?.data).map(normalizeProduct).filter((p) => p !== null);
}

/**
 * The homepage's "Stock Up on Everyday Favourites" carousel: the most recently added products.
 * Like the bestsellers, failures come back as an empty list so the homepage still renders.
 */
export async function getLatestProducts(limit = 10): Promise<CatalogProduct[]> {
  const query = new URLSearchParams({ page: "1", limit: String(limit), sort: "newest" });
  const body = await apiGet(`/product/list?${query}`).catch(() => null);
  return asArray(body?.data).map(normalizeProduct).filter((p) => p !== null);
}

/**
 * The homepage's "What Our Customers Say": the best 4 and 5 star reviews approved in the admin
 * panel (the API picks them), and the overall rating.
 * Like the bestsellers, failures come back as an empty list so the homepage still renders.
 */
export async function getFeaturedReviews(limit: number): Promise<FeaturedReviews> {
  const body = await apiGet(`/review/featured?limit=${limit}`).catch((error: unknown) => {
    console.error("[home] reviews failed to load:", error);
    return null;
  });
  const data = asRecord(body?.data);
  const stats = asRecord(data?.stats);
  const reviews = asArray(data?.reviews)
    .map((raw) => {
      const r = asRecord(raw);
      const product = asRecord(r?.product);
      const id = asString(r?._id);
      const rating = asNumber(r?.rating);
      const comment = asString(r?.comment);
      const productId = asString(product?._id);
      const productName = asString(product?.name);
      if (!id || rating === null || !comment || !productId || !productName) return null;
      return {
        id,
        name: asString(r?.userName) ?? "Customer",
        rating,
        comment,
        product: {
          name: productName,
          image: asString(product?.image) ?? asString(asRecord(product?.image)?.src),
          href: `${productHref(productId)}#reviews`,
        },
      };
    })
    .filter((r) => r !== null);
  return { reviews, average: asNumber(stats?.averageRating) ?? 0, total: asNumber(stats?.totalReviews) ?? 0 };
}

/** Cheapest and dearest product prices, for the price slider, plus how many products there are. */
export async function getCatalogSummary(): Promise<{ bounds: PriceBounds | null; total: number | null }> {
  const [cheapest, dearest] = await Promise.all([
    apiGet("/product/list?page=1&limit=1&sort=low-high"),
    apiGet("/product/list?page=1&limit=1&sort=high-low"),
  ]);
  const min = asNumber(asRecord(asArray(cheapest?.data)[0])?.price);
  const max = asNumber(asRecord(asArray(dearest?.data)[0])?.price);
  return {
    bounds: min !== null && max !== null && max > min ? { min: Math.floor(min), max: Math.ceil(max) } : null,
    total: asNumber(cheapest?.pagination?.total),
  };
}

/** One product as a listing card shows it, or null when there's none. Never throws: callers treat it as optional. */
export async function getCatalogProduct(id: string): Promise<CatalogProduct | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog", `product:${id}`);

  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const res = await fetch(`${API_URL}/api/v1/product/single`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ productId: id }),
  }).catch(() => null);
  if (!res?.ok) return null;
  return normalizeProduct(asRecord(await res.json().catch(() => null))?.data);
}

/** A product record from the API (list, single, wishlist) as a listing card shows it; null when unusable. */
export function normalizeProduct(raw: unknown): CatalogProduct | null {
  const p = asRecord(raw);
  const id = asString(p?._id) ?? asString(p?.id);
  const name = asString(p?.name);
  if (!p || !id || !name) return null;

  const attributes = asArray(p.attributes)
    .map((a) => {
      const attr = asRecord(a);
      return { name: asString(attr?.name) ?? "", values: asArray(attr?.values).map(asString).filter((v) => v !== null) };
    })
    .filter((a) => a.name && a.values.length > 0);
  const legacySizes = asArray(p.sizes).map(asString).filter((v) => v !== null);
  const options = attributes.length > 0 ? attributes : legacySizes.length > 0 ? [{ name: "Size", values: legacySizes }] : [];
  const brandAttr = options.find((a) => a.name.toLowerCase() === "brand");
  const choosable = options.filter((a) => a !== brandAttr);

  const firstImage = asArray(p.image)[0];
  const image = asString(firstImage) ?? asString(asRecord(firstImage)?.src);

  // Only sold variants (draft and hidden ones are left out), with the same rules as the product page
  const variants = parseVariants(p.variants, name).map((v) => ({
    label: v.label,
    options: v.options,
    price: v.price,
    mrp: v.mrp,
    stock: v.stock,
    isDefault: v.isDefault,
    image: v.images[0]?.src ?? null,
    netWeight: v.netWeight,
  }));
  const cardOption =
    choosable.find((a) => /size|pack|weight|volume|quantity/i.test(a.name)) ?? choosable[0] ?? null;
  // With variants, only offer the values some variant actually sells
  const option =
    cardOption && variants.length > 0
      ? { ...cardOption, values: cardOption.values.filter((value) => variants.some((v) => v.options[cardOption.name] === value)) }
      : cardOption;

  return {
    id,
    name,
    description: asString(p.description) ?? "",
    brand: asString(p.brand) ?? brandAttr?.values[0] ?? null,
    image,
    category: asString(p.category) ?? "",
    price: asNumber(p.price) ?? 0,
    discount: asNumber(p.discount) ?? 0,
    bestseller: p.bestseller === true,
    inStock: (asNumber(p.stock) ?? DEFAULT_PRODUCT_STOCK) > 0,
    rating: asNumber(p.ratingAverage) ?? 0,
    ratingCount: asNumber(p.ratingCount) ?? 0,
    option: option && option.values.length > 0 ? option : null,
    variants,
    variantPrices: asArray(p.variantPrices)
      .map((v) => {
        const vp = asRecord(v);
        const attribute = asString(vp?.attribute);
        const value = asString(vp?.value);
        return attribute && value ? { attribute, value, priceDelta: asNumber(vp?.priceDelta) ?? 0 } : null;
      })
      .filter((v) => v !== null),
  };
}

/* ----------------------------------------------------------- categories */

/** The admin's top-level categories, in the order the API sends them. */
async function getRootCategories(): Promise<CatalogCategory[]> {
  const body = await apiGet("/category?root=true");
  return asArray(body?.data)
    .map((raw): CatalogCategory | null => {
      const c = asRecord(raw);
      const id = asString(c?._id) ?? asString(c?.id);
      const name = asString(c?.name);
      if (!c || !id || !name) return null;
      return {
        id,
        name,
        slug: asString(c.slug) ?? id,
        description: asString(c.description),
        image: asString(c.image),
        productCount: asNumber(c.productCount),
        subCategories: asArray(c.subCategories)
          .map((raw) => {
            const sub = asRecord(raw);
            const subName = asString(sub?.name);
            return subName ? { name: subName, slug: asString(sub?.slug) ?? subName } : null;
          })
          .filter((sub) => sub !== null),
      };
    })
    .filter((c) => c !== null);
}

/**
 * The header's category links. The header is on every page, so failures come back as an empty list
 * and the nav simply shows its fixed links.
 */
export async function getNavCategories(): Promise<CatalogCategory[]> {
  return getRootCategories().catch((error: unknown) => {
    console.error("[header] categories failed to load:", error);
    return [];
  });
}

export async function getCategories(): Promise<CatalogCategory[]> {
  const categories = await getRootCategories();

  // Products store their category by name; count each one until the API sends productCount itself.
  return Promise.all(
    categories.map(async (category) => {
      if (category.productCount !== null) return category;
      const query = new URLSearchParams({ category: category.name, page: "1", limit: "1" });
      const body = await apiGet(`/product/list?${query}`).catch(() => null);
      return { ...category, productCount: asNumber(body?.pagination?.total) };
    }),
  );
}

/* ----------------------------------------------------------- brands page */

/**
 * Every top-level category with up to `limit` of its products (newest first) and its product count,
 * for the "Our Brands" page. A category whose products fail to load still shows, without cards.
 */
export async function getCategoryShowcases(limit: number): Promise<CategoryShowcase[]> {
  const categories = await getRootCategories();
  return Promise.all(
    categories.map(async (category) => {
      const query = new URLSearchParams({ category: category.name, page: "1", limit: String(limit), sort: "newest" });
      const body = await apiGet(`/product/list?${query}`).catch((error: unknown) => {
        console.error(`[brands] products for "${category.name}" failed to load:`, error);
        return null;
      });
      const products = asArray(body?.data).map(normalizeProduct).filter((p) => p !== null);
      const total = category.productCount ?? asNumber(body?.pagination?.total) ?? products.length;
      return { category: { ...category, productCount: total }, products, total };
    }),
  );
}

/**
 * Admin-managed copy for the "Our Brands" page. Expected `data`:
 *   {
 *     hero?: { eyebrow?: string, title: string, description?: string, image?: string },
 *     brandsIntro?: { title: string, description?: string },
 *     brands?: [{ id?: string, name: string, logo?: string, tagline?: string, description?: string,
 *                 image?: string, accent?: "#9e3701", categories?: ["Spices and Masalas"], href?: string }]
 *   }
 * Images must be on the admin media host (next.config.ts remotePatterns). `href` may be a path ("/products?…").
 */
export async function getBrandsContent(): Promise<BrandsContent | null> {
  const body = await apiGet("/content/brands");
  const data = asRecord(body?.data);
  if (!data) return null;

  const hero = asRecord(data.hero);
  const heroTitle = asString(hero?.title);
  const intro = asRecord(data.brandsIntro);
  const introTitle = asString(intro?.title);

  return {
    hero: heroTitle
      ? {
          eyebrow: asString(hero?.eyebrow),
          title: heroTitle,
          description: asString(hero?.description),
          image: asString(hero?.image),
        }
      : null,
    brandsIntro: introTitle ? { title: introTitle, description: asString(intro?.description) } : null,
    brands: asArray(data.brands)
      .map((raw, i): BrandStory | null => {
        const b = asRecord(raw);
        const name = asString(b?.name);
        if (!b || !name) return null;
        const accent = asString(b.accent);
        const href = asString(b.href);
        return {
          id: asString(b.id) ?? asString(b._id) ?? String(i),
          name,
          logo: asString(b.logo),
          tagline: asString(b.tagline),
          description: asString(b.description),
          image: asString(b.image),
          accent: accent && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(accent) ? accent : null,
          categories: asArray(b.categories).map(asString).filter((c) => c !== null),
          // Only site paths and web links; anything else (javascript:, data:) is dropped
          href: href && (/^\/(?!\/)/.test(href) || /^https?:\/\//i.test(href)) ? href : null,
        };
      })
      .filter((b) => b !== null),
  };
}

/* ------------------------------------------------------------ about page */

/**
 * Admin-managed copy for the "About Us" page. Expected `data`:
 *   {
 *     hero?: { eyebrow?: string, title: string, description?: string, image?: string },
 *     story?: { title: string, body: string (paragraphs split by a blank line), image?: string },
 *     stats?: [{ value: string, label: string }],
 *     values?: [{ title: string, description?: string }]
 *   }
 * Images must be on the admin media host (next.config.ts remotePatterns).
 */
export async function getAboutContent(): Promise<AboutContent | null> {
  const body = await apiGet("/content/about");
  const data = asRecord(body?.data);
  if (!data) return null;

  const hero = asRecord(data.hero);
  const heroTitle = asString(hero?.title);
  const story = asRecord(data.story);
  const storyTitle = asString(story?.title);
  const paragraphs = (asString(story?.body) ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return {
    hero: heroTitle
      ? {
          eyebrow: asString(hero?.eyebrow),
          title: heroTitle,
          description: asString(hero?.description),
          image: asString(hero?.image),
        }
      : null,
    story: storyTitle && paragraphs.length > 0 ? { title: storyTitle, paragraphs, image: asString(story?.image) } : null,
    stats: asArray(data.stats)
      .map((raw) => {
        const s = asRecord(raw);
        const value = asString(s?.value);
        const label = asString(s?.label);
        return value && label ? { value, label } : null;
      })
      .filter((s) => s !== null),
    values: asArray(data.values)
      .map((raw) => {
        const v = asRecord(raw);
        const title = asString(v?.title);
        return title ? { title, description: asString(v?.description) } : null;
      })
      .filter((v) => v !== null),
  };
}

/* -------------------------------------------------------------- content */

/**
 * Admin-managed copy and imagery for the listing page. Expected `data`:
 *   {
 *     banner?: { eyebrow?: string, title: string, description?: string (paragraphs split by a blank line), image?: string },
 *     allProductsImage?: string,
 *     promos?: [{ id: string, title: string, image: string, ctaLabel: string, href: string }]
 *   }
 * A promo title may contain "\n" for a line break.
 */
export async function getListingContent(): Promise<ListingContent | null> {
  const body = await apiGet("/content/product-listing");
  const data = asRecord(body?.data);
  if (!data) return null;

  const banner = asRecord(data.banner);
  const bannerTitle = asString(banner?.title);

  return {
    banner: bannerTitle
      ? {
          eyebrow: asString(banner?.eyebrow),
          title: bannerTitle,
          description: asString(banner?.description),
          image: asString(banner?.image),
        }
      : null,
    allProductsImage: asString(data.allProductsImage),
    promos: asArray(data.promos)
      .map((raw, i) => {
        const p = asRecord(raw);
        const title = asString(p?.title);
        const image = asString(p?.image);
        const href = asString(p?.href);
        if (!p || !title || !image || !href) return null;
        return { id: asString(p.id) ?? asString(p._id) ?? String(i), title, image, href, ctaLabel: asString(p.ctaLabel) ?? "Shop now" };
      })
      .filter((p) => p !== null),
  };
}

/* --------------------------------------------------------------- facets */

/**
 * Filter groups for the sidebar, counted for the current category. Expected `data`:
 *   { groups: [{ key: "brand", title: "Brand", display: "checkbox" | "chips" | "range",
 *                options: [{ value: "URBIX", label?: "URBIX", count?: 9 }] }] }
 * Each selected group is sent back to /product/list as `?<key>=value1,value2`.
 * Put `{ key: "price", title: "Price", display: "range" }` in the list to place the price slider;
 * without it, price comes first.
 */
export async function getFacets(category: string | null): Promise<FacetGroup[]> {
  const body = await apiGet(category ? `/product/facets?${new URLSearchParams({ category })}` : "/product/facets");
  return asArray(asRecord(body?.data)?.groups)
    .map((raw): FacetGroup | null => {
      const g = asRecord(raw);
      const key = asString(g?.key);
      const title = asString(g?.title);
      if (!g || !key || !title) return null;
      const display = g.display === "chips" || g.display === "range" ? g.display : "checkbox";
      return {
        key,
        title,
        display,
        options: asArray(g.options)
          .map((o) => {
            const opt = asRecord(o);
            const value = asString(opt?.value);
            return value ? { value, label: asString(opt?.label) ?? value, count: asNumber(opt?.count) } : null;
          })
          .filter((o) => o !== null),
      };
    })
    .filter((g) => g !== null && (g.display === "range" ? g.key === "price" : g.options.length > 0)) as FacetGroup[];
}
