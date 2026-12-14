import type { Metadata } from "next";
import { Suspense } from "react";
import { WishlistContent } from "@/components/account/AccountContent";
import { AccountShell, AccountSkeleton } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "Wishlist — URBIX" };

export default function WishlistPage() {
  return (
    <AccountShell crumb="Wishlist">
      <Suspense fallback={<AccountSkeleton label="Loading your wishlist" />}>
        <WishlistContent />
      </Suspense>
    </AccountShell>
  );
}
