import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Eyebrow + 48px headline used by the product page's lower sections. */
export function SectionTitle({
  id,
  eyebrow,
  title,
  action,
}: {
  id: string;
  eyebrow: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col items-start gap-1.5">
        <div className="flex items-center gap-4">
          <p className="text-[13px] font-bold tracking-[2.6px] md:text-[14px] md:tracking-[2.8px]">
            {eyebrow}
          </p>
          <span aria-hidden className="h-px w-[90px] bg-espresso" />
        </div>
        <h2
          id={id}
          className="font-display text-[34px] leading-tight font-semibold tracking-[-0.68px] md:text-5xl md:leading-[60px] md:tracking-[-0.96px]"
        >
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

/** The outlined pill's look, for links that should match OutlinePillButton. */
export const outlinePillClass =
  "flex h-14 shrink-0 items-center self-start rounded-full border border-espresso px-7 text-[17px] font-semibold transition-colors hover:bg-espresso hover:text-white disabled:cursor-wait disabled:hover:bg-transparent disabled:hover:text-espresso sm:self-auto";

/** Outlined pill button used beside section titles ("Rate this product", "Ask a question"). */
export function OutlinePillButton({ children, ...button }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...button} className={outlinePillClass}>
      {children}
    </button>
  );
}
