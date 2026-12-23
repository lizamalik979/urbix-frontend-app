import { ArrowRight, Award, IndianRupee, Package, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CatalogProductCard } from "@/components/catalog/CatalogProductCard";
import {
  categoryAnchor,
  categoryHighlights,
  chapterNumber,
  featuredProducts,
  type CategoryShowcase,
} from "@/lib/brands";
import { formatCount, formatRupees, listingHref, parseListingParams } from "@/lib/catalog";

/** Product cards per category; the "View all" link covers the rest. */
const CARDS_PER_CATEGORY = 4;

const shopHref = (name: string) => listingHref(parseListingParams({}), { categories: [name] });

/**
 * One category on the brands page: a large photo panel and its story side by side (alternating sides),
 * then a row of its products.
 */
export function CategoryChapter({
  showcase,
  index,
  count,
}: {
  showcase: CategoryShowcase;
  index: number;
  count: number;
}) {
  const { category, total } = showcase;
  const reversed = index % 2 === 1;
  const products = featuredProducts(showcase.products, CARDS_PER_CATEGORY);
  const { fromPrice, bestsellers } = categoryHighlights(showcase);
  const highlights = [
    { Icon: ShoppingBag, label: `${formatCount(total)} ${total === 1 ? "product" : "products"}` },
    ...(fromPrice !== null ? [{ Icon: IndianRupee, label: `From ${formatRupees(fromPrice)}` }] : []),
    ...(bestsellers ? [{ Icon: Award, label: `${bestsellers} ${bestsellers === 1 ? "bestseller" : "bestsellers"}` }] : []),
  ];
  const titleId = `${categoryAnchor(category)}-title`;

  return (
    <article
      id={categoryAnchor(category)}
      aria-labelledby={titleId}
      className={`scroll-mt-[200px] overflow-hidden rounded-[32px] border border-sand shadow-[0px_18px_40px_0px_rgba(20,10,6,0.07)] ${
        reversed ? "bg-[#fbf4ec]" : "bg-ivory"
      }`}
    >
      <div className="grid lg:grid-cols-2">
        {/* Photo panel */}
        <Link
          href={shopHref(category.name)}
          tabIndex={-1}
          aria-hidden
          className={`group relative block min-h-[300px] overflow-hidden bg-oat md:min-h-[380px] lg:min-h-[460px] ${
            reversed ? "lg:order-2" : ""
          }`}
        >
          {category.image ? (
            <Image
              src={category.image}
              alt=""
              fill
              sizes="(min-width: 1440px) 672px, (min-width: 1024px) 50vw, 100vw"
              className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
            />
          ) : (
            <Package size={96} strokeWidth={1.2} className="absolute inset-0 m-auto text-brown/30" />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-espresso/75 via-espresso/5 to-transparent" />
          <span className="absolute bottom-4 left-6 font-display text-[110px] leading-none font-bold tracking-[-4px] text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.75)] md:text-[150px]">
            {chapterNumber(index)}
          </span>
          <span className="absolute top-5 left-5 flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-rust shadow-[0px_4px_14px_0px_rgba(20,10,6,0.12)] backdrop-blur">
            <ShoppingBag size={15} className="shrink-0" />
            {formatCount(total)} {total === 1 ? "product" : "products"}
          </span>
        </Link>

        {/* Story */}
        <div className="flex flex-col justify-center px-6 py-10 md:px-12 lg:px-14 lg:py-14">
          <p className="flex items-center gap-4 text-[13px] font-bold tracking-[3.2px] text-rust">
            {chapterNumber(index)} / {chapterNumber(count - 1)}
            <span aria-hidden className="h-[1.5px] w-14 bg-rust/50" />
          </p>
          <h3
            id={titleId}
            className="pt-4 font-display text-[38px] leading-[1.05] font-bold tracking-[-1px] md:text-[52px] md:tracking-[-1.4px]"
          >
            {category.name}
          </h3>
          {category.description && (
            <p className="max-w-[540px] pt-5 text-base leading-[1.65] text-espresso/75 md:text-[17px]">
              {category.description}
            </p>
          )}

          <ul className="flex flex-wrap gap-2.5 pt-7">
            {highlights.map(({ Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2 rounded-full border border-sand bg-white px-4 py-2 text-sm font-semibold"
              >
                <Icon size={15} className="shrink-0 text-amber" />
                {label}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-5 pt-9">
            <Link
              href={shopHref(category.name)}
              className="group/cta flex h-14 items-center gap-3 rounded-full bg-rust px-7 text-[17px] font-semibold text-white shadow-[0px_10px_22px_0px_rgba(158,55,1,0.28)] transition-colors hover:bg-brown"
            >
              Shop {category.name}
              <ArrowRight
                size={18}
                strokeWidth={2.2}
                className="shrink-0 transition-transform group-hover/cta:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </div>

      {products.length > 0 && (
        <div className="border-t border-sand bg-white/70 px-5 py-7 md:px-8 md:py-8">
          <div className="flex items-center justify-between gap-4 pb-5">
            <h4 className="text-[13px] font-bold tracking-[2.6px] text-espresso/70 uppercase">
              {bestsellers ? "Popular picks" : "In this category"}
            </h4>
            {total > products.length && (
              <Link
                href={shopHref(category.name)}
                className="flex items-center gap-1.5 text-[15px] font-semibold text-rust hover:text-brown"
              >
                View all {formatCount(total)}
                <ArrowRight size={16} strokeWidth={2.2} className="shrink-0" />
              </Link>
            )}
          </div>
          {products.length <= 2 ? (
            // One or two products: wide list cards, so a small category doesn't leave an empty row
            <div className={`grid gap-5 ${products.length === 2 ? "lg:grid-cols-2" : "lg:max-w-[860px]"}`}>
              {products.map((product) => (
                <CatalogProductCard key={product.id} product={product} size="compact" view="list" />
              ))}
            </div>
          ) : (
            <div className="relative -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-4">
              {products.map((product) => (
                <div key={product.id} className="w-[78%] shrink-0 snap-start sm:w-[46%] md:w-auto">
                  <CatalogProductCard product={product} size="compact" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
