"use client";

import { Minus, Plus } from "lucide-react";

const SIZES = {
  /** The cart page's pill (Figma "Cart / Item row" → Quantity): 18px glyphs, each with a 36px target. */
  md: {
    group: "gap-[18px] px-4 py-2.5",
    button: "relative size-[18px] after:absolute after:-inset-[9px]",
    value: "min-w-3 text-[20px] leading-[25px]",
    icon: 18,
  },
  /** The cart drawer's pill. */
  sm: { group: "h-[34px] gap-1 px-1", button: "size-7", value: "min-w-5 text-[16px]", icon: 16 },
};

/** − quantity + pill for one cart line. Both buttons work with Tab and Enter/Space. */
export function QuantityStepper({
  value,
  min,
  max,
  label,
  disabled = false,
  size = "md",
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  /** What the quantity is of, for screen readers, e.g. "Garam Masala, 100 g". */
  label: string;
  disabled?: boolean;
  size?: keyof typeof SIZES;
  onChange: (value: number) => void;
}) {
  const s = SIZES[size];
  const button = `flex ${s.button} items-center justify-center rounded-full transition-colors hover:text-rust disabled:opacity-35 disabled:hover:text-espresso`;
  return (
    <div
      role="group"
      aria-label={`Quantity of ${label}`}
      className={`flex ${s.group} shrink-0 items-center rounded-full border border-sand bg-white`}
    >
      <button
        type="button"
        aria-label={`Decrease quantity of ${label}`}
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
        className={button}
      >
        <Minus size={s.icon} strokeWidth={1.8} />
      </button>
      <output aria-live="polite" className={`${s.value} text-center font-display font-semibold`}>
        {value}
      </output>
      <button
        type="button"
        aria-label={`Increase quantity of ${label}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        className={button}
      >
        <Plus size={s.icon} strokeWidth={1.8} />
      </button>
    </div>
  );
}
