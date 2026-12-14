/**
 * Server-side read of the delivery fee and free-delivery threshold:
 *
 *   GET /api/v1/order/delivery   → { deliveryCharge: number, freeDeliveryThreshold: number }   (public)
 *
 * The cart page leaves out its free-delivery bar and delivery amounts while this is unavailable.
 */

import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "./auth-api";
import type { DeliveryPolicy } from "./delivery";
import { asNumber, asRecord } from "./json";

export async function getDeliveryPolicy(): Promise<DeliveryPolicy | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("delivery");

  try {
    const res = await fetch(`${API_URL}/api/v1/order/delivery`, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const data = asRecord(asRecord(await res.json())?.data);
    const fee = asNumber(data?.deliveryCharge);
    if (fee === null || fee < 0) return null;
    const threshold = asNumber(data?.freeDeliveryThreshold);
    return { fee, freeFrom: threshold !== null && threshold > 0 ? threshold : null };
  } catch {
    return null;
  }
}
