import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductListing, ProductListingSkeleton } from "@/components/catalog/ProductListing";
import { QuickDeliveryAndNewsletter } from "@/components/home/QuickDeliveryAndNewsletter";
import { SpiceBanner } from "@/components/home/SpiceBanner";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { parseListingParams } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "All Products — URBIX",
};

/** The site header with the chosen category highlighted. Reads `searchParams`, so render it inside <Suspense>. */
async function ListingHeader({ searchParams }: Pick<PageProps<"/products">, "searchParams">) {
  const { category } = parseListingParams(await searchParams);
  return <SiteHeader active={category ?? ""} />;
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
