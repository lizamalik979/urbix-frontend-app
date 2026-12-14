import type { Metadata } from "next";
import { CartSuggestions } from "@/components/cart/CartSuggestions";
import { CartView } from "@/components/cart/CartView";
import { QuickDeliveryAndNewsletter } from "@/components/home/QuickDeliveryAndNewsletter";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDeliveryPolicy } from "@/lib/delivery-api";

export const metadata: Metadata = {
  title: "Your cart — URBIX",
  robots: { index: false },
};

/**
 * The cart lives in the browser (CartProvider), so the rows fill in there. The delivery policy and the
 * suggestions come from the API (both cached), so the rest of the page is static.
 */
export default async function CartPage() {
  const delivery = await getDeliveryPolicy();

  return (
    <>
      <SiteHeader active="" />
      <main className="flex-1">
        <CartView delivery={delivery} />
        <CartSuggestions freeDelivery={delivery?.freeFrom != null} />
        <QuickDeliveryAndNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}
