import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderContent } from "@/components/account/AccountContent";
import { AccountShell, AccountSkeleton } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "Order details — URBIX" };

/**
 * Cache Components needs one sample order number to prerender the page's shell (header, sidebar, fallback).
 * The shell holds nothing about any order: the order itself is read per request, inside <Suspense>, from the
 * shopper's session. This placeholder matches no order.
 */
export function generateStaticParams() {
  return [{ orderNumber: "PLACEHOLDER" }];
}

/** One order's items, totals, payment and address. The order number is runtime data, read inside <Suspense>. */
export default function OrderPage({ params }: PageProps<"/account/orders/[orderNumber]">) {
  return (
    <AccountShell crumb="Order details">
      <Suspense fallback={<AccountSkeleton label="Loading your order" />}>
        <OrderContent params={params} />
      </Suspense>
    </AccountShell>
  );
}
