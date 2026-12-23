"use client";

import { ArrowRight, Check, CircleAlert, Lock, Package, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getCartRecommendations, type CartRecommendation } from "@/app/actions/cart";
import { cartLines, displayLabel } from "@/lib/cart";
import type { CartLineView } from "@/lib/cart-lines";
import { LISTING_PATH } from "@/lib/catalog";
import { formatPrice } from "@/lib/product-detail";
import { loginHref } from "@/lib/safe-next";
import type { CartNotice } from "./CartToast";
import { useCart } from "./CartProvider";
import { QuantityStepper } from "./QuantityStepper";
import { lineKey, useCartRows } from "./useCartRows";

/**
 * The cart as a panel on the right of every page (Figma "Cart / Drawer"). Opens when something is added and from
 * the header's cart button; shuts with ×, Esc, a click on the dimmed page, or when a link inside it is followed.
 * A modal <dialog>, so focus stays inside it while it is open and the page behind can't be used.
 */
export function CartDrawer({ notice, error }: { notice: CartNotice | null; error: string | null }) {
  const { drawerOpen, closeCart, count } = useCart();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) dialog.showModal();
    else if (!drawerOpen && dialog.open) dialog.close();
  }, [drawerOpen]);

  return (
    <dialog
      ref={ref}
      data-cart-drawer
      aria-labelledby="cart-drawer-title"
      onClose={() => drawerOpen && closeCart()}
      // The panel's content fills the dialog, so a click on the dialog itself is a click on the dimmed page
      onClick={(e) => e.target === e.currentTarget && closeCart()}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[480px] translate-x-full overflow-hidden bg-white p-0 text-espresso shadow-[-12px_0px_48px_0px_rgba(20,10,6,0.25)] transition-[translate,overlay,display] transition-discrete duration-300 ease-out backdrop:bg-espresso/50 backdrop:opacity-0 backdrop:backdrop-blur-[3px] backdrop:transition-[opacity,overlay,display] backdrop:transition-discrete backdrop:duration-300 open:translate-x-0 open:backdrop:opacity-100 starting:open:translate-x-full starting:open:backdrop:opacity-0 motion-reduce:transition-none motion-reduce:backdrop:transition-none sm:rounded-l-[28px]"
    >
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 flex-col gap-2.5 px-5 pt-4 pb-3 sm:px-7">
          <div className="flex items-center gap-3">
            <h2 id="cart-drawer-title" className="font-display text-[28px] font-semibold">
              Your cart
            </h2>
            {count > 0 && (
              <span className="rounded-full bg-sand px-3 py-1 text-[13px] font-semibold text-rust">
                {count} {count === 1 ? "item" : "items"}
              </span>
            )}
            <button
              type="button"
              aria-label="Close cart"
              onClick={closeCart}
              className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-[22px] bg-ivory transition-colors hover:bg-sand"
            >
              <X size={20} aria-hidden />
            </button>
          </div>

          <div role="status" className="empty:hidden">
            {notice && (
              <p key={notice.id} className="flex items-center gap-2.5 rounded-[14px] bg-leaf/8 px-3.5 py-2 text-[14px] font-semibold text-leaf">
                <span aria-hidden className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-leaf text-white">
                  <Check size={14} strokeWidth={3} />
                </span>
                {notice.text}
              </p>
            )}
          </div>
          <div role="alert" className="empty:hidden">
            {error && (
              <p className="flex items-start gap-2.5 rounded-[14px] bg-rust/8 px-3.5 py-2 text-[14px] font-semibold text-rust">
                <CircleAlert size={20} className="shrink-0" aria-hidden />
                {error}
              </p>
            )}
          </div>
        </header>

        <DrawerContent />
      </div>
    </dialog>
  );
}

