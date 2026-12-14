import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckoutContent, CheckoutSkeleton } from "@/components/checkout/CheckoutContent";
import { CheckoutFooter, CheckoutHeader } from "@/components/checkout/CheckoutHeader";

export const metadata: Metadata = {
  title: "Checkout — URBIX",
  robots: { index: false },
};

/**
 * Signed-in shoppers only: Proxy (src/proxy.ts) sends anyone without a session to /login?next=… first, and
 * CheckoutContent does the same when the API says the session has expired. The shopper's data streams in
 * behind <Suspense>; the enclosed header, back link and heading form the static shell.
 */
export default function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  return (
    <>
      <CheckoutHeader current={2} />
      <main className="flex-1">
        <div className="page-container flex flex-col gap-8 pt-8 pb-20">
          <Link href="/cart" className="flex items-center gap-2 self-start text-[15px] font-semibold hover:text-rust">
            <ArrowLeft size={18} aria-hidden />
            Back to cart
          </Link>
          <div className="flex flex-col gap-1.5">
            <p className="flex items-center gap-4 text-[14px] font-bold tracking-[2.8px]">
              ALMOST THERE
              <span aria-hidden className="h-px w-[90px] bg-espresso" />
            </p>
            <h1 className="font-display text-[36px] leading-tight font-semibold tracking-[-0.72px] md:text-5xl md:tracking-[-0.96px]">
              Checkout
            </h1>
          </div>
          <Suspense fallback={<CheckoutSkeleton />}>
            <CheckoutContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <CheckoutFooter />
    </>
  );
}
