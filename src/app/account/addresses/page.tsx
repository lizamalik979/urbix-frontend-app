import type { Metadata } from "next";
import { Suspense } from "react";
import { AddressesContent } from "@/components/account/AccountContent";
import { AccountShell, AccountSkeleton } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "Saved addresses — URBIX" };

export default function AddressesPage() {
  return (
    <AccountShell crumb="Saved addresses">
      <Suspense fallback={<AccountSkeleton label="Loading your addresses" />}>
        <AddressesContent />
      </Suspense>
    </AccountShell>
  );
}
