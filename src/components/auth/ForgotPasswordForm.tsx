"use client";

import { MailCheck } from "lucide-react";
import { AuthLink } from "./AuthLink";
import { useState, type FormEvent } from "react";
import { authApi, isEmail } from "@/lib/auth-api";
import { FormError, FormHeading, TextField, primaryButtonClass } from "./FormParts";

/** Ask for the account's email and have the API send a reset link to it. */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  /** The API's reply once a link was requested (same text whether or not the account exists) */
  const [sent, setSent] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim();
    if (!isEmail(trimmed)) return setError("Enter a valid email address.");

    setPending(true);
    const res = await authApi.forgotPassword(trimmed);
    setPending(false);
    if (!res.ok) return setError(res.message);
    setSent(res.message || "If an account uses this email address, we’ve sent it a link to reset the password.");
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-7">
        <FormHeading
          eyebrow="ACCOUNT HELP"
          title="Check your email"
          description={`${sent} The link works once and expires in 30 minutes.`}
        />
        <p className="flex items-start gap-3 rounded-[18px] bg-ivory px-4 py-4 text-[15px] leading-normal">
          <MailCheck size={22} className="shrink-0 text-rust" />
          <span>
            Sent to <span className="font-semibold">{email.trim()}</span>. Nothing there? Check your spam folder, or{" "}
            <button type="button" onClick={() => setSent(null)} className="font-semibold text-rust underline">
              try again
            </button>
            .
          </span>
        </p>
        <AuthLink href="/login" className={primaryButtonClass}>
          Back to sign in
        </AuthLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <FormHeading
        eyebrow="ACCOUNT HELP"
        title="Forgot your password?"
        description="Enter the email on your account and we’ll send you a link to set a new one."
      />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-7">
        <TextField
          id="forgot-email"
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <FormError message={error} />

        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Please wait…" : "Send reset link"}
        </button>
      </form>
    </div>
  );
}
