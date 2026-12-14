"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/cart/CartProvider";

/**
 * The header's cart button: opens the cart drawer. It stays a link to the cart page, which it follows before the
 * page is interactive, when opened in a new tab, and on the cart page itself.
 */
export function CartLink() {
  const { count, ready, openCart } = useCart();
  const pathname = usePathname();
  const shown = ready ? count : 0;

  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${shown} item${shown === 1 ? "" : "s"}`}
      aria-haspopup={pathname === "/cart" ? undefined : "dialog"}
      onClick={(e) => {
        if (pathname === "/cart" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        openCart();
      }}
      className="relative flex items-center gap-2 text-[15px] leading-[22.5px] font-semibold"
    >
      <ShoppingCart size={24} strokeWidth={1.8} className="shrink-0" />
      <span className="hidden sm:inline">Cart</span>
      {shown > 0 && (
        <span
          aria-hidden
          className="absolute -top-1.5 left-3.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-[9px] bg-amber px-1 text-[11px] leading-[16.5px] font-bold text-espresso"
        >
          {shown > 99 ? "99+" : shown}
        </span>
      )}
    </Link>
  );
}
