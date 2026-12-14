import type { Metadata } from "next";
import { Suspense } from "react";
import { QuickDeliveryAndNewsletter } from "@/components/home/QuickDeliveryAndNewsletter";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ProductDetails, ProductDetailsSkeleton, ProductHeader } from "@/components/product/ProductDetails";
import { getProductDetail, getProductIds } from "@/lib/product-api";

/** The newest products are prerendered; any other product renders on its first visit and is then cached. */
export async function generateStaticParams() {
  const ids = await getProductIds();
  return ids.map((id) => ({ id }));
}

export async function generateMetadata(props: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const product = await getProductDetail(id);
  if (!product) return {};
  return {
    title: `${product.name} — URBIX`,
    description: product.description.slice(0, 160) || undefined,
    openGraph: product.images[0] ? { images: [product.images[0].src] } : undefined,
  };
}

/**
 * `params` is only read inside <Suspense>, so the header, footer and newsletter form one App Shell that every
 * product link shares (instant navigation); the product itself streams in.
 */
export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <>
      <Suspense fallback={<SiteHeader active="" />}>
        <ProductHeader params={params} />
      </Suspense>
      <main className="flex-1">
        <Suspense fallback={<ProductDetailsSkeleton />}>
          <ProductDetails params={params} />
        </Suspense>
        <QuickDeliveryAndNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}
