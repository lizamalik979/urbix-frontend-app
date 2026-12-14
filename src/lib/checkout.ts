/**
 * Checkout shapes and form rules, shared by the checkout page (client) and its Server Actions, so both check
 * the address the same way. The API's own rules (forever-backend, POST /order/checkout): required firstName,
 * phone, street, city, state, zipcode; country defaults to India.
 */

import { isEmail, parseIndianMobile } from "./auth-api";
import type { CartLineRef } from "./cart";

export type Address = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zipcode: string;
  country: string;
};

export type AddressField = keyof Address;

export const DEFAULT_COUNTRY = "India";

export const EMPTY_ADDRESS: Address = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  zipcode: "",
  country: DEFAULT_COUNTRY,
};

/** Longest value the form accepts per field. */
export const FIELD_MAX: Record<AddressField, number> = {
  firstName: 60,
  lastName: 60,
  email: 120,
  phone: 20,
  street: 200,
  city: 80,
  state: 80,
  zipcode: 6,
  country: 60,
};

export const NOTES_MAX = 500;

const PIN_CODE = /^\d{6}$/;

/** Field → message for every problem in the address; empty when the API will accept it. */
export function checkAddress(address: Address): Partial<Record<AddressField, string>> {
  const errors: Partial<Record<AddressField, string>> = {};
  const value = (field: AddressField) => address[field].trim();

  if (!value("firstName")) errors.firstName = "Enter your first name.";
  if (!value("phone")) errors.phone = "Enter a mobile number for delivery updates.";
  else if (!parseIndianMobile(value("phone"))) errors.phone = "Enter a valid 10-digit Indian mobile number.";
  if (value("email") && !isEmail(value("email"))) errors.email = "Enter a valid email address, or leave it empty.";
  if (!value("street")) errors.street = "Enter your house number and street.";
  if (!value("city")) errors.city = "Enter your city.";
  if (!value("state")) errors.state = "Enter your state.";
  if (!value("zipcode")) errors.zipcode = "Enter your PIN code.";
  else if (!PIN_CODE.test(value("zipcode"))) errors.zipcode = "Enter a 6-digit PIN code.";
  if (!value("country")) errors.country = "Enter your country.";

  for (const field of Object.keys(FIELD_MAX) as AddressField[]) {
    if (!errors[field] && value(field).length > FIELD_MAX[field]) {
      errors[field] = `Use at most ${FIELD_MAX[field]} characters.`;
    }
  }
  return errors;
}

/** The address as the API should receive it: trimmed, the mobile number as 10 digits. */
export function cleanAddress(address: Address): Address {
  const trimmed = Object.fromEntries(
    (Object.keys(EMPTY_ADDRESS) as AddressField[]).map((field) => [field, String(address[field] ?? "").trim()]),
  ) as Address;
  return { ...trimmed, phone: parseIndianMobile(trimmed.phone) ?? trimmed.phone, country: trimmed.country || DEFAULT_COUNTRY };
}

/** What checkout buys: the server cart, or one product + variant from "Buy now". */
export type CheckoutSource = { kind: "cart" } | { kind: "buy"; line: CartLineRef };

/** Search parameters of a "Buy now" checkout: /checkout?buy=<productId>&variant=<label>&qty=<n>. */
export function buyNowHref(productId: string, label: string, quantity: number): string {
  return `/checkout?${new URLSearchParams({ buy: productId, variant: label, qty: String(quantity) })}`;
}

/** Razorpay's checkout script. */
export const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
