import { CatalogProductCard } from "@/components/catalog/CatalogProductCard";
import { getLatestProducts } from "@/lib/catalog-api";
import { LISTING_PATH } from "@/lib/catalog";
import { essentials as fallbackEssentials } from "@/lib/home-content";
import { ProductCard } from "./ProductCard";
import { ProductSection } from "./ProductSection";

/** How many of the newest products the carousel holds. */
const LATEST_COUNT = 10;

/**
 * "Stock Up on Everyday Favourites": the newest products from the catalogue, in a carousel.
 * Until the API returns any (catalogue empty, or API unreachable), it shows the design's static picks.
 */
export async function LatestProductsSection() {
  const products = await getLatestProducts(LATEST_COUNT);
  const fromApi = products.length > 0;

  return (
    <ProductSection
      id="essentials"
      eyebrow="URBIX FOOD ESSENTIALS"
      title="Stock Up on Everyday Favourites"
      description="Crunchy chips, pure water and fresh spice packs."
      // The listing's default sort is newest first, so this continues where the carousel ends.
      viewAllHref={LISTING_PATH}
      columns={fromApi ? 4 : 5}
      layout="slider"
    >
      {fromApi
        ? products.map((product) => <CatalogProductCard key={product.id} product={product} size="compact" />)
        : fallbackEssentials.map((product) => <ProductCard key={product.id} product={product} />)}
    </ProductSection>
  );
}
