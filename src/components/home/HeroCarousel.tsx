"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { LISTING_PATH } from "@/lib/catalog";
import { heroSlides, type HeroSlide } from "@/lib/home-content";

const AUTOPLAY_MS = 6000;

const themeStyles: Record<
  HeroSlide["theme"],
  {
    eyebrow: string;
    title: string;
    body: string;
    primaryText: string;
    secondary: string;
  }
> = {
  light: {
    eyebrow: "text-rust",
    title: "text-espresso",
    body: "text-espresso",
    primaryText: "text-rust",
    secondary: "border-rust text-rust hover:bg-rust hover:text-white",
  },
  dark: {
    eyebrow: "text-[#cfe4ff]",
    title: "text-white",
    body: "text-[#eaf3ff]",
    primaryText: "text-[#0b4ea2]",
    secondary: "border-white text-white hover:bg-white hover:text-[#0b4ea2]",
  },
  neutral: {
    eyebrow: "text-rust",
    title: "text-espresso",
    body: "text-espresso",
    primaryText: "text-rust",
    secondary:
      "border-espresso text-espresso hover:bg-espresso hover:text-white",
  },
};

export function HeroCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = heroSlides.length;

  const go = useCallback(
    (index: number) => setActive((index + count) % count),
    [count],
  );

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => go(active + 1), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [active, paused, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="page-container pt-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative h-[560px] overflow-hidden rounded-[28px] bg-espresso md:h-[600px]">
        {heroSlides.map((slide, i) => {
          const styles = themeStyles[slide.theme];
          const isActive = i === active;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={!isActive}
              inert={!isActive}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                isActive ? "z-10 opacity-100" : "z-0 opacity-0"
              }`}
            >
              <div className="absolute" style={slide.imageFrame}>
                <Image
                  src={slide.image}
                  alt=""
                  fill
                  sizes="(min-width: 1440px) 1503px, 110vw"
                  preload={i === 0}
                  className="object-cover"
                />
              </div>
              <div
                aria-hidden
                className="absolute inset-y-0 left-0 w-full md:w-[64.2%]"
                style={{ backgroundImage: slide.scrim }}
              />

              <div
                className={`absolute inset-x-6 top-[var(--copy-top-sm)] flex flex-col items-start gap-[var(--copy-gap-sm)] transition-opacity md:inset-x-auto md:gap-[var(--copy-gap)] md:top-[var(--copy-top)] md:left-[110px] ${
                  // Outgoing copy clears fast; incoming copy waits so headlines never overlap.
                  isActive ? "opacity-100 delay-300 duration-500" : "opacity-0 duration-150"
                }`}
                style={
                  {
                    "--copy-top": `${slide.copyTop}px`,
                    // Phones: copy starts higher and sits tighter so the buttons clear the slide dots.
                    "--copy-top-sm": `${Math.min(slide.copyTop, 64)}px`,
                    "--copy-gap": `${slide.copyGap}px`,
                    "--copy-gap-sm": `${Math.min(slide.copyGap, 16)}px`,
                  } as React.CSSProperties
                }
              >
                <p
                  className={`text-sm font-bold tracking-[2.24px] ${styles.eyebrow}`}
                >
                  {slide.eyebrow}
                </p>
                <h2
                  className={`font-display text-[clamp(32px,11vw,48px)] leading-none font-bold tracking-[-1px] md:text-[76px] md:tracking-[-1.52px] ${styles.title}`}
                >
                  {slide.title[0]}
                  <br />
                  {slide.title[1]}
                </h2>
                <p
                  className={`max-w-[500px] text-lg leading-[1.4] font-medium md:text-[21px] ${styles.body}`}
                >
                  {slide.body}
                </p>
                <div className="flex flex-wrap gap-3.5">
                  <Link
                    href={slide.primaryHref ?? LISTING_PATH}
                    className={`flex h-12 items-center gap-2.5 rounded-full bg-white px-6 text-base font-semibold drop-shadow-[0px_6px_8px_rgba(0,0,0,0.14)] transition-transform hover:-translate-y-0.5 md:h-14 md:px-7 md:text-[17px] ${styles.primaryText}`}
                  >
                    {slide.primary}
                    <ArrowRight size={18} strokeWidth={2.4} className="shrink-0" />
                  </Link>
                  {slide.secondary && (
                    <Link
                      href={slide.secondaryHref ?? "#"}
                      className={`flex h-12 items-center rounded-full border-[1.5px] px-6 text-base font-semibold transition-colors md:h-14 md:px-7 md:text-[17px] ${styles.secondary}`}
                    >
                      {slide.secondary}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => go(active - 1)}
          className="absolute top-[272px] left-7 z-20 hidden size-14 items-center justify-center rounded-[28px] bg-white/92 drop-shadow-[0px_6px_9px_rgba(0,0,0,0.14)] transition-transform hover:scale-105 md:flex"
        >
          <ChevronLeft size={22} strokeWidth={2.4} />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => go(active + 1)}
          className="absolute top-[272px] right-7 z-20 hidden size-14 items-center justify-center rounded-[28px] bg-white/92 drop-shadow-[0px_6px_9px_rgba(0,0,0,0.14)] transition-transform hover:scale-105 md:flex"
        >
          <ChevronRight size={22} strokeWidth={2.4} />
        </button>

        <div className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-full bg-white/60 px-3.5 py-2.5">
          {heroSlides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === active}
              onClick={() => go(i)}
              className={`h-2.5 rounded-[5px] border-[1.5px] border-rust transition-all duration-300 ${
                i === active ? "w-8 bg-rust" : "w-2.5"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
