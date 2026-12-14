"use client";

import { Check, ChevronUp } from "lucide-react";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import {
  CLEARED_FILTERS,
  hasActiveFilters,
  listingHref,
  type FacetGroup,
  type ListingParams,
  type PriceBounds,
} from "@/lib/catalog";
import { useListingNavigation } from "./useListingNavigation";

type FilterPanelProps = {
  params: ListingParams;
  groups: FacetGroup[];
  priceBounds: PriceBounds | null;
};

export function FilterPanel({ params: serverParams, groups, priceBounds }: FilterPanelProps) {
  const { params, update, isPending } = useListingNavigation(serverParams);
  const headingId = useId();

  // Price sits where the API places its "range" group; first when the API doesn't say.
  const sections: (FacetGroup | "price")[] = groups.map((g) => (g.display === "range" ? "price" : g));
  if (!sections.includes("price")) sections.unshift("price");

  function toggle(key: string, value: string) {
    const current = params.facets[key] ?? [];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    update({ facets: { ...params.facets, [key]: next } });
  }

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={isPending}
      className="overflow-hidden rounded-[22px] border border-sand bg-white shadow-[0px_12px_32px_0px_rgba(20,10,6,0.06)]"
    >
      <div className="flex items-center justify-between bg-ivory px-[22px] py-5">
        <h2 id={headingId} className="font-display text-[22px] font-semibold">
          Filters
        </h2>
        {hasActiveFilters(params) && (
          <Link
            href={listingHref(serverParams, CLEARED_FILTERS)}
            scroll={false}
            className="text-[15px] font-semibold text-rust hover:underline"
          >
            Clear all
          </Link>
        )}
      </div>

      {sections.map((section) => {
        if (section === "price") {
          return priceBounds ? (
            <FilterGroup key="price" title="Price">
              <PriceRange
                // Remount when the URL's price changes elsewhere (chip removed, Clear all).
                key={`${params.minPrice}-${params.maxPrice}`}
                bounds={priceBounds}
                min={params.minPrice}
                max={params.maxPrice}
                onCommit={(minPrice, maxPrice) => update({ minPrice, maxPrice })}
              />
            </FilterGroup>
          ) : null;
        }

        const selected = params.facets[section.key] ?? [];
        return (
          <FilterGroup key={section.key} title={section.title}>
            {section.display === "chips" ? (
              <div className="flex flex-wrap gap-2">
                {section.options.map((option) => {
                  const on = selected.includes(option.value);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(section.key, option.value)}
                      className={`rounded-full border px-[15px] py-2 text-sm font-semibold transition-colors ${
                        on ? "border-rust bg-rust text-white" : "border-sand bg-white hover:border-rust"
                      }`}
                    >
                      {option.label}
                      {option.count !== null && <span className="sr-only"> ({option.count})</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <ul className="flex flex-col gap-3.5">
                {section.options.map((option) => (
                  <li key={option.value}>
                    <CheckboxOption
                      label={option.label}
                      count={option.count}
                      checked={selected.includes(option.value)}
                      onChange={() => toggle(section.key, option.value)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </FilterGroup>
        );
      })}
    </section>
  );
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const contentId = useId();

  return (
    <div className="flex flex-col gap-3.5 border-t border-sand px-[22px] pt-5 pb-[22px]">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between font-display text-[17px] font-semibold"
        >
          {title}
          <ChevronUp
            size={18}
            className={`shrink-0 transition-transform ${open ? "" : "rotate-180"}`}
          />
        </button>
      </h3>
      <div id={contentId} hidden={!open}>
        {children}
      </div>
    </div>
  );
}

function CheckboxOption({
  label,
  count,
  checked,
  onChange,
}: {
  label: string;
  count: number | null;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-3">
        <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
        <span
          aria-hidden
          className="flex size-[22px] shrink-0 items-center justify-center rounded-[7px] border border-brown bg-white text-white transition-colors peer-checked:border-rust peer-checked:bg-rust peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rust"
        >
          <Check size={14} strokeWidth={3} />
        </span>
        <span className={`text-base ${checked ? "font-semibold" : ""}`}>{label}</span>
      </span>
      {count !== null && <span className="text-sm">{count}</span>}
    </label>
  );
}

const thumbClasses =
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[2.5px] [&::-webkit-slider-thumb]:border-rust [&::-webkit-slider-thumb]:bg-white [&:focus-visible::-webkit-slider-thumb]:shadow-[0_0_0_4px_rgba(158,55,1,0.25)] " +
  "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[2.5px] [&::-moz-range-thumb]:border-rust [&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:bg-white [&:focus-visible::-moz-range-thumb]:shadow-[0_0_0_4px_rgba(158,55,1,0.25)]";

function PriceRange({
  bounds,
  min,
  max,
  onCommit,
}: {
  bounds: PriceBounds;
  min: number | null;
  max: number | null;
  onCommit: (min: number | null, max: number | null) => void;
}) {
  const clamp = (n: number) => Math.min(bounds.max, Math.max(bounds.min, n));
  const [low, setLow] = useState(() => clamp(min ?? bounds.min));
  const [high, setHigh] = useState(() => clamp(max ?? bounds.max));
  const [lowText, setLowText] = useState(String(low));
  const [highText, setHighText] = useState(String(high));

  const span = bounds.max - bounds.min;
  const lowPct = (low - bounds.min) / span;
  const highPct = (high - bounds.min) / span;

  function commit(nextLow = low, nextHigh = high) {
    const lo = Math.min(nextLow, nextHigh);
    const hi = Math.max(nextLow, nextHigh);
    const newMin = lo <= bounds.min ? null : lo;
    const newMax = hi >= bounds.max ? null : hi;
    if (newMin !== min || newMax !== max) onCommit(newMin, newMax);
  }

  function setLowValue(n: number) {
    const v = Math.min(clamp(n), high);
    setLow(v);
    setLowText(String(v));
    return v;
  }

  function setHighValue(n: number) {
    const v = Math.max(clamp(n), low);
    setHigh(v);
    setHighText(String(v));
    return v;
  }

  function commitText(which: "low" | "high") {
    const parsed = Number((which === "low" ? lowText : highText).replace(/[^\d.]/g, ""));
    if (!Number.isFinite(parsed) || (which === "low" ? lowText : highText).trim() === "") {
      setLowText(String(low));
      setHighText(String(high));
      return;
    }
    if (which === "low") commit(setLowValue(Math.round(parsed)), high);
    else commit(low, setHighValue(Math.round(parsed)));
  }

  const rangeClasses = `pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent focus-visible:outline-none ${thumbClasses}`;
  const commitOnRelease = {
    onPointerUp: () => commit(),
    onKeyUp: () => commit(),
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="relative h-6">
        <div className="absolute inset-x-3 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-sand" />
        <div
          className="absolute top-1/2 h-[3px] -translate-y-1/2 bg-rust"
          style={{
            left: `calc(12px + (100% - 24px) * ${lowPct})`,
            right: `calc(12px + (100% - 24px) * ${1 - highPct})`,
          }}
        />
        <input
          type="range"
          aria-label="Minimum price"
          min={bounds.min}
          max={bounds.max}
          value={low}
          onChange={(e) => setLowValue(Number(e.target.value))}
          {...commitOnRelease}
          className={rangeClasses}
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={bounds.min}
          max={bounds.max}
          value={high}
          onChange={(e) => setHighValue(Number(e.target.value))}
          {...commitOnRelease}
          className={rangeClasses}
        />
      </div>

      <div className="flex items-center gap-2.5">
        <PriceInput
          label="Minimum price"
          value={lowText}
          onChange={setLowText}
          onCommit={() => commitText("low")}
        />
        <span className="text-[15px]">to</span>
        <PriceInput
          label="Maximum price"
          value={highText}
          onChange={setHighText}
          onCommit={() => commitText("high")}
        />
      </div>
    </div>
  );
}

function PriceInput({
  label,
  value,
  onChange,
  onCommit,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onCommit: () => void;
}) {
  return (
    <label className="flex min-w-0 flex-1 items-center rounded-full border border-sand bg-white px-[18px] py-2.5 text-[15px] font-semibold focus-within:border-rust">
      <span className="sr-only">{label}</span>
      <span aria-hidden>₹</span>
      <input
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => {
          if (e.key === "Enter") onCommit();
        }}
        className="w-full min-w-0 bg-transparent focus:outline-none"
      />
    </label>
  );
}
