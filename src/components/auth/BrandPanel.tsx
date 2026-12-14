import { Leaf, type LucideIcon } from "lucide-react";
import Image from "next/image";

type BrandPanelProps = {
  image: string;
  tag: string;
  title: string;
  body: string;
  benefits: { icon: LucideIcon; label: string }[];
};

/** Photo panel beside the auth forms (desktop only). */
export function BrandPanel({ image, tag, title, body, benefits }: BrandPanelProps) {
  return (
    <aside className="relative hidden min-h-[640px] max-w-[624px] overflow-hidden rounded-[28px] lg:block lg:flex-[624_1_0]">
      <Image src={image} alt="" fill sizes="624px" preload className="object-cover" />
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-b from-espresso/0 from-25% to-espresso/88"
      />
      <div className="absolute inset-x-12 bottom-12 flex flex-col items-start gap-4">
        <p className="flex items-center gap-2 rounded-full bg-sand px-3.5 py-[7px] text-[13px] font-semibold text-rust">
          <Leaf size={16} className="shrink-0" />
          {tag}
        </p>
        <h2 className="font-display text-[44px] leading-[1.1] font-semibold tracking-[-0.88px] text-white">
          {title}
        </h2>
        <p className="text-[17px] leading-normal text-white/82">{body}</p>
        <ul className="flex flex-wrap gap-2.5 pt-2">
          {benefits.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2 rounded-full border border-white/25 bg-white/14 px-3.5 py-[9px] text-sm font-medium text-white"
            >
              <Icon size={16} className="shrink-0" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
