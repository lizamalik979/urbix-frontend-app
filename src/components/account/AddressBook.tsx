"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { makeDefaultAddress } from "@/app/actions/account";
import { FormError } from "@/components/auth/FormParts";
import { addressLine, formatPhone, MAX_ADDRESSES, type SavedAddress } from "@/lib/account";
import { loginHref } from "@/lib/safe-next";
import { AddressDialog } from "./AddressDialog";

/**
 * The shopper's saved addresses ("Where we deliver"): a card each, the default one highlighted, plus a tile to
 * add another. Clicking a card's radio makes it the default; Edit opens the address form (which can also delete).
 * `limit` shows only the first few (the overview); the address page shows them all.
 */
export function AddressBook({ addresses, limit }: { addresses: SavedAddress[]; limit?: number }) {
  const router = useRouter();
  // null: closed; "new": adding; otherwise the address being edited
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const shown = limit ? addresses.slice(0, limit) : addresses;
  const canAdd = addresses.length < MAX_ADDRESSES;

  function makeDefault(address: SavedAddress) {
    if (address.isDefault) return;
    setError(null);
    setPendingId(address.id);
    startTransition(async () => {
      const res = await makeDefaultAddress(address.id).catch(() => null);
      setPendingId(null);
      if (res?.ok) return;
      if (res?.signedOut) router.push(loginHref(window.location.pathname));
      else setError(res?.message ?? "We can't reach URBIX right now. Please try again in a moment.");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <FormError message={error} />
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((address) => (
          <li key={address.id}>
            <AddressCard
              address={address}
              busy={pendingId === address.id}
              onMakeDefault={() => makeDefault(address)}
              onEdit={() => setEditing(address)}
            />
          </li>
        ))}
        <li className={shown.length === 0 ? "md:col-span-2 xl:col-span-1" : undefined}>
          {canAdd ? (
            <button
              type="button"
              onClick={() => setEditing("new")}
              className="flex size-full min-h-[189px] flex-col items-center justify-center gap-2.5 rounded-[22px] border-[1.5px] border-dashed border-rust bg-cream p-6 text-[16px] font-semibold text-rust transition-colors hover:bg-ivory"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-sand">
                <Plus size={22} aria-hidden />
              </span>
              Add new address
            </button>
          ) : (
            <p className="flex size-full min-h-[189px] items-center justify-center rounded-[22px] border border-sand bg-ivory p-6 text-center text-[15px]">
              You&apos;ve saved {MAX_ADDRESSES} addresses, the most you can keep. Delete one to add another.
            </p>
          )}
        </li>
      </ul>

      {editing !== null && (
        <AddressDialog
          address={editing === "new" ? null : editing}
          isOnly={editing === "new" ? addresses.length === 0 : addresses.length === 1}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function AddressCard({
  address,
  busy,
  onMakeDefault,
  onEdit,
}: {
  address: SavedAddress;
  busy: boolean;
  onMakeDefault: () => void;
  onEdit: () => void;
}) {
  const name = [address.firstName, address.lastName].filter(Boolean).join(" ");
  const tag = `${address.label}${address.isDefault ? " · Default" : ""}`.toUpperCase();

  return (
    <article
      aria-busy={busy || undefined}
      className={`flex h-full flex-col gap-2.5 rounded-[22px] px-6 py-[22px] ${
        address.isDefault ? "border-[1.5px] border-rust bg-cream" : "border border-sand bg-white"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          role="radio"
          aria-checked={address.isDefault}
          aria-label={address.isDefault ? `${name}, ${address.label}: your default address` : `Make ${address.label} address the default`}
          onClick={onMakeDefault}
          disabled={busy}
          className={`size-[22px] shrink-0 rounded-full bg-white transition-colors ${
            address.isDefault ? "border-[6px] border-rust" : "border-[1.5px] border-sand hover:border-rust"
          }`}
        />
        <span className="rounded-full bg-sand px-3 py-1 text-[12px] font-bold tracking-[0.96px] text-rust">{tag}</span>
        <span className="flex-1" />
        <button type="button" onClick={onEdit} className="text-[14px] font-semibold text-rust hover:underline">
          Edit<span className="sr-only"> {address.label} address</span>
        </button>
      </div>
      <p className="text-[17px] font-semibold break-words">{name}</p>
      <p className="text-[15px] leading-[1.5] break-words">{addressLine(address)}</p>
      <p className="text-[15px] font-medium">{formatPhone(address.phone)}</p>
    </article>
  );
}
