import {
  getCatalogSummary,
  getCategories,
  getFacets,
  getListingContent,
  getProducts,
} from "@/lib/catalog-api";
import {
  CLEARED_FILTERS,
  PAGE_SIZE,
  formatCount,
  hasActiveFilters,
  listingHref,
  parseListingParams,
  type ListingBanner,
} from "@/lib/catalog";
import { CatalogProductCard } from "./CatalogProductCard";
import { FilterPanel } from "./FilterPanel";
import { ListingControls } from "./ListingControls";
import { Breadcrumb, CategoryBanner, CategoryPills } from "./ListingHeader";
import { AppliedFilters, ListingMessage, Pagination, PromoCard } from "./ListingResults";

/** Optional reads fail soft: the page renders without that part rather than not at all. */
function optional<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return promise.catch((error: unknown) => {
    console.error("[products] optional listing data failed to load:", error);
    return fallback;
  });
}

export async function ProductListing({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = parseListingParams(await searchParams);

  const [categories, content, groups, summary] = await Promise.all([
    optional(getCategories(), []),
    optional(getListingContent(), null),
    optional(getFacets(parsed.category), []),
    optional(getCatalogSummary(), { bounds: null, total: null }),
  ]);

  // Only facet keys the API knows are filters; anything else in the URL (utm_… etc.) is ignored.
  const facetKeys = new Set(groups.filter((g) => g.display !== "range").map((g) => g.key));
  const params = {
    ...parsed,
    facets: Object.fromEntries(Object.entries(parsed.facets).filter(([key]) => facetKeys.has(key))),
  };

  const results = await getProducts(params).catch((error: unknown) => {
    console.error("[products] product list failed to load:", error);
    return null;
  });

  const activeCategory = categories.find((c) => c.name === params.category) ?? null;
  const banner: ListingBanner = activeCategory
    ? {
        eyebrow: null,
        title: activeCategory.name,
        description: activeCategory.description,
        image: activeCategory.image ?? content?.banner?.image ?? null,
      }
    : (content?.banner ?? { eyebrow: null, title: params.category ?? "All Products", description: null, image: null });

  const activeFilterCount =
    Object.values(params.facets).reduce((n, values) => n + values.length, 0) +
    (params.minPrice !== null || params.maxPrice !== null ? 1 : 0);
  const showFilters = summary.bounds !== null || groups.length > 0;
  const promos = content?.promos ?? [];

  const first = results && results.total > 0 ? (params.page - 1) * PAGE_SIZE + 1 : 0;
  const last = first > 0 && results ? first + results.products.length - 1 : 0;

  return (
    <div className="page-container flex flex-col gap-7 pt-6 pb-24 leading-[normal]">
      <Breadcrumb category={activeCategory?.name ?? params.category} />
      <CategoryBanner banner={banner} />
      {categories.length > 0 && (
        <CategoryPills
          params={params}
          categories={categories}
          allCount={summary.total}
          allImage={content?.allProductsImage ?? null}
        />
      )}

      <div className="flex items-start gap-8">
        {(showFilters || promos.length > 0) && (
          <aside aria-label="Filters and offers" className="hidden w-72 shrink-0 flex-col gap-6 lg:flex">
            {showFilters && <FilterPanel params={params} groups={groups} priceBounds={summary.bounds} />}
            {promos.map((promo, i) => (
              <PromoCard key={promo.id} promo={promo} tall={i === 0} />
            ))}
          </aside>
        )}

        <section aria-labelledby="results-heading" className="flex min-w-0 flex-1 flex-col gap-[22px]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-0.5">
              <h2 id="results-heading" className="font-display text-[28px] font-semibold tracking-[-0.28px]">
                {results ? `${formatCount(results.total)} ${results.total === 1 ? "product" : "products"}` : "Products"}
              </h2>
              {results && results.total > 0 && (
                <p className="text-[15px]">
                  Showing {first}–{last} of {formatCount(results.total)}
                </p>
              )}
            </div>
            <ListingControls
              params={params}
              groups={groups}
              priceBounds={summary.bounds}
              activeFilterCount={activeFilterCount}
            />
          </div>

          <AppliedFilters params={params} groups={groups} bounds={summary.bounds} />

          {!results ? (
            <ListingMessage
              title="We couldn’t load products"
              body="Something went wrong on our side. Please refresh the page in a moment."
            />
          ) : results.products.length === 0 ? (
            <ListingMessage
              title="No products found"
              body={
                hasActiveFilters(params)
                  ? "Nothing matches these filters. Try removing one or two."
                  : "There’s nothing here yet. Please check back soon."
              }
              action={
                hasActiveFilters(params)
                  ? { href: listingHref(params, CLEARED_FILTERS), label: "Clear filters" }
                  : undefined
              }
            />
          ) : (
            <ul
              className={
                params.view === "list"
                  ? "grid grid-cols-1 gap-5"
                  : "grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 xl:grid-cols-3"
              }
            >
              {results.products.map((product) => (
                <li key={product.id}>
                  <CatalogProductCard product={product} view={params.view} />
                </li>
              ))}
            </ul>
          )}

          {results && <Pagination params={params} totalPages={results.totalPages} />}
        </section>
      </div>
    </div>
  );
}

export function ProductListingSkeleton() {
  const block = "animate-pulse rounded-[22px] bg-ivory";
  return (
    <div aria-busy aria-label="Loading products" className="page-container flex flex-col gap-7 pt-6 pb-24">
      <div className={`h-5 w-40 ${block}`} />
      <div className={`h-[200px] rounded-[28px] lg:h-[260px] ${block}`} />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={`h-[62px] w-48 shrink-0 rounded-full ${block}`} />
        ))}
      </div>
      <div className="flex items-start gap-8">
        <div className={`hidden h-[930px] w-72 shrink-0 lg:block ${block}`} />
        <div className="flex flex-1 flex-col gap-[22px]">
          <div className={`h-[57px] w-48 ${block}`} />
          <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={`h-[529px] ${block}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
