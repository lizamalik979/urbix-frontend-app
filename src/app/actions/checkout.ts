"use server";

import { cookies } from "next/headers";
import { buyerApi } from "@/lib/buyer-api";
import {
  isProductId,
  isVariantLabel,
  MAX_LINE_QUANTITY,
  MAX_ORDER_LINES,
  type CartLineRef,
} from "@/lib/cart";
import { checkAddress, cleanAddress, NOTES_MAX, type Address, type AddressField } from "@/lib/checkout";
import { asNumber, asRecord, asString } from "@/lib/json";
import { parseOrder } from "@/lib/order-api";
import { SESSION_COOKIE } from "@/lib/session";

/*
 * Checkout writes. Each action authorizes itself from the session cookie; a 401 clears it and comes back as
 * `signedOut: true`, and the page sends the shopper to sign in.
 *
 *   POST /api/v1/order/checkout         { items, address, paymentProvider: "Razorpay", notes?, keepCart? }
 *                                       + Idempotency-Key header (one per checkout attempt, made by the page)
 *                                       → { id: Razorpay order id, amount (paise), currency, key, order, payment,
 *                                           paymentDeadline }
 *   POST /api/v1/order/verifyRazorpay   { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId }
 *
 * Every order is paid online through Razorpay: checkout creates the order (unpaid, stock held until
 * `paymentDeadline`) and its Razorpay order; the page opens Razorpay Checkout with them and sends what Razorpay
 * returns to verifyRazorpay. Razorpay's webhook settles the payment too, so an order the shopper paid for gets
 * marked paid even if verifying from the page fails.
 *
 * "Buy now" must leave the cart alone: its order is placed with `keepCart: true`, so the API doesn't remove the
 * matching cart lines when the order is paid (it does for cart checkouts), however late the payment settles.
 */

type Failure = {
  ok: false;
  status: number;
  message: string;
  signedOut: boolean;
  fieldErrors?: Partial<Record<AddressField, string>>;
};

async function failure(res: { status: number; message: string; signedOut: boolean }): Promise<Failure> {
  if (res.signedOut) (await cookies()).delete(SESSION_COOKIE);
  return { ok: false, status: res.status, message: res.message, signedOut: res.signedOut };
}

/* --------------------------------------------------------------- order */

export type PlaceOrderInput = {
  items: CartLineRef[];
  /** "buy" for a "Buy now" checkout: paying leaves the cart alone (see above). */
  source: "cart" | "buy";
  address: Address;
  notes: string;
  idempotencyKey: string;
};

/** What Razorpay Checkout needs to take the payment. */
export type RazorpayPayment = {
  /** Razorpay key id (public). */
  key: string;
  /** Razorpay order id ("order_…"): Checkout's `order_id`. */
  gatewayOrderId: string;
  /** Paise. */
  amount: number;
  currency: string;
  /** Stock is held until then; an order unpaid by then is cancelled. */
  payBy: string | null;
};

export type PlacedOrder = {
  ok: true;
  orderId: string;
  /** The order's reference for the shopper (its Razorpay order id). */
  orderNumber: string;
  grandTotal: number;
  razorpay: RazorpayPayment;
};

const UUID = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

export async function placeOrder(input: PlaceOrderInput): Promise<PlacedOrder | Failure> {
  const invalid = (message: string, fieldErrors?: Failure["fieldErrors"]): Failure => ({
    ok: false,
    status: 400,
    message,
    signedOut: false,
    fieldErrors,
  });

  const items = Array.isArray(input?.items) ? input.items : [];
  if (items.length === 0) return invalid("There's nothing to order.");
  if (items.length > MAX_ORDER_LINES) return invalid(`An order can have at most ${MAX_ORDER_LINES} different items.`);
  for (const item of items) {
    const qty = item?.quantity;
    if (!isProductId(item?.productId) || !isVariantLabel(item?.label) || !Number.isInteger(qty) || qty < 1 || qty > MAX_LINE_QUANTITY) {
      return invalid("One of the items can't be ordered. Go back to your cart and try again.");
    }
  }

  const address = cleanAddress(input.address ?? ({} as Address));
  const fieldErrors = checkAddress(address);
  if (Object.keys(fieldErrors).length > 0) return invalid("Check the highlighted fields.", fieldErrors);

  if (typeof input.idempotencyKey !== "string" || !UUID.test(input.idempotencyKey)) {
    return invalid("Something went wrong. Please reload the page and try again.");
  }
  const notes = typeof input.notes === "string" ? input.notes.trim().slice(0, NOTES_MAX) : "";

  const res = await buyerApi("/order/checkout", {
    body: {
      items: items.map((i) => ({ productId: i.productId, size: i.label, quantity: i.quantity })),
      address,
      paymentProvider: "Razorpay",
      ...(notes && { notes }),
      ...(input.source === "buy" && { keepCart: true }),
    },
    headers: { "Idempotency-Key": input.idempotencyKey },
  });
  if (!res.ok) return failure(res);

  const data = asRecord(res.data);
  const order = parseOrder(data?.order);
  if (!order) return { ok: false, status: 500, message: "We couldn't read your order. Check My orders before trying again.", signedOut: false };

  const razorpay: RazorpayPayment = {
    key: asString(data?.key) ?? "",
    gatewayOrderId: asString(data?.id) ?? asString(asRecord(data?.order)?.razorpayOrderId) ?? "",
    amount: asNumber(data?.amount) ?? Math.round(order.grandTotal * 100),
    currency: asString(data?.currency) ?? "INR",
    payBy: asString(data?.paymentDeadline) ?? order.payBy,
  };
  if (!razorpay.key || !razorpay.gatewayOrderId) {
    // Not paid, so the API cancels it and releases the stock at the deadline
    return { ok: false, status: 503, message: "Online payment isn't available right now. Please try again later.", signedOut: false };
  }

  return {
    ok: true,
    orderId: order.id,
    orderNumber: order.orderNumber,
    grandTotal: order.grandTotal,
    razorpay,
  };
}

/* ------------------------------------------------------------ Razorpay */

export type VerifyInput = {
  orderId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

/**
 * `pending`: Razorpay took the payment but the API couldn't settle it yet (409: still processing at Razorpay;
 * 502: Razorpay unreachable). The order is updated on its own, so the shopper shouldn't pay again.
 */
export type VerifyResult =
  | { ok: true; orderNumber: string }
  | { ok: false; pending: true; message: string }
  | (Failure & { pending?: false });

export async function verifyRazorpayPayment(input: VerifyInput): Promise<VerifyResult> {
  const field = (value: unknown, max: number) => (typeof value === "string" && value.length <= max ? value : "");
  const body = {
    orderId: field(input?.orderId, 24),
    razorpay_order_id: field(input?.razorpay_order_id, 100),
    razorpay_payment_id: field(input?.razorpay_payment_id, 100),
    razorpay_signature: field(input?.razorpay_signature, 200),
  };
  if (!isProductId(body.orderId) || !body.razorpay_order_id || !body.razorpay_payment_id || !body.razorpay_signature) {
    return { ok: false, status: 400, message: "We couldn't confirm your payment. Please try again.", signedOut: false };
  }

  const res = await buyerApi("/order/verifyRazorpay", { body });
  if (!res.ok) {
    if (res.status === 409 || res.status === 502) return { ok: false, pending: true, message: res.message };
    return failure(res);
  }

  const order = parseOrder(asRecord(res.data)?.order);
  return { ok: true, orderNumber: order?.orderNumber ?? body.razorpay_order_id };
}
