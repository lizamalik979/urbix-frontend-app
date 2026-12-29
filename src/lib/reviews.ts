/**
 * The signed-in shopper's own review of a product, and the rules for writing one.
 * Shared by the server (review-api.ts, actions/reviews.ts) and the review form, so it holds no server code.
 *
 * The limits mirror forever-backend's reviewAddBody (middlewares/schemas.ts).
 */

export const TITLE_MAX = 120;
export const COMMENT_MIN = 3;
export const COMMENT_MAX = 2000;

/** Spoken and shown next to the star picker, index = stars - 1. */
export const RATING_LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"] as const;

export type ReviewStatus = "pending" | "approved" | "rejected";

export type MyReview = {
  id: string;
  rating: number;
  title: string;
  comment: string;
  status: ReviewStatus;
  /** Set by the admin when the review was rejected. */
  rejectionReason: string | null;
  /** ISO date of the last edit. */
  updatedAt: string | null;
};

export type MyReviewState =
  | { signedIn: false }
  | {
      signedIn: true;
      /** True when the shopper has a paid or delivered order for the product: only then can they add or edit. */
      canReview: boolean;
      review: MyReview | null;
    };

/**
 * Whether the shopper may still change their review: only with a qualifying order, and only until it is
 * published. A pending or rejected review can be edited; an approved one can only be deleted.
 */
export function canEditReview(state: MyReviewState): boolean {
  return state.signedIn && state.canReview && state.review?.status !== "approved";
}

/** What a review action returns to the form. */
export type ReviewActionResult = { ok: boolean; message: string } | null;

/** An error message for the form's values, or null if the API will accept them. */
export function checkReview(rating: number, title: string, comment: string): string | null {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return "Choose a star rating.";
  if (title.length > TITLE_MAX) return `Keep the title under ${TITLE_MAX} characters.`;
  if (comment.length < COMMENT_MIN) return "Tell us a little about the product in your review.";
  if (comment.length > COMMENT_MAX) return `Keep your review under ${COMMENT_MAX} characters.`;
  return null;
}

/** A published review as the homepage's "What Our Customers Say" shows it. */
export type FeaturedReview = {
  id: string;
  /** Already shortened by the API, e.g. "Priya S." */
  name: string;
  rating: number;
  comment: string;
  product: { name: string; image: string | null; href: string };
};

export type FeaturedReviews = { reviews: FeaturedReview[]; average: number; total: number };
