"use client";

import { Award, BadgePercent, Check, ChevronUp, Star } from "lucide-react";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import {
  ANY_DISCOUNT,
  CLEARED_FILTERS,
  activeSubCategories,
  DISCOUNT_CHOICES,
  RATING_CHOICES,
  countActiveFilters,
  discountLabel,
  hasActiveFilters,
  listingHref,
  pricePresets,
  type CatalogCategory,
  type FacetGroup,
  type ListingParams,
  type PriceBounds,
} from "@/lib/catalog";
import { useListingNavigation } from "./useListingNavigation";

type FilterPanelProps = {
  params: ListingParams;
  /** The top-level categories, for the Category section. */
  categories: CatalogCategory[];
  groups: FacetGroup[];
  priceBounds: PriceBounds | null;
};

type Section = FacetGroup | "price" | "rating" | "discount";

export function FilterPanel({ params: serverParams, categories, groups, priceBounds }: FilterPanelProps) {
  const { params, update, isPending } = useListingNavigation(serverParams);
  const headingId = useId();
  const activeCount = countActiveFilters(params);

  // Price sits where the API places its "range" group (first when the API doesn't say); rating and discount follow it.
  const sections: Section[] = groups.map((g) => (g.display === "range" ? "price" : g));
  if (!sections.includes("price")) sections.unshift("price");
  sections.splice(sections.indexOf("price") + 1, 0, "rating", "discount");

  // Sub-categories belong to one category, so they're offered (and kept) only while exactly one is chosen
  const chosenCategory =
    params.categories.length === 1 ? categories.find((c) => c.name === params.categories[0]) : undefined;
  const subCategories = chosenCategory?.subCategories ?? [];
  const selectedSubs = activeSubCategories(params);

  function toggleCategory(name: string) {
    const next = params.categories.includes(name)
      ? params.categories.filter((c) => c !== name)
      : [...params.categories, name];
    update({ categories: next, subCategories: [] });
  }

  function toggleSubCategory(name: string) {
    const next = selectedSubs.includes(name) ? selectedSubs.filter((s) => s !== name) : [...selectedSubs, name];
    update({ subCategories: next });
  }

  function toggle(key: string, value: string) {
    const current = params.facets[key] ?? [];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    update({ facets: { ...params.facets, [key]: next } });
  }

  function renderSection(section: Section) {
    if (section === "price") {
      if (!priceBounds) return null;
      const presets = pricePresets(priceBounds);
      return (
        <FilterGroup key="price" title="Price">
          <div className="flex flex-col gap-5">
            {presets.length > 0 && (
              <div role="group" aria-label="Price ranges" className="grid grid-cols-2 gap-2">
                {presets.map((preset) => {
                  const on = params.minPrice === preset.min && params.maxPrice === preset.max;
                  return (
                    <Chip
                      key={preset.label}
                      on={on}
                      padding="px-2 whitespace-nowrap"
                      onClick={() =>
                        update(on ? { minPrice: null, maxPrice: null } : { minPrice: preset.min, maxPrice: preset.max })
                      }
                    >
                      {preset.label}
                    </Chip>
                  );
                })}
              </div>
            )}
            <PriceRange
              // Remount when the URL's price changes elsewhere (preset, chip removed, Clear all).
              key={`${params.minPrice}-${params.maxPrice}`}
              bounds={priceBounds}
              min={params.minPrice}
              max={params.maxPrice}
              onCommit={(minPrice, maxPrice) => update({ minPrice, maxPrice })}
            />
          </div>
        </FilterGroup>
      );
    }

    if (section === "rating") {
      return (
        <FilterGroup key="rating" title="Customer rating">
          <ChoiceList label="Minimum rating">
            {RATING_CHOICES.map((stars) => (
              <Choice
                key={stars}
                selected={params.minRating === stars}
                onSelect={() => update({ minRating: params.minRating === stars ? null : stars })}
              >
                <span aria-hidden className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      size={17}
                      className={i <= stars ? "fill-amber text-amber" : "fill-sand text-sand"}
                    />
                  ))}
                </span>
                <span>& up</span>
                <span className="sr-only">{stars} stars and up</span>
              </Choice>
            ))}
          </ChoiceList>
        </FilterGroup>
      );
    }

    if (section === "discount") {
      return (
        <FilterGroup key="discount" title="Discount">
          <ChoiceList label="Minimum discount">
            {DISCOUNT_CHOICES.map((percent) => (
              <Choice
                key={percent}
                selected={params.minDiscount === percent}
                onSelect={() => update({ minDiscount: params.minDiscount === percent ? null : percent })}
              >
                {discountLabel(percent)}
              </Choice>
            ))}
          </ChoiceList>
        </FilterGroup>
      );
    }

    const selected = params.facets[section.key] ?? [];
    return (
      <FilterGroup key={section.key} title={section.title}>
        {section.display === "chips" ? (
          <div className="flex flex-wrap gap-2">
            {section.options.map((option) => (
              <Chip
                key={option.value}
                on={selected.includes(option.value)}
                onClick={() => toggle(section.key, option.value)}
              >
                {option.label}
                {option.count !== null && <span className="sr-only"> ({option.count})</span>}
              </Chip>
            ))}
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
  }

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={isPending}
      className="overflow-hidden rounded-[22px] border border-sand bg-white shadow-[0px_12px_32px_0px_rgba(20,10,6,0.06)]"
    >
      <div className="flex items-center justify-between bg-ivory px-[22px] py-5">
        <h2 id={headingId} className="flex items-center gap-2.5 font-display text-[22px] font-semibold">
          Filters
          {activeCount > 0 && (
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-rust px-1.5 font-sans text-[13px] font-bold text-white">
              {activeCount}
              <span className="sr-only"> applied</span>
            </span>
          )}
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

      {categories.length > 0 && (
        <FilterGroup title="Category">
          <ExpandableList
            label="categories"
            items={categories}
            // Keep every ticked category in view
            keepOpen={categories.findIndex((c) => params.categories.includes(c.name)) >= COLLAPSED_COUNT}
            render={(category) => (
              <CheckboxOption
                label={category.name}
                count={category.productCount}
                checked={params.categories.includes(category.name)}
                onChange={() => toggleCategory(category.name)}
              />
            )}
            itemKey={(category) => category.id}
          />
        </FilterGroup>
      )}

      {subCategories.length > 0 && (
        <FilterGroup title="Sub-category">
          <ExpandableList
            label="types"
            items={subCategories}
            keepOpen={subCategories.findIndex((s) => selectedSubs.includes(s.name)) >= COLLAPSED_COUNT}
            render={(sub) => (
              <CheckboxOption
                label={sub.name}
                count={null}
                checked={selectedSubs.includes(sub.name)}
                onChange={() => toggleSubCategory(sub.name)}
              />
            )}
            itemKey={(sub) => sub.slug}
          />
        </FilterGroup>
      )}

      <FilterGroup title="Show only">
        <div className="flex flex-col gap-2.5">
          <SwitchRow
            icon={<Award size={18} />}
            label="Bestsellers"
            checked={params.bestseller}
            onChange={(bestseller) => update({ bestseller })}
          />
          <SwitchRow
            icon={<BadgePercent size={18} />}
            label="On sale"
            checked={params.minDiscount !== null}
            onChange={(on) => update({ minDiscount: on ? ANY_DISCOUNT : null })}
          />
        </div>
      </FilterGroup>

      {sections.map(renderSection)}
    </section>
  );
}

