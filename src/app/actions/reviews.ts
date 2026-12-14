"use server";

import { updateTag } from "next/cache";
import { API_URL } from "@/lib/auth-api";
import { asRecord, asString } from "@/lib/json";
import { getMyReview } from "@/lib/review-api";
import { canEditReview, checkReview, type ReviewActionResult } from "@/lib/reviews";
import { getSessionToken } from "@/lib/session";

/*
 * The shopper's review writes. They run on the server because the API token lives in an httpOnly cookie.
 * Each action authorizes itself from that cookie; the API then checks the purchase (add) or authorship (delete).
 *
 *   POST /api/v1/review/add     { productId, rating, title, comment }  add, or edit the shopper's one review;
 *                                                                      either way it awaits approval again.
 *                                                                      A published (approved) review can't be
 *                                                                      edited: submitReview refuses it first
 *   POST /api/v1/review/delete  { reviewId }
 *
 * On success they expire the product's cached page data (`product:<id>`, see product-api.ts): editing a
 * published review takes it off the page until it is approved again, and the rating changes with it.
 * updateTag also re-renders the page, which reloads the shopper's own review.
 */

const OBJECT_ID = /^[a-f\d]{24}$/i;

const SIGNED_OUT = "Your session has ended. Please sign in again.";

export async function submitReview(_prev: ReviewActionResult, form: FormData): Promise<ReviewActionResult> {
  const productId = String(form.get("productId") ?? "");
  const rating = Number(form.get("rating"));
  const title = String(form.get("title") ?? "").trim();
  const comment = String(form.get("comment") ?? "").trim();

  if (!OBJECT_ID.test(productId)) return { ok: false, message: "We couldn't find this product." };
  const invalid = checkReview(rating, title, comment);
  if (invalid) return { ok: false, message: invalid };

  // The API would overwrite a published review, so check here that it isn't one
  const mine = await getMyReview(productId);
  if (!mine.signedIn) return { ok: false, message: SIGNED_OUT };
  if (mine.review?.status === "approved") {
    return { ok: false, message: "Your review has been published and can no longer be edited." };
  }
  if (!canEditReview(mine)) return { ok: false, message: "Only customers who have bought this product can review it." };

  const result = await callApi("/review/add", { productId, rating, title, comment });
  if (!result.ok) return result;

  updateTag(`product:${productId}`);
  return { ok: true, message: "Thanks for your review! It will appear on the page once our team has approved it." };
}

export async function deleteReview(_prev: ReviewActionResult, form: FormData): Promise<ReviewActionResult> {
  const productId = String(form.get("productId") ?? "");
  const reviewId = String(form.get("reviewId") ?? "");
  if (!OBJECT_ID.test(productId) || !OBJECT_ID.test(reviewId)) {
    return { ok: false, message: "We couldn't find this review." };
  }

  const result = await callApi("/review/delete", { reviewId });
  if (!result.ok) return result;

  updateTag(`product:${productId}`);
  return { ok: true, message: "Your review has been deleted." };
}

async function callApi(path: string, body: unknown): Promise<{ ok: boolean; message: string }> {
  const token = await getSessionToken();
  if (!token) return { ok: false, message: SIGNED_OUT };

  const res = await fetch(`${API_URL}/api/v1${path}`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", token },
    body: JSON.stringify(body),
    cache: "no-store",
  }).catch(() => null);
  if (!res) return { ok: false, message: "We can't reach URBIX right now. Please try again in a moment." };

  const message = asString(asRecord(await res.json().catch(() => null))?.message);
  if (res.ok) return { ok: true, message: message ?? "" };
  if (res.status === 401) return { ok: false, message: SIGNED_OUT };
  if (res.status === 403 && path === "/review/add") {
    return { ok: false, message: "Only customers who have bought this product can review it." };
  }
  return { ok: false, message: message ?? "Something went wrong. Please try again." };
}
