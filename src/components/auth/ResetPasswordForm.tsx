"use client";

import { CircleCheck } from "lucide-react";
import { AuthLink } from "./AuthLink";
import { use, useState, type FormEvent } from "react";
import { PASSWORD_HINT, PASSWORD_MIN, authApi, checkNewPassword } from "@/lib/auth-api";
import { FormError, PasswordField, primaryButtonClass } from "./FormParts";

/** The API only accepts 64 hex characters, so anything else is a broken link. */
const isResetToken = (token: string | null): token is string => !!token && /^[a-f0-9]{64}$/.test(token);

/**
 * Set a new password from the emailed link (`/reset-password?token=…`).
 * `token` is the page's search param, passed as a promise so the page shell can render without it.
 */
export function ResetPasswordForm({ token: tokenPromise }: { token: Promise<string | null> }) {
  const token = use(tokenPromise);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  if (!isResetToken(token)) {
    return (
      <div className="flex flex-col gap-7">
        <FormError message="This reset link is incomplete or invalid. Open the link from your email again, or request a new one." />
        <AuthLink href="/forgot-password" className={primaryButtonClass}>
          Request a new link
        </AuthLink>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex flex-col gap-7">
        <p role="status" className="flex items-start gap-3 rounded-[18px] bg-ivory px-4 py-4 text-[15px] leading-normal">
          <CircleCheck size={22} className="shrink-0 text-rust" />
          {done}
        </p>
        <AuthLink href="/login" className={primaryButtonClass}>
          Sign in
        </AuthLink>
      </div>
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const problem = checkNewPassword(password);
    if (problem) return setError(problem);
    if (password !== confirm) return setError("The passwords don’t match.");

    setPending(true);
    const res = await authApi.resetPassword(token as string, password);
    setPending(false);
    if (!res.ok) return setError(res.message);
    setDone(res.message || "Your password has been reset. Sign in with your new password.");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <PasswordField
        id="reset-password"
        label="New password"
        autoComplete="new-password"
        autoFocus
        placeholder={`At least ${PASSWORD_MIN} characters`}
        minLength={PASSWORD_MIN}
        hint={PASSWORD_HINT}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <PasswordField
        id="reset-password-confirm"
        label="Confirm new password"
        autoComplete="new-password"
        placeholder="Type it again"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
      />

      <FormError message={error} />

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Please wait…" : "Set new password"}
      </button>

      <p className="text-[13px] leading-normal">
        You’ll be signed out on every device and can sign in again with the new password.{" "}
        <AuthLink href="/forgot-password" className="underline hover:text-rust">
          Link expired?
        </AuthLink>
      </p>
    </form>
  );
}
