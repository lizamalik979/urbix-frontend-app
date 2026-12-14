"use client";

import { Star, X } from "lucide-react";
import { startTransition, use, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { submitReview } from "@/app/actions/reviews";
import { FormError, TextField, primaryButtonClass } from "@/components/auth/FormParts";
import {
  checkReview,
  COMMENT_MAX,
  RATING_LABELS,
  TITLE_MAX,
  type MyReview,
  type ReviewActionResult,
} from "@/lib/reviews";
import { useMyReview } from "./MyReview";

/**
 * The modal review form, opened by "Rate this product" / "Edit review". Render it inside <Suspense>:
 * it reads the shopper's review state to pre-fill an edit.
 */
export function ReviewDialog() {
  const { formOpen, closeForm, myReview } = useMyReview();
  const state = use(myReview);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (formOpen && !el.open) el.showModal();
    else if (!formOpen && el.open) el.close();
  }, [formOpen]);

  return (
    <dialog
      ref={dialog}
      // Esc and the close button both end up here
      onClose={closeForm}
      aria-labelledby="review-form-title"
      className="m-auto max-h-[calc(100dvh-32px)] w-[min(640px,calc(100vw-32px))] overflow-y-auto overscroll-contain rounded-[28px] bg-white p-0 text-espresso backdrop:bg-espresso/55"
    >
      {/* Mounted only while open, so each opening starts from the saved review */}
      {formOpen && state.signedIn && <ReviewForm review={state.review} />}
    </dialog>
  );
}

function ReviewForm({ review }: { review: MyReview | null }) {
  const { productId, productName, closeForm, setNotice } = useMyReview();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [title, setTitle] = useState(review?.title ?? "");
  const [comment, setComment] = useState(review?.comment ?? "");
  const [clientError, setClientError] = useState<string | null>(null);

  const [result, action, pending] = useActionState(async (prev: ReviewActionResult, form: FormData) => {
    const res = await submitReview(prev, form);
    if (res?.ok) {
      startTransition(() => {
        setNotice(res.message);
        closeForm();
      });
    }
    return res;
  }, null);

  // Submitted through onSubmit rather than the form's action prop, so React doesn't reset the fields
  // after a refused submission
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = checkReview(rating, title.trim(), comment.trim());
    setClientError(invalid);
    if (invalid) return;
    const form = new FormData(event.currentTarget);
    startTransition(() => action(form));
  }

  const error = clientError ?? (result && !result.ok ? result.message : null);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6 px-6 py-7 md:px-10 md:py-9">
      <input type="hidden" name="productId" value={productId} />

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h2 id="review-form-title" className="font-display text-[28px] leading-tight font-semibold tracking-[-0.56px] md:text-[32px]">
            {review ? "Edit your review" : "Rate this product"}
          </h2>
          <p className="text-[16px]">{productName}</p>
        </div>
        <button
          type="button"
          onClick={closeForm}
          aria-label="Close"
          className="-mt-1 -mr-2 flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-ivory hover:text-rust"
        >
          <X size={22} strokeWidth={1.75} />
        </button>
      </div>

      <StarInput
        value={rating}
        onChange={(value) => {
          setRating(value);
          setClientError(null);
        }}
      />

      <TextField
        id="review-title"
        name="title"
        label="Title (optional)"
        placeholder="Sum it up in a few words"
        maxLength={TITLE_MAX}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <div className="flex flex-col gap-2">
        <label htmlFor="review-comment" className="text-[15px] font-semibold">
          Your review
        </label>
        <textarea
          id="review-comment"
          name="comment"
          rows={6}
          required
          maxLength={COMMENT_MAX}
          placeholder="What did you like or dislike? How did you use it?"
          aria-describedby="review-comment-count"
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            setClientError(null);
          }}
          className="resize-y rounded-[22px] border border-sand bg-ivory px-[22px] py-4 text-base leading-relaxed placeholder:text-espresso/70 focus:border-rust focus:outline-none"
        />
        <p id="review-comment-count" className="self-end text-[13px]">
          {comment.length} / {COMMENT_MAX}
        </p>
      </div>

      <FormError message={error} />

      <p className="text-[14px] leading-snug">Our team checks every review before it appears on the page.</p>

      <div className="flex flex-col-reverse items-center gap-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={closeForm} className="text-[16px] font-semibold hover:text-rust">
          Cancel
        </button>
        <button type="submit" disabled={pending} className={`${primaryButtonClass} sm:w-auto`}>
          {pending ? "Submitting…" : review ? "Update review" : "Submit review"}
        </button>
      </div>
    </form>
  );
}

/** Five radio buttons drawn as stars; arrow keys move between them like any radio group. */
function StarInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [hovered, setHovered] = useState(0);
  const shown = hovered || value;

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[15px] font-semibold">Your rating</legend>
      <div className="flex items-center gap-4">
        <div className="flex gap-1.5" onMouseLeave={() => setHovered(0)}>
          {RATING_LABELS.map((label, i) => {
            const stars = i + 1;
            return (
              <label key={stars} className="cursor-pointer" onMouseEnter={() => setHovered(stars)}>
                <input
                  type="radio"
                  name="rating"
                  value={stars}
                  checked={value === stars}
                  onChange={() => onChange(stars)}
                  className="peer sr-only"
                />
                <Star
                  aria-hidden
                  size={36}
                  strokeWidth={1}
                  className={`rounded-md transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-rust peer-focus-visible:ring-offset-2 ${
                    stars <= shown ? "fill-amber text-amber" : "fill-sand text-sand"
                  }`}
                />
                <span className="sr-only">
                  {stars} {stars === 1 ? "star" : "stars"}, {label}
                </span>
              </label>
            );
          })}
        </div>
        <span aria-hidden className="text-[16px] font-semibold">
          {shown > 0 ? RATING_LABELS[shown - 1] : ""}
        </span>
      </div>
    </fieldset>
  );
}
