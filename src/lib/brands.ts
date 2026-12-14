/**
 * Shapes and helpers for the "Our Brands" page (/brands). The page's catalogue data (categories, products,
 * counts, prices) and its brand copy come from the URBIX API (see catalog-api.ts); nothing here is content.
 */

import { sellingPrice, startingOptionValue, type CatalogCategory, type CatalogProduct } from "./catalog";

export const BRANDS_PATH = "/brands";

/** One category as the brands page shows it: the category, some of its products, and how many it has in all. */
export type CategoryShowcase = {
  category: CatalogCategory;
  products: CatalogProduct[];
  total: number;
};

export type BrandsHero = {
  eyebrow: string | null;
  title: string;
  description: string | null;
  image: string | null;
};

export type BrandStory = {
  id: string;
  name: string;
  logo: string | null;
  tagline: string | null;
  description: string | null;
  image: string | null;
  /** CSS hex colour for the card's tint; the card falls back to espresso. */
  accent: string | null;
  /** Category names, as the admin types them; matched against the API's categories. */
  categories: string[];
  href: string | null;
};

export type BrandsContent = {
  hero: BrandsHero | null;
  brandsIntro: { title: string; description: string | null } | null;
  brands: BrandStory[];
};

/** In-page anchor for a category's section. */
export const categoryAnchor = (category: Pick<CatalogCategory, "slug">) => `category-${category.slug}`;

/** Cards shown per category: bestsellers first, then the rest in the API's order. */
export function featuredProducts(products: CatalogProduct[], count: number): CatalogProduct[] {
  return [...products.filter((p) => p.bestseller), ...products.filter((p) => !p.bestseller)].slice(0, count);
}

export type CategoryHighlights = {
  /** Lowest card price in the category; null unless every product in it was loaded. */
  fromPrice: number | null;
  /** Bestsellers in the category; null unless every product in it was loaded. */
  bestsellers: number | null;
};

export function categoryHighlights({ products, total }: CategoryShowcase): CategoryHighlights {
  const complete = products.length > 0 && products.length >= total;
  if (!complete) return { fromPrice: null, bestsellers: null };
  const prices = products.map((p) => sellingPrice(p, startingOptionValue(p))).filter((price) => price > 0);
  return {
    fromPrice: prices.length > 0 ? Math.min(...prices) : null,
    bestsellers: products.filter((p) => p.bestseller).length,
  };
}

/** Two-digit chapter number: 1 → "01". */
export const chapterNumber = (index: number) => String(index + 1).padStart(2, "0");
