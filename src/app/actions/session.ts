"use server";

import { cookies } from "next/headers";
import { API_URL } from "@/lib/auth-api";
import { buyerApi } from "@/lib/buyer-api";
import { SESSION_COOKIE } from "@/lib/session";

// ("use server" files may only export async functions)
const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // matches the API's default JWT_TOKEN_EXPIRE (7d)

/**
 * Store the token the API issued at sign-in in an httpOnly cookie, so page scripts never
 * hold it. The token is checked with the API first, so this can't be used to plant an arbitrary cookie.
 * `remember: false` ("Keep me signed in" unticked) makes it a browser-session cookie.
 */
export async function startSession(token: string, remember: boolean): Promise<{ ok: boolean; message?: string }> {
  if (typeof token !== "string" || !token || token.length > 4096) {
    return { ok: false, message: "We couldn't sign you in. Please try again." };
  }

  const res = await fetch(`${API_URL}/api/v1/user/profile`, {
    headers: { token },
    cache: "no-store",
  }).catch(() => null);
  if (!res?.ok) {
    return { ok: false, message: "We couldn't start your session. Please sign in again." };
  }

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(remember && { maxAge: SESSION_MAX_AGE }),
  });
  return { ok: true };
}

/** Sign out: revoke the token at the API (best effort; it expires on its own anyway) and clear the cookie. */
export async function endSession(): Promise<void> {
  await buyerApi("/user/logout", { body: {} });
  (await cookies()).delete(SESSION_COOKIE);
}
