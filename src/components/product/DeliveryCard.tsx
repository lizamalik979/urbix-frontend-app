"use client";

import { Banknote, MapPin, Truck } from "lucide-react";
import { useState } from "react";
import type { ProductDetail } from "@/lib/product-detail";

export function DeliveryCard({ delivery }: { delivery: NonNullable<ProductDetail["delivery"]> }) {
  const [pincode, setPincode] = useState(delivery.defaultPincode);

  return (
    <section
      aria-labelledby="delivery-title"
      className="flex flex-col gap-3.5 rounded-[22px] border border-sand bg-white px-5 py-[22px] md:px-6"
    >
      <h2 id="delivery-title" className="font-display text-[20px] font-semibold">
        Delivery
      </h2>

      <form
        // TODO: check serviceability against the API.
        onSubmit={(e) => e.preventDefault()}
        className="flex items-center justify-between gap-3 rounded-full border border-sand bg-ivory py-[13px] pr-[22px] pl-[18px] focus-within:border-rust"
      >
        <label className="flex min-w-0 flex-1 items-center gap-2.5">
          <MapPin size={20} strokeWidth={1.8} className="shrink-0 text-rust" />
          <span className="sr-only">Delivery pincode</span>
          <input
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="postal-code"
            pattern="\d{6}"
            className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold focus:outline-none"
          />
        </label>
        <button
          type="submit"
          className="shrink-0 text-[15px] font-semibold text-rust hover:underline"
        >
          Check
        </button>
      </form>

      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Truck size={22} strokeWidth={1.65} className="shrink-0 text-rust" />
        <span className="text-[16px] font-semibold">{delivery.eta.title}</span>
        <span className="text-[15px]">{delivery.eta.detail}</span>
      </p>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Banknote size={22} strokeWidth={1.65} className="shrink-0 text-rust" />
        <span className="text-[16px] font-semibold">{delivery.cod.title}</span>
        <span className="text-[15px]">{delivery.cod.detail}</span>
      </p>
    </section>
  );
}
