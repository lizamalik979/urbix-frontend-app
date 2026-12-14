import { ArrowRight, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BrandStories } from "@/components/brands/BrandStories";
import { BrandsHero } from "@/components/brands/BrandsHero";
import { CategoryChapter } from "@/components/brands/CategoryChapter";
import { QuickDeliveryAndNewsletter } from "@/components/home/QuickDeliveryAndNewsletter";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { categoryHighlights } from "@/lib/brands";
import { LISTING_PATH, formatCount } from "@/lib/catalog";
import { getBrandsContent, getCategoryShowcases } from "@/lib/catalog-api";

export const metadata: Metadata = {
  title: "Our Brands — URBIX",
};

/** Products loaded per category: enough for the cards and, in small categories, the "From ₹…" price. */
const PRODUCTS_PER_CATEGORY = 24;

export default async function BrandsPage() {
  const [showcases, content] = await Promise.all([
    getCategoryShowcases(PRODUCTS_PER_CATEGORY).catch((error: unknown) => {
      console.error("[brands] categories failed to load:", error);
      return [];
    }),
    getBrandsContent().catch((error: unknown) => {
      console.error("[brands] brand content failed to load:", error);
      return null;
    }),
  ]);

  const totalProducts = showcases.reduce((sum, s) => sum + s.total, 0);
  const bestsellerCounts = showcases.map((s) => categoryHighlights(s).bestsellers);
  const totalBestsellers = bestsellerCounts.every((n) => n !== null)
    ? bestsellerCounts.reduce<number>((sum, n) => sum + (n ?? 0), 0)
    : null;

  return (
    <>
      <SiteHeader active="brands" />
      <main className="flex-1">
        <BrandsHero
          hero={content?.hero ?? null}
          showcases={showcases}
          totalProducts={totalProducts}
          totalBestsellers={totalBestsellers}
        />

        <BrandStories content={content} showcases={showcases} />

        <section id="range" aria-labelledby="range-title" className="page-container scroll-mt-[200px] pt-20">
          <div className="flex items-center gap-6">
            <p className="text-[13px] font-bold tracking-[3.6px] md:text-[15px] md:tracking-[4.5px]">
              WHAT WE SELL
            </p>
            <span aria-hidden className="h-[1.5px] w-24 bg-espresso opacity-60" />
          </div>
          <h2
            id="range-title"
            className="pt-4 font-display text-[36px] leading-[1.05] font-semibold tracking-[-0.8px] md:text-[56px] md:leading-[58.8px] md:tracking-[-1.12px]"
          >
            Shop by category
          </h2>

          {showcases.length > 0 ? (
            <div className="flex flex-col gap-10 pt-10">
              {showcases.map((showcase, i) => (
                <CategoryChapter key={showcase.category.id} showcase={showcase} index={i} count={showcases.length} />
              ))}
            </div>
          ) : (
            <div className="mt-10 flex flex-col items-center rounded-[28px] border border-sand bg-ivory px-6 py-16 text-center">
              <Store size={40} strokeWidth={1.6} className="text-rust" />
              <p className="pt-4 font-display text-2xl font-semibold">We couldn&apos;t load our categories right now.</p>
              <p className="pt-2 text-espresso/70">Please try again in a moment, or browse every product instead.</p>
              <Link
                href={LISTING_PATH}
                className="mt-6 flex h-12 items-center gap-2 rounded-full bg-rust px-6 font-semibold text-white hover:bg-brown"
              >
                Browse products
                <ArrowRight size={17} strokeWidth={2.2} className="shrink-0" />
              </Link>
            </div>
          )}
        </section>

        {totalProducts > 0 && (
          <section aria-labelledby="brands-cta-title" className="page-container pt-20">
            <div className="relative isolate overflow-hidden rounded-[32px] bg-gradient-to-br from-rust via-brown to-espresso px-7 py-14 text-white md:px-16 md:py-16">
              <div
                aria-hidden
                className="absolute -top-24 -right-16 -z-10 size-[380px] rounded-full bg-amber/40 blur-3xl"
              />
              <div className="flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2
                    id="brands-cta-title"
                    className="font-display text-[34px] leading-[1.08] font-bold tracking-[-0.8px] md:text-[48px]"
                  >
                    Browse all {formatCount(totalProducts)} products
                  </h2>
                  <p className="pt-3 text-lg text-white/80">Filter by price and sort to find exactly what you need.</p>
                </div>
                <Link
                  href={LISTING_PATH}
                  className="flex h-14 shrink-0 items-center gap-2.5 rounded-full bg-white px-8 text-[17px] font-semibold text-rust shadow-[0px_10px_24px_0px_rgba(0,0,0,0.2)] transition-transform hover:-translate-y-0.5"
                >
                  Shop all products
                  <ArrowRight size={18} strokeWidth={2.2} className="shrink-0" />
                </Link>
              </div>
            </div>
          </section>
        )}

        <QuickDeliveryAndNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}