function DrawerContent() {
  const { drawerOpen, signedIn, setQuantity, closeCart } = useCart();
  const { loading, rows, loadError } = useCartRows(drawerOpen);
  const [busyLine, setBusyLine] = useState<string | null>(null);

  if (loading) {
    return (
      <div aria-busy aria-label="Loading your cart" className="flex flex-1 flex-col gap-4 px-5 pt-4 sm:px-7">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-[104px] animate-pulse rounded-[16px] bg-ivory" />
        ))}
      </div>
    );
  }

  if (loadError && rows.length === 0) {
    return (
      <div className="flex-1 px-5 pt-4 sm:px-7">
        <p role="alert" className="rounded-[16px] bg-rust/8 px-4 py-3 text-[15px] text-rust">
          {loadError}
        </p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 pb-16 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-sand text-rust">
          <ShoppingCart size={28} aria-hidden />
        </span>
        <p className="font-display text-[24px] font-semibold">Your cart is empty</p>
        <p className="max-w-[320px] text-[15px]">Browse our masalas, namkeen and Urnova water and add your favourites.</p>
        <Link
          href={LISTING_PATH}
          onClick={closeCart}
          className="mt-2 flex items-center gap-2 rounded-full bg-rust px-7 py-3.5 text-[16px] font-semibold text-white transition-colors hover:bg-brown"
        >
          Shop all products
          <ArrowRight size={18} aria-hidden />
        </Link>
      </div>
    );
  }

  const subtotal = rows.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const listTotal = rows.reduce((sum, l) => sum + l.listPrice * l.quantity, 0);
  const savings = listTotal - subtotal;
  const blocked = rows.some((l) => l.problem);

  const change = async (line: CartLineView, quantity: number) => {
    setBusyLine(lineKey(line));
    await setQuantity(line.productId, line.label, quantity, line.name);
    setBusyLine(null);
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7">
        <ul aria-label="Items in your cart">
          {rows.map((line) => (
            <DrawerLine
              key={lineKey(line)}
              line={line}
              busy={busyLine === lineKey(line)}
              onChange={(q) => change(line, q)}
              onNavigate={closeCart}
            />
          ))}
        </ul>
        <Recommendations />
      </div>

      <footer className="flex shrink-0 flex-col gap-3 border-t border-sand bg-white px-5 pt-4 pb-5 shadow-[0px_-8px_24px_0px_rgba(20,10,6,0.06)] sm:px-7">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <p className="font-display text-[20px] font-semibold">Subtotal</p>
            {savings > 0 ? (
              <p className="text-[13px] font-medium text-leaf">You save {formatPrice(savings)}</p>
            ) : (
              <p className="text-[13px]">Delivery is worked out at checkout</p>
            )}
          </div>
          <p className="flex items-end gap-2">
            {savings > 0 && (
              <span className="pb-1 text-[16px] line-through">
                <span className="sr-only">was </span>
                {formatPrice(listTotal)}
              </span>
            )}
            <span className="font-display text-[30px] leading-none font-semibold">{formatPrice(subtotal)}</span>
          </p>
        </div>
        {blocked && (
          <p className="text-[14px] font-semibold text-rust">
            Some items need your attention. Update or remove them before you check out.
          </p>
        )}
        <div className="flex gap-3">
          <Link
            href="/cart"
            onClick={closeCart}
            className="flex h-[58px] w-[150px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-rust bg-white text-[18px] font-semibold text-rust transition-colors hover:bg-ivory max-[400px]:w-[120px]"
          >
            View cart
          </Link>
          <Link
            href={signedIn ? "/checkout" : loginHref("/checkout")}
            onClick={closeCart}
            className="flex h-[58px] min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-rust px-6 text-[18px] font-semibold text-white drop-shadow-[0px_8px_10px_rgba(20,10,6,0.2)] transition-colors hover:bg-brown"
          >
            Checkout
            <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
        <p className="flex items-center justify-center gap-1.5 text-center text-[13px]">
          <Lock size={14} aria-hidden className="shrink-0" />
          Secure checkout · UPI, cards &amp; netbanking
        </p>
      </footer>
    </>
  );
}

