/**
 * Client for the URBIX API's auth routes (forever-backend, /api/v1/user).
 *
 * The browser calls the API directly, with credentials, as the API expects: its per-IP and per-device
 * login limits rely on seeing the shopper's own connection and cookies. The session token it returns
 * is then handed to the `startSession` Server Action, which keeps it in an httpOnly cookie.
 */

// Must be read as a literal `process.env.NEXT_PUBLIC_API_URL`: Next.js only inlines that form into browser code.
const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
if (!apiUrl) throw new Error("NEXT_PUBLIC_API_URL is not set.");

export const API_URL = apiUrl.replace(/\/+$/, "");
const USER_API = `${API_URL}/api/v1/user`;

export type ApiResult<T> =
  | { ok: true; data: T; message: string }
  | { ok: false; status: number; message: string };

/** A session token, or a pending second step for accounts with 2FA turned on. */
export type LoginData = string | { requires2FA: true; tempToken: string };

async function post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(`${USER_API}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      credentials: "include",
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, status: 0, message: "We can't reach URBIX right now. Check your connection and try again." };
  }

  const json = (await res.json().catch(() => null)) as { data?: T; message?: string } | null;
  if (!res.ok || !json) {
    return { ok: false, status: res.status, message: json?.message || "Something went wrong. Please try again." };
  }
  return { ok: true, data: json.data as T, message: json.message ?? "" };
}

/** The API's password rules (forever-backend utils/passwordPolicy.ts). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const PASSWORD_HINT = `At least ${PASSWORD_MIN} characters, with upper- and lowercase letters, a number and a symbol.`;

export type SignupDetails = {
  name: string;
  email: string;
  /** Optional contact number for deliveries. */
  mobile?: string;
  password: string;
};

export const authApi = {
  /** Create the account. Returns a session token (the sign-up form revokes it: new accounts then sign in). */
  register: ({ mobile, ...details }: SignupDetails) => post<string>("/register", { ...details, ...(mobile && { mobile }) }),

  /** Revoke a session token. */
  logout: (token: string) => post<Record<string, never>>("/logout", {}, { token }),

  loginWithPassword: (email: string, password: string) => post<LoginData>("/login", { email, password }),

  verifyTwoFactor: (tempToken: string, code: string, isBackupCode = false) =>
    post<string>("/2fa/verify-login", { tempToken, code, isBackupCode }),

  /** Email a reset link. The API answers the same whether or not the account exists. */
  forgotPassword: (email: string) => post<Record<string, never>>("/password/forgot", { email }),

  /** Set a new password with the token from the emailed link. Doesn't sign in: the user logs in again. */
  resetPassword: (token: string, password: string) =>
    post<Record<string, never>>("/password/reset", { token, password }),
};

const PASSWORD_RULES: { test: (pw: string) => boolean; need: string }[] = [
  { test: (pw) => pw.length >= PASSWORD_MIN, need: `at least ${PASSWORD_MIN} characters` },
  { test: (pw) => /[a-z]/.test(pw), need: "a lowercase letter" },
  { test: (pw) => /[A-Z]/.test(pw), need: "an uppercase letter" },
  { test: (pw) => /\d/.test(pw), need: "a number" },
  { test: (pw) => /[^A-Za-z0-9\s]/.test(pw), need: "a special character (e.g. ! @ # $ %)" },
  { test: (pw) => !/\s/.test(pw), need: "no spaces" },
];

/** An error message for a new password, or null if the API will accept it. */
export function checkNewPassword(password: string): string | null {
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters for your password.`;
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) => rule.need);
  if (!missing.length) return null;
  const list = missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`;
  return `Your password needs ${list}.`;
}

/** Digits of a 10-digit Indian mobile number, or null. Accepts spaces, dashes and a +91 / 0 prefix. */
export function parseIndianMobile(input: string): string | null {
  let digits = input.replace(/[\s()-]/g, "").replace(/^\+/, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
