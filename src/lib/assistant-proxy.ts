/**
 * Forwards a signed-in shopper's assistant calls (app/api/assistant/*) to the API's /api/v1/assistant routes,
 * adding their login token from the httpOnly cookie, which page scripts can't read. Server code only.
 *
 * Only signed-in shoppers come through here (see assistantUrl): the API rate-limits them per account. Guests call
 * the API directly, because it limits guests per IP and would see this server's IP for all of them.
 *
 * The API decides everything (limits, claiming a guest chat after login); this only passes requests and
 * responses through, streaming the chat's event stream as it arrives.
 */

import type { NextRequest } from "next/server";
import { API_URL } from "./auth-api";
import { CHAT_SESSION_HEADER } from "./assistant";
import { SESSION_COOKIE } from "./session-cookie";

const UNREACHABLE = {
  statusCode: 502,
  success: false,
  message: "We can't reach the assistant right now. Please try again in a moment.",
  errors: [{ code: "unreachable" }],
};

/** Response headers worth passing back: content type, and the rate limiter's retry hints. */
const PASS_HEADERS = ["content-type", "retry-after", "ratelimit", "ratelimit-policy", "ratelimit-reset"];

export async function forwardToAssistant(
  request: NextRequest,
  path: "/session" | "/chat",
  { body }: { body?: string } = {},
): Promise<Response> {
  const headers: Record<string, string> = { Accept: body === undefined ? "application/json" : "*/*" };
  const login = request.cookies.get(SESSION_COOKIE)?.value;
  if (login) headers.token = login;
  const chat = request.headers.get(CHAT_SESSION_HEADER);
  if (chat) headers[CHAT_SESSION_HEADER] = chat;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1/assistant${path}`, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      // The shopper closing the chat or pressing Stop ends the API's reply too
      signal: request.signal,
    });
  } catch {
    return Response.json(UNREACHABLE, { status: 502 });
  }

  const out = new Headers({ "Cache-Control": "private, no-store" });
  for (const name of PASS_HEADERS) {
    const value = res.headers.get(name);
    if (value) out.set(name, value);
  }
  if (out.get("content-type")?.startsWith("text/event-stream")) {
    out.set("Cache-Control", "no-cache, no-transform");
    // Ask proxies in front of this server not to buffer the stream
    out.set("X-Accel-Buffering", "no");
  }
  return new Response(res.body, { status: res.status, headers: out });
}
