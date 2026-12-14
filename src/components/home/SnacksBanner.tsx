import { ArrowRight, DropletOff, HeartPulse, Sprout, WheatOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { LISTING_PATH } from "@/lib/catalog";

const features = [
  { Icon: Sprout, lines: ["100% Real", "Potato"] },
  { Icon: DropletOff, lines: ["Trans Fat", "Free"] },
  { Icon: WheatOff, lines: ["Gluten", "Free"] },
  { Icon: HeartPulse, lines: ["Rich in", "Potassium"] },
];

export function SnacksBanner() {
  return (
    <section aria-labelledby="snacks-banner" className="page-container py-20">
      <div className="relative flex flex-col overflow-hidden rounded-[28px] bg-sand shadow-[0px_18px_40px_0px_rgba(20,10,6,0.1)] xl:block xl:h-[424px]">
        <div className="relative h-[280px] w-full md:h-[360px] xl:absolute xl:top-0 xl:left-[-2.38%] xl:h-[424px] xl:w-[70.83%]">
          <Image
            src="/images/snacks-scene.png"
            alt="URBIX Classic Salted, Spicy Masala, Sour Cream and Cheese Burst chips with a bowl of chips"
            fill
            sizes="(min-width: 1280px) 952px, 100vw"
            className="object-cover"
          />
        </div>
        <div
          aria-hidden
          className="absolute top-px left-[51.86%] hidden h-[424px] w-[20.31%] xl:block"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(242,223,207,0) 0%, rgba(242,223,207,0.95) 53.365%, #f2dfcf 100%)",
          }}
        />
        <div
          aria-hidden
          className="absolute top-0 right-0 hidden h-[424px] w-[149px] mix-blend-darken xl:block"
        >
          <Image
            src="/images/snacks-floating-chips.png"
            alt=""
            fill
            sizes="149px"
            className="object-cover"
          />
        </div>

        <div className="relative flex flex-col items-start px-6 py-8 md:px-10 xl:absolute xl:top-[27px] xl:right-12 xl:w-[439px] xl:p-0">
          <div className="flex items-center gap-3.5">
            <span aria-hidden className="h-[1.5px] w-14 min-w-4 bg-rust" />
            <p className="text-sm font-bold tracking-[1.96px] whitespace-nowrap text-rust">
              URBIX SNACKS
            </p>
            <span aria-hidden className="h-[1.5px] w-[110px] min-w-4 bg-rust" />
          </div>
          <h2
            id="snacks-banner"
            className="pt-3 font-display text-[34px] leading-[1.06] font-bold tracking-[-0.63px] md:text-[42px]"
          >
            Crunchy Delights
            <br />
            for Every Mood
          </h2>
          <p className="pt-3 text-base leading-[1.5]">
            From classic favourites to bold new flavours, URBIX chips and
            namkeen bring the perfect crunch to your everyday moments.
          </p>
          <Link
            href={LISTING_PATH}
            className="mt-[18px] flex w-full max-w-[283px] items-center justify-center gap-3 rounded-full bg-rust py-3.5 pr-6 pl-[26px] text-base font-semibold text-white shadow-[0px_8px_20px_0px_rgba(117,52,21,0.25)] transition-colors hover:bg-brown"
          >
            Shop Chips &amp; Namkeen
            <ArrowRight size={20} className="shrink-0" />
          </Link>
          <ul className="mt-5 flex w-full items-start">
            {features.map(({ Icon, lines }, i) => (
              <li
                key={lines.join(" ")}
                className={`flex flex-1 flex-col items-center gap-2 ${
                  i === 0 ? "pr-3.5" : "border-l border-brown px-3.5"
                }`}
              >
                <span className="flex size-[38px] items-center justify-center rounded-[19px] border-[1.2px] border-rust bg-white/60 text-rust">
                  <Icon size={18} strokeWidth={1.6} />
                </span>
                <span className="text-center text-[13px] leading-[1.3] font-medium">
                  {lines[0]}
                  <br />
                  {lines[1]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
