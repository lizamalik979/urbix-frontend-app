"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { loadWishlist, setWishlisted } from "@/app/actions/account";
import { useCart } from "@/components/cart/CartProvider";
import { loginHref } from "@/lib/safe-next";

/**
 * The signed-in shopper's wishlist, for the whole site (mounted once in the root layout, inside CartProvider,
 * whose sign-in state it follows). The hearts on product cards read and change it here.
 *
 * Guests have no wishlist: a heart sends them to sign in and back to the same page.
 */

export type WishlistContextValue = {
  /**
   * False until the saved ids are known (hearts show as unsaved until then); stays false if they couldn't be
   * loaded. A heart tapped while they load waits for them.
   */
  ready: boolean;
  isSaved: (productId: string) => boolean;
  /** Save or unsave. Resolves to success; guests are sent to sign in instead. */
  toggle: (productId: string, name?: string) => Promise<boolean>;
  /** The product ids a call is in flight for. */
  pending: ReadonlySet<string>;
  count: number;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

const NONE: ReadonlySet<string> = new Set();

export function WishlistProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { ready: cartReady, signedIn, notify } = useCart();
  // The signed-in shopper's saved ids; guests have none (see `saved` below)
  const [ids, setIds] = useState<ReadonlySet<string>>(NONE);
  // True once the saved ids are known: loaded, or returned whole by a change. Stays false if the load failed.
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  // The latest ids, for toggles that run after an await (state in their closure may be stale)
  const idsRef = useRef<ReadonlySet<string>>(NONE);
  // Bumped when the shopper signs in or out (or the cart reloads): older answers are ignored
  const version = useRef(0);
  // Settles when the current load has finished (or failed); toggles wait for it
  const loadDone = useRef<Promise<void>>(Promise.resolve());
  // Changes in flight: only the last one to finish replaces the list with the server's
  const inFlight = useRef(0);

  // A different shopper (or none): forget the previous one's list
  const [shopper, setShopper] = useState(signedIn);
  if (shopper !== signedIn) {
    setShopper(signedIn);
    setIds(NONE);
    setLoaded(false);
  }

  const apply = useCallback((next: ReadonlySet<string>) => {
    idsRef.current = next;
    setIds(next);
  }, []);

  // Load the saved ids whenever the shopper signs in (the cart knows first)
  useEffect(() => {
    // Every run starts a new session, so a sign-out also drops answers still on their way
    const current = ++version.current;
    if (!cartReady || !signedIn) {
      idsRef.current = NONE;
      return;
    }
    let settle = () => {};
    loadDone.current = new Promise<void>((resolve) => (settle = resolve));
    loadWishlist()
      .then((res) => {
        if (current !== version.current) return;
        if (res.signedIn && res.ids) {
          apply(new Set(res.ids));
          setLoaded(true);
        }
        // ids null: the list couldn't be read, so it stays unknown (not empty)
      })
      .catch(() => {})
      .finally(() => settle());
    return settle;
  }, [cartReady, signedIn, apply]);

  const saved = signedIn ? ids : NONE;
  const ready = cartReady && (!signedIn || loaded);

  const toggle = useCallback(
    async (productId: string, name?: string) => {
      if (!signedIn) {
        router.push(loginHref(`${pathname}${window.location.search}`));
        return false;
      }
      const current = version.current;
      setPending((p) => new Set(p).add(productId));
      const done = () =>
        setPending((p) => {
          const next = new Set(p);
          next.delete(productId);
          return next;
        });

      // Decide from the loaded list, not the empty one shown while it loads
      await loadDone.current;
      if (current !== version.current) {
        done();
        return false;
      }
      const save = !idsRef.current.has(productId);
      const flip = (add: boolean) => {
        const next = new Set(idsRef.current);
        if (add) next.add(productId);
        else next.delete(productId);
        apply(next);
      };

      // Show the change at once; put it back if the API refuses
      flip(save);
      inFlight.current++;
      const res = await setWishlisted(productId, save).catch(() => null);
      inFlight.current--;
      done();
      if (current !== version.current) return false;

      if (res?.ok) {
        if (inFlight.current === 0) {
          apply(new Set(res.ids));
          setLoaded(true);
        }
        notify(`${name ?? "Item"} ${save ? "saved to" : "removed from"} your wishlist.`);
        return true;
      }
      flip(!save);
      if (res?.signedOut) {
        router.push(loginHref(`${pathname}${window.location.search}`));
        return false;
      }
      notify(res?.message ?? "We can't reach URBIX right now. Please try again in a moment.");
      return false;
    },
    [signedIn, pathname, router, notify, apply],
  );

  const value = useMemo<WishlistContextValue>(
    () => ({ ready, isSaved: (id) => saved.has(id), toggle, pending, count: saved.size }),
    [ready, saved, toggle, pending],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const value = useContext(WishlistContext);
  if (!value) throw new Error("useWishlist must be used inside <WishlistProvider>");
  return value;
}
