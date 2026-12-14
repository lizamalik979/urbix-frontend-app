/**
 * Server-side: what the cart and checkout show for each line (name, photo, unit price, how many can be bought),
 * built from the product data the product page uses (product-api.ts, cached for minutes). Checkout always
 * charges the API's current price; the page shows the same formula (product-detail.ts).
 */

import { isProductId, lineProblem, MAX_LINE_QUANTITY, type CartLineRef } from "./cart";
import { getProductDetail } from "./product-api";
import {
  availability,
  findVariant,
  listPrice,
  productHref,
  selectionFromLabel,
  unitPrice,
  type ProductDetail,
} from "./product-detail";

export type CartLineView = {
  productId: string;
  label: string;
  quantity: number;
  name: string;
  brand: string | null;
  image: string | null;
  href: string;
  unitPrice: number;
  /** Price per unit before discount; equal to `unitPrice` when nothing is off. */
  listPrice: number;
  /** Most units this line can have right now (0 = can't be bought). */
  maxQuantity: number;
  minQuantity: number;
  /** False when the label isn't a combination that is sold (any more). */
  offered: boolean;
  /** Why the line can't be bought as it is, in words for the shopper; null when it can. */
  problem: string | null;
};

/**
 * One view per line whose product still exists and whose quantity is above 0; lines of deleted products are
 * left out (the cart can still hold them). Throws when the API can't be reached.
 */
export async function describeLines(lines: CartLineRef[]): Promise<CartLineView[]> {
  const wanted = lines.filter((l) => isProductId(l.productId) && l.quantity > 0);
  const ids = [...new Set(wanted.map((l) => l.productId))];
  const products = new Map<string, ProductDetail | null>(
    await Promise.all(ids.map(async (id) => [id, await getProductDetail(id)] as const)),
  );

  return wanted.flatMap((line) => {
    const product = products.get(line.productId);
    return product ? [describeLine(product, line)] : [];
  });
}

export function describeLine(product: ProductDetail, line: CartLineRef): CartLineView {
  const selection = selectionFromLabel(product, line.label);
  const base = {
    productId: product.id,
    label: line.label,
    quantity: line.quantity,
    name: product.name,
    brand: product.brand,
    href: productHref(product.id, product.variants.length > 0 ? line.label : null),
  };

  if (!selection) {
    return {
      ...base,
      image: product.images[0]?.src ?? null,
      unitPrice: 0,
      listPrice: 0,
      maxQuantity: 0,
      minQuantity: 1,
      offered: false,
      problem: lineProblem({ offered: false, maxQuantity: 0, minQuantity: 1 }, line.quantity),
    };
  }

  const variant = findVariant(product, selection);
  const optionImage = product.options
    .map((o) => o.values.find((v) => v.value === selection[o.name])?.image)
    .find((src) => src);
  const stock = availability(product, selection);
  const maxQuantity = Math.max(
    0,
    Math.min(MAX_LINE_QUANTITY, stock.maxQty ?? Infinity, stock.stock ?? Infinity, product.stock),
  );

  const limits = { offered: stock.offered, maxQuantity, minQuantity: stock.minQty };

  const price = unitPrice(product, selection);
  return {
    ...base,
    image: variant?.images[0]?.src ?? optionImage ?? product.images[0]?.src ?? null,
    unitPrice: price,
    listPrice: Math.max(price, listPrice(product, selection)),
    ...limits,
    problem: lineProblem(limits, line.quantity),
  };
}
