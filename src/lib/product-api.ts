/**
 * Server-side reads for the product detail page (/products/[id]). Everything shown on the page comes from here.
 *
 * Endpoints used:
 *   POST /api/v1/product/single  { productId }   the product, its specifications, options and variants (each
 *                                                with its own price, stock, photos, specs and nutrition; see
 *                                                variant-api.ts)
 *   GET  /api/v1/review/product/:id              approved reviews and the rating breakdown
 *   GET  /api/v1/product/list?category=…         "You May Also Like" (via catalog-api)
 *
 * Products are addressed by their database id; the API has no slugs.
 */

import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "./auth-api";
import { DEFAULT_PRODUCT_STOCK, DEFAULT_SORT, LISTING_PATH, type CatalogProduct } from "./catalog";
import { getProducts } from "./catalog-api";
import { asArray, asNumber, asRecord, asString } from "./json";
import type { DetailOption, ProductDetail, Review } from "./product-detail";
import { netQuantitySpec, parseVariants } from "./variant-api";

const OBJECT_ID = /^[a-f\d]{24}$/i;

/** How many reviews the page shows. */
const REVIEW_LIMIT = 10;

/** Related products: one row of four. */
const RELATED_LIMIT = 4;

/** How many products to prerender at build time; the rest render on their first visit and are then cached. */
const PRERENDER_COUNT = 20;

/**
 * Cache Components needs at least one id to prerender. When the API can't list any (empty catalogue, or not
 * reachable during the build), this well-formed id that matches no product stands in; it renders the 404 page.
 */
const PLACEHOLDER_ID = "000000000000000000000000";

/** Calls the API and returns the envelope's `data`. 400/404 → null (bad id or no such record); other failures throw. */
async function apiData(path: string, init?: { body: unknown }): Promise<unknown> {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    method: init ? "POST" : "GET",
    headers: init
      ? { Accept: "application/json", "Content-Type": "application/json" }
      : { Accept: "application/json" },
    body: init ? JSON.stringify(init.body) : undefined,
  });
  if (res.status === 400 || res.status === 404) return null;
  if (!res.ok) throw new Error(`URBIX API ${init ? "POST" : "GET"} ${path} responded ${res.status}`);
  return asRecord(await res.json())?.data ?? null;
}

/** Ids to prerender at build time: the newest products. */
export async function getProductIds(): Promise<string[]> {
  const query = new URLSearchParams({ page: "1", limit: String(PRERENDER_COUNT), sort: DEFAULT_SORT });
  const ids = await apiData(`/product/list?${query}`)
    .then((data) => asArray(data).map((p) => asString(asRecord(p)?._id)).filter((id) => id !== null))
    .catch(() => []);
  return ids.length > 0 ? ids : [PLACEHOLDER_ID];
}

/** The product with this id; null when there's none. */
export async function getProductDetail(id: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog", `product:${id}`);

  if (!OBJECT_ID.test(id)) return null;

  const [product, reviews] = await Promise.all([
    apiData("/product/single", { body: { productId: id } }),
    // The page still works without reviews
    apiData(`/review/product/${id}?page=1&limit=${REVIEW_LIMIT}`).catch(() => null),
  ]);
  return normalizeDetail(product, reviews);
}

/** Other products from the same category, for "You May Also Like". Never throws: the section is optional. */
export async function getRelatedProducts(category: string, excludeId: string): Promise<CatalogProduct[]> {
  const page = await getProducts({
    category,
    minPrice: null,
    maxPrice: null,
    sort: DEFAULT_SORT,
    page: 1,
    view: "grid",
    facets: {},
  }).catch(() => null);
  return (page?.products ?? []).filter((p) => p.id !== excludeId).slice(0, RELATED_LIMIT);
}

/* -------------------------------------------------------------- mapping */

