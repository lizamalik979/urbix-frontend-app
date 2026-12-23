import { ArrowLeft, ArrowRight, Banknote, CircleCheck, Clock, CreditCard, Package, RotateCcw } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OrderProgress } from "@/components/account/OrderTracker";
import { RateOrderItem } from "@/components/account/RateOrderItem";
import { ACCOUNT_PATH, formatDate, formatTimestamp, isAwaitingPayment, stageLabel } from "@/lib/account";
import { LISTING_PATH } from "@/lib/catalog";
import { getMyOrder, ORDER_REFERENCE, paymentMethodName, statusName, type OrderSummary } from "@/lib/order-api";
import { formatPrice } from "@/lib/product-detail";
import { getMyReview } from "@/lib/review-api";
import { loginHref } from "@/lib/safe-next";
import { getSessionToken } from "@/lib/session";

type SearchParams = Record<string, string | string[] | undefined>;

/** The order from the `order` parameter, read from the shopper's orders. Reads the session: render inside <Suspense>. */
export async function OrderConfirmation({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const raw = (await searchParams).order;
  const orderNumber = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const here = `/checkout/success?${new URLSearchParams({ order: orderNumber })}`;
  if (!(await getSessionToken())) redirect(loginHref(here));

  const result = ORDER_REFERENCE.test(orderNumber)
    ? await getMyOrder(orderNumber)
    : { order: null, signedOut: false, message: null };
  if (result.signedOut) redirect(loginHref(here));

  if (!result.order) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-[28px] border border-sand bg-ivory px-6 py-8">
        <h1 className="font-display text-[32px] font-semibold">We couldn&apos;t find that order</h1>
        <p role="alert" className="text-[17px]">
          {result.message ?? "It isn't among your recent orders. If you've just paid, it may take a moment to appear."}
        </p>
        <ContinueShopping />
      </div>
    );
  }

  return <OrderDetails order={result.order} />;
}

/**
 * An order's items, totals, payment and delivery address. `context` "confirmation" thanks the shopper right after
 * checkout; "account" (My account → order details) titles it with the order number and links back to the orders.
 * On a delivered order, "account" also lets the shopper rate each product they received.
 */
