"use server";

import { cookies } from "next/headers";
import { buyerApi, UNREACHABLE } from "@/lib/buyer-api";
import {
  cartLines,
  displayLabel,
  isProductId,
  isVariantLabel,
  lineQuantity,
  MAX_LINE_QUANTITY,
  normalizeCart,
  type Cart,
  type CartLineRef,
} from "@/lib/cart";
import { describeLine, describeLines, type CartLineView } from "@/lib/cart-lines";
import { cartOptionLabel, isOptionInStock, sellingPrice, startingOptionValue, variantFor } from "@/lib/catalog";
import { getProductDetail, getRelatedProducts } from "@/lib/product-api";
import { productHref } from "@/lib/product-detail";
import { SESSION_COOKIE } from "@/lib/session";

/*
 * The shopper's cart. Signed-in carts live on the server and every call returns the whole cart:
 *
 *   POST /api/v1/cart/get                                   → Cart
 *   POST /api/v1/cart/update  { itemId, size, quantity }    → Cart   (quantity 0 removes the line)
 *
 * Guests keep their cart in localStorage (CartProvider); these actions only check their lines and describe them.
 * Each action authorizes itself from the session cookie. A 401 means the session is over: the cookie is cleared
 * and the result says `signedIn: false`, so the provider falls back to the guest cart.
 */

export type CartState =
  | { signedIn: false }
  | { signedIn: true; cart: Cart | null; message: string | null };

export type CartUpdateResult =
  | { ok: true; signedIn: true; cart: Cart }
  | { ok: false; signedIn: boolean; message: string };

async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Whether the shopper has a session (the API still decides whether it is valid). */
export async function isSignedIn(): Promise<boolean> {
  return (await buyerApiCart()).signedIn;
}

/** The signed-in shopper's cart, or `signedIn: false`. `cart: null` with a message when it couldn't be loaded. */
export async function getCartState(): Promise<CartState> {
  return buyerApiCart();
}

async function buyerApiCart(): Promise<CartState> {
  const res = await buyerApi("/cart/get", { body: {} });
  if (res.ok) return { signedIn: true, cart: normalizeCart(res.data), message: null };
  if (res.signedOut) {
    await endSession();
    return { signedIn: false };
  }
  return { signedIn: true, cart: null, message: res.message };
}

/** Set one line of the server cart to `quantity` (0 removes it). Shows the API's message when it refuses. */
export async function setCartQuantity(productId: string, label: string, quantity: number): Promise<CartUpdateResult> {
  if (!isProductId(productId) || !isVariantLabel(label)) {
    return { ok: false, signedIn: true, message: "This product can't be added to your cart." };
  }
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty) || qty < 0) return { ok: false, signedIn: true, message: "Choose a valid quantity." };
  if (qty > MAX_LINE_QUANTITY) {
    return { ok: false, signedIn: true, message: `You can order up to ${MAX_LINE_QUANTITY} of one item.` };
  }

  const res = await buyerApi("/cart/update", { body: { itemId: productId, size: label, quantity: qty } });
  if (res.ok) return { ok: true, signedIn: true, cart: normalizeCart(res.data) };
  if (res.signedOut) await endSession();
  return { ok: false, signedIn: !res.signedOut, message: res.message };
}

export type GuestLineCheck = { ok: true; maxQuantity: number } | { ok: false; message: string };

/**
 * Whether a guest can have `quantity` of this line, from the product's public data (the API checks again when
 * the cart is merged at sign-in). Messages follow the API's wording.
 */
export async function checkGuestLine(productId: string, label: string, quantity: number): Promise<GuestLineCheck> {
  if (!isProductId(productId) || !isVariantLabel(label)) {
    return { ok: false, message: "This product can't be added to your cart." };
  }
  const product = await getProductDetail(productId).catch(() => undefined);
  if (product === undefined) return { ok: false, message: UNREACHABLE };
  if (!product) return { ok: false, message: "This product is no longer available." };

  const view = describeLine(product, { productId, label, quantity });
  if (!view.offered) {
    return { ok: false, message: `That option isn't available for '${product.name}'.` };
  }
  if (view.maxQuantity <= 0) return { ok: false, message: "This piece is currently out of stock" };
  if (quantity > view.maxQuantity) {
    return { ok: false, message: `Only ${view.maxQuantity} available — you can't add more of this one.` };
  }
  return { ok: true, maxQuantity: view.maxQuantity };
}

export type MergeResult = { signedIn: boolean; cart: Cart | null; messages: string[] };

/**
 * Add a guest cart to the signed-in shopper's server cart: each line becomes server quantity + guest quantity,
 * capped by what's in stock. One /cart/update per line. Lines that can't be merged come back as messages.
 */
