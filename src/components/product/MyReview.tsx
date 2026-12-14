"use client";

import { CircleCheck, Info, PenLine, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  createContext,
  startTransition,
  use,
  useActionState,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { deleteReview } from "@/app/actions/reviews";
import { formatReviewDate } from "@/lib/product-detail";
import { canEditReview, type MyReview, type MyReviewState } from "@/lib/reviews";
import { FormError } from "@/components/auth/FormParts";
import { RatingStars } from "./RatingStars";
import { outlinePillClass } from "./SectionTitle";

/*
 * The signed-in shopper's own review on the product page: the section's "Rate this product" button,
 * the "Your review" card, and the review form dialog (ReviewForm.tsx). They share one promise of the
 * shopper's review state, created on the server (getMyReview) and read with use(), so each piece must
 * render inside <Suspense>: it reads the session, which the prerendered page can't include.
 */

type MyReviewContextValue = {
  productId: string;
  productName: string;
  myReview: Promise<MyReviewState>;
  formOpen: boolean;
  openForm: () => void;
  closeForm: () => void;
  /** A confirmation shown in place of / above the card ("Thanks for your review!"). */
  notice: string | null;
  setNotice: (notice: string | null) => void;
};

/** The "Your review" card's anchor, linked from "View your rating". */
export const MY_REVIEW_ID = "my-review";

const MyReviewContext = createContext<MyReviewContextValue | null>(null);

export function useMyReview() {
  const ctx = use(MyReviewContext);
  if (!ctx) throw new Error("useMyReview must be used inside <MyReviewProvider>");
  return ctx;
}

export function MyReviewProvider({
  productId,
  productName,
  myReview,
  children,
}: {
  productId: string;
  productName: string;
  myReview: Promise<MyReviewState>;
  children: ReactNode;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const value = useMemo<MyReviewContextValue>(
    () => ({
      productId,
      productName,
      myReview,
      formOpen,
      openForm: () => {
        setNotice(null);
        setFormOpen(true);
      },
      closeForm: () => setFormOpen(false),
      notice,
      setNotice,
    }),
    [productId, productName, myReview, formOpen, notice],
  );

  return <MyReviewContext value={value}>{children}</MyReviewContext>;
}

/* ------------------------------------------------------------ header button */

/** The action beside the section title: sign in, write a review, or view the one they wrote, depending on the shopper. */
export function ReviewButton() {
  const { productId, myReview, openForm } = useMyReview();
  const state = use(myReview);

  if (!state.signedIn) {
    const next = `/products/${productId}#reviews`;
    return (
      <Link href={`/login?${new URLSearchParams({ next })}`} className={outlinePillClass}>
        Rate this product
      </Link>
    );
  }

  // Already reviewed: point to their review card below, which has edit and delete
  if (state.review) {
    return (
      <a href={`#${MY_REVIEW_ID}`} className={outlinePillClass}>
        View your rating
      </a>
    );
  }

  if (state.canReview) {
    return (
      <button type="button" onClick={openForm} aria-haspopup="dialog" className={outlinePillClass}>
        Rate this product
      </button>
    );
  }

  return (
    <p className="flex max-w-[320px] items-start gap-2 self-start text-[15px] leading-snug sm:self-auto">
      <Info size={18} strokeWidth={1.75} className="mt-px shrink-0 text-rust" />
      Reviews are open to customers who have bought this product.
    </p>
  );
}

/* ------------------------------------------------------------ your review */

/** The shopper's own review, with delete, and edit until it is published (its moderation status is for admins only). Renders only the notice when there's none. */
export function MyReviewCard() {
  const { myReview, notice } = useMyReview();
  const state = use(myReview);
  const review = state.signedIn ? state.review : null;

  if (!review) return notice ? <Notice message={notice} /> : null;
  return (
    <div className="flex flex-col gap-4">
      {notice && <Notice message={notice} />}
      <ReviewSummary review={review} canEdit={canEditReview(state)} />
    </div>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <p role="status" className="flex items-start gap-2.5 rounded-2xl bg-white/80 px-5 py-4 text-[16px] font-medium">
      <CircleCheck size={20} strokeWidth={1.75} className="mt-px shrink-0 text-rust" />
      {message}
    </p>
  );
}

function ReviewSummary({ review, canEdit }: { review: MyReview; canEdit: boolean }) {
  const { openForm } = useMyReview();
  const date = formatReviewDate(review.updatedAt);

  return (
    <article
      id={MY_REVIEW_ID}
      tabIndex={-1}
      aria-labelledby="my-review-title"
      className="flex scroll-mt-[177px] flex-col focus:outline-none gap-[18px] rounded-3xl border border-rust/25 bg-white px-6 py-7 md:px-[30px]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="my-review-title" className="text-[13px] font-bold tracking-[2.6px]">
          YOUR REVIEW
        </h3>
        {date && <p className="text-[14px]">Last updated {date}</p>}
      </div>

      <p className="flex items-center gap-3">
        <RatingStars rating={review.rating} size={18} gap={5} />
        <span className="sr-only">Rated {review.rating} out of 5</span>
      </p>
      <div className="flex flex-col gap-2">
        {review.title && <p className="font-display text-[20px] font-semibold">{review.title}</p>}
        <p className="text-[17px] leading-7 whitespace-pre-line">{review.comment}</p>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {canEdit && (
          <button
            type="button"
            onClick={openForm}
            aria-haspopup="dialog"
            className="flex items-center gap-2 text-[15px] font-semibold text-rust hover:text-brown"
          >
            <PenLine size={17} strokeWidth={1.75} aria-hidden />
            Edit review
          </button>
        )}
        <DeleteReview reviewId={review.id} />
      </div>
    </article>
  );
}

/** Delete, after an inline confirmation. */
function DeleteReview({ reviewId }: { reviewId: string }) {
  const { productId, setNotice } = useMyReview();
  const [confirming, setConfirming] = useState(false);
  const [result, action, pending] = useActionState(
    async (prev: Awaited<ReturnType<typeof deleteReview>>, form: FormData) => {
      const res = await deleteReview(prev, form);
      if (res?.ok) startTransition(() => setNotice(res.message));
      return res;
    },
    null,
  );

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="flex items-center gap-2 text-[15px] font-semibold hover:text-rust"
      >
        <Trash2 size={17} strokeWidth={1.75} aria-hidden />
        Delete
      </button>
    );
  }

  return (
    <form action={action} className="flex w-full flex-col gap-3">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="reviewId" value={reviewId} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className="text-[15px] font-medium">Delete your review? This can&apos;t be undone.</p>
        <button
          type="submit"
          disabled={pending}
          className="h-10 rounded-full bg-rust px-5 text-[15px] font-semibold text-white transition-colors hover:bg-brown disabled:opacity-70"
        >
          {pending ? "Deleting…" : "Delete review"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className="text-[15px] font-semibold hover:text-rust"
        >
          Keep it
        </button>
      </div>
      <FormError message={result && !result.ok ? result.message : null} />
    </form>
  );
}
