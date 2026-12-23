"use client";

import { ArrowRight, Package, ShoppingCart, Trash2, Truck } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { displayLabel } from "@/lib/cart";
import type { CartLineView } from "@/lib/cart-lines";
import { LISTING_PATH } from "@/lib/catalog";
import type { DeliveryPolicy } from "@/lib/delivery";
import { formatPrice } from "@/lib/product-detail";
import { CartSummary } from "./CartSummary";
import { useCart } from "./CartProvider";
import { QuantityStepper } from "./QuantityStepper";
import { lineKey, useCartRows } from "./useCartRows";

/**
 * The cart page's content (Figma "URBIX — Cart"): breadcrumb and heading, the free-delivery progress, one row per
 * product + option, and the price summary. `delivery` is the API's delivery policy, null while it's unavailable.
 */
export function CartView({ delivery }: { delivery: DeliveryPolicy | null }) {
  const { signedIn, setQuantity } = useCart();
  const { loading, rows, loadError } = useCartRows();
  const [busyLine, setBusyLine] = useState<string | null>(null);

  if (loading) return <CartSkeleton />;

  if (loadError && rows.length === 0) {
    return (
      <Shell>
        <p role="alert" className="rounded-[22px] bg-rust/8 px-5 py-4 text-[16px] text-rust">
          {loadError}
        </p>
      </Shell>
    );
  }

  if (rows.length === 0) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-4 rounded-[22px] border border-sand bg-ivory px-6 py-16 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-sand text-rust">
            <ShoppingCart size={28} aria-hidden />
          </span>
          <h2 className="font-display text-[26px] font-semibold">Your cart is empty</h2>
          <p className="max-w-[420px] text-[16px]">Browse our masalas, namkeen and Urnova water and add your favourites.</p>
          <Link
            href={LISTING_PATH}
            className="mt-2 flex items-center gap-2 rounded-full bg-rust px-7 py-3.5 text-[16px] font-semibold text-white transition-colors hover:bg-brown"
          >
            Shop all products
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </Shell>
    );
  }

  const units = rows.reduce((sum, l) => sum + l.quantity, 0);
  const itemTotal = rows.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);

  const change = async (line: CartLineView, quantity: number) => {
    setBusyLine(lineKey(line));
    await setQuantity(line.productId, line.label, quantity, line.name);
    setBusyLine(null);
  };

  return (
    <Shell count={units}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start xl:grid-cols-[minmax(0,1fr)_464px]">
        <div className="@container flex min-w-0 flex-col gap-4">
          {delivery?.freeFrom != null && delivery.fee > 0 && (
            <FreeDeliveryProgress itemTotal={itemTotal} freeFrom={delivery.freeFrom} />
          )}
          <ul aria-label="Items in your cart" className="flex flex-col gap-4">
            {rows.map((line) => (
              <CartRow
                key={lineKey(line)}
                line={line}
                busy={busyLine === lineKey(line)}
                onChange={(quantity) => change(line, quantity)}
              />
            ))}
          </ul>
        </div>

        <CartSummary
          lines={rows}
          units={units}
          itemTotal={itemTotal}
          delivery={delivery}
          signedIn={signedIn}
          blocked={rows.some((l) => l.problem)}
        />
      </div>
    </Shell>
  );
}

