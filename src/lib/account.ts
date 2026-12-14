/**
 * "My account" shapes and rules shared by the account pages (server), their forms (client) and their Server
 * Actions. The API's address book rules (forever-backend, POST /user/addresses/add): required firstName,
 * phone, street, city, state and a 6-digit zipcode; label Home, Work or Other; at most 10 addresses.
 */

import { checkAddress, cleanAddress, type Address, type AddressField } from "./checkout";
import type { OrderSummary } from "./order-api";

export const ACCOUNT_PATH = "/account";

/** The account pages, in sidebar order. */
export const ACCOUNT_NAV = [
  { href: ACCOUNT_PATH, label: "Overview" },
  { href: `${ACCOUNT_PATH}/orders`, label: "My orders" },
  { href: `${ACCOUNT_PATH}/addresses`, label: "Saved addresses" },
  { href: `${ACCOUNT_PATH}/wishlist`, label: "Wishlist" },
  { href: `${ACCOUNT_PATH}/profile`, label: "Profile" },
] as const;

/* ------------------------------------------------------------- profile */

export type Profile = {
  name: string;
  email: string;
  phone: string;
  /** ISO date the account was created. */
  createdAt: string | null;
};

export const NAME_MAX = 100;

/** Up to two initials ("Priya Sharma" → "PS"), whole characters so accented letters stay intact. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = [words[0], words.length > 1 ? words.at(-1) : undefined]
    .map((word) => Array.from(word ?? "")[0])
    .filter(Boolean);
  return letters.length > 0 ? letters.join("").toLocaleUpperCase() : "?";
}

export const firstNameOf = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** "9876543210" → "+91 98765 43210"; anything else as typed. */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  return /^\d{10}$/.test(digits) ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone;
}

/* ------------------------------------------------------- address book */

export const ADDRESS_LABELS = ["Home", "Work", "Other"] as const;
export type AddressLabel = (typeof ADDRESS_LABELS)[number];
export const MAX_ADDRESSES = 10;

/** An address book entry. Checkout uses the same fields, with `email` left empty. */
export type SavedAddress = Omit<Address, "email"> & { id: string; label: AddressLabel; isDefault: boolean };

/** What the address form edits. */
export type AddressInput = Omit<SavedAddress, "id">;

export type SavedAddressField = Exclude<AddressField, "email">;

export const toCheckoutAddress = (a: Omit<SavedAddress, "id" | "label" | "isDefault">): Address => ({
  firstName: a.firstName,
  lastName: a.lastName,
  email: "",
  phone: a.phone,
  street: a.street,
  city: a.city,
  state: a.state,
  zipcode: a.zipcode,
  country: a.country,
});

/** Field → message for every problem; empty when the API will accept it. Same rules as checkout's address. */
export function checkSavedAddress(input: AddressInput): Partial<Record<SavedAddressField, string>> {
  const errors: Partial<Record<AddressField, string>> = checkAddress(toCheckoutAddress(input));
  delete errors.email;
  return errors;
}

/** The address as the API should receive it: trimmed, the mobile number as 10 digits, a known label. */
export function cleanSavedAddress(input: AddressInput): AddressInput {
  const a = cleanAddress(toCheckoutAddress(input));
  return {
    label: ADDRESS_LABELS.includes(input.label) ? input.label : "Home",
    firstName: a.firstName,
    lastName: a.lastName,
    phone: a.phone,
    street: a.street,
    city: a.city,
    state: a.state,
    zipcode: a.zipcode,
    country: a.country,
    isDefault: input.isDefault === true,
  };
}

/** "Flat 402, Carter Road, Mumbai, Maharashtra 400050". */
export function addressLine(a: Pick<Address, "street" | "city" | "state" | "zipcode">): string {
  return [a.street, a.city, [a.state, a.zipcode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

/* --------------------------------------------------------------- orders */

/**
 * The stages of a placed order, in the API's order (its ORDER_STAGES, without "Cancelled", which can end the
 * order at any stage before "Delivered"). An order starts at "Pending" while it waits for payment, which isn't a
 * stage: paying it (or the store, for older cash-on-delivery orders) moves it to "Placed".
 */
export const ORDER_STEPS = [
  { status: "Placed", label: "Order placed" },
  { status: "Processing", label: "Processing" },
  { status: "Shipped", label: "Shipped" },
  { status: "Delivered", label: "Delivered" },
] as const;

/** The shopper-facing name of an order's stage: "Order placed", "Processing", …, "Cancelled". */
export function stageLabel(status: string): string {
  if (status === "Cancelled") return "Cancelled";
  return ORDER_STEPS.find((step) => step.status === status)?.label ?? status;
}

/** Index of the order's current step in ORDER_STEPS; -1 for orders still pending payment, cancelled (or unknown). */
export function orderStep(order: Pick<OrderSummary, "fulfillmentStatus">): number {
  return ORDER_STEPS.findIndex((step) => step.status === order.fulfillmentStatus);
}

/** An online order nobody has paid for yet: it isn't on its way, it's waiting for payment. */
export function isAwaitingPayment(order: Pick<OrderSummary, "payment" | "paymentStatus" | "fulfillmentStatus">) {
  return (
    order.fulfillmentStatus !== "Cancelled" && order.payment?.provider !== "COD" && order.paymentStatus === "Unpaid"
  );
}

/** Still to arrive: placed (and paid, unless cash on delivery) but not delivered or cancelled. */
export function isActiveOrder(order: OrderSummary): boolean {
  const step = orderStep(order);
  return step >= 0 && step < ORDER_STEPS.length - 1 && !isAwaitingPayment(order);
}

const IST = "Asia/Kolkata";

/** "28 Nov 2026". */
export function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: IST });
}

/** "4 Dec, 6:10 PM". */
export function formatDateTime(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date
    .toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: IST })
    .replace(/\b(am|pm)\b/, (m) => m.toUpperCase());
}

/** "28 Nov 2026, 6:10 PM": an exact moment, such as when an order was placed (Indian time). */
export function formatTimestamp(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date
    .toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: IST,
    })
    .replace(/\b(am|pm)\b/, (m) => m.toUpperCase());
}

/** "March 2025". */
export function formatMonthYear(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: IST });
}

/** Where an order's details are shown. */
export const orderHref = (orderNumber: string) => `${ACCOUNT_PATH}/orders/${encodeURIComponent(orderNumber)}`;
