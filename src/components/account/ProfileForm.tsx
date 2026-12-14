"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type InputHTMLAttributes } from "react";
import { updateProfile } from "@/app/actions/account";
import { FormError } from "@/components/auth/FormParts";
import { NAME_MAX, type Profile } from "@/lib/account";
import { loginHref } from "@/lib/safe-next";

/** Edit name and contact number. The email is the sign-in id, so it is shown but can't be changed here. */
export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaved(false);
    setBusy(true);
    const res = await updateProfile({ name, phone }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setErrors({});
      setSaved(true);
      return;
    }
    if (res?.signedOut) return router.push(loginHref(window.location.pathname));
    if (res && "fieldErrors" in res && res.fieldErrors) setErrors(res.fieldErrors);
    setMessage(res?.message ?? "We can't reach URBIX right now. Please try again in a moment.");
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5 rounded-[22px] border border-sand bg-white p-6 md:p-8">
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          id="profile-name"
          label="Full name"
          value={name}
          error={errors.name}
          onChange={(v) => {
            setName(v);
            setSaved(false);
          }}
          input={{ autoComplete: "name", maxLength: NAME_MAX, required: true }}
        />
        <Field
          id="profile-phone"
          label="Mobile number"
          optional
          value={phone}
          error={errors.phone}
          onChange={(v) => {
            setPhone(v);
            setSaved(false);
          }}
          input={{ type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 20 }}
        />
        <div className="flex flex-col gap-2 md:col-span-2">
          <label htmlFor="profile-email" className="text-[15px] font-semibold">
            Email
          </label>
          <input
            id="profile-email"
            value={profile.email}
            readOnly
            aria-describedby="profile-email-hint"
            className="h-[54px] rounded-full border border-sand bg-white px-[22px] text-base text-espresso/75 focus:outline-none"
          />
          <p id="profile-email-hint" className="px-[22px] text-[13px]">
            You sign in with this address, so it can&apos;t be changed here.
          </p>
        </div>
      </div>

      <FormError message={message} />
      {saved && (
        <p role="status" className="flex items-center gap-2 text-[15px] font-semibold text-leaf">
          <CircleCheck size={18} aria-hidden />
          Your profile is saved.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={busy}
          className="h-[52px] rounded-full bg-rust px-8 text-[16px] font-semibold text-white transition-colors hover:bg-brown disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save changes"}
        </button>
        <Link href="/forgot-password" className="text-[15px] font-semibold text-rust hover:underline">
          Change password
        </Link>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  optional = false,
  value,
  error,
  onChange,
  input,
}: {
  id: string;
  label: string;
  optional?: boolean;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
  input: InputHTMLAttributes<HTMLInputElement>;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {label}
        {optional && <span className="font-normal text-espresso/70"> (optional)</span>}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...input}
        className={`h-[54px] rounded-full border bg-ivory px-[22px] text-base focus:outline-none ${
          error ? "border-rust" : "border-sand focus:border-rust"
        }`}
      />
      {error && (
        <p id={errorId} className="flex items-center gap-1.5 text-[14px] text-rust">
          <CircleAlert size={15} className="shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
