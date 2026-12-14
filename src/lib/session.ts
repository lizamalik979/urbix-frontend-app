/**
 * The shopper's session on the server. The API's token is kept in an httpOnly cookie (set by the
 * `startSession` Server Action), so only server code can read it and send it to the API.
 *
 * Reading it reads the request: with Cache Components, call it only behind a <Suspense> boundary
 * or inside a Server Action.
 */

import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./session-cookie";

export { SESSION_COOKIE };

/** The API token of the signed-in shopper, or null when signed out. */
export async function getSessionToken(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE)?.value || null;
}
