"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { withNext } from "@/lib/safe-next";
import { useNextPath } from "./AuthLink";

/**
 * When the shopper was sent here to finish something (e.g. "Buy now" while signed out), says so and offers the
 * other way in: sign in with an existing account, or create one. Both keep the `next` page.
 */
export function ContinueNotice({ page }: { page: "signin" | "signup" }) {
  return (
    <Suspense fallback={null}>
      <Notice page={page} />
    </Suspense>
  );
}

function Notice({ page }: { page: "signin" | "signup" }) {
  const next = useNextPath();
  if (!next || next === "/") return null;

  const toCheckout = next.startsWith("/checkout");
  const goal = toCheckout ? "check out" : "continue";
  const other = page === "signin" ? "/signup" : "/login";

  return (
    <section
      aria-labelledby="continue-notice"
      className="flex flex-col gap-3 rounded-[22px] border border-sand bg-ivory px-5 py-4"
    >
      <h2 id="continue-notice" className="flex items-center gap-2.5 text-[16px] font-semibold">
        <ShoppingBag size={20} className="shrink-0 text-rust" aria-hidden />
        {page === "signin" ? `Sign in or create an account to ${goal}` : `Create an account to ${goal}`}
      </h2>
      <p className="text-[15px] leading-normal">
        {page === "signin"
          ? "Already shop with URBIX? Sign in below. New here? Creating an account takes a minute, and you'll come straight back"
          : "Fill in the form below and you'll come straight back"}
        {toCheckout ? " to checkout." : " to where you were."}
      </p>
      <Link
        href={withNext(other, next)}
        className="flex items-center gap-2 self-start rounded-full border-[1.5px] border-rust bg-white px-5 py-2.5 text-[15px] font-semibold text-rust transition-colors hover:bg-rust hover:text-white"
      >
        {page === "signin" ? "Create an account" : "I already have an account"}
        <ArrowRight size={18} className="shrink-0" aria-hidden />
      </Link>
    </section>
  );
}
