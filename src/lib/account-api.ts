/**
 * Server-side reads for the "My account" pages, on behalf of the signed-in shopper (token in the httpOnly
 * cookie, see buyer-api.ts). Render callers inside <Suspense>.
 *
 * Endpoints used:
 *   GET /api/v1/user/profile        { name, email, phone, createdAt, … }
 *   GET /api/v1/user/addresses      SavedAddress[] default first
 *   GET /api/v1/user/wishlist       Product[] newest saved first
 *   GET /api/v1/user/wishlist/ids   string[]
 *
 * Results say `signedOut: true` when the session is over, so pages can send the shopper to sign in.
 * Client Components may import the types only.
 */

import { ADDRESS_LABELS, type AddressLabel, type Profile, type SavedAddress } from "./account";
import { buyerApi } from "./buyer-api";
import type { CatalogProduct } from "./catalog";
import { normalizeProduct } from "./catalog-api";
import { asArray, asRecord, asString } from "./json";

export type Failure = { ok: false; signedOut: boolean; message: string };

const fail = (res: { signedOut: boolean; message: string }): Failure => ({
  ok: false,
  signedOut: res.signedOut,
  message: res.message,
});

export async function getProfile(): Promise<{ ok: true; profile: Profile } | Failure> {
  const res = await buyerApi("/user/profile");
  if (!res.ok) return fail(res);
  const user = asRecord(res.data);
  const email = asString(user?.email) ?? "";
  return {
    ok: true,
    profile: {
      name: asString(user?.name) ?? email,
      email,
      phone: asString(user?.phone) ?? asString(user?.mobile) ?? "",
      createdAt: asString(user?.createdAt),
    },
  };
}

export async function getAddressBook(): Promise<{ ok: true; addresses: SavedAddress[] } | Failure> {
  const res = await buyerApi("/user/addresses");
  if (!res.ok) return fail(res);
  return { ok: true, addresses: parseAddresses(res.data) };
}

export async function getWishlist(): Promise<{ ok: true; products: CatalogProduct[] } | Failure> {
  const res = await buyerApi("/user/wishlist");
  if (!res.ok) return fail(res);
  return { ok: true, products: asArray(res.data).map((p) => normalizeProduct(p)).filter((p) => p !== null) };
}

export async function getWishlistIds(): Promise<{ ok: true; ids: string[] } | Failure> {
  const res = await buyerApi("/user/wishlist/ids");
  if (!res.ok) return fail(res);
  return { ok: true, ids: parseIds(res.data) };
}

/* -------------------------------------------------------------- mapping */

export function parseIds(raw: unknown): string[] {
  return asArray(raw).map(asString).filter((id) => id !== null);
}

export function parseAddresses(raw: unknown): SavedAddress[] {
  return asArray(raw).flatMap((item) => {
    const a = asRecord(item);
    const id = asString(a?.id) ?? asString(a?._id);
    if (!a || !id) return [];
    const text = (value: unknown) => asString(value) ?? "";
    const label = asString(a.label);
    return [
      {
        id,
        label: ADDRESS_LABELS.includes(label as AddressLabel) ? (label as AddressLabel) : "Other",
        firstName: text(a.firstName),
        lastName: text(a.lastName),
        phone: text(a.phone),
        street: text(a.street),
        city: text(a.city),
        state: text(a.state),
        zipcode: text(a.zipcode),
        country: text(a.country) || "India",
        isDefault: a.isDefault === true,
      },
    ];
  });
}
