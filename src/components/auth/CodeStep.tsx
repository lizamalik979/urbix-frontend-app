"use client";

import { useState, type FormEvent } from "react";
import { FormError, TextField, primaryButtonClass } from "./FormParts";

type CodeStepProps = {
  /** Explains where the code comes from, e.g. "Enter the 6-digit code from your authenticator app." */
  description: string;
  label: string;
  submitLabel: string;
  /** Verify the code; resolve to an error message to show, or null on success. */
  onVerify: (code: string) => Promise<string | null>;
  backLabel: string;
  onBack: () => void;
};

/** Second step of sign in for accounts with two-step verification: enter the authenticator code. */
export function CodeStep({
  description,
  label,
  submitLabel,
  onVerify,
  backLabel,
  onBack,
}: CodeStepProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code.");
      return;
    }
    setPending(true);
    setError(null);
    const failure = await onVerify(code);
    // On success the parent navigates away; keep the button disabled meanwhile
    if (failure) {
      setError(failure);
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <p className="text-base leading-normal">
        {description}{" "}
        <button type="button" onClick={onBack} className="font-semibold text-rust underline">
          {backLabel}
        </button>
      </p>

      <TextField
        id="verification-code"
        label={label}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={6}
        placeholder="••••••"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        aria-invalid={Boolean(error)}
        className="[&_input]:text-lg [&_input]:tracking-[0.5em]"
      />

      <FormError message={error} />

      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Please wait…" : submitLabel}
      </button>
    </form>
  );
}
