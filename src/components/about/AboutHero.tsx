import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { AboutHero as AboutHeroContent } from "@/lib/about";
import { BRANDS_PATH } from "@/lib/brands";
import { LISTING_PATH } from "@/lib/catalog";

/** Page header. Without the admin's copy it is just the page's name and links; with an image it splits in two. */
export function AboutHero({ hero }: { hero: AboutHeroContent | null }) {
  const title = hero?.title ?? "About URBIX";
  // The last word takes the accent colour, as on the Our Brands page.
  const split = title.lastIndexOf(" ");
  const [lead, accent] = split > 0 ? [title.slice(0, split), title.slice(split + 1)] : ["", title];

  return (
    <section aria-labelledby="about-hero-title" className="border-b border-sand bg-linear-to-b from-ivory to-sand/50">
      <div
        className={`page-container grid items-center gap-10 py-12 md:py-16 lg:gap-16 lg:py-20 ${hero?.image ? "lg:grid-cols-2" : ""}`}
      >
        <div className="flex flex-col items-start">
          {hero?.eyebrow && (
            <p className="pb-5 text-[13px] font-bold tracking-[3.6px] text-rust uppercase">{hero.eyebrow}</p>
          )}
          <h1
            id="about-hero-title"
            className="max-w-[900px] font-display text-[48px] leading-none font-bold tracking-[-1.5px] text-balance md:text-[72px] md:tracking-[-2.4px]"
          >
            {lead && <>{lead} </>}
            <span className="text-rust">{accent}</span>
          </h1>
          {hero?.description && (
            <p className="max-w-[600px] pt-6 text-lg leading-[1.6] text-espresso/75 md:text-xl">{hero.description}</p>
          )}
          <div className="flex flex-wrap gap-3 pt-8">
            <Link
              href={LISTING_PATH}
              className="flex h-14 items-center gap-2.5 rounded-full bg-rust px-7 text-[17px] font-semibold text-white transition-colors hover:bg-brown"
            >
              Shop all products
              <ArrowRight size={18} strokeWidth={2.2} className="shrink-0" />
            </Link>
            <Link
              href={BRANDS_PATH}
              className="flex h-14 items-center rounded-full border border-espresso px-7 text-[17px] font-semibold transition-colors hover:bg-espresso hover:text-white"
            >
              Our Brands
            </Link>
          </div>
        </div>

        {hero?.image && (
          <div className="relative aspect-4/3 overflow-hidden rounded-[32px] bg-oat">
            <Image
              src={hero.image}
              alt=""
              fill
              preload
              sizes="(min-width: 1440px) 640px, (min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        )}
      </div>
    </section>
  );
}
