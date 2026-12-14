/**
 * The `next` search parameter carries shoppers back to where they were after signing in
 * (e.g. /login?next=/checkout?buy=…). Shared by server and client code.
 */

export const NEXT_PARAM = "next";

/**
 * `next` when it is a path on this site; null for anything that could lead elsewhere. Rejected: no leading "/",
 * a protocol-relative "//host", any backslash (browsers read "/\host" as "//host"), whitespace or control
 * characters (browsers drop tabs and newlines, so "/\t/host" becomes "//host"), and anything that resolves to
 * another origin.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (typeof next !== "string" || next.length === 0 || next.length > 2048) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  if (/[\s\u0000-\u001f\u007f]/.test(next)) return null;
  try {
    const base = "https://urbix.invalid";
    const url = new URL(next, base);
    if (url.origin !== base) return null;
  } catch {
    return null;
  }
  return next;
}

/** `path` with `next` added to its query when `next` is a safe path; `path` unchanged otherwise. */
export function withNext(path: string, next: string | null | undefined): string {
  const safe = safeNextPath(next);
  if (!safe) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${new URLSearchParams({ [NEXT_PARAM]: safe })}`;
}

/** The sign-in page, coming back to `next` afterwards. */
export const loginHref = (next: string) => withNext("/login", next);