function normalizeDetail(raw: unknown, rawReviews: unknown): ProductDetail | null {
  const p = asRecord(raw);
  const id = asString(p?._id) ?? asString(p?.id);
  const name = asString(p?.name);
  if (!p || !id || !name) return null;

  const imageUrls = asArray(p.image)
    .map((img) => asString(img) ?? asString(asRecord(img)?.src))
    .filter((src) => src !== null);

  // Options: the product's attributes, or a "Size" option for legacy products that only list sizes
  const attributes = asArray(p.attributes)
    .map((a) => {
      const attr = asRecord(a);
      return {
        name: asString(attr?.name) ?? "",
        values: asArray(attr?.values).map(asString).filter((v) => v !== null),
      };
    })
    .filter((a) => a.name && a.values.length > 0);
  const legacySizes = asArray(p.sizes).map(asString).filter((v) => v !== null);
  const effective = attributes.length > 0 ? attributes : legacySizes.length > 0 ? [{ name: "Size", values: legacySizes }] : [];

  const variants = parseVariants(p.variants, name);

  const variantImageLinks = asArray(p.variantImages)
    .map((l) => {
      const link = asRecord(l);
      const image = asString(link?.image);
      return { attribute: asString(link?.attribute), value: asString(link?.value), image };
    })
    .filter((l) => l.image !== null && imageUrls.includes(l.image));

  const options: DetailOption[] = effective.map((attr) => ({
    name: attr.name,
    values: attr.values.map((value) => ({
      value,
      image:
        variantImageLinks.find((l) => l.attribute === attr.name && l.value === value)?.image ??
        variants.find((v) => v.options[attr.name] === value && v.images.length > 0)?.images[0].src ??
        null,
    })),
  }));

  const brandAttr = effective.find((a) => a.name.toLowerCase() === "brand");
  const category = asString(p.category);
  const discount = Math.min(100, Math.max(0, asNumber(p.discount) ?? 0));
  const { rating, reviews } = normalizeReviews(rawReviews, p);

  return {
    id,
    brand: asString(p.brand) ?? brandAttr?.values[0] ?? null,
    name,
    description: asString(p.description) ?? "",
    category: category
      ? { label: category, href: `${LISTING_PATH}?${new URLSearchParams({ category })}` }
      : null,
    bestseller: p.bestseller === true,
    images: imageUrls.map((src, i) => ({ src, alt: i === 0 ? name : `${name}, photo ${i + 1}` })),
    ...parseSpecifications(p.specifications),

    price: asNumber(p.price) ?? 0,
    discount,
    variantPrices: asArray(p.variantPrices)
      .map((v) => {
        const vp = asRecord(v);
        const attribute = asString(vp?.attribute);
        const value = asString(vp?.value);
        return attribute && value ? { attribute, value, priceDelta: asNumber(vp?.priceDelta) ?? 0 } : null;
      })
      .filter((v) => v !== null),
    options,
    variants,
    sizeStock: Object.fromEntries(
      Object.entries(asRecord(p.sizeStock) ?? {})
        .map(([size, n]) => [size, asNumber(n)] as const)
        .filter((entry): entry is readonly [string, number] => entry[1] !== null),
    ),
    stock: Math.max(0, asNumber(p.stock) ?? DEFAULT_PRODUCT_STOCK),

    rating,
    reviews,
    reviewPhotos: [],
    reviewPhotoCount: 0,

    offers: [],
    coupon: null,
    delivery: null,
    deliveryAndReturns: [],
    questions: [],
    bundle: [],
  };
}

/**
 * The product's `specifications` (forever-backend models/product.model.ts): weight + weightUnit, servings,
 * shelfLife, ingredients[] and benefits[], all optional. Products saved before it existed have none.
 */
function parseSpecifications(raw: unknown): Pick<ProductDetail, "specs" | "ingredients" | "benefits"> {
  const s = asRecord(raw);
  const servings = asString(s?.servings);
  const shelfLife = asString(s?.shelfLife);
  const ingredients = asArray(s?.ingredients).map(asString).filter((i) => i !== null);
  return {
    specs: [
      netQuantitySpec(asNumber(s?.weight), asString(s?.weightUnit)),
      servings ? { label: "Serves", value: servings } : null,
      shelfLife ? { label: "Shelf life", value: shelfLife } : null,
    ].filter((spec) => spec !== null),
    ingredients: ingredients.length > 0 ? ingredients.join(", ") : null,
    benefits: asArray(s?.benefits).map(asString).filter((b) => b !== null),
  };
}

function normalizeReviews(raw: unknown, product: Record<string, unknown>) {
  const data = asRecord(raw);
  const stats = asRecord(data?.stats);
  const percentages = asRecord(stats?.breakdownPercentages);

  const reviews: Review[] = asArray(data?.reviews)
    .map((r): Review | null => {
      const review = asRecord(r);
      const id = asString(review?._id);
      const body = asString(review?.comment);
      const rating = asNumber(review?.rating);
      if (!review || !id || !body || rating === null) return null;
      return {
        id,
        rating,
        title: asString(review.title),
        body,
        author: asString(review.userName) ?? "URBIX customer",
        date: asString(review.createdAt),
        verified: review.verifiedPurchase === true,
      };
    })
    .filter((r) => r !== null);

  return {
    reviews,
    rating: {
      // The product keeps a running average too; use it if the reviews call failed
      average: asNumber(stats?.averageRating) ?? asNumber(product.ratingAverage) ?? 0,
      count: asNumber(stats?.totalReviews) ?? asNumber(product.ratingCount) ?? 0,
      distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, percent: asNumber(percentages?.[stars]) ?? 0 })),
      attributes: [],
    },
  };
}