/** Figma "Free delivery progress": how far the items are from the free-delivery threshold. */
function FreeDeliveryProgress({ itemTotal, freeFrom }: { itemTotal: number; freeFrom: number }) {
  const remaining = freeFrom - itemTotal;
  const unlocked = remaining <= 0;
  const percent = Math.min(100, Math.round((itemTotal / freeFrom) * 100));

  return (
    <div className="flex flex-col gap-3 rounded-[22px] bg-sand px-5 py-5 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-rust">
          <Truck size={22} strokeWidth={1.8} aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-[16px] font-semibold sm:text-[17px]">
            {unlocked ? "You've unlocked FREE delivery" : `You're ${formatPrice(remaining)} away from FREE delivery`}
          </p>
          <p className="text-[14px]">Delivery is free on orders of {formatPrice(freeFrom)} or more.</p>
        </div>
        {!unlocked && (
          <p className="shrink-0 text-[15px] font-bold text-rust">
            <span className="sr-only">Items so far: </span>
            {formatPrice(itemTotal)} / {formatPrice(freeFrom)}
          </p>
        )}
      </div>
      <div aria-hidden className="h-2 overflow-hidden rounded-[4px] bg-white">
        <div className="h-full rounded-[4px] bg-rust transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** Figma "Cart / Item row": photo, brand, name, pack, stock, Remove, quantity and line total. */
function CartRow({
  line,
  busy,
  onChange,
}: {
  line: CartLineView;
  busy: boolean;
  onChange: (quantity: number) => void;
}) {
  const label = displayLabel(line.label);
  const described = label ? `${line.name}, ${label}` : line.name;

  return (
    <li className="flex flex-wrap items-center gap-4 rounded-[22px] border border-sand bg-white p-4 @2xl:flex-nowrap @2xl:gap-[22px] @2xl:p-[22px]">
      <Link
        href={line.href}
        tabIndex={-1}
        aria-hidden
        className="relative size-[88px] shrink-0 overflow-hidden rounded-[18px] bg-oat @2xl:size-[120px]"
      >
        {line.image ? (
          <Image src={line.image} alt="" fill sizes="120px" className="object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center text-brown/40">
            <Package size={36} strokeWidth={1.4} />
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        {line.brand && <p className="text-[13px] font-bold tracking-[1.04px] text-rust uppercase">{line.brand}</p>}
        <h2 className="font-display text-[19px] leading-snug font-semibold @2xl:text-[22px]">
          <Link href={line.href} className="hover:text-rust">
            {line.name}
          </Link>
        </h2>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {label && (
            <span className="rounded-full bg-sand px-3 py-[5px] text-[13px] font-semibold text-rust">{label}</span>
          )}
          {line.problem ? (
            <p className="text-[14px] font-semibold text-rust">{line.problem}</p>
          ) : (
            <p className="text-[14px] font-medium text-leaf">In stock</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onChange(0)}
          disabled={busy}
          className="-mx-1 mt-1.5 flex items-center gap-1.5 rounded-full px-1 text-[14px] font-semibold transition-colors hover:text-rust disabled:opacity-50"
        >
          <Trash2 size={16} strokeWidth={1.8} aria-hidden />
          Remove<span className="sr-only"> {described}</span>
        </button>
      </div>

      <div className="flex w-full items-center justify-between gap-4 @2xl:w-auto @2xl:gap-[22px]">
        <QuantityStepper
          value={line.quantity}
          min={Math.max(1, line.minQuantity)}
          max={Math.max(line.quantity, line.maxQuantity)}
          label={described}
          disabled={busy || !line.offered}
          onChange={onChange}
        />
        <div className="flex w-[110px] flex-col items-end gap-0.5">
          <p className="font-display text-[24px] leading-tight font-semibold @2xl:text-[26px]">
            <span className="sr-only">Line total: </span>
            {formatPrice(line.unitPrice * line.quantity)}
          </p>
          <p className="text-[14px]">{formatPrice(line.unitPrice)} each</p>
        </div>
      </div>
    </li>
  );
}

/** Breadcrumb, the "YOUR BASKET" heading with the item count, and Continue shopping, above the content. */
function Shell({ count, children }: { count?: number; children: ReactNode }) {
  return (
    <div className="page-container flex flex-col gap-7 pt-6 pb-20">
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-[15px]">
          <li>
            <Link href="/" className="font-medium hover:text-rust">
              Home
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="font-semibold">
            Cart
          </li>
        </ol>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-4">
            <p className="text-[14px] font-bold tracking-[2.8px]">YOUR BASKET</p>
            <span aria-hidden className="h-px w-[90px] bg-espresso" />
          </div>
          <div className="flex items-center gap-3.5">
            <h1 className="font-display text-[40px] leading-tight font-semibold tracking-[-0.8px] md:text-[48px] md:tracking-[-0.96px]">
              Your cart
            </h1>
            {count !== undefined && (
              <span className="rounded-full bg-sand px-3.5 py-1.5 text-[15px] font-semibold text-rust">
                {count} {count === 1 ? "item" : "items"}
              </span>
            )}
          </div>
        </div>
        <Link
          href={LISTING_PATH}
          className="flex items-center gap-2.5 rounded-full border border-espresso px-[26px] py-3.5 text-[16px] font-semibold transition-colors hover:bg-espresso hover:text-white"
        >
          Continue shopping
          <ArrowRight size={18} aria-hidden />
        </Link>
      </div>

      {children}
    </div>
  );
}

function CartSkeleton() {
  const block = "animate-pulse rounded-[22px] bg-ivory";
  return (
    <Shell>
      <div
        aria-busy
        aria-label="Loading your cart"
        className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_464px]"
      >
        <div className="flex flex-col gap-4">
          <div className={`h-[96px] ${block}`} />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className={`h-[166px] ${block}`} />
          ))}
        </div>
        <div className={`h-[560px] ${block}`} />
      </div>
    </Shell>
  );
}
