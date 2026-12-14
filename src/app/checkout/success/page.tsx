import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderConfirmation, OrderConfirmationSkeleton } from "@/components/checkout/OrderConfirmation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: "Order placed — URBIX",
  robots: { index: false },
};

/** /checkout/success?order=<orderNumber>. Signed-in only, like checkout (see src/proxy.ts). */
export default function OrderSuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <>
      <SiteHeader active="" />
      <main className="flex-1">
        <div className="page-container pt-8 pb-20">
          <Suspense fallback={<OrderConfirmationSkeleton />}>
            <OrderConfirmation searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
