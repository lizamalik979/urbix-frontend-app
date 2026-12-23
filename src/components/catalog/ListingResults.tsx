import { ArrowRight, ChevronLeft, ChevronRight, PackageSearch, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  CLEARED_FILTERS,
  activeSubCategories,
  discountLabel,
  formatRupees,
  listingHref,
  ratingLabel,
  type FacetGroup,
  type ListingParams,
  type ListingPromo,
  type PriceBounds,
} from "@/lib/catalog";

export function PromoCard({ promo, tall }: { promo: ListingPromo; tall: boolean }) {
  return (
    <Link
      href={promo.href}
      className={`group relative block overflow-hidden rounded-[22px] bg-oat ${tall ? "h-[460px]" : "h-[324px]"}`}
    >
      <Image
        src={promo.image}
        alt=""
        fill
        sizes="288px"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[230px] bg-linear-to-b from-[rgba(20,10,5,0)] to-[rgba(20,10,5,0.75)]"
      />
      <div className="absolute inset-x-[22px] bottom-6 flex flex-col items-start gap-3.5">
        <p className="font-display text-[26px] leading-[1.26] font-semibold whitespace-pre-line text-white">
          {promo.title}
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-[22px] py-3 text-[15px] font-semibold text-rust">
          {promo.ctaLabel}
          <ArrowRight size={16} strokeWidth={2.2} className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

export function AppliedFilters({
  params,
  groups,
  bounds,
}: {
  params: ListingParams;
  groups: FacetGroup[];
  bounds: PriceBounds | null;
}) {
  const chips: { key: string; label: string; href: string; removeLabel?: string }[] = [];

  if (params.q) {
    chips.push({
      key: "search",
      label: `“${params.q}”`,
      href: listingHref(params, { q: "" }),
      removeLabel: `Remove search: ${params.q}`,
    });
  }

  for (const category of params.categories) {
    chips.push({
      key: `category:${category}`,
      label: category,
      href: listingHref(params, { categories: params.categories.filter((c) => c !== category), subCategories: [] }),
    });
  }
  const subs = activeSubCategories(params);
  for (const sub of subs) {
    chips.push({
      key: `sub:${sub}`,
      label: sub,
      href: listingHref(params, { subCategories: subs.filter((s) => s !== sub) }),
    });
  }

  if (params.bestseller) {
    chips.push({ key: "bestseller", label: "Bestsellers", href: listingHref(params, { bestseller: false }) });
  }
  if (params.minDiscount !== null) {
    chips.push({
      key: "discount",
      label: discountLabel(params.minDiscount),
      href: listingHref(params, { minDiscount: null }),
    });
  }
  if (params.minRating !== null) {
    chips.push({ key: "rating", label: ratingLabel(params.minRating), href: listingHref(params, { minRating: null }) });
  }

  for (const [key, values] of Object.entries(params.facets)) {
    const group = groups.find((g) => g.key === key);
    for (const value of values) {
      chips.push({
        key: `${key}:${value}`,
        label: group?.options.find((o) => o.value === value)?.label ?? value,
        href: listingHref(params, { facets: { ...params.facets, [key]: values.filter((v) => v !== value) } }),
      });
    }
  }

  if (params.minPrice !== null || params.maxPrice !== null) {
    const low = params.minPrice ?? bounds?.min ?? 0;
    const high = params.maxPrice ?? bounds?.max;
    chips.push({
      key: "price",
      label: high !== undefined ? `${formatRupees(low)} – ${formatRupees(high)}` : `From ${formatRupees(low)}`,
      href: listingHref(params, { minPrice: null, maxPrice: null }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <p className="sr-only">Applied filters</p>
      {chips.map((chip) => (
        <Link
          key={chip.key}
          href={chip.href}
          scroll={false}
          aria-label={chip.removeLabel ?? `Remove filter: ${chip.label}`}
          className="flex items-center gap-2 rounded-full bg-sand py-2 pr-3 pl-4 text-sm font-semibold transition-colors hover:bg-[#ead0bb]"
        >
          {chip.label}
          <X size={14} strokeWidth={2.4} aria-hidden />
        </Link>
      ))}
      <Link
        href={listingHref(params, { ...CLEARED_FILTERS, q: "" })}
        scroll={false}
        className="text-sm font-semibold text-rust hover:underline"
      >
        Clear all
      </Link>
    </div>
  );
}

/** Page numbers to show: first, last, and the current page's neighbours, with gaps as null. */
function pageItems(current: number, total: number): (number | null)[] {
  const pages = new Set([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? [null, p] : [p]));
}

const pageButton =
  "flex h-[46px] items-center justify-center gap-2 rounded-full border text-[15px] font-semibold transition-colors";

export function Pagination({ params, totalPages }: { params: ListingParams; totalPages: number }) {
  if (totalPages <= 1) return null;
  const { page } = params;

  const step = (target: number, label: string, icon: "prev" | "next") => {
    const content = (
      <>
        {icon === "prev" && <ChevronLeft size={16} aria-hidden />}
        {label}
        {icon === "next" && <ChevronRight size={16} aria-hidden />}
      </>
    );
    const disabled = target < 1 || target > totalPages;
    return disabled ? (
      <span aria-disabled className={`${pageButton} border-sand bg-white px-5 opacity-45`}>
        {content}
      </span>
    ) : (
      <Link
        href={listingHref(params, { page: target })}
        rel={icon}
        className={`${pageButton} border-sand bg-white px-5 hover:border-rust`}
      >
        {content}
      </Link>
    );
  };

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2 pt-5">
      {step(page - 1, "Prev", "prev")}
      {pageItems(page, totalPages).map((p, i) =>
        p === null ? (
          <span key={`gap-${i}`} aria-hidden className="px-1 text-[15px]">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={listingHref(params, { page: p })}
            aria-label={`Page ${p}`}
            aria-current={p === page ? "page" : undefined}
            className={`${pageButton} min-w-[42px] px-[17px] ${
              p === page ? "border-rust bg-rust text-white" : "border-sand bg-white hover:border-rust"
            }`}
          >
            {p}
          </Link>
        ),
      )}
      {step(page + 1, "Next", "next")}
    </nav>
  );
}

export function ListingMessage({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[22px] border border-dashed border-sand bg-ivory px-6 py-16 text-center">
      <PackageSearch size={40} strokeWidth={1.5} className="text-rust" aria-hidden />
      <h3 className="font-display text-2xl font-semibold">{title}</h3>
      <p className="max-w-md text-[15px]">{body}</p>
      {action && (
        <Link
          href={action.href}
          scroll={false}
          className="mt-2 rounded-full bg-rust px-6 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-brown"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
