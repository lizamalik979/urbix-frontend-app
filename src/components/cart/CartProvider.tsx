"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  checkGuestLine,
  getCartState,
  mergeGuestCart,
  setCartQuantity,
  type CartState,
} from "@/app/actions/cart";
import {
  cartCount,
  cartLines,
  displayLabel,
  GUEST_CART_KEY,
  lineQuantity,
  MAX_LINE_QUANTITY,
  normalizeCart,
  withLineQuantity,
  type Cart,
} from "@/lib/cart";
import { CartDrawer } from "./CartDrawer";
import { CartToast, type CartNotice } from "./CartToast";

/**
 * The shopper's cart, for the whole site (mounted once in the root layout).
 *
 * - Signed in: the server cart. Every call returns the whole cart, which replaces the local copy.
 * - Signed out: a guest cart in localStorage, same shape, so guests can shop before signing in.
 * - After sign-in (`afterSignIn`, called by the auth forms) the guest cart is merged into the server cart once,
 *   then cleared.
 *
 * Cart calls run one at a time, in order, so quick clicks can't overwrite each other.
 *
 * Adding an item opens the cart drawer, which then shows the confirmation; other confirmations and errors go to
 * the toast while the drawer is shut. The drawer shuts by itself when the page changes.
 */

type Mode = "loading" | "guest" | "server";

