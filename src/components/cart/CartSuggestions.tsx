import { CatalogProductCard } from "@/components/catalog/CatalogProductCard";
import { ProductSection } from "@/components/home/ProductSection";
import { getBestsellers, getLatestProducts } from "@/lib/catalog-api";

const SUGGESTION_COUNT = 10;

/**
 * "Goes Well With Your Cart" (Figma "You may also like"): the bestsellers flagged in the admin panel, or the newest
 * products when none are flagged. Left out when the API returns no products.
 */
export async function CartSuggestions({ freeDelivery }: { freeDelivery: boolean }) {
  const bestsellers = await getBestsellers(SUGGESTION_COUNT);
  const products = bestsellers.length > 0 ? bestsellers : await getLatestProducts(SUGGESTION_COUNT);
  if (products.length === 0) return null;

  return (
    <ProductSection
      id="cart-suggestions"
      eyebrow="COMPLETE THE BASKET"
      title="Goes Well With Your Cart"
      description={
        freeDelivery ? "Popular add-ons that help you unlock free delivery." : "Popular add-ons from our kitchen."
      }
      columns={4}
      layout="slider"
    >
      {products.map((product) => (
        <CatalogProductCard key={product.id} product={product} size="compact" />
      ))}
    </ProductSection>
  );
}
