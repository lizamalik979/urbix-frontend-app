import { Check, CircleX, Truck } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import { formatDateTime, isAwaitingPayment, ORDER_STEPS, orderHref, orderStep } from "@/lib/account";
import type { OrderSummary } from "@/lib/order-api";

const HEADLINES: Record<string, string> = {
  Placed: "We've got your order",
  Processing: "Your order is being packed",
  Shipped: "Your order is on its way",
};

/** "Classic Salted Chips, Urnova Water ×6 and 2 more". */
export function itemsSummary(order: OrderSummary, shown = 2): string {
  const names = order.items.slice(0, shown).map((i) => (i.quantity > 1 ? `${i.name} ×${i.quantity}` : i.name));
  const more = order.items.length - shown;
  return more > 0 ? `${names.join(", ")} and ${more} more` : names.join(", ");
}

/**
 * "Track your order" card for an order still to arrive: where it is in
 * Order placed → Processing → Shipped → Delivered.
 */
export function OrderTracker({ order }: { order: OrderSummary }) {
  return (
    <div className="flex flex-col gap-6 rounded-[22px] bg-ivory px-5 py-6 md:px-[30px] md:py-7">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-white text-rust">
          <Truck size={26} aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="font-display text-[22px] font-semibold md:text-[24px]">
            {HEADLINES[order.fulfillmentStatus] ?? "Your order is on its way"}
          </p>
          <p className="text-[15px]">
            Order #{order.orderNumber} · {itemsSummary(order)}
          </p>
        </div>
        <Link
          href={orderHref(order.orderNumber)}
          className="rounded-full bg-rust px-[26px] py-3.5 text-[16px] font-semibold text-white transition-colors hover:bg-brown"
        >
          View order
        </Link>
      </div>

      <OrderProgress order={order} />
    </div>
  );
}

/**
 * An order's stages, Order placed → Processing → Shipped → Delivered: stages reached, up to and including its
 * current one, are ticked and joined by a filled bar; later stages stay empty. An order waiting for payment has
 * reached none yet; a cancelled order shows that instead (the API doesn't keep the stage it was cancelled at).
 */
export function OrderProgress({ order }: { order: OrderSummary }) {
  if (order.fulfillmentStatus === "Cancelled") {
    const on = formatDateTime(order.cancelledAt);
    return (
      <p className="flex items-center gap-2.5 text-[15px] font-semibold">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-espresso/10 text-espresso">
          <CircleX size={16} strokeWidth={2.4} aria-hidden />
        </span>
        Cancelled{on && <span className="font-normal"> · {on}</span>}
      </p>
    );
  }

  const awaitingPayment = isAwaitingPayment(order) || order.fulfillmentStatus === "Pending";
  const reached = awaitingPayment ? -1 : orderStep(order);
  const dates: (string | null)[] = [
    awaitingPayment ? null : formatDateTime(order.createdAt),
    null,
    null,
    formatDateTime(order.deliveredAt),
  ];

  return (
    <ol aria-label="Order progress" className="relative flex items-start gap-2 overflow-x-auto [scrollbar-width:none]">
      {ORDER_STEPS.map((step, i) => {
        const done = i <= reached;
        return (
          <Fragment key={step.status}>
            {i > 0 && (
              <li
                aria-hidden
                className={`mt-[12.5px] h-[3px] min-w-6 flex-1 rounded-[2px] ${done ? "bg-rust" : "bg-sand"}`}
              />
            )}
            <li className="flex shrink-0 flex-col gap-1.5">
              {done ? (
                <span className="flex size-7 items-center justify-center rounded-full bg-rust text-white">
                  <Check size={15} strokeWidth={3} aria-hidden />
                </span>
              ) : (
                <span aria-hidden className="size-7 rounded-full border-2 border-sand bg-white" />
              )}
              <span className="text-[15px] font-semibold">
                {step.label}
                <span className="sr-only">{done ? ", done" : ", to come"}</span>
              </span>
              {dates[i] && <span className="text-[13px]">{dates[i]}</span>}
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
