import { Check, Lock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";

const STEPS = ["Cart", "Address & delivery", "Payment", "Confirmation"];

/**
 * Figma "Header — enclosed checkout": logo, the four-step progress and the secure-checkout badge. Checkout drops
 * the site navigation so the shopper isn't pulled away mid-order. `current` is the 1-based step being shown.
 */
export function CheckoutHeader({ current }: { current: number }) {
  return (
    <header className="border-b border-sand bg-white">
      <div className="page-container flex items-center justify-between gap-6 py-3 md:py-[18px]">
        <Link href="/" aria-label="URBIX home" className="shrink-0">
          <Image
            src="/icons/logo-urbix.svg"
            width={69}
            height={68.26}
            alt="URBIX"
            className="h-[52px] w-auto md:h-[68.26px]"
          />
        </Link>

        <nav aria-label="Checkout progress" className="hidden md:block">
          <ol className="flex items-center gap-[14px]">
            {STEPS.map((label, i) => {
              const step = i + 1;
              const done = step < current;
              const active = step === current;
              return (
                <Fragment key={label}>
                  {i > 0 && (
                    <li aria-hidden className={`h-0.5 w-6 rounded-[1px] lg:w-10 ${step <= current ? "bg-rust" : "bg-sand"}`} />
                  )}
                  <li aria-current={active ? "step" : undefined} className="flex items-center gap-2.5">
                    <span
                      className={`flex size-[30px] shrink-0 items-center justify-center rounded-full text-[14px] font-bold ${
                        done ? "bg-rust text-white" : active ? "bg-espresso text-white" : "border-[1.5px] border-sand bg-white"
                      }`}
                    >
                      {done ? <Check size={16} strokeWidth={2.5} aria-hidden /> : step}
                    </span>
                    <span
                      className={`text-[15px] whitespace-nowrap ${done || active ? "font-semibold" : "font-medium"} ${
                        active ? "" : "sr-only lg:not-sr-only"
                      }`}
                    >
                      {label}
                      {done && <span className="sr-only"> (done)</span>}
                    </span>
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </nav>

        <p className="flex shrink-0 items-center gap-2 rounded-full bg-ivory px-4 py-2.5 text-[14px] font-semibold">
          <Lock size={18} strokeWidth={1.8} className="shrink-0 text-leaf" aria-hidden />
          <span className="hidden sm:inline">100% secure checkout</span>
          <span className="sm:hidden">Secure</span>
        </p>
      </div>
    </header>
  );
}

/** Figma "Footer — slim": checkout's reduced footer. */
export function CheckoutFooter() {
  return (
    <footer className="bg-ivory">
      <div className="page-container flex flex-col gap-3 py-[22px] text-[14px] md:flex-row md:items-center md:justify-between">
        <p>© 2026 URBIX · Falak Food Industries Pvt. Ltd.</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 font-medium">
          <li>
            <a href="#" className="hover:text-rust">
              Shipping policy
            </a>
          </li>
          <li>
            <a href="#" className="hover:text-rust">
              Returns &amp; refunds
            </a>
          </li>
          <li>
            <a href="#" className="hover:text-rust">
              Privacy
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
