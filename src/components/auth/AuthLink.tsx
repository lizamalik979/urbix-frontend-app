"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ComponentProps } from "react";
import { NEXT_PARAM, safeNextPath, withNext } from "@/lib/safe-next";

type AuthLinkProps = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

/**
 * A link between the sign-in, sign-up and password pages that keeps the `next` page, so the shopper still
 * lands there after whichever way they sign in.
 */
export function AuthLink(props: AuthLinkProps) {
  // The search parameters are only known in the browser: until then, the plain link
  return (
    <Suspense fallback={<Link {...props} />}>
      <LinkWithNext {...props} />
    </Suspense>
  );
}

function LinkWithNext({ href, ...props }: AuthLinkProps) {
  const next = useSearchParams().get(NEXT_PARAM);
  return <Link {...props} href={withNext(href, next)} />;
}

/** The `next` page when it is a safe path on this site; null otherwise. Use inside <Suspense>. */
export function useNextPath(): string | null {
  return safeNextPath(useSearchParams().get(NEXT_PARAM));
}