export async function mergeGuestCart(guest: Cart): Promise<MergeResult> {
  const current = await buyerApiCart();
  if (!current.signedIn) return { signedIn: false, cart: null, messages: [] };
  if (!current.cart) return { signedIn: true, cart: null, messages: [current.message ?? UNREACHABLE] };

  let cart = current.cart;
  const messages: string[] = [];
  const lines = cartLines(normalizeCart(guest)).slice(0, 100);

  for (const line of lines) {
    const product = await getProductDetail(line.productId).catch(() => undefined);
    if (product === null) continue; // deleted since; nothing to merge
    const name = product ? withLabel(product.name, line.label) : "An item from your cart";
    const existing = lineQuantity(cart, line.productId, line.label);
    const view = product ? describeLine(product, { ...line, quantity: 1 }) : null;
    if (view && !view.offered) {
      messages.push(`${name} is no longer sold, so it wasn't added to your cart.`);
      continue;
    }
    const available = view ? view.maxQuantity : MAX_LINE_QUANTITY;
    const target = Math.min(existing + line.quantity, available);

    if (target <= existing) {
      if (available <= 0) messages.push(`${name} is out of stock, so it wasn't added to your cart.`);
      else messages.push(`${name}: you already have the most we can sell (${available}) in your cart.`);
      continue;
    }

    const res = await buyerApi("/cart/update", { body: { itemId: line.productId, size: line.label, quantity: target } });
    if (res.ok) {
      cart = normalizeCart(res.data);
      if (target < existing + line.quantity) {
        messages.push(`${name}: only ${available} available, so your cart has ${target}.`);
      }
    } else if (res.signedOut) {
      await endSession();
      return { signedIn: false, cart: null, messages: [] };
    } else {
      messages.push(`${name}: ${res.message}`);
    }
  }
  return { signedIn: true, cart, messages };
}

export type DescribeResult = { ok: true; lines: CartLineView[] } | { ok: false; message: string };

/** What the cart page shows for each line. Lines of products that no longer exist are left out. */
export async function describeCartLines(lines: CartLineRef[]): Promise<DescribeResult> {
  const clean = cartLines(normalizeCart(toCart(lines))).slice(0, 100);
  try {
    return { ok: true, lines: await describeLines(clean) };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

export type CartRecommendation = {
  productId: string;
  /** The cart line to add: the pack a product card sells (its cheapest one in stock). */
  label: string;
  name: string;
  image: string | null;
  href: string;
  price: number;
};

/** How many products "You might also like" offers. */
const RECOMMENDATION_LIMIT = 6;

/**
 * "You might also like" for the cart drawer: in-stock products from the categories of what's in the cart (the
 * product page's "You May Also Like" list), leaving out what's already there. Never throws: the row is optional.
 */
export async function getCartRecommendations(productIds: string[]): Promise<CartRecommendation[]> {
  const ids = [...new Set((Array.isArray(productIds) ? productIds : []).filter(isProductId))].slice(0, 20);
  if (ids.length === 0) return [];
  try {
    const products = await Promise.all(ids.map((id) => getProductDetail(id).catch(() => null)));
    const categories = [...new Set(products.flatMap((p) => (p?.category ? [p.category.label] : [])))].slice(0, 3);
    const related = (await Promise.all(categories.map((c) => getRelatedProducts(c, "")))).flat();

    const inCart = new Set(ids);
    const seen = new Set<string>();
    const picks: CartRecommendation[] = [];
    for (const product of related) {
      if (inCart.has(product.id) || seen.has(product.id)) continue;
      seen.add(product.id);
      const option = startingOptionValue(product);
      if (!isOptionInStock(product, option)) continue;
      const variant = variantFor(product, option);
      picks.push({
        productId: product.id,
        label: cartOptionLabel(product, option),
        name: product.name,
        image: variant?.image ?? product.image,
        href: productHref(product.id, variant?.label),
        price: sellingPrice(product, option),
      });
      if (picks.length === RECOMMENDATION_LIMIT) break;
    }
    return picks;
  } catch {
    return [];
  }
}

function toCart(lines: CartLineRef[]): Cart {
  const cart: Cart = {};
  for (const line of Array.isArray(lines) ? lines : []) {
    if (!line || typeof line !== "object") continue;
    const { productId, label, quantity } = line;
    if (typeof productId === "string" && typeof label === "string") (cart[productId] ??= {})[label] = quantity;
  }
  return cart;
}

function withLabel(name: string, label: string) {
  const shown = displayLabel(label);
  return shown ? `${name} (${shown})` : name;
}
