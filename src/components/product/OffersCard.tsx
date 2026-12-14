"use client";

import { Check, Tag } from "lucide-react";
import { useState } from "react";
import type { ProductDetail } from "@/lib/product-detail";

export function OffersCard({
  offers,
  coupon,
}: Pick<ProductDetail, "offers" | "coupon">) {
  // UI-only until the cart API can apply coupons.
  const [applied, setApplied] = useState(false);

  return (
    <section
      aria-labelledby="offers-title"
      className="flex flex-col gap-3.5 rounded-[22px] bg-sand px-5 py-[22px] md:px-6"
    >
      <h2 id="offers-title" className="font-display text-[20px] font-semibold">
        Offers for you
      </h2>
      <ul className="flex flex-col gap-3.5">
        {offers.map((offer) => (
          <li key={offer.title} className="flex items-start gap-2.5 text-[16px]">
            <Tag size={20} strokeWidth={1.8} className="mt-px shrink-0 text-rust" />
            <p>
              <span className="font-semibold">{offer.title}</span>
              <span className="pl-2.5">{offer.detail}</span>
            </p>
          </li>
        ))}
      </ul>
      {coupon && (
        <div className="flex items-center justify-between gap-3 rounded-full bg-white py-2 pr-2 pl-5 text-[15px]">
          <p className="flex min-w-0 flex-wrap items-center gap-x-3">
            <span className="font-bold tracking-[1.2px] text-rust">{coupon.code}</span>
            <span className="truncate">{coupon.description}</span>
          </p>
          <button
            type="button"
            aria-pressed={applied}
            onClick={() => setApplied((a) => !a)}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-rust px-[22px] py-2.5 font-semibold text-white transition-colors hover:bg-brown"
          >
            {applied && <Check size={16} strokeWidth={2.4} />}
            {applied ? "Applied" : "Apply"}
          </button>
        </div>
      )}
    </section>
  );
}
