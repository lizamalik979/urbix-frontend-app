"use client";

import { ChevronLeft, ChevronRight, Package } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RatingStars } from "@/components/product/RatingStars";
import ProductImage from "@/components/ui/ProductImage";
import type { FeaturedReview } from "@/lib/reviews";

const AUTOPLAY_MS = 6000;
const SWIPE_THRESHOLD = 40;

/** Slot index relative to the active card → visual position and opacity. */
function slotFor(offset: number, count: number) {
  // offset 0 = active, 1–2 = peeking on the right, last = parked on the left (with up to three, all are in view).
  if (offset === 0) return { slot: 0, opacity: 1 };
  if (count > 3 && offset === count - 1) return { slot: -1, opacity: 0 };
  if (offset <= 2) return { slot: offset, opacity: 0.5 };
  return { slot: 3, opacity: 0 };
}

export function TestimonialsCarousel({ items }: { items: FeaturedReview[] }) {
  const count = items.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const pointerStart = useRef<number | null>(null);

  const go = useCallback(
    (index: number) => setActive((index + count) % count),
    [count],
  );

  useEffect(() => {
    if (paused || count < 2) return;
    const id = window.setTimeout(() => go(active + 1), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [active, paused, count, go]);

  return (
    <div
      aria-roledescription="carousel"
      aria-label="Customer reviews"
      className="relative w-full wide:h-[456px] wide:w-[970px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="relative h-[650px] touch-pan-y overflow-hidden sm:h-[430px] wide:absolute wide:top-0 wide:left-7 wide:w-[942px]"
        onPointerDown={(e) => {
          pointerStart.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (pointerStart.current === null) return;
          const delta = e.clientX - pointerStart.current;
          pointerStart.current = null;
          if (Math.abs(delta) > SWIPE_THRESHOLD) go(active + (delta < 0 ? 1 : -1));
        }}
      >
        {items.map((item, i) => {
          const offset = (i - active + count) % count;
          const { slot, opacity } = slotFor(offset, count);
          const isActive = offset === 0;
          const isPeek = opacity > 0 && !isActive;

          return (
            <div
              key={item.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={!isActive}
              inert={!isActive && !isPeek}
              onClick={isPeek ? () => go(i) : undefined}
              className={`absolute top-3.5 left-0 h-[590px] w-full transition-[transform,opacity] duration-700 ease-out sm:h-[371px] sm:w-[492px] ${
                isPeek ? "cursor-pointer" : ""
              } ${opacity === 0 ? "pointer-events-none" : ""}`}
              style={{
                transform: `translateX(calc(${slot} * (100% + 20px)))`,
                opacity,
              }}
            >
              <TestimonialCard item={item} active={isActive} />
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous review"
            onClick={() => go(active - 1)}
            className="absolute top-[171px] left-0 z-10 hidden size-14 items-center justify-center rounded-[28px] bg-white/92 drop-shadow-[0px_6px_9px_rgba(0,0,0,0.14)] transition-transform hover:scale-105 sm:flex wide:left-0"
          >
            <ChevronLeft size={22} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            aria-label="Next review"
            onClick={() => go(active + 1)}
            className="absolute top-[171px] right-0 z-10 hidden size-14 items-center justify-center rounded-[28px] bg-white/92 drop-shadow-[0px_6px_9px_rgba(0,0,0,0.14)] transition-transform hover:scale-105 sm:flex wide:right-auto wide:left-[907px]"
          >
            <ChevronRight size={22} strokeWidth={2.4} />
          </button>

          <div className="mt-2 flex justify-center gap-2 wide:absolute wide:top-[441px] wide:left-[230px] wide:mt-0">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show review ${i + 1}`}
                aria-current={i === active}
                onClick={() => go(i)}
                className={`h-2 rounded-[4px] transition-all duration-300 ${
                  i === active ? "w-6 bg-rust" : "w-2 bg-brown"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function TestimonialCard({ item, active }: { item: FeaturedReview; active: boolean }) {
  return (
    <article className="group relative flex size-full flex-col overflow-hidden rounded-[24px] border-[1.5px] border-white bg-white/78 p-2 shadow-[0px_16px_36px_0px_rgba(102,77,26,0.1)] backdrop-blur-[10px] transition-transform duration-300 hover:-translate-y-1 sm:block sm:p-0">
      <div className="relative h-[240px] shrink-0 overflow-hidden rounded-[16px] bg-sand sm:absolute sm:top-[8.5px] sm:left-[8.5px] sm:h-[351px] sm:w-[247px]">
        {item.product.image ? (
          <ProductImage
            src={item.product.image}
            alt=""
            fill
            sizes="(min-width: 640px) 247px, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <Package aria-hidden size={56} strokeWidth={1.2} className="absolute inset-0 m-auto text-amber" />
        )}
      </div>
      <div className="relative px-4 pt-2 pb-4 sm:static sm:p-0">
        <p
          aria-hidden
          className="font-display text-[72px] leading-none font-bold text-amber sm:absolute sm:top-[20.5px] sm:left-[278.5px] sm:leading-normal"
        >
          “
        </p>
        <div
          role="img"
          aria-label={`Rated ${item.rating} out of 5`}
          className="absolute top-7 right-4 sm:top-[45px] sm:right-[18px]"
        >
          <RatingStars rating={item.rating} size={16} gap={2} />
        </div>
        <blockquote className="line-clamp-4 text-[19px] leading-[1.5] break-words sm:line-clamp-5 sm:absolute sm:top-[94.5px] sm:left-[278.5px] sm:w-[196px]">
          “{item.comment}”
        </blockquote>
        <span
          aria-hidden
          className="mt-5 block h-[1.5px] w-[34px] bg-brown sm:absolute sm:top-[256.5px] sm:left-[278.5px] sm:mt-0"
        />
        <div className="mt-5 flex items-center gap-3.5 sm:absolute sm:top-[276.5px] sm:left-[278.5px] sm:w-[196px] sm:mt-0">
          <span
            aria-hidden
            className="flex size-[60px] shrink-0 items-center justify-center rounded-full bg-sand font-display text-2xl font-semibold text-rust"
          >
            {[...item.name][0]?.toUpperCase()}
          </span>
          <div className="flex min-w-0 flex-col gap-[5px] pt-[1px]">
            <p className="truncate font-display text-base font-semibold">{item.name}</p>
            {/* Only the front card's link works: a click on a peeking card brings that card forward */}
            <Link
              href={item.product.href}
              tabIndex={active ? undefined : -1}
              draggable={false}
              className={`line-clamp-2 text-[13px] leading-[1.35] underline-offset-2 hover:underline ${
                active ? "" : "pointer-events-none"
              }`}
            >
              {item.product.name}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
