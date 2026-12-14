"use client";

import { CircleAlert, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { deleteAddress, saveAddress } from "@/app/actions/account";
import { Checkbox, FormError } from "@/components/auth/FormParts";
import { ADDRESS_LABELS, checkSavedAddress, type AddressInput, type SavedAddress, type SavedAddressField } from "@/lib/account";
import { DEFAULT_COUNTRY, FIELD_MAX } from "@/lib/checkout";
import { loginHref } from "@/lib/safe-next";

type FieldSpec = {
  name: SavedAddressField;
  label: string;
  autoComplete: string;
  required: boolean;
  wide?: boolean;
  input?: InputHTMLAttributes<HTMLInputElement>;
};

/** Same fields and wording as checkout's address form. */
const FIELDS: FieldSpec[] = [
  { name: "firstName", label: "First name", autoComplete: "given-name", required: true },
  { name: "lastName", label: "Last name", autoComplete: "family-name", required: false },
  { name: "phone", label: "Mobile number", autoComplete: "tel", required: true, wide: true, input: { type: "tel", inputMode: "tel" } },
  { name: "street", label: "Address (house no., building, street, area)", autoComplete: "street-address", required: true, wide: true },
  { name: "city", label: "City", autoComplete: "address-level2", required: true },
  { name: "state", label: "State", autoComplete: "address-level1", required: true },
  { name: "zipcode", label: "PIN code", autoComplete: "postal-code", required: true, input: { inputMode: "numeric" } },
  { name: "country", label: "Country", autoComplete: "country-name", required: false },
];

const EMPTY: AddressInput = {
  label: "Home",
  firstName: "",
  lastName: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  zipcode: "",
  country: DEFAULT_COUNTRY,
  isDefault: false,
};

/**
 * Modal form to add an address (`address` null) or edit one, which can also be deleted here. The page re-renders
 * with the new address book when a change is saved (the actions call `refresh()`), then the dialog closes.
 * `isOnly`: this is (or will be) the only address, so it is the default whatever the checkbox says.
 */
export function AddressDialog({
  address,
  isOnly,
  onClose,
}: {
  address: SavedAddress | null;
  isOnly: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const inputs = useRef<Partial<Record<SavedAddressField, HTMLInputElement | null>>>({});
  const [values, setValues] = useState<AddressInput>(() => (address ? { ...address } : { ...EMPTY, isDefault: isOnly }));
  const [errors, setErrors] = useState<Partial<Record<SavedAddressField, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Open as a modal once mounted; unmounting removes it (and so closes it) without firing `close`
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  const set = <K extends keyof AddressInput>(field: K, value: AddressInput[K]) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (field in errors) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field as SavedAddressField];
        return next;
      });
    }
  };

  function handleFailure(res: { signedOut: boolean; message: string } | null) {
    if (res?.signedOut) {
      router.push(loginHref(window.location.pathname));
      return;
    }
    setMessage(res?.message ?? "We can't reach URBIX right now. Please try again in a moment.");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const found = checkSavedAddress(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      const first = FIELDS.find((f) => found[f.name]);
      if (first) inputs.current[first.name]?.focus();
      return;
    }
    setBusy("save");
    const res = await saveAddress(values, address?.id ?? null).catch(() => null);
    setBusy(null);
    if (res?.ok) return onClose();
    if (res && "fieldErrors" in res && res.fieldErrors) setErrors(res.fieldErrors);
    handleFailure(res);
  }

  async function remove() {
    if (!address) return;
    setMessage(null);
    setBusy("delete");
    const res = await deleteAddress(address.id).catch(() => null);
    setBusy(null);
    if (res?.ok) return onClose();
    setConfirmDelete(false);
    handleFailure(res);
  }

  const title = address ? "Edit address" : "Add a new address";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="address-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop (the dialog element itself, outside the panel) closes it
        if (e.target === dialog.current && !busy) dialog.current?.close();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto rounded-[28px] bg-white p-0 text-espresso backdrop:bg-espresso/50"
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-5 p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="address-dialog-title" className="font-display text-[28px] font-semibold tracking-[-0.56px]">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            className="flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-ivory"
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="pb-2 text-[15px] font-semibold">Save as</legend>
          <div className="flex flex-wrap gap-2">
            {ADDRESS_LABELS.map((label) => (
              <label
                key={label}
                className={`cursor-pointer rounded-full border px-5 py-2 text-[15px] font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-rust ${
                  values.label === label ? "border-rust bg-rust text-white" : "border-sand bg-white hover:border-rust"
                }`}
              >
                <input
                  type="radio"
                  name="label"
                  value={label}
                  checked={values.label === label}
                  onChange={() => set("label", label)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 md:grid-cols-2">
          {FIELDS.map((spec) => (
            <Field
              key={spec.name}
              spec={spec}
              value={values[spec.name]}
              error={errors[spec.name]}
              onChange={(value) => set(spec.name, value)}
              inputRef={(el) => {
                inputs.current[spec.name] = el;
              }}
            />
          ))}
        </div>

        {!isOnly && !address?.isDefault && (
          <Checkbox checked={values.isDefault} onChange={(checked) => set("isDefault", checked)}>
            Make this my default delivery address
          </Checkbox>
        )}

        <FormError message={message} />

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={busy !== null}
            className="h-[52px] rounded-full bg-rust px-8 text-[16px] font-semibold text-white transition-colors hover:bg-brown disabled:opacity-60"
          >
            {busy === "save" ? "Saving…" : address ? "Save changes" : "Save address"}
          </button>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            disabled={busy !== null}
            className="h-[52px] rounded-full border border-espresso px-7 text-[16px] font-semibold transition-colors hover:bg-ivory disabled:opacity-60"
          >
            Cancel
          </button>
          {address && (
            <span className="ml-auto flex items-center gap-3">
              {confirmDelete ? (
                <>
                  <span className="text-[15px]">Delete this address?</span>
                  <button
                    type="button"
                    onClick={remove}
                    disabled={busy !== null}
                    className="text-[15px] font-semibold text-rust hover:underline disabled:opacity-60"
                  >
                    {busy === "delete" ? "Deleting…" : "Yes, delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={busy !== null}
                    className="text-[15px] font-semibold hover:underline"
                  >
                    Keep it
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={busy !== null}
                  className="text-[15px] font-semibold text-rust hover:underline"
                >
                  Delete address
                </button>
              )}
            </span>
          )}
        </div>
      </form>
    </dialog>
  );
}

function Field({
  spec,
  value,
  error,
  onChange,
  inputRef,
}: {
  spec: FieldSpec;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
  inputRef: (el: HTMLInputElement | null) => void;
}) {
  const id = `address-${spec.name}`;
  const errorId = `${id}-error`;
  return (
    <div className={`flex flex-col gap-2 ${spec.wide ? "md:col-span-2" : ""}`}>
      <label htmlFor={id} className="text-[15px] font-semibold">
        {spec.label}
        {!spec.required && <span className="font-normal text-espresso/70"> (optional)</span>}
      </label>
      <input
        id={id}
        ref={inputRef}
        name={spec.name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={spec.autoComplete}
        required={spec.required}
        aria-required={spec.required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        maxLength={FIELD_MAX[spec.name]}
        {...spec.input}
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
