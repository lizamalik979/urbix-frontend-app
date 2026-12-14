"use client";

import { ArrowRight, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";
import { displayLabel } from "@/lib/cart";
import type { CartLineView } from "@/lib/cart-lines";
import { deliveryFee, type DeliveryPolicy } from "@/lib/delivery";
import { formatPrice } from "@/lib/product-detail";
import { loginHref } from "@/lib/safe-next";

const TRUST = [
  { icon: ShieldCheck, title: "Secure payment", detail: "256-bit SSL" },
  { icon: RotateCcw, title: "Easy refund", detail: "If damaged" },
  { icon: Truck, title: "Fresh stock", detail: "Every batch" },
];

/**
 * The cart's right-hand column (Figma "Summary column"): price details with a line-by-line breakdown of the items
 * (quantity × unit price), the total, the checkout button and payment methods, then the trust row.
 * Total = item total + delivery fee. Delivery amounts follow the API's policy; while it's unknown the fee is left to
 * checkout.
 */
export function CartSummary({
  lines,
  units,
  itemTotal,
  delivery,
  signedIn,
  blocked,
}: {
  /** The cart's rows, listed one by one in the breakdown. */
  lines: CartLineView[];
  units: number;
  itemTotal: number;
  delivery: DeliveryPolicy | null;
  signedIn: boolean;
  /** Some line needs changing before checkout. */
  blocked: boolean;
}) {
  const fee = delivery ? deliveryFee(delivery, itemTotal) : null;
  const total = itemTotal + (fee ?? 0);

  const checkoutHref = signedIn ? "/checkout" : loginHref("/checkout");

  return (
    // On desktop the column stays in view while the items scroll (offset = sticky site header + 20px). If it's
    // taller than the space below the header, the item breakdown scrolls inside it, so the total, the checkout
    // button and the trust row always show in full. Only on a very short window does the whole column scroll.
    <div className="flex flex-col gap-4 lg:sticky lg:top-[197px] lg:max-h-[calc(100dvh-217px)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]">
      <section
        aria-labelledby="price-details"
        className="flex flex-col gap-5 rounded-[22px] border border-sand bg-white p-5 sm:p-7 lg:min-h-0"
      >
        <h2 id="price-details" className="font-display text-[24px] font-semibold">
          Price details
        </h2>

        <ItemBreakdown lines={lines} />

        <div aria-hidden className="h-px bg-sand" />

        <dl className="flex flex-col gap-3 text-[16px]">
          <div className="flex justify-between gap-4">
            <dt>
              Item total ({units} {units === 1 ? "item" : "items"})
            </dt>
            <dd className="font-semibold">{formatPrice(itemTotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Delivery fee</dt>
            <dd className="font-semibold">
              {fee === null ? "At checkout" : fee === 0 ? <span className="text-leaf">FREE</span> : formatPrice(fee)}
            </dd>
          </div>
        </dl>

        <div aria-hidden className="h-px bg-sand" />

        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <p className="font-display text-[22px] font-semibold">Total</p>
            {fee === null && <p className="text-[14px]">Delivery added at checkout</p>}
          </div>
          <p className="font-display text-[34px] leading-none font-semibold sm:text-[40px]">
            <span className="sr-only">Total: </span>
            {formatPrice(total)}
          </p>
        </div>

        {blocked && (
          <p role="alert" className="text-[14px] font-semibold text-rust">
            Some items need your attention. Update or remove them before you check out.
          </p>
        )}

        <div className="flex flex-col gap-2">
          <Link
            href={checkoutHref}
            className="flex h-[58px] items-center justify-center gap-2 rounded-full bg-rust px-8 text-[18px] font-semibold text-white drop-shadow-[0px_8px_10px_rgba(20,10,6,0.2)] transition-colors hover:bg-brown"
          >
            Proceed to checkout
            <ArrowRight size={18} aria-hidden />
          </Link>
          {!signedIn && (
            <p className="text-center text-[13px]">You&apos;ll sign in or create an account before paying.</p>
          )}
        </div>
      </section>

      <ul className="grid grid-cols-3 gap-2.5">
        {TRUST.map(({ icon: Icon, title, detail }) => (
          <li key={title} className="flex flex-col gap-1.5 rounded-[18px] bg-ivory p-3.5">
            <Icon size={22} strokeWidth={1.8} className="text-rust" aria-hidden />
            <p className="text-[14px] leading-tight font-semibold">{title}</p>
            <p className="text-[13px]">{detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Each cart line on its own row: name, pack, quantity × unit price, and the line total. */
function ItemBreakdown({ lines }: { lines: CartLineView[] }) {
  return (
    <div className="flex flex-col gap-3 lg:min-h-0">
      <h3 className="text-[16px] font-semibold">Your items</h3>
      <ul
        aria-label="Item breakdown"
        className="flex flex-col gap-3 lg:min-h-[88px] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]"
      >
        {lines.map((line) => {
          const label = displayLabel(line.label);
          return (
            <li key={`${line.productId}|${line.label}`} className="flex justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="truncate text-[15px] font-medium">{line.name}</p>
                <p className="text-[13px]">
                  {label && <>{label} · </>}
                  {line.offered ? (
                    <>
                      {line.quantity} × {formatPrice(line.unitPrice)}
                    </>
                  ) : (
                    <>Qty {line.quantity}</>
                  )}
                </p>
              </div>
              <p className="shrink-0 text-[15px] font-semibold">
                {line.offered ? formatPrice(line.unitPrice * line.quantity) : "Unavailable"}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
