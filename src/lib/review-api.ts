/**
 * Server-side reads of the signed-in shopper's own review.
 *
 * Endpoint used:
 *   GET /api/v1/review/my-review/:productId   { review, canReview }; the review is returned even while it
 *                                             awaits approval, which the public list (product-api.ts) leaves out
 *
 * Writes live in app/actions/reviews.ts.
 */

import { API_URL } from "./auth-api";
import { asRecord, asNumber, asString } from "./json";
import type { MyReview, MyReviewState, ReviewStatus } from "./reviews";
import { getSessionToken } from "./session";

const OBJECT_ID = /^[a-f\d]{24}$/i;

/**
 * Whether the shopper is signed in, may review this product, and their review if they wrote one.
 * Reads the session cookie, so render whatever awaits it behind <Suspense>. Never throws: on failure
 * the shopper is treated as signed in but unable to review, so the page never offers a form that would fail.
 */
export async function getMyReview(productId: string): Promise<MyReviewState> {
  const token = await getSessionToken();
  if (!token) return { signedIn: false };
  if (!OBJECT_ID.test(productId)) return { signedIn: true, canReview: false, review: null };

  const res = await fetch(`${API_URL}/api/v1/review/my-review/${productId}`, {
    headers: { Accept: "application/json", token },
    cache: "no-store",
  }).catch(() => null);

  // An expired or revoked token: the shopper has to sign in again
  if (res?.status === 401) return { signedIn: false };
  if (!res?.ok) return { signedIn: true, canReview: false, review: null };

  const data = asRecord(asRecord(await res.json().catch(() => null))?.data);
  return {
    signedIn: true,
    canReview: data?.canReview === true,
    review: parseMyReview(data?.review),
  };
}

const STATUSES: ReviewStatus[] = ["pending", "approved", "rejected"];

function parseMyReview(raw: unknown): MyReview | null {
  const r = asRecord(raw);
  const id = asString(r?._id);
  const rating = asNumber(r?.rating);
  if (!r || !id || rating === null) return null;

  // Reviews from before the approval workflow only carry `isApproved`
  const status = STATUSES.find((s) => s === r.status) ?? (r.isApproved === true ? "approved" : "pending");
  return {
    id,
    rating,
    title: asString(r.title) ?? "",
    comment: asString(r.comment) ?? "",
    status,
    rejectionReason: asString(r.rejectionReason),
    updatedAt: asString(r.updatedAt) ?? asString(r.createdAt),
  };
}
