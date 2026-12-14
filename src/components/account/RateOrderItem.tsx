"use client";

import { CircleCheck, PenLine, Star } from "lucide-react";
import Link from "next/link";
import { Suspense, use, type ReactNode } from "react";
import { MyReviewProvider, useMyReview } from "@/components/product/MyReview";
import { RatingStars } from "@/components/product/RatingStars";
import { ReviewDialog } from "@/components/product/ReviewForm";
import { canEditReview, type MyReviewState } from "@/lib/reviews";

/*
 * "Rate this product" on a delivered order's item (My account → order details). It opens the product page's
 * review dialog, so the rules and limits are the same. Once the shopper has reviewed the product it shows their
 * stars instead, with "Edit review" until the review is published. The review's moderation status is never shown to shoppers: only admins see it.
 *
 * `myReview` is getMyReview(productId), created on the server and not awaited, so only this item waits for it.
 * Submitting calls updateTag (actions/reviews.ts), which re-renders the order page with the new review.
 */
export function RateOrderItem({
  productId,
  productName,
  myReview,
}: {
  productId: string;
  productName: string;
  myReview: Promise<MyReviewState>;
}) {
  return (
    <MyReviewProvider productId={productId} productName={productName} myReview={myReview}>
      <Suspense fallback={<RateButton disabled />}>
        <RateAction />
      </Suspense>
      <Suspense fallback={null}>
        <ReviewDialog />
      </Suspense>
    </MyReviewProvider>
  );
}

function RateAction() {
  const { productId, myReview, notice } = useMyReview();
  const state = use(myReview);
  // The order page already needs a session; without one (or a qualifying order) there's nothing to offer
  if (!state.signedIn) return null;
  const { review, canReview } = state;

  return (
    <div className="flex flex-col items-start gap-2">
      {notice && (
        <p role="status" className="flex items-start gap-2 text-[14px] font-medium">
          <CircleCheck size={17} strokeWidth={1.75} className="mt-px shrink-0 text-leaf" aria-hidden />
          {notice}
        </p>
      )}
      {review ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex items-center">
            <RatingStars rating={review.rating} size={16} gap={3} />
            <span className="sr-only">You rated it {review.rating} out of 5</span>
          </span>
          {canEditReview(state) && <EditButton />}
          <Link
            href={`/products/${productId}#reviews`}
            className="text-[14px] font-semibold underline-offset-2 hover:text-rust hover:underline"
          >
            View your rating
          </Link>
        </div>
      ) : (
        canReview && <RateButton />
      )}
    </div>
  );
}

function RateButton({ disabled = false }: { disabled?: boolean }) {
  // The fallback renders outside the review state, so it can't open the dialog
  return disabled ? (
    <span aria-hidden className={`${rateButtonClass} opacity-60`}>
      <Star size={16} strokeWidth={1.75} />
      Rate this product
    </span>
  ) : (
    <OpenFormButton className={rateButtonClass}>
      <Star size={16} strokeWidth={1.75} aria-hidden />
      Rate this product
    </OpenFormButton>
  );
}

function EditButton() {
  return (
    <OpenFormButton className="flex items-center gap-1.5 text-[14px] font-semibold text-rust hover:text-brown">
      <PenLine size={15} strokeWidth={1.75} aria-hidden />
      Edit review
    </OpenFormButton>
  );
}

function OpenFormButton({ className, children }: { className: string; children: ReactNode }) {
  const { openForm } = useMyReview();
  return (
    <button type="button" onClick={openForm} aria-haspopup="dialog" className={className}>
      {children}
    </button>
  );
}

const rateButtonClass =
  "flex h-10 items-center gap-2 rounded-full border-[1.5px] border-rust bg-white px-4 text-[14px] font-semibold text-rust transition-colors hover:bg-ivory";
