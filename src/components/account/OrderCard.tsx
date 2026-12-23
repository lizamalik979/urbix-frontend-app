import { Package, Star } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatTimestamp, isAwaitingPayment, orderHref, stageLabel } from "@/lib/account";
import type { OrderSummary } from "@/lib/order-api";
import { formatPrice } from "@/lib/product-detail";
import { ReorderButton } from "./ReorderButton";

/** How many item photos a card shows before "+N". */
const THUMBS = 3;

type Tone = "success" | "progress" | "muted";

const TONES: Record<Tone, string> = {
  success: "bg-leaf/10 text-leaf",
  progress: "bg-amber/14 text-brown",
  muted: "bg-espresso/8 text-espresso",
};

const DOTS: Record<Tone, string> = { success: "bg-leaf", progress: "bg-amber", muted: "bg-espresso/50" };

function orderStatus(order: OrderSummary): { label: string; tone: Tone } {
  if (order.fulfillmentStatus === "Cancelled") return { label: "Cancelled", tone: "muted" };
  // Pending is waiting for payment (on an older cash-on-delivery order, the store hasn't placed it yet)
  if (isAwaitingPayment(order) || order.fulfillmentStatus === "Pending") {
    return { label: "Awaiting payment", tone: "progress" };
  }
  // Placed, Processing, Shipped or Delivered
  return { label: stageLabel(order.fulfillmentStatus), tone: order.fulfillmentStatus === "Delivered" ? "success" : "progress" };
}

/** What to show for the payment id while there isn't one. */
function paymentIdText(order: OrderSummary): string {
  if (order.payment?.paymentId) return order.payment.paymentId;
  if (order.payment?.provider === "COD") return "Cash on delivery";
  if (order.fulfillmentStatus === "Cancelled") return "—";
  return "Not paid yet";
}

/**
 * An order in the history ("Account / Order card"): items, then when it was placed, amount, stage, order id and
 * payment id, then actions. A delivered order also links to its items, where the shopper can rate them.
 */
export function OrderCard({ order }: { order: OrderSummary }) {
  const status = orderStatus(order);
  const placed = formatTimestamp(order.createdAt);
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const extra = order.items.length - THUMBS;
  const first = order.items[0]?.name ?? "Order";
  const others = order.items.length - 1;
  const paymentId = paymentIdText(order);
  const rateable = order.fulfillmentStatus === "Delivered" && order.items.some((item) => item.productId);

  return (
    <article className="flex flex-col gap-[18px] rounded-[22px] border border-sand bg-white px-5 py-5 md:px-[26px] md:py-6">
      <div className="flex flex-wrap items-center gap-4">
        <ul aria-label="Items" className="flex shrink-0 gap-2.5">
          {order.items.slice(0, THUMBS).map((item) => (
            <li
              key={item.id}
              className="relative size-14 overflow-hidden rounded-[14px] border border-sand bg-oat md:size-16"
              title={item.name}
            >
              {item.image ? (
                <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-brown/40">
                  <Package size={24} strokeWidth={1.4} aria-label={item.name} />
                </span>
              )}
            </li>
          ))}
          {extra > 0 && (
            <li className="flex size-14 items-center justify-center rounded-[14px] border border-sand bg-ivory text-[14px] font-semibold md:size-16">
              +{extra}
            </li>
          )}
        </ul>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="font-display text-[20px] font-semibold">
            {first}
            {others > 0 && <span className="font-sans text-[15px] font-normal"> + {others} more</span>}
          </h3>
          <p className="text-[15px]">
            {units} {units === 1 ? "item" : "items"}
          </p>
        </div>
      </div>
      <span aria-hidden className="h-px bg-sand" />
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        <Detail label="Placed on">{placed ?? "—"}</Detail>
        <Detail label="Amount">
          <span className="font-display text-[22px] leading-none font-semibold">{formatPrice(order.grandTotal)}</span>
        </Detail>
        <Detail label="Stage">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-[5px] text-[14px] font-semibold ${TONES[status.tone]}`}
          >
            <span aria-hidden className={`size-2 rounded-full ${DOTS[status.tone]}`} />
            {status.label}
          </span>
        </Detail>
        <Detail label="Order ID">
          <span className="font-mono text-[14px] break-all select-all">{order.orderNumber}</span>
        </Detail>
        <Detail label="Payment ID">
          {order.payment?.paymentId ? (
            <span className="font-mono text-[14px] break-all select-all">{paymentId}</span>
          ) : (
            <span className="text-espresso/70">{paymentId}</span>
          )}
        </Detail>
      </dl>
      <div className="flex flex-wrap gap-3">
        <Link
          href={orderHref(order.orderNumber)}
          className="rounded-full border-[1.5px] border-rust bg-white px-6 py-3 text-[15px] font-semibold text-rust transition-colors hover:bg-ivory"
        >
          View details
        </Link>
        {rateable && (
          <Link
            href={`${orderHref(order.orderNumber)}#order-items`}
            className="flex items-center gap-2 rounded-full border-[1.5px] border-rust bg-white px-6 py-3 text-[15px] font-semibold text-rust transition-colors hover:bg-ivory"
          >
            <Star size={17} strokeWidth={1.75} className="shrink-0" aria-hidden />
            Rate &amp; review
          </Link>
        )}
        <ReorderButton
          lines={order.items.flatMap((item) =>
            item.productId ? [{ productId: item.productId, label: item.cartLabel, quantity: item.quantity, name: item.name }] : [],
          )}
        />
      </div>
    </article>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-[13px] font-semibold tracking-[0.04em] text-espresso/65 uppercase">{label}</dt>
      <dd className="text-[15px] font-semibold">{children}</dd>
    </div>
  );
}
