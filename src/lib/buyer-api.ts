/**
 * Server-side calls to the URBIX API on behalf of the signed-in shopper: cart, profile, checkout, coupons,
 * payment verification and orders. The API token lives in the httpOnly `urbix_token` cookie (see session.ts),
 * so only server code (Server Actions and Server Components behind <Suspense>) can make these calls.
 *
 * Every call resolves to a result instead of throwing. A 401 means the token expired or was revoked: callers
 * treat it as "signed out" (Server Actions also clear the cookie, see app/actions/cart.ts).
 */

import { API_URL } from "./auth-api";
import { asRecord, asString } from "./json";
import { getSessionToken } from "./session";

export type BuyerResult<T = unknown> =
  | { ok: true; status: number; data: T; message: string; pagination?: unknown }
  | { ok: false; status: number; message: string; signedOut: boolean };

export const UNREACHABLE = "We can't reach URBIX right now. Please try again in a moment.";
export const SIGNED_OUT = "Your session has ended. Please sign in again.";

type CallOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  headers?: Record<string, string>;
  /** Use this token instead of the session cookie's (e.g. right after sign-in). */
  token?: string | null;
};

/** Calls `/api/v1${path}` with the shopper's token. Status 0 = the API couldn't be reached. */
export async function buyerApi<T = unknown>(path: string, options: CallOptions = {}): Promise<BuyerResult<T>> {
  const token = options.token === undefined ? await getSessionToken() : options.token;
  if (!token) return { ok: false, status: 401, message: SIGNED_OUT, signedOut: true };

  const method = options.method ?? (options.body === undefined ? "GET" : "POST");
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(method === "POST" && { "Content-Type": "application/json" }),
      ...options.headers,
      token,
    },
    body: method === "POST" ? JSON.stringify(options.body ?? {}) : undefined,
    cache: "no-store",
  }).catch(() => null);
  if (!res) return { ok: false, status: 0, message: UNREACHABLE, signedOut: false };

  const json = asRecord(await res.json().catch(() => null));
  const message = asString(json?.message) ?? "";
  if (res.ok) return { ok: true, status: res.status, data: (json?.data ?? null) as T, message, pagination: json?.pagination };
  if (res.status === 401) return { ok: false, status: 401, message: SIGNED_OUT, signedOut: true };
  return {
    ok: false,
    status: res.status,
    message: message || "Something went wrong. Please try again.",
    signedOut: false,
  };
}
