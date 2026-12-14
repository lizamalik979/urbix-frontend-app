"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export type CartNotice = { id: number; text: string; link: boolean };

/** How long a confirmation stays up. Errors stay until dismissed or replaced. */
const NOTICE_MS = 5000;

/**
 * The cart's confirmations and errors, in the corner of every page. Both live regions are always in the page,
 * so screen readers announce what is put into them: confirmations politely (role="status"), errors at once
 * (role="alert").
 */
export function CartToast({
  notice,
  error,
  onDismissNotice,
  onDismissError,
}: {
  notice: CartNotice | null;
  error: string | null;
  onDismissNotice: () => void;
  onDismissError: () => void;
}) {
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(onDismissNotice, NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice, onDismissNotice]);

  const card =
    "pointer-events-auto flex w-full items-start gap-3 rounded-[22px] border bg-white py-3.5 pr-3 pl-4 text-[15px] leading-[1.4] shadow-[0px_16px_40px_0px_rgba(20,10,6,0.16)]";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-3 p-4 sm:inset-x-auto sm:right-0 sm:w-[420px] sm:items-end">
      <div role="alert" className="w-full empty:hidden">
        {error && (
          <div className={`${card} border-rust/40`}>
            <CircleAlert size={20} className="mt-px shrink-0 text-rust" aria-hidden />
            <p className="flex-1 text-espresso">{error}</p>
            <DismissButton label="Dismiss message" onClick={onDismissError} />
          </div>
        )}
      </div>
      <div role="status" className="w-full empty:hidden">
        {notice && (
          <div key={notice.id} className={`${card} border-sand`}>
            <CircleCheck size={20} className="mt-px shrink-0 text-rust" aria-hidden />
            <p className="flex-1">
              {notice.text}{" "}
              {notice.link && (
                <Link href="/cart" className="font-semibold whitespace-nowrap text-rust underline">
                  View cart
                </Link>
              )}
            </p>
            <DismissButton label="Dismiss confirmation" onClick={onDismissNotice} />
          </div>
        )}
      </div>
    </div>
  );
}

function DismissButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-ivory"
    >
      <X size={18} />
    </button>
  );
}
