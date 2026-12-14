/**
 * The delivery fee as checkout charges it (forever-backend, GET /api/v1/order/delivery): a flat fee, waived once
 * the items come to the free-delivery threshold. Shared by server and client code; read it with delivery-api.ts.
 */

export type DeliveryPolicy = {
  /** Rupees charged for delivery below the threshold. */
  fee: number;
  /** Item total (rupees) from which delivery is free; null when delivery is never free. */
  freeFrom: number | null;
};

/** What checkout will charge for delivery on items worth `itemTotal`. */
export function deliveryFee(policy: DeliveryPolicy, itemTotal: number): number {
  return policy.freeFrom !== null && itemTotal >= policy.freeFrom ? 0 : policy.fee;
}
