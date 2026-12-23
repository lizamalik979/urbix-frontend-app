"use client";

import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useId, useRef } from "react";
import {
  countActiveFilters,
  formatCount,
  sortOptions,
  type CatalogCategory,
  type FacetGroup,
  type ListingParams,
  type PriceBounds,
} from "@/lib/catalog";
import { FilterPanel } from "./FilterPanel";
import { useListingNavigation } from "./useListingNavigation";

export function ListingControls({
  params: serverParams,
  categories,
  groups,
  priceBounds,
  resultCount,
}: {
  params: ListingParams;
  categories: CatalogCategory[];
  groups: FacetGroup[];
  priceBounds: PriceBounds | null;
  /** Products matching the current filters; null when the list failed to load. */
  resultCount: number | null;
}) {
  const { params, update } = useListingNavigation(serverParams);
  const sortId = useId();

  return (
    // Below lg (no sidebar) this bar sticks under the site header, edge to edge, so filters and sort stay in reach
    <div className="flex flex-wrap items-center justify-between gap-3 max-lg:sticky max-lg:top-(--site-header-height) max-lg:z-30 max-lg:-mx-5 max-lg:border-b max-lg:border-sand max-lg:bg-white/95 max-lg:px-5 max-lg:py-3 max-lg:backdrop-blur md:max-lg:-mx-8 md:max-lg:px-8">
      <MobileFilters
        params={serverParams}
        categories={categories}
        groups={groups}
        priceBounds={priceBounds}
        resultCount={resultCount}
      />

      <div className="flex items-center gap-3 max-lg:ml-auto">
        <label htmlFor={sortId} className="hidden text-[15px] sm:block">
          Sort by
        </label>
        <div className="relative">
          <select
            id={sortId}
            value={params.sort}
            onChange={(e) => update({ sort: e.target.value })}
            className="h-[46px] cursor-pointer appearance-none rounded-full border border-sand bg-white pr-11 pl-5 text-[15px] sm:pr-12 font-semibold focus:border-rust focus:outline-none"
          >
            {sortOptions(params).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={18}
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
          />
        </div>
      </div>
    </div>
  );
}

/** Below the lg breakpoint the sidebar is hidden; the same filters open in a sheet. */
function MobileFilters({
  params,
  categories,
  groups,
  priceBounds,
  resultCount,
}: {
  params: ListingParams;
  categories: CatalogCategory[];
  groups: FacetGroup[];
  priceBounds: PriceBounds | null;
  resultCount: number | null;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activeFilterCount = countActiveFilters(params);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="flex h-[46px] items-center gap-2 rounded-full border border-sand bg-white px-5 text-[15px] font-semibold lg:hidden"
      >
        <SlidersHorizontal size={18} />
        Filters
        {activeFilterCount > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-rust text-xs text-white">
            {activeFilterCount}
            <span className="sr-only"> applied</span>
          </span>
        )}
      </button>

      <dialog
        ref={dialogRef}
        data-filter-sheet
        aria-label="Filters"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 ml-auto h-full max-h-none w-full max-w-sm bg-ivory p-0 backdrop:bg-espresso/40 lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex-1 overflow-y-auto p-4">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                aria-label="Close filters"
                onClick={close}
                className="flex size-10 items-center justify-center rounded-full bg-white"
              >
                <X size={20} />
              </button>
            </div>
            <FilterPanel
              params={params}
              categories={categories}
              groups={groups}
              priceBounds={priceBounds}
            />
          </div>
          <div className="border-t border-sand bg-white p-4">
            <button
              type="button"
              onClick={close}
              className="h-[50px] w-full rounded-full bg-rust text-[15px] font-semibold text-white transition-colors hover:bg-brown"
            >
              {resultCount === null
                ? "Show products"
                : `Show ${formatCount(resultCount)} ${resultCount === 1 ? "product" : "products"}`}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
