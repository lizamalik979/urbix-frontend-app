import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ACCOUNT_PATH } from "@/lib/account";
import { AccountNav } from "./AccountNav";

/**
 * Frame of every account page: breadcrumb, an optional full-width banner (the overview's profile banner), then
 * the sidebar beside the page's sections.
 */
export function AccountShell({
  crumb,
  banner,
  children,
}: {
  /** The page's name in the breadcrumb, after "My account"; omit on the overview. */
  crumb?: string;
  banner?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="page-container flex flex-col gap-8 pt-6 pb-20">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-[14px]">
          <li>
            <Link href="/" className="hover:text-rust">
              Home
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            {crumb ? (
              <Link href={ACCOUNT_PATH} className="hover:text-rust">
                My account
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold">
                My account
              </span>
            )}
          </li>
          {crumb && (
            <>
              <li aria-hidden>/</li>
              <li aria-current="page" className="font-semibold">
                {crumb}
              </li>
            </>
          )}
        </ol>
      </nav>
      {banner}
      <div className="grid gap-8 lg:grid-cols-[304px_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0 lg:sticky lg:top-[200px]">
          <AccountNav />
        </div>
        <div className="flex min-w-0 flex-col gap-11">{children}</div>
      </div>
    </div>
  );
}

/** Eyebrow + rule + 32px title, with an optional action on the right ("Section header" in the design). */
export function AccountSectionHeading({
  eyebrow,
  title,
  id,
  action,
  as: Heading = "h2",
}: {
  eyebrow: string;
  title: string;
  id?: string;
  action?: ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <p className="flex items-center gap-4 text-[14px] font-bold tracking-[2.8px]">
          {eyebrow}
          <span aria-hidden className="h-px w-[90px] bg-espresso" />
        </p>
        <Heading id={id} className="font-display text-[28px] font-semibold tracking-[-0.64px] md:text-[32px]">
          {title}
        </Heading>
      </div>
      {action}
    </div>
  );
}

/** Outlined pill link with an arrow ("View all orders", "Shop all"). */
export function OutlineLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-espresso px-6 py-3 text-[16px] font-semibold transition-colors hover:bg-espresso hover:text-white"
    >
      {children}
      <ArrowRight size={18} aria-hidden className="shrink-0" />
    </Link>
  );
}

/** A friendly message where a section has nothing to show yet, with an optional way forward. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[22px] bg-ivory px-[30px] py-7">
      <p className="font-display text-[22px] font-semibold">{title}</p>
      <p className="text-[15px]">{body}</p>
      {action}
    </div>
  );
}

/** Placeholder blocks while an account page's data loads. */
export function AccountSkeleton({ label }: { label: string }) {
  const block = "animate-pulse rounded-[22px] bg-ivory";
  return (
    <div aria-busy aria-label={label} className="flex flex-col gap-6">
      <div className={`h-16 w-1/2 ${block}`} />
      <div className={`h-[200px] ${block}`} />
      <div className={`h-[200px] ${block}`} />
    </div>
  );
}
