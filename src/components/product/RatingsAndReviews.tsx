import Image from "next/image";
import { Suspense } from "react";
import { formatCount, formatReviewDate, type ProductDetail, type Review } from "@/lib/product-detail";
import type { MyReviewState } from "@/lib/reviews";
import { HelpfulButton } from "./HelpfulButton";
import { MyReviewCard, MyReviewProvider, ReviewButton } from "./MyReview";
import { RatingStars } from "./RatingStars";
import { ReviewDialog } from "./ReviewForm";
import { OutlinePillButton, SectionTitle } from "./SectionTitle";

/**
 * Approved reviews and the rating summary (cached with the product), plus the shopper's own review and
 * the review form. Those depend on the session, so they stream in behind their own <Suspense> boundaries
 * from `myReview` (getMyReview, not awaited) while the rest of the section is prerendered.
 */
export function RatingsAndReviews({
  id,
  name,
  rating,
  reviewPhotos,
  reviewPhotoCount,
  reviews,
  myReview,
}: Pick<ProductDetail, "id" | "name" | "rating" | "reviewPhotos" | "reviewPhotoCount" | "reviews"> & {
  myReview: Promise<MyReviewState>;
}) {
  // The last tile is covered by a "+N" counter for the photos not shown.
  const hiddenPhotos = reviewPhotoCount - (reviewPhotos.length - 1);

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-title"
      className="scroll-mt-[177px] bg-linear-to-b from-sand to-ivory leading-[1.3]"
    >
      <MyReviewProvider productId={id} productName={name} myReview={myReview}>
        <div className="page-container flex flex-col gap-8 pt-20 pb-[88px]">
          <SectionTitle
            id="reviews-title"
            eyebrow="REAL STORIES"
            title="Ratings & Reviews"
            action={
              <Suspense fallback={<OutlinePillButton disabled>Rate this product</OutlinePillButton>}>
                <ReviewButton />
              </Suspense>
            }
          />

          <div className="flex flex-col gap-8 rounded-[28px] bg-white/80 px-6 py-8 md:flex-row md:flex-wrap md:items-center md:gap-x-14 md:px-10 xl:flex-nowrap">
            <div className="flex flex-col items-start gap-2">
              <p className="flex items-baseline gap-1">
                <span className="font-display text-[72px] leading-[91px] font-semibold tracking-[-1.44px]">
                  {rating.average}
                </span>
                <span className="font-display text-[26px] font-medium">/5</span>
              </p>
              <RatingStars rating={rating.average} size={20} gap={5} />
              <p className="text-[15px]">
                {formatCount(rating.count)} {rating.count === 1 ? "review" : "reviews"}
              </p>
            </div>

            <ul aria-label="Rating breakdown" className="flex min-w-[240px] flex-1 flex-col gap-2.5">
              {rating.distribution.map(({ stars, percent }) => (
                <li key={stars} className="flex items-center gap-3.5 text-[15px]">
                  <span className="w-[30px] shrink-0 font-semibold">
                    {stars}★<span className="sr-only"> stars</span>
                  </span>
                  <span className="relative h-2.5 max-w-[540px] flex-1 overflow-hidden rounded-[5px] bg-sand">
                    <span
                      className={`absolute inset-y-0 left-0 min-w-[5.4px] rounded-[5px] ${
                        stars >= 4 ? "bg-rust" : "bg-amber"
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span className="w-[38px] shrink-0">{percent}%</span>
                </li>
              ))}
            </ul>

            {rating.attributes.length > 0 && (
              <ul className="flex gap-6">
                {rating.attributes.map((attribute) => (
                  <li key={attribute.label} className="flex flex-col items-center gap-2">
                    <span className="flex size-[76px] items-center justify-center rounded-full border-4 border-rust bg-white font-display text-[22px] font-semibold">
                      {attribute.score}
                    </span>
                    <span className="text-[15px] font-medium">{attribute.label}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {reviewPhotos.length > 0 && (
            <ul aria-label="Customer photos" className="grid grid-cols-3 gap-3 md:grid-cols-6 md:gap-4">
              {reviewPhotos.map((photo, i) => {
                const isMore = i === reviewPhotos.length - 1 && hiddenPhotos > 0;
                return (
                  <li key={photo.src}>
                    <a
                      href="#"
                      className="relative block aspect-[210.6/180] overflow-hidden rounded-[20px]"
                    >
                      <Image
                        src={photo.src}
                        alt={isMore ? "" : photo.alt}
                        fill
                        sizes="(min-width: 1440px) 211px, (min-width: 768px) 16vw, 33vw"
                        className="object-cover transition-transform duration-500 hover:scale-105"
                      />
                      {isMore && (
                        <span className="absolute inset-0 flex items-center justify-center bg-espresso font-display text-[28px] font-semibold text-white">
                          +{hiddenPhotos}
                          <span className="sr-only"> more customer photos</span>
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}

          <Suspense fallback={null}>
            <MyReviewCard />
          </Suspense>

          {reviews.length === 0 && (
            <p className="text-[17px]">No reviews yet. Customers who have ordered this product can be the first to review it.</p>
          )}

          {reviews.length > 0 && (
            <ul className="grid gap-5 md:grid-cols-2">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </ul>
          )}
        </div>

        <Suspense fallback={null}>
          <ReviewDialog />
        </Suspense>
      </MyReviewProvider>
    </section>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const date = formatReviewDate(review.date);
  return (
    <li className="flex flex-col gap-[18px] rounded-3xl bg-white px-6 py-7 drop-shadow-[0px_10px_14px_rgba(20,10,6,0.07)] md:px-[30px]">
      <p className="flex">
        <RatingStars rating={review.rating} size={18} gap={5} />
        <span className="sr-only">Rated {review.rating} out of 5</span>
      </p>
      <div className="flex flex-col gap-2">
        {review.title && <h3 className="font-display text-[20px] font-semibold">{review.title}</h3>}
        <blockquote className="text-[18px] leading-7 font-medium whitespace-pre-line md:text-[20px] md:leading-[30px]">
          “{review.body}”
        </blockquote>
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {review.avatar ? (
            <Image
              src={review.avatar}
              alt=""
              width={52}
              height={52}
              className="size-[52px] shrink-0 rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden
              className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-sand font-display text-[18px] font-semibold text-rust"
            >
              {review.author.charAt(0)}
            </span>
          )}
          <p className="flex flex-col gap-0.5">
            <span className="text-[16px] font-semibold">{review.author}</span>
            {(date || review.verified) && (
              <span className="text-[14px]">
                {[date, review.verified && "Verified buyer"].filter(Boolean).join(" · ")}
              </span>
            )}
          </p>
        </div>
        {review.helpfulCount !== undefined && <HelpfulButton count={review.helpfulCount} author={review.author} />}
      </div>
    </li>
  );
}
