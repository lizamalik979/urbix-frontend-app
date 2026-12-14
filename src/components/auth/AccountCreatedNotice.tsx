"use client";

import { CircleCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

/** Set on /login by the sign-up form once the account exists (e.g. /login?created=1). */
export const ACCOUNT_CREATED_PARAM = "created";

/** On the sign-in page right after sign-up: says the account was made and that the shopper signs in next. */
export function AccountCreatedNotice() {
  // The search parameters are only known in the browser
  return (
    <Suspense fallback={null}>
      <Notice />
    </Suspense>
  );
}

function Notice() {
  if (useSearchParams().get(ACCOUNT_CREATED_PARAM) !== "1") return null;
  return (
    <p
      role="status"
      className="flex items-start gap-2.5 rounded-[18px] border border-sand bg-ivory px-5 py-4 text-[15px] leading-normal"
    >
      <CircleCheck size={20} className="mt-px shrink-0 text-rust" aria-hidden />
      <span>
        <span className="font-semibold">Your account is ready.</span> Sign in with your email and password to
        continue.
      </span>
    </p>
  );
}
