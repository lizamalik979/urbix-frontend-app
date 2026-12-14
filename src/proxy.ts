import { NextResponse, type NextRequest } from "next/server";
import { withNext } from "@/lib/safe-next";
import { SESSION_COOKIE } from "@/lib/session-cookie";

/**
 * Checkout and the account pages need a session: without the session cookie, send the shopper to sign in and
 * back to the same URL afterwards, before anything renders. A cookie whose token has expired gets through here;
 * the pages then redirect the same way when the API answers 401.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.get(SESSION_COOKIE)?.value) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(withNext("/login", `${pathname}${search}`), request.url));
}

export const config = {
  matcher: ["/checkout", "/checkout/:path*", "/account", "/account/:path*"],
};