export function OrderDetails({
  order,
  context = "confirmation",
}: {
  order: OrderSummary;
  context?: "confirmation" | "account";
}) {
  const paid = order.paymentStatus === "Paid";
  const cod = order.payment?.provider === "COD";
  const awaitingPayment = isAwaitingPayment(order);
  const cancelled = order.fulfillmentStatus === "Cancelled";
  const { address } = order;
  const delivered = order.fulfillmentStatus === "Delivered";
  // Each product is rated once, on its first line (an order can hold several variants of one product)
  const rateOn = new Map<string, string>();
  if (context === "account" && delivered) {
    for (const item of order.items) {
      if (item.productId && !rateOn.has(item.productId)) rateOn.set(item.productId, item.id);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-3">
        <span className="flex size-14 items-center justify-center rounded-full bg-sand text-rust">
          {awaitingPayment ? <Clock size={28} aria-hidden /> : <CircleCheck size={28} aria-hidden />}
        </span>
        <h1 className="font-display text-[36px] leading-tight font-semibold tracking-[-0.72px] md:text-5xl">
          {context === "account"
            ? `Order #${order.orderNumber}`
            : cancelled
              ? "This order was cancelled"
              : awaitingPayment
                ? "Your order is waiting for payment"
                : "Thank you, your order is placed"}
        </h1>
        {context === "account" ? (
          <p className="text-[18px]">
            {[formatTimestamp(order.createdAt) && `Placed on ${formatTimestamp(order.createdAt)}`, orderStatusText(order, awaitingPayment)]
              .filter(Boolean)
              .join(" · ")}
          </p>
        ) : (
          <p className="text-[18px]">
            Order number <span className="font-semibold">{order.orderNumber}</span>
            {order.address.email && !cancelled && <> · We&apos;ll send updates to {order.address.email}</>}
          </p>
        )}
      </div>

      {context === "account" && (
        <section aria-labelledby="order-progress" className="flex flex-col gap-5 rounded-[28px] bg-ivory p-5 md:p-7">
          <h2 id="order-progress" className="font-display text-[24px] font-semibold">
            Order status
          </h2>
          <OrderProgress order={order} />
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <section aria-labelledby="order-items" className="rounded-[28px] border border-sand bg-white p-5 md:p-7">
          <h2 id="order-items" className="scroll-mt-28 pb-2 font-display text-[24px] font-semibold">
            Items
          </h2>
          {rateOn.size > 0 && (
            <p className="pb-2 text-[15px]">How was everything? Rate what you received to help other shoppers choose.</p>
          )}
          <ul className="flex flex-col divide-y divide-sand">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-4 py-4">
                <span className="relative size-16 shrink-0 overflow-hidden rounded-[14px] bg-oat md:size-20">
                  {item.image ? (
                    <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-brown/40">
                      <Package size={26} strokeWidth={1.4} />
                    </span>
                  )}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="font-semibold">{item.name}</p>
                  {item.label && <p className="text-[14px] text-espresso/75">{item.label}</p>}
                  <p className="text-[14px]">
                    {item.quantity} × {formatPrice(item.unitPrice)}
                  </p>
                  {item.productId && rateOn.get(item.productId) === item.id && (
                    <div className="pt-2.5">
                      <RateOrderItem
                        productId={item.productId}
                        productName={item.name}
                        myReview={getMyReview(item.productId)}
                      />
                    </div>
                  )}
                </div>
                <p className="font-semibold">{formatPrice(item.unitPrice * item.quantity)}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="order-totals" className="flex flex-col gap-3 rounded-[28px] border border-sand bg-ivory p-5 md:p-7">
            <h2 id="order-totals" className="font-display text-[24px] font-semibold">
              Total
            </h2>
            <dl className="flex flex-col gap-2 text-[15px]">
              <Row label="Subtotal" value={formatPrice(order.subTotal)} />
              <Row label="Delivery" value={order.shippingCost > 0 ? formatPrice(order.shippingCost) : "Free"} />
              {order.taxAmount > 0 && <Row label="Tax" value={formatPrice(order.taxAmount)} />}
              {order.discountAmount > 0 && (
                <Row label={`Discount${order.coupon ? ` (${order.coupon})` : ""}`} value={`−${formatPrice(order.discountAmount)}`} />
              )}
              <div className="flex justify-between gap-4 border-t border-sand pt-3 text-[17px]">
                <dt className="font-semibold">Order total</dt>
                <dd className="font-display text-[24px] font-semibold">{formatPrice(order.grandTotal)}</dd>
              </div>
            </dl>
          </section>

          <PaymentCard order={order} paid={paid} cod={cod} awaitingPayment={awaitingPayment} cancelled={cancelled} />

          <section aria-labelledby="order-address" className="flex flex-col gap-2 rounded-[28px] border border-sand bg-white p-5 md:p-7">
            <h2 id="order-address" className="font-display text-[20px] font-semibold">
              Delivering to
            </h2>
            <address className="text-[15px] leading-relaxed not-italic">
              <span className="font-semibold">{[address.firstName, address.lastName].filter(Boolean).join(" ")}</span>
              <br />
              {address.street}
              <br />
              {[address.city, address.state, address.zipcode].filter(Boolean).join(", ")}
              <br />
              {address.country}
              {address.phone && (
                <>
                  <br />
                  {address.phone}
                </>
              )}
            </address>
          </section>

          {context === "account" ? <BackToOrders /> : <ContinueShopping />}
        </div>
      </div>
    </div>
  );
}

type PaymentTone = "paid" | "cod" | "waiting" | "muted";

/** The payment card's surface, icon badge and status pill for each state. */
const PAYMENT_TONES: Record<PaymentTone, { card: string; badge: string; pill: string; dot: string }> = {
  paid: { card: "border-leaf/35 bg-leaf/6", badge: "bg-leaf/12 text-leaf", pill: "bg-leaf/12 text-leaf", dot: "bg-leaf" },
  cod: { card: "border-amber/45 bg-oat", badge: "bg-amber/16 text-brown", pill: "bg-amber/16 text-brown", dot: "bg-amber" },
  waiting: { card: "border-rust/40 bg-rust/5", badge: "bg-rust/10 text-rust", pill: "bg-rust/10 text-rust", dot: "bg-rust" },
  muted: { card: "border-sand bg-ivory", badge: "bg-espresso/8 text-espresso", pill: "bg-espresso/8 text-espresso", dot: "bg-espresso/50" },
};

/** The order's payment, set apart from the other cards: method, a coloured status, and the payment id to quote. */
function PaymentCard({
  order,
  paid,
  cod,
  awaitingPayment,
  cancelled,
}: {
  order: OrderSummary;
  paid: boolean;
  cod: boolean;
  awaitingPayment: boolean;
  cancelled: boolean;
}) {
  const tone: PaymentTone = paid ? "paid" : cancelled ? "muted" : cod ? "cod" : awaitingPayment ? "waiting" : "muted";
  const styles = PAYMENT_TONES[tone];
  const Icon = cod ? Banknote : CreditCard;
  const status = cod && order.paymentStatus === "Unpaid" ? "Pay on delivery" : statusName(order.paymentStatus);
  const refunded = order.payment?.amountRefunded ?? 0;

  return (
    <section aria-labelledby="order-payment" className={`flex flex-col gap-4 rounded-[28px] border-[1.5px] p-5 md:p-7 ${styles.card}`}>
      <div className="flex items-start gap-3">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-full ${styles.badge}`}>
          <Icon size={22} strokeWidth={1.8} aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id="order-payment" className="font-display text-[20px] font-semibold">
            Payment
          </h2>
          <p className="text-[15px]">
            {order.payment ? paymentMethodName(order.payment.provider, order.payment.method) : "—"}
          </p>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-[5px] text-[14px] font-semibold ${styles.pill}`}>
          <span aria-hidden className={`size-2 rounded-full ${styles.dot}`} />
          <span className="sr-only">Status: </span>
          {status}
        </span>
      </div>

      {order.payment?.paymentId && (
        <div className="flex flex-col gap-1 rounded-2xl border border-sand bg-white px-4 py-3">
          <p className="text-[13px] font-semibold tracking-[0.04em] text-espresso/65 uppercase">Payment ID</p>
          <p className="font-mono text-[14px] font-semibold break-all select-all">{order.payment.paymentId}</p>
        </div>
      )}

      {refunded > 0 && (
        <p className="flex items-start gap-2 text-[14px]">
          <RotateCcw size={16} className="mt-0.5 shrink-0" aria-hidden />
          {formatPrice(refunded)} refunded
        </p>
      )}

      {awaitingPayment && (
        <p className="flex items-start gap-2 text-[14px] text-rust">
          <Clock size={16} className="mt-0.5 shrink-0" aria-hidden />
          We haven&apos;t received the payment yet. If you&apos;ve just paid, it will update in a moment.
        </p>
      )}
    </section>
  );
}

function orderStatusText(order: OrderSummary, awaitingPayment: boolean): string {
  if (order.fulfillmentStatus === "Cancelled") return "Cancelled";
  // Pending is waiting for payment (on an older cash-on-delivery order, the store hasn't placed it yet)
  if (awaitingPayment || order.fulfillmentStatus === "Pending") return "Waiting for payment";
  if (order.fulfillmentStatus === "Delivered") {
    const on = formatDate(order.deliveredAt);
    return on ? `Delivered on ${on}` : "Delivered";
  }
  return stageLabel(order.fulfillmentStatus);
}

function BackToOrders() {
  return (
    <Link
      href={`${ACCOUNT_PATH}/orders`}
      className="flex h-[56px] items-center justify-center gap-2 self-stretch rounded-full border border-espresso px-8 text-[17px] font-semibold transition-colors hover:bg-espresso hover:text-white sm:self-start lg:self-stretch"
    >
      <ArrowLeft size={18} aria-hidden />
      All orders
    </Link>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function ContinueShopping() {
  return (
    <Link
      href={LISTING_PATH}
      className="flex h-[56px] items-center justify-center gap-2 self-stretch rounded-full bg-rust px-8 text-[17px] font-semibold text-white transition-colors hover:bg-brown sm:self-start lg:self-stretch"
    >
      Continue shopping
      <ArrowRight size={18} aria-hidden />
    </Link>
  );
}

export function OrderConfirmationSkeleton() {
  const block = "animate-pulse rounded-[22px] bg-ivory";
  return (
    <div aria-busy aria-label="Loading your order" className="flex flex-col gap-8">
      <div className={`h-12 w-3/4 ${block}`} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className={`h-[320px] ${block}`} />
        <div className={`h-[320px] ${block}`} />
      </div>
    </div>
  );
}
