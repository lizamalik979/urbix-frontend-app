/**
 * The shopper's orders, read on the server (the token is in an httpOnly cookie).
 *
 * Endpoints used:
 *   GET /api/v1/order/userorders?page=&limit=   Order[] newest first, with `payments` populated, + pagination
 *   GET /api/v1/user/addresses                  the shopper's address book (see account-api.ts)
 *
 * The API has no "get one order" route for shoppers, so an order is found by its reference in the newest orders.
 * An order's reference is its Razorpay order id ("order_N8x…"); orders placed before checkout became
 * Razorpay-only keep their generated "ORD-…" number instead. Both are kept in `orderNumber`.
 * Checkout offers the address book first, then other addresses from recent orders.
 * Client Components may import the types only.
 */

import { toCheckoutAddress } from "./account";
import { getAddressBook } from "./account-api";
import { checkAddress, type Address } from "./checkout";
import { buyerApi, type BuyerResult } from "./buyer-api";
import { asArray, asNumber, asRecord, asString } from "./json";

export type OrderLine = {
  id: string;
  productId: string | null;
  name: string;
  /** The variant label; null for products without options. */
  label: string | null;
  /** The label to put the item back in the cart with ("Standard" for products without options). */
  cartLabel: string;
  quantity: number;
  unitPrice: number;
  image: string | null;
};

export type OrderSummary = {
  id: string;
  /** What the shopper knows the order by: the Razorpay order id, or "ORD-…" on older orders. */
  orderNumber: string;
  createdAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  items: OrderLine[];
  subTotal: number;
  shippingCost: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  coupon: string | null;
  notes: string | null;
  address: Address;
  fulfillmentStatus: string;
  paymentStatus: string;
  /** Unpaid online orders are cancelled after this. */
  payBy: string | null;
  /**
   * `paymentId` is Razorpay's "pay_…" id once the order is paid; null until then (and on COD orders).
   * `amountRefunded` is in rupees, 0 unless some of it has been refunded.
   */
  payment: { provider: string; method: string; status: string; paymentId: string | null; amountRefunded: number } | null;
};

/** How many recent orders to search for an order number (the API's largest page). */
const SEARCH_LIMIT = 50;

/** "order_N8xK2…" or "ORD-…": the characters an order reference can have. */
export const ORDER_REFERENCE = /^[A-Z0-9_-]{1,40}$/i;

/** The shopper's order with this reference, or null; `signedOut` when the session is over. */
export async function getMyOrder(
  orderNumber: string,
): Promise<{ order: OrderSummary | null; signedOut: boolean; message: string | null }> {
  const res: BuyerResult = await buyerApi(`/order/userorders?page=1&limit=${SEARCH_LIMIT}`);
  if (!res.ok) return { order: null, signedOut: res.signedOut, message: res.message };
  const match = asArray(res.data).find((o) => {
    const order = asRecord(o);
    return asString(order?.razorpayOrderId) === orderNumber || asString(order?.orderNumber) === orderNumber;
  });
  return { order: match ? parseOrder(match) : null, signedOut: false, message: null };
}

export type OrderPage = { orders: OrderSummary[]; total: number; totalPages: number; page: number };

/** One page of the shopper's orders, newest first (the API allows up to 50 a page). */
export async function getMyOrders(
  page = 1,
  limit = 10,
): Promise<({ ok: true } & OrderPage) | { ok: false; signedOut: boolean; message: string }> {
  const res = await buyerApi<unknown>(`/order/userorders?page=${page}&limit=${Math.min(limit, SEARCH_LIMIT)}`);
  if (!res.ok) return { ok: false, signedOut: res.signedOut, message: res.message };
  const orders = asArray(res.data).map(parseOrder).filter((o) => o !== null);
  const pagination = asRecord(res.pagination);
  const total = asNumber(pagination?.total) ?? orders.length;
  return {
    ok: true,
    orders,
    total,
    totalPages: Math.max(1, asNumber(pagination?.totalPages) ?? Math.ceil(total / limit)),
    page,
  };
}

/** How many recent orders to take delivery addresses from, and how many different addresses to offer. */
const ADDRESS_ORDERS = 20;
const MAX_SAVED_ADDRESSES = 4;

/**
 * Distinct, complete delivery addresses: the address book (default first), then those of the shopper's recent
 * orders, most recently used first. Empty when there are none or the API can't be read (checkout then shows the
 * address form on its own).
 */
