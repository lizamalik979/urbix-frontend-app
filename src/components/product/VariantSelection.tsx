"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  VARIANT_PARAM,
  defaultSelection,
  findVariant,
  selectionBadge,
  selectionForLabel,
  selectValue,
  variantView,
  type ProductDetail,
  type Selection,
  type VariantView,
} from "@/lib/product-detail";
import { ProductInfoAccordion } from "./ProductFacts";

type VariantSelectionValue = {
  product: ProductDetail;
  selection: Selection;
  /** Pick `value` for the option `name`; the other choices move to a combination that's sold if needed. */
  choose: (name: string, value: string) => void;
  view: VariantView;
  badge: string | null;
};

const VariantSelectionContext = createContext<VariantSelectionValue | null>(null);

/**
 * The shopper's option choices on the product page. The gallery, buy box and details accordion all follow
 * the selected variant: its photos, title, description, price, stock, highlights, specs and nutrition.
 *
 * The page renders with the default variant. A `?variant=<label>` in the URL (set by listing cards) is applied
 * once the page is in the browser, so the server-rendered page can stay shared and cached; each choice is
 * written back to the URL, so the link can be shared or reloaded.
 */
export function VariantSelectionProvider({ product, children }: { product: ProductDetail; children: ReactNode }) {
  const [selection, setSelection] = useState(() => defaultSelection(product));

  useEffect(() => {
    const linked = selectionForLabel(product, new URLSearchParams(window.location.search).get(VARIANT_PARAM));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is only readable in the browser
    if (linked) setSelection(linked);
  }, [product]);

  const choose = useCallback(
    (name: string, value: string) => {
      const next = selectValue(product, selection, name, value);
      setSelection(next);
      const label = findVariant(product, next)?.label;
      if (product.variants.length > 0) {
        const url = new URL(window.location.href);
        if (label) url.searchParams.set(VARIANT_PARAM, label);
        else url.searchParams.delete(VARIANT_PARAM);
        window.history.replaceState(window.history.state, "", url);
      }
    },
    [product, selection],
  );

  const value = useMemo(
    () => ({
      product,
      selection,
      choose,
      view: variantView(product, selection),
      badge: selectionBadge(product, selection),
    }),
    [product, selection, choose],
  );

  return <VariantSelectionContext value={value}>{children}</VariantSelectionContext>;
}

export function useVariantSelection() {
  const ctx = useContext(VariantSelectionContext);
  if (!ctx) throw new Error("useVariantSelection must be used inside <VariantSelectionProvider>");
  return ctx;
}

/** The details accordion for the selected variant. */
export function SelectedVariantInfo() {
  const { product, view } = useVariantSelection();
  return (
    <ProductInfoAccordion
      highlights={view.highlights}
      specs={view.specs}
      ingredients={view.ingredients}
      benefits={view.benefits}
      nutrition={view.nutrition}
      deliveryAndReturns={product.deliveryAndReturns}
    />
  );
}
