"use client";

import { Lock, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PASSWORD_HINT, PASSWORD_MIN, authApi, checkNewPassword, isEmail, parseIndianMobile } from "@/lib/auth-api";
import { NEXT_PARAM, withNext } from "@/lib/safe-next";
import { ACCOUNT_CREATED_PARAM } from "./AccountCreatedNotice";
import { ContinueNotice } from "./ContinueNotice";
import { Checkbox, FormError, FormHeading, PasswordField, TextField, primaryButtonClass } from "./FormParts";

const trust = [
  { icon: ShieldCheck, title: "Your data is safe", body: "We never share it" },
  { icon: Lock, title: "Secure password", body: "Stored encrypted" },
];

export function SignUpForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedMobile = mobile.trim();
    const digits = parseIndianMobile(trimmedMobile);
    const trimmedEmail = email.trim();
    if (!name.trim()) return setError("Enter your full name.");
    if (!isEmail(trimmedEmail)) return setError("Enter a valid email address.");
    const passwordProblem = checkNewPassword(password);
    if (passwordProblem) return setError(passwordProblem);
    // The number is optional, but if one is given it has to be valid
    if (trimmedMobile && !digits) return setError("Enter a valid 10-digit mobile number, or leave it empty.");
    if (!acceptedTerms) return setError("Please agree to the Terms of Use and Privacy Policy to continue.");

    setPending(true);
    const res = await authApi.register({
      name: name.trim(),
      email: trimmedEmail,
      ...(digits && { mobile: digits }),
      password,
    });
    if (!res.ok) {
      setError(res.message);
      setPending(false);
      return;
    }

    // New accounts sign in on the login page, so revoke the token the API issued with the account (best effort:
    // it expires on its own anyway). The guest cart stays in this browser and is merged at sign-in. The `next`
    // page is kept, so the shopper still lands there after signing in. The button stays disabled meanwhile.
    await authApi.logout(res.data).catch(() => null);
    const next = new URLSearchParams(window.location.search).get(NEXT_PARAM);
    router.replace(withNext(`/login?${ACCOUNT_CREATED_PARAM}=1`, next));
  }

  const heading = (
    <FormHeading
      eyebrow="JOIN THE URBIX FAMILY"
      title="Create your account"
      description="Takes under a minute. Save addresses, track orders and unlock member offers."
    />
  );

  return (
    <div className="flex flex-col gap-6">
      {heading}
      <ContinueNotice page="signup" />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        <TextField
          id="signup-name"
          label="Full name"
          autoComplete="name"
          placeholder="e.g. Priya Sharma"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          id="signup-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordField
          id="signup-password"
          label="Password"
          autoComplete="new-password"
          placeholder={`At least ${PASSWORD_MIN} characters`}
          minLength={PASSWORD_MIN}
          hint={PASSWORD_HINT}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <TextField
          id="signup-mobile"
          label="Mobile number (optional)"
          prefix="+91"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="10-digit mobile number"
          hint="For delivery updates only."
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
        />

        <Checkbox checked={acceptedTerms} onChange={setAcceptedTerms}>
          I agree to the{" "}
          <a href="#" className="underline hover:text-rust">
            Terms of Use
          </a>{" "}
          and{" "}
          <a href="#" className="underline hover:text-rust">
            Privacy Policy
          </a>
        </Checkbox>

        <FormError message={error} />
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Please wait…" : "Create account"}
        </button>
      </form>

      <ul className="flex flex-col gap-3 sm:flex-row">
        {trust.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex flex-1 items-center gap-3 rounded-[18px] bg-ivory py-4 pr-3.5 pl-4">
            <Icon size={24} className="shrink-0 text-rust" />
            <span className="flex flex-col gap-px">
              <span className="text-[15px] font-semibold">{title}</span>
              <span className="text-[13px]">{body}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
