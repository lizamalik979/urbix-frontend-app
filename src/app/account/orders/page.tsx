import type { Metadata } from "next";
import { Suspense } from "react";
import { OrdersContent } from "@/components/account/AccountContent";
import { AccountShell, AccountSkeleton } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "My orders — URBIX" };

/** /account/orders?page=N: every order, newest first. */
export default function OrdersPage({ searchParams }: PageProps<"/account/orders">) {
  return (
    <AccountShell crumb="My orders">
      <Suspense fallback={<AccountSkeleton label="Loading your orders" />}>
        <OrdersContent searchParams={searchParams} />
      </Suspense>
    </AccountShell>
  );
}
