"use client";

import { useRouter } from "next/navigation";
import { startSession } from "@/app/actions/session";
import { useCart } from "@/components/cart/CartProvider";
import { NEXT_PARAM, safeNextPath } from "@/lib/safe-next";

/**
 * Store a freshly issued token, merge the guest cart into the shopper's server cart, then leave the auth pages:
 * to the page in the `next` search parameter (e.g. /login?next=/checkout) when it is a path on this site,
 * else home. Resolves to an error message on failure.
 */
export function useStartSession() {
  const router = useRouter();
  const { afterSignIn } = useCart();
  return async (token: string, remember = true): Promise<string | null> => {
    const result = await startSession(token, remember);
    if (!result.ok) return result.message ?? "We couldn't sign you in. Please try again.";
    await afterSignIn();
    router.replace(safeNextPath(new URLSearchParams(window.location.search).get(NEXT_PARAM)) ?? "/");
    router.refresh();
    return null;
  };
}
