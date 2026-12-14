import { UserRound } from "lucide-react";
import Link from "next/link";
import { ACCOUNT_PATH, firstNameOf } from "@/lib/account";
import { buyerApi } from "@/lib/buyer-api";
import { asRecord, asString } from "@/lib/json";

/**
 * The header's account control. It always leads to the account dashboard: signed-in shoppers see their initial
 * and go straight there; anyone else signs in first and lands there afterwards. Reads the session cookie, so
 * render it inside <Suspense> with <AccountLink /> as the fallback.
 */
export async function AccountMenu({ current = false }: { current?: boolean }) {
  const profile = await buyerApi("/user/profile");
  const user = profile.ok ? asRecord(profile.data) : null;
  const email = asString(user?.email);
  // Signed out, session expired, or the API couldn't be reached
  if (!email) return <AccountLink current={current} />;
  const name = asString(user?.name) ?? email;

  return (
    <Link
      href={ACCOUNT_PATH}
      aria-current={current ? "page" : undefined}
      aria-label={`Your account (${name})`}
      className={`flex items-center gap-2 text-[15px] leading-[22.5px] font-semibold transition-colors hover:text-rust ${
        current ? "text-rust" : ""
      }`}
    >
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-rust text-[14px] font-semibold text-white"
      >
        {Array.from(firstNameOf(name))[0]?.toLocaleUpperCase() ?? "?"}
      </span>
      <span className="hidden sm:inline">Account</span>
    </Link>
  );
}

/**
 * Shown while signed out (and while the session loads). Opens the dashboard too: Proxy (src/proxy.ts) sends
 * anyone without a session to sign in first and back to the dashboard afterwards.
 */
export function AccountLink({ current = false }: { current?: boolean }) {
  return (
    <Link
      href={ACCOUNT_PATH}
      className={`flex items-center gap-2 text-[15px] leading-[22.5px] font-semibold transition-colors hover:text-rust ${
        current ? "text-rust" : ""
      }`}
    >
      <UserRound size={22} strokeWidth={1.8} className="shrink-0" />
      <span className="hidden sm:inline">Account</span>
    </Link>
  );
}
