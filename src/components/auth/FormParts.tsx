"use client";

import { Check, CircleAlert, Eye, EyeOff } from "lucide-react";
import { useState, type InputHTMLAttributes, type ReactNode } from "react";

export const primaryButtonClass =
  "flex h-[58px] w-full items-center justify-center rounded-full bg-rust px-8 text-lg font-semibold text-white drop-shadow-[0px_8px_10px_rgba(20,10,6,0.2)] transition-colors hover:bg-brown disabled:cursor-not-allowed disabled:opacity-70";

export function FormHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-4">
        <p className="text-sm font-bold tracking-[2.8px]">{eyebrow}</p>
        <span aria-hidden className="h-px w-[90px] bg-espresso" />
      </div>
      <h1 className="font-display text-[36px] leading-tight font-semibold tracking-[-0.96px] md:text-5xl">{title}</h1>
      <p className="text-[18px] leading-[1.45]">{description}</p>
    </div>
  );
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  /** Shown before the input, divided by a rule (e.g. "+91"). */
  prefix?: string;
  /** Rendered at the end of the pill (e.g. a show-password button). */
  trailing?: ReactNode;
  /** Help text under the input. */
  hint?: string;
  className?: string;
};

/** Labelled pill input ("Input / Field" in Figma). */
export function TextField({ id, label, prefix, trailing, hint, className, ...input }: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`flex flex-col gap-2 ${className ?? ""}`}>
      <label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </label>
      <div className="flex h-[54px] items-center rounded-full border border-sand bg-ivory px-[22px] focus-within:border-rust">
        {prefix && (
          <span aria-hidden className="flex shrink-0 items-center gap-3 pr-3">
            {prefix}
            <span className="h-4 w-px bg-espresso" />
          </span>
        )}
        <input
          id={id}
          aria-describedby={hintId}
          {...input}
          className="h-full min-w-0 flex-1 bg-transparent text-base placeholder:text-espresso focus:outline-none"
        />
        {trailing}
      </div>
      {hint && (
        <p id={hintId} className="px-[22px] text-[13px] leading-normal">
          {hint}
        </p>
      )}
    </div>
  );
}

/** TextField for passwords, with a show / hide button. */
export function PasswordField(props: Omit<TextFieldProps, "type" | "trailing">) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-controls={props.id}
          className="ml-2 shrink-0 hover:text-rust"
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      }
    />
  );
}

/** Rust filled square checkbox from the design, on a native input. */
export function Checkbox({
  checked,
  onChange,
  children,
  name,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  name?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-[15px]">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="flex size-[22px] shrink-0 items-center justify-center rounded-md border-[1.5px] border-sand bg-white text-transparent transition-colors peer-checked:border-rust peer-checked:bg-rust peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-rust peer-focus-visible:ring-offset-2"
      >
        <Check size={16} strokeWidth={3} />
      </span>
      <span className="flex-1">{children}</span>
    </label>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-2xl bg-rust/8 px-4 py-3 text-[15px] text-rust">
      <CircleAlert size={18} className="mt-px shrink-0" />
      {message}
    </p>
  );
}
