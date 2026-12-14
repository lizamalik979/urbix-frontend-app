"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import {
  checkSavedAddress,
  cleanSavedAddress,
  NAME_MAX,
  type AddressInput,
  type SavedAddressField,
} from "@/lib/account";
import { getWishlistIds, parseIds } from "@/lib/account-api";
import { parseIndianMobile } from "@/lib/auth-api";
import { buyerApi } from "@/lib/buyer-api";
import { isProductId } from "@/lib/cart";
import { SESSION_COOKIE } from "@/lib/session";

/*
 * "My account" writes. Each action authorizes itself from the session cookie; a 401 clears it and comes back as
 * `signedOut: true`, and the caller sends the shopper to sign in.
 *
 *   POST /api/v1/user/wishlist/add | /remove        { productId }                → string[]
 *   POST /api/v1/user/addresses/add                 address fields               → SavedAddress[]
 *   POST /api/v1/user/addresses/update              { addressId, ...fields }     → SavedAddress[]
 *   POST /api/v1/user/addresses/delete | /default   { addressId }                → SavedAddress[]
 *   POST /api/v1/user/profile                       { name, phone }
 *
 * Address and profile changes re-render the page (`refresh()`), so it shows what the API now holds.
 */

type Failure = { ok: false; signedOut: boolean; message: string };

async function failure(res: { signedOut: boolean; message: string }): Promise<Failure> {
  if (res.signedOut) (await cookies()).delete(SESSION_COOKIE);
  return { ok: false, signedOut: res.signedOut, message: res.message };
}

const OBJECT_ID = /^[a-f\d]{24}$/i;

/* ------------------------------------------------------------- wishlist */

/** Saved product ids, or `signedIn: false` (guests have no wishlist). */
export async function loadWishlist(): Promise<{ signedIn: false } | { signedIn: true; ids: string[] | null }> {
  const res = await getWishlistIds();
  if (res.ok) return { signedIn: true, ids: res.ids };
  if (res.signedOut) {
    await failure(res);
    return { signedIn: false };
  }
  // Signed in, but the list couldn't be read: hearts stay as they are
  return { signedIn: true, ids: null };
}

/** Save (`saved: true`) or unsave a product. Resolves to the whole list of saved ids. */
export async function setWishlisted(productId: string, saved: boolean): Promise<{ ok: true; ids: string[] } | Failure> {
  if (!isProductId(productId)) return { ok: false, signedOut: false, message: "That product can't be saved." };
  const res = await buyerApi(`/user/wishlist/${saved ? "add" : "remove"}`, { body: { productId } });
  if (!res.ok) return failure(res);
  return { ok: true, ids: parseIds(res.data) };
}

/* --------------------------------------------------------- address book */

export type AddressResult =
  | { ok: true }
  | (Failure & { fieldErrors?: Partial<Record<SavedAddressField, string>> });

/** Add an address (`addressId` null) or replace one. */
export async function saveAddress(input: AddressInput, addressId: string | null): Promise<AddressResult> {
  if (addressId !== null && !OBJECT_ID.test(addressId)) {
    return { ok: false, signedOut: false, message: "That address can't be found. Reload the page and try again." };
  }
  const address = cleanSavedAddress(input ?? ({} as AddressInput));
  const fieldErrors = checkSavedAddress(address);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, signedOut: false, message: "Check the highlighted fields.", fieldErrors };
  }

  const res = await buyerApi(addressId ? "/user/addresses/update" : "/user/addresses/add", {
    body: addressId ? { addressId, ...address } : address,
  });
  if (!res.ok) return failure(res);
  refresh();
  return { ok: true };
}

export async function deleteAddress(addressId: string): Promise<{ ok: true } | Failure> {
  return addressCall("/user/addresses/delete", addressId);
}

export async function makeDefaultAddress(addressId: string): Promise<{ ok: true } | Failure> {
  return addressCall("/user/addresses/default", addressId);
}

async function addressCall(path: string, addressId: string): Promise<{ ok: true } | Failure> {
  if (!OBJECT_ID.test(addressId)) {
    return { ok: false, signedOut: false, message: "That address can't be found. Reload the page and try again." };
  }
  const res = await buyerApi(path, { body: { addressId } });
  if (!res.ok) return failure(res);
  refresh();
  return { ok: true };
}

/* -------------------------------------------------------------- profile */

export type ProfileResult = { ok: true } | (Failure & { fieldErrors?: { name?: string; phone?: string } });

/** Change the shopper's name and contact number (an empty number clears it). */
export async function updateProfile(input: { name: string; phone: string }): Promise<ProfileResult> {
  const name = String(input?.name ?? "").trim().replace(/\s+/g, " ");
  const rawPhone = String(input?.phone ?? "").trim();
  const phone = rawPhone ? parseIndianMobile(rawPhone) : "";

  const fieldErrors: { name?: string; phone?: string } = {};
  if (!name) fieldErrors.name = "Enter your name.";
  else if (name.length > NAME_MAX) fieldErrors.name = `Use at most ${NAME_MAX} characters.`;
  if (phone === null) fieldErrors.phone = "Enter a valid 10-digit Indian mobile number, or leave it empty.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, signedOut: false, message: "Check the highlighted fields.", fieldErrors };
  }

  const res = await buyerApi("/user/profile", { body: { name, phone } });
  if (!res.ok) return failure(res);
  refresh();
  return { ok: true };
}
