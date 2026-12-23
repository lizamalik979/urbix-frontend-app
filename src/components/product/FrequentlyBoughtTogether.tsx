"use client";

import { Check, Plus, ShoppingCart } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import { Fragment, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { formatPrice, type BundleItem } from "@/lib/product-detail";
import { SectionTitle } from "./SectionTitle";

export function FrequentlyBoughtTogether({ items }: { items: BundleItem[] }) {
  const { addItem } = useCart();
  const [selected, setSelected] = useState(() => new Set(items.map((item) => item.id)));
  const chosen = items.filter((item) => selected.has(item.id));
  const total = chosen.reduce((sum, item) => sum + item.price, 0);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section
      aria-labelledby="bought-together"
      className="page-container flex flex-col gap-7 pb-24 leading-[1.3]"
    >
      <SectionTitle id="bought-together" eyebrow="BETTER TOGETHER" title="Frequently Bought Together" />

      <div className="flex flex-col gap-8 rounded-[28px] border border-sand bg-white p-5 drop-shadow-[0px_12px_16px_rgba(20,10,6,0.07)] md:py-7 md:pr-10 md:pl-7 lg:flex-row lg:items-center lg:justify-between">
        <ul className="relative flex items-center gap-3 overflow-x-auto pb-1 [scrollbar-width:none] md:gap-5">
          {items.map((item, i) => {
            const checked = selected.has(item.id);
            return (
              <Fragment key={item.id}>
                {i > 0 && (
                  <li aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sand text-rust">
                    <Plus size={18} strokeWidth={1.65} />
                  </li>
                )}
                <li className="flex w-[170px] shrink-0 flex-col items-start gap-1 md:w-[210px]">
                  <label className="relative block aspect-[210/190] w-full cursor-pointer overflow-hidden rounded-[20px]">
                    <Image
                      src={item.image}
                      alt=""
                      fill
                      sizes="210px"
                      className={`object-cover transition-opacity ${checked ? "" : "opacity-50"}`}
                    />
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(item.id)}
                      className="peer sr-only"
                    />
                    <span className="sr-only">Include {item.name}</span>
                    <span
                      aria-hidden
                      className={`absolute top-3 left-3 flex size-7 items-center justify-center rounded-[9px] border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rust ${
                        checked ? "border-rust bg-rust text-white" : "border-sand bg-white"
                      }`}
                    >
                      {checked && <Check size={17} strokeWidth={1.85} />}
                    </span>
                  </label>
                  <p className="font-display text-[18px] font-medium">{item.name}</p>
                  <p className="flex items-center gap-2">
                    <span className="font-display text-[20px] font-semibold">{formatPrice(item.price)}</span>
                    <span className="text-[14px]">{item.size}</span>
                  </p>
                </li>
              </Fragment>
            );
          })}
        </ul>

        <div className="flex shrink-0 flex-col items-start gap-3">
          <p className="text-[16px]">
            Total for {chosen.length} {chosen.length === 1 ? "item" : "items"}
          </p>
          <p aria-live="polite" className="font-display text-5xl leading-[60px] font-semibold tracking-[-0.48px]">
            {formatPrice(total)}
          </p>
          <button
            type="button"
            disabled={chosen.length === 0}
            onClick={async () => {
              // One cart call per product, in order
              for (const item of chosen) if (!(await addItem(item.id, item.size, 1, item.name))) break;
            }}
            className="flex items-center gap-3 rounded-full bg-rust py-[17px] pr-[30px] pl-[26px] text-[17px] font-semibold text-white drop-shadow-[0px_8px_10px_rgba(20,10,6,0.2)] transition-colors hover:bg-brown disabled:opacity-50 disabled:hover:bg-rust"
          >
            <ShoppingCart size={20} className="shrink-0" />
            {chosen.length === items.length
              ? `Add all ${chosen.length} to cart`
              : `Add ${chosen.length} to cart`}
          </button>
        </div>
      </div>
    </section>
  );
}
