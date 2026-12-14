import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AuthLink } from "./AuthLink";

type AuthShellProps = {
  /** Text before the header's switch button, e.g. "New to URBIX?" */
  switchPrompt: string;
  switchLabel: string;
  switchHref: string;
  /** Brand panel (hidden below lg) */
  panel: ReactNode;
  children: ReactNode;
};

const footerLinks = ["Privacy", "Terms", "Help centre", "Contact"];

/** Minimal header + brand panel / form body + slim footer shared by sign in and sign up. */
export function AuthShell({ switchPrompt, switchLabel, switchHref, panel, children }: AuthShellProps) {
  return (
    <>
      <header className="border-b border-sand bg-white">
        <div className="page-container flex items-center justify-between gap-4 py-3 md:py-[18px]">
          <Link href="/" aria-label="URBIX home" className="shrink-0">
            <Image
              src="/icons/logo-urbix.svg"
              width={69}
              height={68.26}
              alt="URBIX"
              className="h-[52px] w-auto md:h-[68.26px]"
            />
          </Link>

          <Link
            href="/"
            className="flex items-center gap-2.5 text-[15px] font-semibold transition-colors hover:text-rust"
          >
            <ArrowLeft size={20} className="shrink-0" />
            <span className="hidden sm:inline">Back to shopping</span>
          </Link>

          <div className="flex items-center gap-4">
            <p className="hidden text-[15px] md:block">{switchPrompt}</p>
            <AuthLink
              href={switchHref}
              className="rounded-full border border-espresso px-6 py-[11px] text-[15px] font-semibold transition-colors hover:bg-espresso hover:text-white"
            >
              {switchLabel}
            </AuthLink>
          </div>
        </div>
      </header>

      <main className="page-container flex flex-1 items-stretch gap-12 pt-10 pb-16 xl:gap-24">
        {panel}
        <div className="mx-auto w-full max-w-[528px] lg:mx-0 lg:flex-[528_1_0]">{children}</div>
      </main>

      <footer className="bg-ivory">
        <div className="page-container flex flex-col gap-3 py-[22px] text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 URBIX · Falak Food Industries Pvt. Ltd.</p>
          <nav aria-label="Legal" className="flex gap-6 font-medium">
            {footerLinks.map((label) => (
              <a key={label} href="#" className="hover:text-rust">
                {label}
              </a>
            ))}
          </nav>
        </div>
      </footer>
    </>
  );
}
