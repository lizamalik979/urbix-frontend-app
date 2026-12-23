import { ChevronRight, LayoutGrid, Package } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import {
  LISTING_PATH,
  listingHref,
  parseListingParams,
  type CatalogCategory,
  type ListingBanner,
  type ListingParams,
} from "@/lib/catalog";

/** Home › All Products › category › search, each step but the last a link. */
export function Breadcrumb({ category, search = "" }: { category: string | null; search?: string }) {
  const steps: { label: string; href: string }[] = [{ label: "All Products", href: LISTING_PATH }];
  if (category) steps.push({ label: category, href: listingHref(parseListingParams({}), { categories: [category] }) });
  if (search) steps.push({ label: `Search: “${search}”`, href: "" });

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-[15px]">
        <li>
          <Link href="/" className="hover:text-rust">
            Home
          </Link>
        </li>
        {steps.map((step, i) => (
          <Fragment key={step.label}>
            <li aria-hidden>
              <ChevronRight size={14} />
            </li>
            {i === steps.length - 1 ? (
              <li aria-current="page" className="font-semibold">
                {step.label}
              </li>
            ) : (
              <li>
                <Link href={step.href} className="hover:text-rust">
                  {step.label}
                </Link>
              </li>
            )}
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

export function CategoryBanner({ banner }: { banner: ListingBanner }) {
  return (
    <section
      aria-labelledby="listing-title"
      className="relative isolate overflow-hidden rounded-[28px] bg-sand shadow-[0px_18px_40px_0px_rgba(20,10,6,0.1)]"
    >
      {banner.image && (
        // Phones and tablets: a full-bleed background under a sand wash, since the copy
        // spans the width. From lg: the right 55% of the banner, fading into the sand on
        // its left edge, with the copy on solid sand. It stretches to the banner's height,
        // which grows with the copy, so nothing is clipped.
        <div aria-hidden className="absolute inset-0 -z-10 lg:left-auto lg:w-[55%]">
          <Image
            src={banner.image}
            alt=""
            fill
            preload
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="object-cover object-[50%_20%]"
          />
          <div className="absolute inset-0 bg-linear-to-r from-sand/90 via-sand/75 to-sand/35 lg:hidden" />
          <div className="absolute inset-y-0 left-0 hidden w-2/5 bg-linear-to-r from-sand to-sand/0 lg:block" />
        </div>
      )}
      <div className="flex min-h-[220px] flex-col items-start justify-center gap-3 px-6 py-8 md:min-h-[260px] md:px-10 md:py-10 lg:w-[46%] lg:py-12 lg:pr-0 lg:pl-14">
        {banner.eyebrow && (
          <p className="text-sm font-bold tracking-[2.24px] text-rust uppercase">{banner.eyebrow}</p>
        )}
        <h1
          id="listing-title"
          className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.8px] text-balance md:text-[60px] md:leading-[66px] md:tracking-[-1.2px]"
        >
          {banner.title}
        </h1>
        <BannerDescription text={banner.description} />
      </div>
    </section>
  );
}

/**
 * The shop or category description. Admins write it as plain text; a blank line starts a new
 * paragraph and a single line break is kept. The first paragraph is set darker as the lead.
 */
function BannerDescription({ text }: { text: string | null }) {
  const paragraphs = (text ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (paragraphs.length === 0) return null;

  return (
    <div className="flex max-w-[460px] flex-col gap-3 text-base leading-[1.6] whitespace-pre-line text-espresso/85 md:text-[17px]">
      {paragraphs.map((paragraph, i) => (
        <p key={i} className={i === 0 ? "text-espresso" : undefined}>
          {paragraph}
        </p>
      ))}
    </div>
  );
}

export function CategoryPills({
  params,
  categories,
  allCount,
  allImage,
}: {
  params: ListingParams;
  categories: CatalogCategory[];
  allCount: number | null;
  allImage: string | null;
}) {
  return (
    <nav aria-label="Categories" className="relative overflow-x-auto [scrollbar-width:none]">
      <ul className="flex w-max gap-3 p-px">
        <li>
          <CategoryPill
            href={listingHref(params, { categories: [], subCategories: [] })}
            active={params.categories.length === 0}
            label="All Products"
            count={allCount}
            image={allImage}
            fallback={<LayoutGrid size={20} />}
          />
        </li>
        {categories.map((category) => (
          <li key={category.id}>
            <CategoryPill
              href={listingHref(params, { categories: [category.name], subCategories: [] })}
              active={params.categories.includes(category.name)}
              label={category.name}
              count={category.productCount}
              image={category.image}
              fallback={<Package size={20} />}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}

function CategoryPill({
  href,
  active,
  label,
  count,
  image,
  fallback,
}: {
  href: string;
  active: boolean;
  label: string;
  count: number | null;
  image: string | null;
  fallback: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-full border py-1.5 pr-[22px] pl-1.5 whitespace-nowrap transition-colors ${
        active ? "border-rust bg-rust text-white" : "border-sand bg-white hover:border-rust"
      }`}
    >
      <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-oat text-rust">
        {image ? <Image src={image} alt="" fill sizes="48px" className="object-cover" /> : fallback}
      </span>
      <span className="text-base font-semibold">{label}</span>
      {count !== null && (
        <span className={`text-[15px] ${active ? "text-white/80" : ""}`}>
          {count}
          <span className="sr-only"> products</span>
        </span>
      )}
    </Link>
  );
}
