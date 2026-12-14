import type { Metadata } from "next";
import { QuickDeliveryAndNewsletter } from "@/components/home/QuickDeliveryAndNewsletter";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: "My account — URBIX",
  robots: { index: false },
};

/**
 * "My account": signed-in shoppers only. Proxy (src/proxy.ts) sends anyone without a session to /login?next=…
 * first, and each page does the same when the API says the session has ended. The pages' data streams in behind
 * <Suspense>; the header, sidebar and footer form the static shell.
 */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <>
      <SiteHeader active="account" />
      <main className="flex-1">
        {children}
        <QuickDeliveryAndNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}
