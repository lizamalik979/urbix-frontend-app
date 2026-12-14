import { Suspense } from "react";
import { AccountOverview } from "@/components/account/AccountContent";
import { AccountShell, AccountSkeleton } from "@/components/account/AccountShell";

/** The dashboard the header's "Account" opens: profile, active order, recent orders, addresses, shortcuts. */
export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <AccountShell banner={<div aria-hidden className="h-[197px] animate-pulse rounded-[28px] bg-sand/60" />}>
          <AccountSkeleton label="Loading your account" />
        </AccountShell>
      }
    >
      <AccountOverview />
    </Suspense>
  );
}
