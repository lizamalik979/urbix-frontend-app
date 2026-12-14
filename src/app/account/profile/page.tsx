import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileContent } from "@/components/account/AccountContent";
import { AccountShell, AccountSkeleton } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "Profile — URBIX" };

export default function ProfilePage() {
  return (
    <AccountShell crumb="Profile">
      <Suspense fallback={<AccountSkeleton label="Loading your profile" />}>
        <ProfileContent />
      </Suspense>
    </AccountShell>
  );
}
