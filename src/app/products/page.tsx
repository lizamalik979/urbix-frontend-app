import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductListing, ProductListingSkeleton } from "@/components/catalog/ProductListing";
import { QuickDeliveryAndNewsletter } from "@/components/home/QuickDeliveryAndNewsletter";
import { SpiceBanner } from "@/components/home/SpiceBanner";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { parseListingParams, singleCategory } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "All Products — URBIX",
};

/**
 * The site header with the chosen category highlighted and the search in its box. Reads `searchParams`, so render it
 * inside <Suspense>.
 */
async function ListingHeader({ searchParams }: Pick<PageProps<"/products">, "searchParams">) {
  const params = parseListingParams(await searchParams);
  return <SiteHeader active={singleCategory(params) ?? ""} query={params.q} />;
}

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <>
      <Suspense fallback={<SiteHeader active="" />}>
        <ListingHeader searchParams={searchParams} />
      </Suspense>
      <main className="flex-1">
        <Suspense fallback={<ProductListingSkeleton />}>
          <ProductListing searchParams={searchParams} />
        </Suspense>
        <SpiceBanner />
        <QuickDeliveryAndNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}
