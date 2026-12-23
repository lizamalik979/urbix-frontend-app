import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { LISTING_PATH } from "@/lib/catalog";

export function SpiceBanner() {
  return (
    <section aria-labelledby="spice-banner" className="page-container py-10">
      <div className="relative h-[380px] overflow-hidden rounded-[28px] bg-espresso shadow-[0px_18px_40px_0px_rgba(20,10,6,0.12)] md:h-[340px]">
        <div className="absolute inset-x-0 top-[-88px] h-[576px]">
          <Image
            src="/images/spice-banner.png"
            alt="Bowls of red chilli, turmeric and whole spices with dried chillies"
            fill
            // Above the fold on /products, where it's the Largest Contentful Paint
            loading="eager"
            sizes="(min-width: 1440px) 1344px, 100vw"
            className="object-cover"
          />
        </div>
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 w-full md:w-[64%]"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(20,10,6,0.88) 0%, rgba(20,10,6,0.62) 45%, rgba(20,10,6,0) 100%)",
          }}
        />
        <div className="absolute top-[31px] left-6 flex flex-col items-start gap-3.5 pr-6 md:left-16">
          <p className="text-sm font-bold tracking-[2.52px] text-sand">
            THE URBIX RANGE
          </p>
          <h2
            id="spice-banner"
            className="font-display text-[36px] leading-[1.06] font-bold tracking-[-0.96px] text-white md:text-5xl"
          >
            Bring Bold Flavours
            <br />
            to Your Kitchen
          </h2>
          <p className="text-lg leading-[1.4] text-white/88">
            Pure spices, tasty snacks and everyday essentials —
            <br className="hidden md:block" /> all in one place.
          </p>
          <div className="pt-2.5">
            <Link
              href={LISTING_PATH}
              className="flex h-14 items-center gap-2.5 rounded-full bg-white px-7 text-[17px] font-semibold text-rust drop-shadow-[0px_6px_8px_rgba(0,0,0,0.14)] transition-transform hover:-translate-y-0.5"
            >
              Shop Food Range
              <ArrowRight size={18} strokeWidth={2.2} className="shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
