/**
 * The cart's shape and helpers, shared by server and client code.
 *
 * The API keeps the signed-in shopper's cart on the server (POST /api/v1/cart/*, see app/actions/cart.ts) as
 * productId → variant label → quantity. Guests keep the same shape in localStorage until they sign in, when it
 * is merged into the server cart (see CartProvider).
 */

/** productId → variant label → quantity, e.g. { "665f…": { "150 g / Masala": 2 } }. */
export type Cart = Record<string, Record<string, number>>;

export type CartLineRef = { productId: string; label: string; quantity: number };

/** The API's largest quantity per cart line. */
export const MAX_LINE_QUANTITY = 99;

/** The API's largest number of lines per order. */
export const MAX_ORDER_LINES = 50;

export const GUEST_CART_KEY = "urbix_guest_cart";

const OBJECT_ID = /^[a-f\d]{24}$/i;

export const isProductId = (id: unknown): id is string => typeof id === "string" && OBJECT_ID.test(id);

/**
 * A variant label the API can store: non-empty, at most 200 characters, and usable as a database path segment
 * (no ".", not starting with "$").
 */
export const isVariantLabel = (label: unknown): label is string =>
  typeof label === "string" && label.trim().length > 0 && label.length <= 200 && !label.includes(".") && !label.startsWith("$");

/** A clean cart from untrusted JSON: valid ids and labels, whole quantities 1–99; everything else dropped. */
export function normalizeCart(raw: unknown): Cart {
  const cart: Cart = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return cart;
  for (const [productId, labels] of Object.entries(raw)) {
    if (!isProductId(productId) || !labels || typeof labels !== "object" || Array.isArray(labels)) continue;
    for (const [label, qty] of Object.entries(labels)) {
      const quantity = Math.floor(Number(qty));
      if (!isVariantLabel(label) || !Number.isFinite(quantity) || quantity <= 0) continue;
      (cart[productId] ??= {})[label] = Math.min(quantity, MAX_LINE_QUANTITY);
    }
  }
  return cart;
}

/** One entry per product + label with a quantity above 0, in cart order. */
export function cartLines(cart: Cart): CartLineRef[] {
  return Object.entries(cart).flatMap(([productId, labels]) =>
    Object.entries(labels)
      .filter(([, quantity]) => quantity > 0)
      .map(([label, quantity]) => ({ productId, label, quantity })),
  );
}

export const lineQuantity = (cart: Cart, productId: string, label: string) => cart[productId]?.[label] ?? 0;

/** The cart with one line set to `quantity` (0 removes it). */
export function withLineQuantity(cart: Cart, productId: string, label: string, quantity: number): Cart {
  const next: Cart = { ...cart, [productId]: { ...cart[productId] } };
  if (quantity > 0) next[productId][label] = Math.min(quantity, MAX_LINE_QUANTITY);
  else delete next[productId][label];
  if (Object.keys(next[productId]).length === 0) delete next[productId];
  return next;
}

/** Total units in the cart. */
export const cartCount = (cart: Cart) => cartLines(cart).reduce((sum, line) => sum + line.quantity, 0);

/** Products without options are sold under this label. */
export const STANDARD_LABEL = "Standard";

/** The label as shoppers should see it: nothing for products without options. */
export const displayLabel = (label: string) => (label === STANDARD_LABEL ? null : label);

/** How many of a line can be bought right now (see CartLineView in cart-lines.ts). */
export type LineLimits = { offered: boolean; maxQuantity: number; minQuantity: number };

/**
 * Why a line of `quantity` units can't be bought as it is, in words for the shopper; null when it can. Shared by
 * the server's line descriptions and the cart, which works it out again as the shopper changes a quantity.
 */
export function lineProblem(limits: LineLimits, quantity: number): string | null {
  if (!limits.offered) return "This option is no longer sold. Remove it to continue.";
  if (limits.maxQuantity <= 0) return "Out of stock right now.";
  if (quantity > limits.maxQuantity) return `Only ${limits.maxQuantity} available.`;
  if (quantity < limits.minQuantity) return `The minimum for this pack is ${limits.minQuantity}.`;
  return null;
}
