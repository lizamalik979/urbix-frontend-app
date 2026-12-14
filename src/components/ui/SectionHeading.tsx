import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description: string;
  /** "lg" = 66px headline (Shop by category), "md" = 56px. */
  size?: "lg" | "md";
  /** Gap between the eyebrow label and its rule. */
  eyebrowGap?: number;
  action?: ReactNode;
  id?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  size = "md",
  eyebrowGap = 24,
  action,
  id,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col items-start">
        <div className="flex items-center" style={{ gap: eyebrowGap }}>
          <p className="text-[13px] font-bold tracking-[3.6px] md:text-[15px] md:tracking-[4.5px]">
            {eyebrow}
          </p>
          <span aria-hidden className="h-[1.5px] w-24 bg-espresso opacity-60" />
        </div>
        <h2
          id={id}
          className={
            size === "lg"
              ? "pt-3.5 font-display text-[40px] leading-[1.05] font-semibold tracking-[-1px] md:text-[66px] md:leading-[69.3px] md:tracking-[-1.65px]"
              : "pt-4 font-display text-[36px] leading-[1.05] font-semibold tracking-[-0.8px] md:text-[56px] md:leading-[58.8px] md:tracking-[-1.12px]"
          }
        >
          {title}
        </h2>
        <p
          className={`text-base md:text-xl ${size === "lg" ? "pt-3.5" : "pt-3"}`}
        >
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

/** Outlined pill link used for "View all …" actions. */
export function OutlineArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={`inline-flex h-14 shrink-0 items-center gap-3 self-start rounded-full border border-espresso px-[30px] text-lg font-semibold transition-colors hover:bg-espresso hover:text-white md:self-auto ${className ?? ""}`}
    >
      {children}
      <ArrowRight size={20} strokeWidth={2.2} className="shrink-0" />
    </a>
  );
}
