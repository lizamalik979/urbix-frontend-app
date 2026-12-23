"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { endSession } from "@/app/actions/session";
import { useCart } from "@/components/cart/CartProvider";
import { ACCOUNT_NAV, ACCOUNT_PATH } from "@/lib/account";

/** The account pages' sidebar ("MY ACCOUNT"): a column on large screens, a scrolling row of pills below that. */
export function AccountNav() {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    href === ACCOUNT_PATH ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      aria-label="My account"
      className="relative flex gap-1.5 overflow-x-auto rounded-[22px] border border-sand bg-white p-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:p-4"
    >
      <p className="hidden pt-1.5 pb-2 pl-[18px] text-[12px] font-bold tracking-[1.92px] lg:block">MY ACCOUNT</p>
      {ACCOUNT_NAV.map((item) => {
        const current = isCurrent(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={`flex h-[50px] shrink-0 items-center gap-3.5 rounded-full px-[18px] text-[16px] transition-colors ${
              current ? "bg-sand font-semibold text-rust" : "font-medium hover:bg-ivory"
            }`}
          >
            <span aria-hidden className={`size-2 shrink-0 rounded-full ${current ? "bg-rust" : "bg-sand"}`} />
            {item.label}
          </Link>
        );
      })}
      <span aria-hidden className="hidden h-px bg-sand lg:my-0.5 lg:block" />
      <LogOutButton />
    </nav>
  );
}

/** Signs out, switches the cart back to the guest cart and returns to the homepage. */
function LogOutButton() {
  const router = useRouter();
  const { refresh: refreshCart } = useCart();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await endSession();
    } catch {
      // Couldn't reach the server: the session is still there, so stay signed in
      setSigningOut(false);
      return;
    }
    // With the cookie gone the cart falls back to the guest cart, and the refreshed header to "Account"
    await refreshCart();
    router.replace("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={signingOut}
      className="flex h-[50px] shrink-0 items-center gap-3 rounded-full px-[18px] text-left text-[16px] font-semibold text-rust transition-colors hover:bg-ivory disabled:opacity-60"
    >
      <LogOut size={20} aria-hidden className="shrink-0" />
      {signingOut ? "Logging out…" : "Log out"}
    </button>
  );
}
