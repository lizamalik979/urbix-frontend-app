"use client";

import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";

type Line = { productId: string; label: string; quantity: number; name: string };

/**
 * Puts an order's items back in the cart (same products, packs and quantities). The cart drawer opens with the
 * result; items that can't be added any more (sold out, removed) show the cart's own message.
 */
export function ReorderButton({ lines }: { lines: Line[] }) {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);

  async function reorder() {
    setAdding(true);
    // One at a time: the cart runs its calls in order anyway, and each needs the previous result
    for (const line of lines) {
      await addItem(line.productId, line.label, line.quantity, line.name);
    }
    setAdding(false);
  }

  return (
    <button
      type="button"
      onClick={reorder}
      disabled={adding || lines.length === 0}
      aria-busy={adding || undefined}
      className="rounded-full bg-rust px-6 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-brown disabled:cursor-not-allowed disabled:opacity-60"
    >
      {adding ? "Adding…" : "Reorder"}
    </button>
  );
}
