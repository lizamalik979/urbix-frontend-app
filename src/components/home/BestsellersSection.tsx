import { CatalogProductCard } from "@/components/catalog/CatalogProductCard";
import { getBestsellers } from "@/lib/catalog-api";
import { bestsellers as fallbackBestsellers } from "@/lib/home-content";
import { ProductCard } from "./ProductCard";
import { ProductSection } from "./ProductSection";

/** How many bestsellers the homepage slider cycles through (four in view at a time on wide screens). */
const BESTSELLER_COUNT = 12;

/**
 * "Loved by Our Customers": the products flagged as bestsellers in the admin panel.
 * Until the API returns any (catalogue empty, or API unreachable), it shows the design's static picks.
 */
export async function BestsellersSection() {
  const products = await getBestsellers(BESTSELLER_COUNT);

  return (
    <ProductSection
      id="bestsellers-title"
      anchor="bestsellers"
      eyebrow="URBIX BESTSELLERS"
      eyebrowGap={30}
      title="Loved by Our Customers"
      description="Top picks. Great taste. Unbeatable quality."
      columns={products.length > 0 ? 4 : 5}
      layout="slider"
    >
      {products.length > 0
        ? products.map((product) => (
            // Every card here wears the Bestseller tag.
            <CatalogProductCard key={product.id} product={product} size="compact" />
          ))
        : fallbackBestsellers.map((product) => (
            <ProductCard key={product.id} product={{ ...product, badge: "Bestseller" }} />
          ))}
    </ProductSection>
  );
}