/** How many options a long list shows before "Show all". */
const COLLAPSED_COUNT = 6;

function ExpandableList<T>({
  label,
  items,
  keepOpen,
  render,
  itemKey,
}: {
  label: string;
  items: T[];
  keepOpen: boolean;
  render: (item: T) => ReactNode;
  itemKey: (item: T) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const collapsible = items.length > COLLAPSED_COUNT + 1;
  const open = !collapsible || expanded || keepOpen;

  return (
    <div className="flex flex-col gap-3.5">
      <ul id={listId} className="flex flex-col gap-3.5">
        {(open ? items : items.slice(0, COLLAPSED_COUNT)).map((item) => (
          <li key={itemKey(item)}>{render(item)}</li>
        ))}
      </ul>
      {collapsible && !keepOpen && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((e) => !e)}
          className="self-start text-[15px] font-semibold text-rust hover:underline"
        >
          {expanded ? "Show fewer" : `Show all ${items.length} ${label}`}
        </button>
      )}
    </div>
  );
}

function Chip({
  on,
  onClick,
  padding = "px-[15px]",
  children,
}: {
  on: boolean;
  onClick: () => void;
  padding?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full border ${padding} py-2 text-sm font-semibold transition-colors ${
        on ? "border-rust bg-rust text-white" : "border-sand bg-white hover:border-rust"
      }`}
    >
      {children}
    </button>
  );
}

/** An on/off filter, drawn as a row with a switch. */
function SwitchRow({
  icon,
  label,
  checked,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust ${
        checked ? "border-rust bg-oat" : "border-sand bg-white hover:border-rust"
      }`}
    >
      <span
        aria-hidden
        className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-colors ${
          checked ? "bg-rust text-white" : "bg-oat text-rust"
        }`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-[15px] font-semibold">{label}</span>
      <span
        aria-hidden
        className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${checked ? "bg-rust" : "bg-sand"}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-4" : ""
          }`}
        />
      </span>
    </button>
  );
}

/** Pick at most one: choosing the selected option again clears it. */
function ChoiceList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1">
      {children}
    </div>
  );
}

function Choice({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-1.5 text-left text-base transition-colors hover:bg-ivory focus-visible:outline-2 focus-visible:outline-rust"
    >
      <span
        aria-hidden
        className={`flex size-[22px] shrink-0 items-center justify-center rounded-full border transition-colors ${
          selected ? "border-rust" : "border-brown"
        }`}
      >
        {selected && <span className="size-3 rounded-full bg-rust" />}
      </span>
      <span className={`flex items-center gap-2 ${selected ? "font-semibold" : ""}`}>{children}</span>
    </button>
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
