"use client";

import { useEffect, useMemo, useState } from "react";
import { describeCartLines } from "@/app/actions/cart";
import { cartLines, lineProblem, lineQuantity } from "@/lib/cart";
import type { CartLineView } from "@/lib/cart-lines";
import { useCart } from "./CartProvider";

export type CartRows = {
  /** True until the first description of the cart's lines has arrived (or failed). */
  loading: boolean;
  /** One row per line, with the cart's current quantity; lines whose quantity dropped to 0 are left out. */
  rows: CartLineView[];
  loadError: string | null;
};

/**
 * What the cart page and the cart drawer show for each line: name, photo and prices from the API, quantity from
 * the cart itself so it (and the line's problem, if any) updates as soon as the cart does. Product details are only fetched again when lines are
 * added or removed, not when a quantity changes. `enabled: false` pauses fetching (e.g. while the drawer is shut).
 */
export function useCartRows(enabled = true): CartRows {
  const { ready, cart } = useCart();
  const [lines, setLines] = useState<CartLineView[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refs = useMemo(() => cartLines(cart), [cart]);
  const lineKeys = refs.map((l) => `${l.productId}|${l.label}`).join("\n");

  useEffect(() => {
    if (!ready || !enabled) return;
    let current = true;
    describeCartLines(refs)
      .then((res) => {
        if (!current) return;
        if (res.ok) {
          setLines(res.lines);
          setLoadError(null);
        } else setLoadError(res.message);
      })
      .catch(() => current && setLoadError("We couldn't load your cart. Check your connection and refresh the page."));
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refs only matter through lineKeys
  }, [ready, enabled, lineKeys]);

  // Quantity, and so whether the line can be bought, come from the live cart
  const rows = (lines ?? [])
    .map((line) => {
      const quantity = lineQuantity(cart, line.productId, line.label);
      return { ...line, quantity, problem: lineProblem(line, quantity) };
    })
    .filter((line) => line.quantity > 0);

  return { loading: !ready || (lines === null && !loadError), rows, loadError };
}

export const lineKey = (line: { productId: string; label: string }) => `${line.productId}|${line.label}`;