export async function getSavedAddresses(): Promise<Address[]> {
  const [book, res] = await Promise.all([
    getAddressBook().catch(() => null),
    buyerApi(`/order/userorders?page=1&limit=${ADDRESS_ORDERS}`).catch(() => null),
  ]);
  const candidates = [
    ...(book?.ok ? book.addresses.map(toCheckoutAddress) : []),
    ...(res?.ok ? asArray(res.data).map((raw) => parseOrder(raw)?.address) : []),
  ];
  const seen = new Set<string>();
  const addresses: Address[] = [];
  for (const address of candidates) {
    if (!address || Object.keys(checkAddress(address)).length > 0) continue;
    const key = [address.firstName, address.phone, address.street, address.city, address.zipcode]
      .map((part) => part.trim().toLowerCase().replace(/\s+/g, " "))
      .join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    addresses.push(address);
    if (addresses.length === MAX_SAVED_ADDRESSES) break;
  }
  return addresses;
}

export function parseOrder(raw: unknown): OrderSummary | null {
  const o = asRecord(raw);
  const id = asString(o?._id) ?? asString(o?.id);
  const orderNumber = asString(o?.orderNumber) ?? asString(o?.razorpayOrderId);
  if (!o || !id || !orderNumber) return null;

  const address = asRecord(o.shippingAddress) ?? asRecord(o.address) ?? {};
  const text = (value: unknown) => asString(value) ?? "";
  // One payment record per order; prefer one that was settled if older orders hold several
  const payments = asArray(o.payments).map(asRecord).filter((p) => p !== null);
  const payment = payments.find((p) => asString(p.razorpayPaymentId)) ?? payments[0] ?? null;
  const label = (value: unknown) => {
    const size = asString(value);
    return size && size !== "Standard" ? size : null;
  };

  return {
    id,
    orderNumber,
    createdAt: asString(o.createdAt),
    deliveredAt: asString(o.deliveredAt),
    cancelledAt: asString(o.cancelledAt),
    items: asArray(o.items).flatMap((item, i) => {
      const line = asRecord(item);
      if (!line) return [];
      const product = line.productId;
      return [
        {
          id: asString(line._id) ?? String(i),
          productId: asString(product) ?? asString(asRecord(product)?._id),
          name: asString(line.name) ?? asString(asRecord(product)?.name) ?? "Product",
          label: label(line.size),
          cartLabel: asString(line.size) ?? "Standard",
          quantity: asNumber(line.quantity) ?? 1,
          unitPrice: asNumber(line.priceAtTimeOfPurchase) ?? 0,
          image: asString(asArray(line.image)[0]) ?? asString(asArray(asRecord(product)?.image)[0]),
        },
      ];
    }),
    subTotal: asNumber(o.subTotal) ?? 0,
    shippingCost: asNumber(o.shippingCost) ?? 0,
    discountAmount: asNumber(o.discountAmount) ?? 0,
    taxAmount: asNumber(o.taxAmount) ?? 0,
    grandTotal: asNumber(o.grandTotal) ?? asNumber(o.amount) ?? 0,
    coupon: asString(o.coupon),
    notes: asString(o.notes),
    address: {
      firstName: text(address.firstName),
      lastName: text(address.lastName),
      email: text(address.email),
      phone: text(address.phone),
      street: text(address.street),
      city: text(address.city),
      state: text(address.state),
      zipcode: text(address.zipcode),
      country: text(address.country),
    },
    fulfillmentStatus: asString(o.fulfillmentStatus) ?? asString(o.status) ?? "Pending",
    paymentStatus: asString(o.paymentStatus) ?? "Unpaid",
    payBy: asString(o.reservationExpiresAt),
    payment: payment
      ? {
          provider: asString(payment.paymentProvider) ?? "",
          method: asString(payment.paymentMethod) ?? "",
          status: asString(payment.status) ?? "",
          paymentId: asString(payment.razorpayPaymentId),
          amountRefunded: asNumber(payment.amountRefunded) ?? 0,
        }
      : null,
  };
}

/**
 * "Razorpay · UPI", for showing how an order was paid. `method` is as Razorpay reports it once paid (upi, card,
 * netbanking, wallet, …); older orders carry the API's former names (UPI, Credit_Card, NetBanking) or COD.
 */
export function paymentMethodName(provider: string, method: string): string {
  if (provider === "COD") return "Cash on delivery";
  const names: Record<string, string> = {
    upi: "UPI",
    card: "Card",
    credit_card: "Card",
    netbanking: "Netbanking",
    wallet: "Wallet",
    emi: "EMI",
    paylater: "Pay later",
  };
  const name = names[method.toLowerCase()];
  return `${provider || "Razorpay"}${name ? ` · ${name}` : ""}`;
}

/** An API status for display: "Refunded" → "Refunded", "SOME_STATUS" → "Some status". */
export const statusName = (status: string) => {
  const words = status.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
