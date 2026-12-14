"use client";

import { ChevronDown, LayoutGrid, Menu, SlidersHorizontal, X } from "lucide-react";
import { useId, useRef } from "react";
import {
  SORT_OPTIONS,
  type FacetGroup,
  type ListingParams,
  type ListingView,
  type PriceBounds,
} from "@/lib/catalog";
import { FilterPanel } from "./FilterPanel";
import { useListingNavigation } from "./useListingNavigation";

const views: { value: ListingView; label: string; Icon: typeof LayoutGrid }[] = [
  { value: "grid", label: "Grid view", Icon: LayoutGrid },
  { value: "list", label: "List view", Icon: Menu },
];

export function ListingControls({
  params: serverParams,
  groups,
  priceBounds,
  activeFilterCount,
}: {
  params: ListingParams;
  groups: FacetGroup[];
  priceBounds: PriceBounds | null;
  activeFilterCount: number;
}) {
  const { params, update } = useListingNavigation(serverParams);
  const sortId = useId();
  const showFilters = priceBounds !== null || groups.length > 0;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {showFilters && (
        <MobileFilters
          params={serverParams}
          groups={groups}
          priceBounds={priceBounds}
          activeFilterCount={activeFilterCount}
        />
      )}

      <label htmlFor={sortId} className="hidden text-[15px] sm:block">
        Sort by
      </label>
      <div className="relative">
        <select
          id={sortId}
          value={params.sort}
          onChange={(e) => update({ sort: e.target.value })}
          className="h-[46px] cursor-pointer appearance-none rounded-full border border-sand bg-white pr-12 pl-5 text-[15px] font-semibold focus:border-rust focus:outline-none"
        >
          {SORT_OPTIONS.map((o) => (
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

      <div role="group" aria-label="Layout" className="hidden gap-0.5 sm:flex rounded-full border border-sand bg-white p-1">
        {views.map(({ value, label, Icon }) => {
          const active = params.view === value;
          return (
            <button
              key={value}
              type="button"
              aria-label={label}
              aria-pressed={active}
              onClick={() => update({ view: value, page: params.page })}
              className={`flex size-[38px] items-center justify-center rounded-full transition-colors ${
                active ? "bg-rust text-white" : "hover:bg-ivory"
              }`}
            >
              <Icon size={18} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Below the lg breakpoint the sidebar is hidden; the same filters open in a sheet. */
function MobileFilters({
  params,
  groups,
  priceBounds,
  activeFilterCount,
}: {
  params: ListingParams;
  groups: FacetGroup[];
  priceBounds: PriceBounds | null;
  activeFilterCount: number;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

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
          </span>
        )}
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Filters"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-0 ml-auto h-full max-h-none w-full max-w-sm overflow-y-auto bg-ivory p-4 backdrop:bg-espresso/40 lg:hidden"
      >
        <div className="mb-3 flex justify-end">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => dialogRef.current?.close()}
            className="flex size-10 items-center justify-center rounded-full bg-white"
          >
            <X size={20} />
          </button>
        </div>
        <FilterPanel params={params} groups={groups} priceBounds={priceBounds} />
      </dialog>
    </>
  );
}
