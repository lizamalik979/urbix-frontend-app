"use client";

import { useState, type FormEvent } from "react";
import { authApi, isEmail, type LoginData } from "@/lib/auth-api";
import { AccountCreatedNotice } from "./AccountCreatedNotice";
import { AuthLink } from "./AuthLink";
import { CodeStep } from "./CodeStep";
import { ContinueNotice } from "./ContinueNotice";
import { Checkbox, FormError, FormHeading, PasswordField, TextField, primaryButtonClass } from "./FormParts";
import { useStartSession } from "./useSession";

export function SignInForm() {
  const finish = useStartSession();
  /** Set when the account has two-step verification and still needs its authenticator code */
  const [twoFactorToken, setTwoFactorToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  /** Token → session; 2FA accounts get one more step. */
  async function handleLogin(data: LoginData): Promise<string | null> {
    if (typeof data === "string") return finish(data, remember);
    setPending(false);
    setTwoFactorToken(data.tempToken);
    return null;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!isEmail(email.trim())) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    setPending(true);
    const res = await authApi.loginWithPassword(email.trim(), password);
    const failure = res.ok ? await handleLogin(res.data) : res.message;
    // On success the page navigates away; keep the button disabled meanwhile
    if (failure) {
      setError(failure);
      setPending(false);
    }
  }

  const heading = (
    <FormHeading
      eyebrow="WELCOME BACK"
      title="Sign in to URBIX"
      description="Track orders, reorder your favourites and check out faster."
    />
  );

  if (twoFactorToken) {
    return (
      <div className="flex flex-col gap-7">
        {heading}
        <CodeStep
          description="Your account has two-step verification. Enter the 6-digit code from your authenticator app."
          label="Authenticator code"
          submitLabel="Verify & sign in"
          backLabel="Start over"
          onBack={() => setTwoFactorToken(null)}
          onVerify={async (code) => {
            const res = await authApi.verifyTwoFactor(twoFactorToken, code);
            return res.ok ? finish(res.data, remember) : res.message;
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      {heading}
      <AccountCreatedNotice />
      <ContinueNotice page="signin" />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-7">
        <div className="flex flex-col gap-5">
          <TextField
            id="signin-email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="flex flex-col gap-2.5">
            <PasswordField
              id="signin-password"
              label="Password"
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <AuthLink href="/forgot-password" className="self-end text-[15px] font-semibold text-rust underline">
              Forgot password?
            </AuthLink>
          </div>
        </div>

        <Checkbox checked={remember} onChange={setRemember}>
          Keep me signed in
        </Checkbox>

        <FormError message={error} />

        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Please wait…" : "Sign in"}
        </button>
      </form>

      <p className="text-[13px] leading-normal">
        By continuing you agree to URBIX’s{" "}
        <a href="#" className="underline hover:text-rust">
          Terms of Use
        </a>{" "}
        and{" "}
        <a href="#" className="underline hover:text-rust">
          Privacy Policy
        </a>
        .
      </p>
    </div>
  );
}