function DrawerLine({
  line,
  busy,
  onChange,
  onNavigate,
}: {
  line: CartLineView;
  busy: boolean;
  onChange: (quantity: number) => void;
  onNavigate: () => void;
}) {
  const label = displayLabel(line.label);
  const described = label ? `${line.name}, ${label}` : line.name;
  const meta = [line.brand, label].filter(Boolean).join(" · ");
  const total = line.unitPrice * line.quantity;
  const was = line.listPrice * line.quantity;

  return (
    <li className="flex gap-3.5 border-b border-sand py-4">
      <Link
        href={line.href}
        onClick={onNavigate}
        tabIndex={-1}
        aria-hidden
        className="relative size-[72px] shrink-0 overflow-hidden rounded-[16px] bg-oat"
      >
        {line.image ? (
          <Image src={line.image} alt="" fill sizes="72px" className="object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center text-brown/40">
            <Package size={28} strokeWidth={1.4} />
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start gap-2">
          <h3 className="min-w-0 flex-1 text-[16px] font-semibold">
            <Link href={line.href} onClick={onNavigate} className="hover:text-rust">
              {line.name}
            </Link>
          </h3>
          <button
            type="button"
            onClick={() => onChange(0)}
            disabled={busy}
            className="-m-1.5 flex size-[30px] shrink-0 items-center justify-center rounded-full text-espresso/60 transition-colors hover:text-rust disabled:opacity-50"
          >
            <Trash2 size={18} aria-hidden />
            <span className="sr-only">Remove {described}</span>
          </button>
        </div>
        {meta && <p className="text-[14px]">{meta}</p>}
        <div className="flex items-center justify-between gap-3 pt-1.5">
          <QuantityStepper
            size="sm"
            value={line.quantity}
            min={Math.max(1, line.minQuantity)}
            max={Math.max(line.quantity, line.maxQuantity)}
            label={described}
            disabled={busy || !line.offered}
            onChange={onChange}
          />
          <p className="flex items-center gap-2 whitespace-nowrap">
            {was > total && (
              <span className="text-[14px] line-through">
                <span className="sr-only">was </span>
                {formatPrice(was)}
              </span>
            )}
            <span className="font-display text-[20px] font-semibold">
              <span className="sr-only">Line total: </span>
              {formatPrice(total)}
            </span>
          </p>
        </div>
        {line.problem && <p className="text-[14px] font-semibold text-rust">{line.problem}</p>}
      </div>
    </li>
  );
}

/** "You might also like": related products not in the cart yet, each with a one-tap add. */
function Recommendations() {
  const { drawerOpen, cart, addItem, closeCart } = useCart();
  const [items, setItems] = useState<CartRecommendation[]>([]);
  const [adding, setAdding] = useState<string | null>(null);

  const productKey = [...new Set(cartLines(cart).map((l) => l.productId))].sort().join(",");

  useEffect(() => {
    if (!drawerOpen || !productKey) return;
    let current = true;
    getCartRecommendations(productKey.split(","))
      .then((picks) => current && setItems(picks))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [drawerOpen, productKey]);

  const inCart = new Set(productKey.split(","));
  const shown = items.filter((item) => !inCart.has(item.productId));
  if (shown.length === 0) return null;

  return (
    <section aria-labelledby="cart-drawer-recs" className="flex flex-col gap-2.5 pt-3 pb-3.5">
      <h3 id="cart-drawer-recs" className="text-[12px] font-bold tracking-[0.18em] uppercase">
        You might also like
      </h3>
      <ul className="relative -mx-5 flex gap-2.5 overflow-x-auto px-5 [scrollbar-width:none] sm:-mx-7 sm:px-7">
        {shown.map((item) => (
          <li
            key={item.productId}
            className="flex w-[200px] shrink-0 items-center gap-2.5 rounded-[16px] border border-sand bg-white py-2 pr-3 pl-2.5"
          >
            <Link
              href={item.href}
              onClick={closeCart}
              tabIndex={-1}
              aria-hidden
              className="relative size-[52px] shrink-0 overflow-hidden rounded-[12px] bg-oat"
            >
              {item.image ? (
                <Image src={item.image} alt="" fill sizes="52px" className="object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-brown/40">
                  <Package size={22} strokeWidth={1.4} />
                </span>
              )}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <Link href={item.href} onClick={closeCart} className="line-clamp-2 text-[13px] font-semibold hover:text-rust">
                {item.name}
              </Link>
              <p className="font-display text-[15px] font-semibold">{formatPrice(item.price)}</p>
            </div>
            <button
              type="button"
              aria-label={`Add ${item.name} to cart`}
              disabled={adding !== null}
              aria-busy={adding === item.productId || undefined}
              onClick={async () => {
                setAdding(item.productId);
                await addItem(item.productId, item.label, 1, item.name);
                setAdding(null);
              }}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-rust text-white transition-colors hover:bg-brown disabled:opacity-50"
            >
              <Plus size={16} strokeWidth={2.4} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
