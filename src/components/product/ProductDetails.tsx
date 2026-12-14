import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogProductCard } from "@/components/catalog/CatalogProductCard";
import { ProductSection } from "@/components/home/ProductSection";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { BuyPanel } from "@/components/product/BuyPanel";
import { DeliveryCard } from "@/components/product/DeliveryCard";
import { FrequentlyBoughtTogether } from "@/components/product/FrequentlyBoughtTogether";
import { OffersCard } from "@/components/product/OffersCard";
import { ProductGallery } from "@/components/product/ProductGallery";
import { TrustRow } from "@/components/product/ProductFacts";
import { QuestionsAndAnswers } from "@/components/product/QuestionsAndAnswers";
import { RatingsAndReviews } from "@/components/product/RatingsAndReviews";
import { SelectedVariantInfo, VariantSelectionProvider } from "@/components/product/VariantSelection";
import { LISTING_PATH } from "@/lib/catalog";
import { getProductDetail, getRelatedProducts } from "@/lib/product-api";
import { getMyReview } from "@/lib/review-api";

type ProductParams = Promise<{ id: string }>;

/**
 * The site header with the product's category highlighted. Rendered inside <Suspense> with a plain
 * <SiteHeader active="" /> as the fallback, so the header stays in the shared App Shell.
 */
export async function ProductHeader({ params }: { params: ProductParams }) {
  const { id } = await params;
  const product = await getProductDetail(id);
  return <SiteHeader active={product?.category?.label ?? ""} />;
}

/** Everything on /products/[id] that depends on the product. Reads `params` itself, so render it inside <Suspense>. */
export async function ProductDetails({ params }: { params: ProductParams }) {
  const { id } = await params;
  const product = await getProductDetail(id);
  if (!product) notFound();

  const related = product.category ? await getRelatedProducts(product.category.label, product.id) : [];

  return (
    <>
      <div className="page-container pt-6 pb-20 leading-[1.3]">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-[15px]">
            <li>
              <Link href="/" className="hover:text-rust">
                Home
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight size={14} strokeWidth={1.5} />
            </li>
            <li>
              <Link href={product.category?.href ?? LISTING_PATH} className="hover:text-rust">
                {product.category?.label ?? "All Products"}
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight size={14} strokeWidth={1.5} />
            </li>
            <li aria-current="page" className="font-semibold">
              {product.name}
            </li>
          </ol>
        </nav>

        {/* Gallery, buy box and details all follow the variant the shopper picks. */}
        <VariantSelectionProvider product={product}>
          <div className="grid gap-10 pt-6 lg:grid-cols-2 lg:gap-12">
            {/* Stays in view while the buy box scrolls (offset = sticky header + 20px). */}
            <div className="lg:sticky lg:top-[197px] lg:self-start">
              <ProductGallery />
            </div>

            <div className="flex min-w-0 flex-col gap-[22px]">
              <BuyPanel />
              {(product.offers.length > 0 || product.coupon) && (
                <OffersCard offers={product.offers} coupon={product.coupon} />
              )}
              {product.delivery && <DeliveryCard delivery={product.delivery} />}
              <TrustRow />
              <SelectedVariantInfo />
            </div>
          </div>
        </VariantSelectionProvider>
      </div>

      {product.bundle.length > 1 && <FrequentlyBoughtTogether items={product.bundle} />}

      <RatingsAndReviews
        id={product.id}
        name={product.name}
        myReview={getMyReview(product.id)}
        rating={product.rating}
        reviewPhotos={product.reviewPhotos}
        reviewPhotoCount={product.reviewPhotoCount}
        reviews={product.reviews}
      />

      {product.questions.length > 0 && <QuestionsAndAnswers questions={product.questions} />}

      {related.length > 0 && product.category && (
        <ProductSection
          id="related"
          eyebrow="MORE FROM URBIX"
          eyebrowGap={46}
          title="You May Also Like"
          description={`More from ${product.category.label}.`}
          viewAllHref={product.category.href}
          columns={4}
        >
          {related.map((item) => (
            <CatalogProductCard key={item.id} product={item} size="compact" />
          ))}
        </ProductSection>
      )}
    </>
  );
}

/** Placeholder with the same layout as the top of ProductDetails (breadcrumb, gallery, buy box). */
export function ProductDetailsSkeleton() {
  const block = "animate-pulse rounded-[22px] bg-ivory";
  return (
    <div aria-busy aria-label="Loading product" className="page-container pt-6 pb-20">
      <div className={`h-5 w-64 ${block}`} />
      <div className="grid gap-10 pt-6 lg:grid-cols-2 lg:gap-12">
        <div className="flex flex-col gap-6">
          <div className={`aspect-[648/496] ${block}`} />
          <div className="grid grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className={`aspect-[150/130] rounded-[18px] ${block}`} />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-[22px]">
          <div className={`h-10 w-3/4 ${block}`} />
          <div className={`h-6 w-40 ${block}`} />
          <div className={`h-[320px] ${block}`} />
          <div className={`h-[140px] ${block}`} />
          <div className={`h-[220px] ${block}`} />
        </div>
      </div>
    </div>
  );
}
