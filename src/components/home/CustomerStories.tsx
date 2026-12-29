import { ArrowRight, Leaf, ShieldCheck, UsersRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { RatingStars } from "@/components/product/RatingStars";
import { getFeaturedReviews } from "@/lib/catalog-api";
import { formatCount } from "@/lib/product-detail";
import { TestimonialsCarousel } from "./TestimonialsCarousel";

const trustPoints = [
  { Icon: ShieldCheck, lines: ["Trusted Quality", "Always"] },
  { Icon: UsersRound, lines: ["Loved by Families", "Across India"] },
  { Icon: Leaf, lines: ["A Healthier Choice", "for Your Family"] },
];

/** How many reviews the carousel cycles through. */
const REVIEW_COUNT = 10;

/** The top 4 and 5 star customer reviews approved in the admin panel. Left out while there are none (or the API is unreachable). */
export async function CustomerStories() {
  const { reviews, average, total } = await getFeaturedReviews(REVIEW_COUNT);
  if (reviews.length === 0) return null;

  return (
    <section
      aria-labelledby="customer-stories"
      className="relative overflow-hidden bg-ivory pt-16 pb-14 wide:h-[720px] wide:p-0"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute top-[561px] left-[-144px] hidden h-[420px] w-[2200px] wide:block"
      >
        <div className="absolute inset-[-1.43%_-0.27%]">
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative Figma SVG stretched to its frame */}
          <img src="/icons/stories-wave.svg" alt="" className="block size-full max-w-none" />
        </div>
      </div>

      <div className="page-container relative flex flex-col gap-10 wide:block wide:h-full">
        <div className="flex flex-col items-start wide:absolute wide:top-[88px]">
          <div className="flex items-center gap-4">
            <p className="text-sm font-bold tracking-[4.48px]">REAL STORIES</p>
            <span aria-hidden className="h-[1.2px] w-[104px] bg-rust" />
          </div>
          <h2
            id="customer-stories"
            className="pt-3.5 font-display text-[40px] leading-[1.04] font-bold tracking-[-0.54px] md:text-[54px]"
          >
            What Our
            <br />
            Customers Say
          </h2>
          <p className="pt-4 text-[17px] leading-[1.5]">
            From everyday meals to family gatherings,
            <br />
            see why families across India trust URBIX.
          </p>
          <div className="mt-[26px] flex items-center gap-3 rounded-full bg-white/70 px-[22px] py-3 shadow-[0px_6px_18px_0px_rgba(102,77,26,0.08)]">
            <div role="img" aria-label={`Rated ${average} out of 5`}>
              <RatingStars rating={average} size={20} gap={3} />
            </div>
            <p className="font-display font-semibold" aria-hidden>
              <span className="text-[22px]">{average}</span>
              <span className="text-[15px]">/5</span>
            </p>
            <span aria-hidden className="h-[22px] w-px bg-brown" />
            <p className="text-[13px] font-medium">
              from {formatCount(total)} {total === 1 ? "review" : "reviews"}
            </p>
          </div>
          <Link
            href={reviews[0].product.href}
            className="mt-7 flex items-center gap-3 rounded-full bg-rust py-[15px] pr-7 pl-[30px] text-[17px] font-semibold text-white shadow-[0px_8px_20px_0px_rgba(117,52,21,0.25)] transition-colors hover:bg-brown"
          >
            Read More Reviews
            <ArrowRight size={20} className="shrink-0" />
          </Link>
        </div>

        {/* Decorative accent strokes beside the carousel */}
        <Image
          src="/icons/sparkle.svg"
          width={40}
          height={48}
          alt=""
          aria-hidden
          className="absolute top-[86px] left-[372px] hidden wide:block"
        />

        <div className="wide:absolute wide:top-[90px] wide:left-[384px]">
          <TestimonialsCarousel items={reviews} />
        </div>

        {/* Phones: a stacked list. Tablets up: one row of equal columns split by rules. */}
        <ul className="flex flex-col gap-5 md:grid md:grid-cols-3 md:gap-0 wide:absolute wide:top-[580px] wide:left-[518px] wide:flex wide:flex-row wide:items-center">
          {trustPoints.map(({ Icon, lines }, i) => (
            <li
              key={lines[0]}
              className={`flex items-center gap-4 md:gap-3 md:py-1.5 wide:gap-4 ${
                i === 0
                  ? "md:pr-5 wide:pr-11"
                  : "md:border-l md:border-rust md:px-5 wide:px-11"
              }`}
            >
              <Icon size={40} strokeWidth={1.4} className="shrink-0 text-rust" />
              <span className="text-base leading-[1.4] font-medium">
                {lines[0]}
                <br />
                {lines[1]}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