export type CartContextValue = {
  /** False until the first load has finished: the cart is unknown until then. */
  ready: boolean;
  signedIn: boolean;
  cart: Cart;
  /** Total units. */
  count: number;
  /** A cart call is in flight. */
  pending: boolean;
  /** The last error, in words for the shopper (often the API's own message). */
  error: string | null;
  /** Add `quantity` units of a product + variant label. `name` is used in the confirmation. Resolves to success. */
  addItem: (productId: string, label: string, quantity?: number, name?: string) => Promise<boolean>;
  /** Set a line's quantity; 0 removes it. Resolves to success. */
  setQuantity: (productId: string, label: string, quantity: number, name?: string) => Promise<boolean>;
  /** Reload the server cart (e.g. after an order removed the bought lines). */
  refresh: () => Promise<void>;
  /** Call right after sign-in: switches to the server cart and merges the guest cart into it. */
  afterSignIn: () => Promise<void>;
  /** Show a message in the cart's status area. */
  notify: (text: string) => void;
  clearError: () => void;
  /** The cart drawer is open. */
  drawerOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function readGuestCart(): Cart {
  try {
    return normalizeCart(JSON.parse(window.localStorage.getItem(GUEST_CART_KEY) ?? "{}"));
  } catch {
    return {};
  }
}

function writeGuestCart(cart: Cart) {
  try {
    if (cartLines(cart).length === 0) window.localStorage.removeItem(GUEST_CART_KEY);
    else window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
  } catch {
    // Storage full or blocked (private mode): the cart still works for this visit
  }
}

const itemName = (name: string | undefined, label: string) => {
  const shown = displayLabel(label);
  if (!name) return shown ? `“${shown}”` : "Item";
  return shown ? `${name} (${shown})` : name;
};

export function CartProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("loading");
  const [cart, setCartState] = useState<Cart>({});
  const [pendingCount, setPendingCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<CartNotice | null>(null);
  // The page the drawer was opened on; it counts as open only while that page is showing
  const pathname = usePathname();
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;

  // Read by queued tasks, which must see the latest values rather than those of the render that queued them
  const modeRef = useRef<Mode>("loading");
  const cartRef = useRef<Cart>({});
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const noticeId = useRef(0);

  const setCart = useCallback((next: Cart) => {
    cartRef.current = next;
    setCartState(next);
  }, []);

  const switchMode = useCallback((next: Mode) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const notify = useCallback((text: string, link = false) => {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, text, link });
  }, []);

  const openCart = useCallback(() => setDrawerPath(pathname), [pathname]);

  const closeCart = useCallback(() => {
    setDrawerPath(null);
    // What the drawer showed has been seen; don't repeat it in the toast
    setNotice(null);
    setError(null);
  }, []);

  /** Run `task` after every earlier cart call has finished. */
  const run = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const tracked = async () => {
      setPendingCount((n) => n + 1);
      try {
        return await task();
      } finally {
        setPendingCount((n) => n - 1);
      }
    };
    const result = queue.current.then(tracked, tracked);
    queue.current = result.catch(() => undefined);
    return result;
  }, []);

  const switchToGuest = useCallback(() => {
    switchMode("guest");
    setCart(readGuestCart());
  }, [setCart, switchMode]);

  /** Apply a cart state from the server; merges a waiting guest cart when there is one. */
  const applyState = useCallback(
    async (state: CartState, merge: boolean) => {
      if (!state.signedIn) return switchToGuest();
      switchMode("server");
      if (!state.cart) {
        setError(state.message);
        return;
      }
      setCart(state.cart);

      const guest = readGuestCart();
      if (!merge || cartLines(guest).length === 0) return;
      const merged = await mergeGuestCart(guest);
      if (!merged.signedIn) return switchToGuest();
      if (!merged.cart) {
        // Couldn't reach the server cart: keep the guest cart to merge on a later visit
        setError(merged.messages[0] ?? null);
        return;
      }
      writeGuestCart({});
      setCart(merged.cart);
      if (merged.messages.length > 0) setError(merged.messages.join(" "));
      else notify("We've added the items from your visit to your cart.", true);
    },
    [notify, setCart, switchMode, switchToGuest],
  );

  // First load: which cart applies, and merge a guest cart left over from before signing in
  useEffect(() => {
    void run(async () => applyState(await getCartState(), true)).catch(() => {
      // Server Action failed (offline, deploy in progress): shop with the guest cart for now
      switchToGuest();
    });
  }, [applyState, run, switchToGuest]);

  // Keep a guest cart in step across tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === GUEST_CART_KEY && modeRef.current === "guest") setCart(readGuestCart());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [setCart]);

  const changeLine = useCallback(
    (
      productId: string,
      label: string,
      target: (existing: number) => number,
      confirm: (qty: number) => string,
      /** Open the drawer to confirm (adding), rather than showing the toast. */
      showDrawer = false,
    ) =>
      run(async () => {
        const done = (text: string, added: boolean) => {
          if (showDrawer) {
            notify(text);
            openCart();
          } else notify(text, added);
        };
        setError(null);
        const existing = lineQuantity(cartRef.current, productId, label);
        const quantity = target(existing);
        if (quantity > MAX_LINE_QUANTITY) {
          setError(`You can order up to ${MAX_LINE_QUANTITY} of one item.`);
          return false;
        }

        if (modeRef.current === "server") {
          const res = await setCartQuantity(productId, label, quantity);
          if (res.ok) {
            setCart(res.cart);
            done(confirm(quantity), quantity > existing);
            return true;
          }
          if (res.signedIn) {
            setError(res.message);
            return false;
          }
          // The session ended: carry on with the guest cart
          switchToGuest();
        }

        const guestExisting = lineQuantity(cartRef.current, productId, label);
        const guestQuantity = target(guestExisting);
        if (guestQuantity > 0) {
          const check = await checkGuestLine(productId, label, guestQuantity);
          if (!check.ok) {
            setError(check.message);
            return false;
          }
        }
        const next = withLineQuantity(readGuestCart(), productId, label, guestQuantity);
        writeGuestCart(next);
        setCart(next);
        done(confirm(guestQuantity), guestQuantity > guestExisting);
        return true;
      }).catch(() => {
        setError("We couldn't update your cart. Check your connection and try again.");
        return false;
      }),
    [notify, openCart, run, setCart, switchToGuest],
  );

  const addItem = useCallback(
    (productId: string, label: string, quantity = 1, name?: string) => {
      const qty = Math.max(1, Math.floor(quantity));
      return changeLine(
        productId,
        label,
        (existing) => existing + qty,
        () => `${qty > 1 ? `${qty} × ` : ""}${itemName(name, label)} added to your cart`,
        true,
      );
    },
    [changeLine],
  );

  const setQuantity = useCallback(
    (productId: string, label: string, quantity: number, name?: string) => {
      const qty = Math.max(0, Math.floor(quantity));
      return changeLine(
        productId,
        label,
        () => qty,
        (q) => (q === 0 ? `Removed ${itemName(name, label)} from your cart.` : `${itemName(name, label)}: quantity ${q}.`),
      );
    },
    [changeLine],
  );

  const refresh = useCallback(
    () => run(async () => applyState(await getCartState(), false)).catch(() => undefined),
    [applyState, run],
  );

  const afterSignIn = useCallback(
    () => run(async () => applyState(await getCartState(), true)).catch(() => undefined),
    [applyState, run],
  );

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<CartContextValue>(
    () => ({
      ready: mode !== "loading",
      signedIn: mode === "server",
      cart,
      count: cartCount(cart),
      pending: pendingCount > 0,
      error,
      addItem,
      setQuantity,
      refresh,
      afterSignIn,
      notify: (text: string) => notify(text),
      clearError,
      drawerOpen,
      openCart,
      closeCart,
    }),
    [
      mode,
      cart,
      pendingCount,
      error,
      addItem,
      setQuantity,
      refresh,
      afterSignIn,
      notify,
      clearError,
      drawerOpen,
      openCart,
      closeCart,
    ],
  );

  return (
    <CartContext value={value}>
      {children}
      <CartDrawer notice={drawerOpen ? notice : null} error={drawerOpen ? error : null} />
      <CartToast
        notice={drawerOpen ? null : notice}
        error={drawerOpen ? null : error}
        onDismissNotice={() => setNotice(null)}
        onDismissError={clearError}
      />
    </CartContext>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
