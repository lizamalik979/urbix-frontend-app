"use client";

import {
  ArrowRight,
  Check,
  CircleAlert,
  Clock,
  Lock,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Image from "@/components/ui/ProductImage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { placeOrder, verifyRazorpayPayment, type PlacedOrder } from "@/app/actions/checkout";
import { useCart } from "@/components/cart/CartProvider";
import { parseIndianMobile } from "@/lib/auth-api";
import { displayLabel } from "@/lib/cart";
import type { CartLineView } from "@/lib/cart-lines";
import {
  checkAddress,
  DEFAULT_COUNTRY,
  FIELD_MAX,
  NOTES_MAX,
  RAZORPAY_SCRIPT,
  type Address,
  type AddressField,
  type CheckoutSource,
} from "@/lib/checkout";
import { deliveryFee, type DeliveryPolicy } from "@/lib/delivery";
import { formatPrice } from "@/lib/product-detail";
import { loginHref } from "@/lib/safe-next";
import type { RazorpayResponse } from "./razorpay";

type FieldSpec = {
  name: AddressField;
  label: string;
  autoComplete: string;
  required: boolean;
  wide?: boolean;
  input?: InputHTMLAttributes<HTMLInputElement>;
};

/** Card 1, "Contact": who the order is for. */
const CONTACT_FIELDS: FieldSpec[] = [
  { name: "firstName", label: "First name", autoComplete: "given-name", required: true },
  { name: "lastName", label: "Last name", autoComplete: "family-name", required: false },
  { name: "phone", label: "Mobile number", autoComplete: "tel", required: true, input: { type: "tel", inputMode: "tel" } },
  { name: "email", label: "Email", autoComplete: "email", required: false, input: { type: "email" } },
];

/** Card 2, "Delivery address": where it goes. */
const ADDRESS_FIELDS: FieldSpec[] = [
  { name: "street", label: "Address (house no., building, street, area)", autoComplete: "street-address", required: true, wide: true },
  { name: "city", label: "City", autoComplete: "address-level2", required: true },
  { name: "state", label: "State", autoComplete: "address-level1", required: true },
  { name: "zipcode", label: "PIN code", autoComplete: "postal-code", required: true, input: { inputMode: "numeric" } },
  { name: "country", label: "Country", autoComplete: "country-name", required: false },
];

const FIELDS = [...CONTACT_FIELDS, ...ADDRESS_FIELDS];
const isContactField = (field: AddressField) => CONTACT_FIELDS.some((f) => f.name === field);

/** What a saved address card fills in: the recipient and the place, not the shopper's email. */
const SAVED_ADDRESS_FIELDS: AddressField[] = ["firstName", "lastName", "phone", "street", "city", "state", "zipcode", "country"];

/** `address` with a saved address's recipient and place filled in. */
function withSaved(address: Address, saved: Address | undefined): Address {
  if (!saved) return address;
  const next = { ...address };
  for (const field of SAVED_ADDRESS_FIELDS) next[field] = saved[field];
  return next;
}

const TRUST = [
  { icon: ShieldCheck, title: "Secure payment", detail: "256-bit SSL" },
  { icon: RotateCcw, title: "Easy refund", detail: "If damaged" },
  { icon: Truck, title: "Fresh stock", detail: "Every batch" },
];

const PIN_CODE = /^\d{6}$/;

type Phase = "idle" | "placing" | "paying" | "verifying" | "done";
/** An order that was created and is waiting for its payment. */
type HeldOrder = PlacedOrder;

const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" });
const formatTime = (iso: string | null) => {
  const date = iso ? new Date(iso) : null;
  return date && !Number.isNaN(date.getTime()) ? time.format(date) : null;
};

/** "9876543210" or "+919876543210" → "+91 98765 43210"; anything else as it is. */
const formatPhone = (phone: string) => {
  const mobile = parseIndianMobile(phone);
  return mobile ? `+91 ${mobile.slice(0, 5)} ${mobile.slice(5)}` : phone;
};

const fullName = (a: Address) => [a.firstName, a.lastName].filter(Boolean).join(" ");

const hasErrorIn = (errors: Partial<Record<AddressField, string>>, fields: FieldSpec[]) => fields.some((f) => errors[f.name]);

/** New key for each checkout attempt, so a retried request can't place a second order. */
const newKey = () => crypto.randomUUID();

/**
 * Figma "URBIX — Checkout": numbered step cards (contact, delivery address, delivery option) beside a
 * sticky order summary. Everything shown comes from the API: saved addresses are the shopper's recent order
 * addresses, and the delivery card and free-delivery bar follow the delivery policy. The order's real total is
 * worked out by the API when it's placed.
 *
 * Paying: "Continue to payment" creates the order (its stock is held for a while) and opens Razorpay Checkout
 * for it. Razorpay's answer is verified by the API, then the shopper lands on /checkout/success. If the window is
 * closed or the payment fails, the order stays on the page, ready to pay, until it expires.
 */
export function CheckoutForm({
  lines,
  source,
  prefill,
  savedAddresses,
  delivery,
  checkoutUrl,
}: {
  lines: CartLineView[];
  source: CheckoutSource;
  prefill: Address;
  /** Complete addresses from the shopper's recent orders, newest first. */
  savedAddresses: Address[];
  /** The API's delivery fee rule; null when it couldn't be read. */
  delivery: DeliveryPolicy | null;
  /** This page's URL, to come back to after signing in again. */
  checkoutUrl: string;
}) {
  const router = useRouter();
  const { refresh } = useCart();

  const [address, setAddress] = useState<Address>(() => withSaved(prefill, savedAddresses[0]));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AddressField, string>>>({});
  // Contact starts ticked and folded when the account (or last order) already gives a valid name and mobile
  const [contactOpen, setContactOpen] = useState(() =>
    hasErrorIn(checkAddress(withSaved(prefill, savedAddresses[0])), CONTACT_FIELDS),
  );
  const [selectedSaved, setSelectedSaved] = useState<number | null>(savedAddresses.length > 0 ? 0 : null);
  const [addressFormOpen, setAddressFormOpen] = useState(savedAddresses.length === 0);
  const [notes, setNotes] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [held, setHeld] = useState<HeldOrder | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [razorpayReady, setRazorpayReady] = useState(false);

  // Reused when retrying after a network error; replaced after an order is created or the API answers 409
  const idempotencyKey = useRef<string | null>(null);
  const fieldRefs = useRef<Partial<Record<AddressField, HTMLInputElement | null>>>({});

  const busy = phase !== "idle";
  const locked = busy || !!held;

  /* ---------------------------------------------------------- totals */

  const units = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const productSavings = lines.reduce((sum, l) => sum + Math.max(0, l.listPrice - l.unitPrice) * l.quantity, 0);
  const deliveryCharge = delivery ? deliveryFee(delivery, subtotal) : null;
  const total = held ? held.grandTotal : subtotal + (deliveryCharge ?? 0);
  const savings = productSavings;
  const toFreeDelivery =
    delivery?.freeFrom != null && deliveryCharge !== null && deliveryCharge > 0 ? delivery.freeFrom - subtotal : null;

  const deliveryStep = delivery ? 3 : null;

  /* --------------------------------------------------------- address */

  const update = (field: AddressField, value: string) => {
    setAddress((a) => ({ ...a, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((errors) => ({ ...errors, [field]: undefined }));
  };

  const chooseSaved = (index: number, edit: boolean) => {
    const saved = savedAddresses[index];
    setSelectedSaved(index);
    setAddressFormOpen(edit);
    setAddress((a) => withSaved(a, saved));
    setFieldErrors({});
  };

  const addNewAddress = () => {
    setSelectedSaved(null);
    setAddress((a) => ({ ...a, street: "", city: "", state: "", zipcode: "", country: DEFAULT_COUNTRY }));
    setFieldErrors((errors) => ({ ...errors, street: undefined, city: undefined, state: undefined, zipcode: undefined, country: undefined }));
    flushSync(() => setAddressFormOpen(true));
    fieldRefs.current.street?.focus();
  };

  /** Opens the cards holding these problems, then focuses the first one. */
  const showErrors = (errors: Partial<Record<AddressField, string>>) => {
    setFieldErrors(errors);
    const firstInvalid = FIELDS.find((f) => errors[f.name]);
    if (!firstInvalid) return false;
    flushSync(() => {
      if (hasErrorIn(errors, CONTACT_FIELDS)) setContactOpen(true);
      if (hasErrorIn(errors, ADDRESS_FIELDS)) setAddressFormOpen(true);
    });
    fieldRefs.current[firstInvalid.name]?.focus();
    return true;
  };

  const closeContact = () => {
    const errors = checkAddress(address);
    const contactErrors = Object.fromEntries(Object.entries(errors).filter(([field]) => isContactField(field as AddressField)));
    if (Object.keys(contactErrors).length > 0) return showErrors({ ...fieldErrors, ...contactErrors });
    setContactOpen(false);
  };

  const signInAgain = () => router.replace(loginHref(checkoutUrl));

  const finish = async (orderNumber: string) => {
    setPhase("done");
    await refresh();
    router.push(`/checkout/success?${new URLSearchParams({ order: orderNumber })}`);
  };

  /* ---------------------------------------------------------- payment */

  const onPaid = async (order: HeldOrder, response: RazorpayResponse) => {
    setPhase("verifying");
    setError(null);
    const res = await verifyRazorpayPayment({
      orderId: order.orderId,
      razorpay_order_id: response.razorpay_order_id,
      razorpay_payment_id: response.razorpay_payment_id,
      razorpay_signature: response.razorpay_signature,
    }).catch(() => null);
    if (!res) {
      setPhase("idle");
      setDismissed(true);
      return setError(
        "We couldn't confirm your payment because the connection dropped. If money left your account, your order will update shortly; check My orders before paying again.",
      );
    }
    // Paid, but not settled yet: the order page shows it as awaiting payment until it updates by itself
    if (!res.ok && res.pending) return finish(order.orderNumber);
    if (!res.ok) {
      if (res.signedOut) return signInAgain();
      setPhase("idle");
      setDismissed(true);
      return setError(res.message);
    }
    await finish(res.orderNumber || order.orderNumber);
  };

  const openPayment = (order: HeldOrder) => {
    setError(null);
    setDismissed(false);
    const { razorpay } = order;

    if (!window.Razorpay) {
      setDismissed(true);
      return setError("The payment window didn't load. Check your connection and select Pay now to try again.");
    }

    setPhase("paying");
    const checkout = new window.Razorpay({
      key: razorpay.key,
      amount: razorpay.amount,
      currency: razorpay.currency,
      order_id: razorpay.gatewayOrderId,
      name: "URBIX",
      description: `${units} ${units === 1 ? "item" : "items"}`,
      prefill: {
        name: fullName(address),
        email: address.email || undefined,
        contact: address.phone,
      },
      theme: { color: "#9e3701" },
      handler: (response) => void onPaid(order, response),
      modal: {
        ondismiss: () => {
          setPhase("idle");
          setDismissed(true);
        },
      },
    });
    checkout.on("payment.failed", (response) => {
      setError(response.error?.description ?? "The payment didn't go through. You can try again.");
    });
    checkout.open();
  };

  /* ------------------------------------------------------------ order */

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    setError(null);

    if (showErrors(checkAddress(address))) return setError("Check the highlighted fields.");

    idempotencyKey.current ??= newKey();
    setPhase("placing");
    const res = await placeOrder({
      items: lines.map((l) => ({ productId: l.productId, label: l.label, quantity: l.quantity })),
      source: source.kind,
      address,
      notes,
      idempotencyKey: idempotencyKey.current,
    }).catch(() => null);

    if (!res) {
      // Network error: keep the key, so trying again can't create a second order
      setPhase("idle");
      return setError("We couldn't reach URBIX. Check your connection and select Continue to payment again; you won't be charged twice.");
    }
    if (!res.ok) {
      if (res.signedOut) return signInAgain();
      // 409: this attempt's order was cancelled; 502: Razorpay couldn't start the payment and nothing was saved
      if (res.status === 409 || res.status === 502) idempotencyKey.current = null;
      setPhase("idle");
      if (res.fieldErrors) showErrors(res.fieldErrors);
      if (res.status === 403) {
        return setError(`${res.message}. Sign in with a customer account to place orders.`);
      }
      return setError(res.message);
    }

    idempotencyKey.current = null;
    setHeld(res);
    openPayment(res);
  };

  const payBy = formatTime(held?.razorpay.payBy ?? null);
  const fieldProps = (spec: FieldSpec) => ({
    spec,
    value: address[spec.name],
    error: fieldErrors[spec.name],
    onChange: (value: string) => update(spec.name, value),
    inputRef: (el: HTMLInputElement | null) => {
      fieldRefs.current[spec.name] = el;
    },
  });

  const contactSummary = [fullName(address), formatPhone(address.phone), address.email].filter(Boolean).join("  ·  ");

  return (
    <>
      <Script
        src={RAZORPAY_SCRIPT}
        strategy="afterInteractive"
        onReady={() => setRazorpayReady(true)}
        // Not loaded: let the shopper try anyway; openPayment explains what went wrong
        onError={() => setRazorpayReady(true)}
      />

      <form
        onSubmit={submit}
        noValidate
        className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start xl:grid-cols-[minmax(0,1fr)_480px]"
      >
        <div className="flex min-w-0 flex-col gap-5">
          {held && dismissed && (
            <section
              aria-labelledby="held-order"
              className="flex flex-col gap-3 rounded-[22px] border border-amber/50 bg-oat px-5 py-4"
            >
              <h2 id="held-order" className="flex items-center gap-2 text-[17px] font-semibold">
                <Clock size={20} className="shrink-0 text-rust" aria-hidden />
                Your order is waiting for payment
              </h2>
              <p className="text-[15px] leading-normal">
                We&apos;re holding your items{payBy ? ` until ${payBy}` : " for a short while"}. Pay{" "}
                <span className="font-semibold">{formatPrice(held.grandTotal)}</span> to confirm the order; if it
                isn&apos;t paid by then, it is cancelled automatically and nothing is charged.
              </p>
              <button
                type="button"
                onClick={() => openPayment(held)}
                disabled={busy}
                className="flex h-12 items-center justify-center gap-2 self-start rounded-full bg-rust px-7 text-[16px] font-semibold text-white transition-colors hover:bg-brown disabled:opacity-60"
              >
                <Lock size={17} aria-hidden />
                Pay now
              </button>
            </section>
          )}

          {/* 01 Contact */}
          <StepCard
            id="checkout-contact"
            step={1}
            done={!contactOpen}
            title="Contact"
            subtitle={contactOpen ? "Who should we contact about this order?" : contactSummary}
            locked={locked}
            compact={!contactOpen}
            action={
              !contactOpen && (
                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  disabled={locked}
                  className="shrink-0 text-[15px] font-semibold text-rust underline hover:text-brown disabled:opacity-50"
                >
                  Change<span className="sr-only"> contact details</span>
                </button>
              )
            }
          >
            {contactOpen && (
              <>
                <div className="grid gap-5 md:grid-cols-2">
                  {CONTACT_FIELDS.map((spec) => (
                    <Field key={spec.name} {...fieldProps(spec)} />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={closeContact}
                  className="flex h-12 items-center justify-center self-start rounded-full border-[1.5px] border-rust bg-white px-8 text-[16px] font-semibold text-rust transition-colors hover:bg-rust hover:text-white"
                >
                  Save contact
                </button>
              </>
            )}
          </StepCard>

          {/* 02 Delivery address */}
          <StepCard
            id="checkout-address"
            step={2}
            title="Delivery address"
            subtitle="Where should we deliver your order?"
            locked={locked}
          >
            {savedAddresses.length > 0 && (
              <div role="radiogroup" aria-label="Saved addresses" className="grid gap-4 sm:grid-cols-2">
                {savedAddresses.map((saved, i) => (
                  <SavedAddressCard
                    key={i}
                    address={saved}
                    tag={i === 0 ? "LAST USED" : null}
                    checked={selectedSaved === i}
                    onSelect={() => chooseSaved(i, false)}
                    onEdit={() => chooseSaved(i, true)}
                  />
                ))}
              </div>
            )}

            {savedAddresses.length > 0 && !(addressFormOpen && selectedSaved === null) && (
              <button
                type="button"
                onClick={addNewAddress}
                className="flex items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-dashed border-rust bg-cream py-[18px] text-[16px] font-semibold text-rust transition-colors hover:bg-oat"
              >
                <Plus size={20} aria-hidden />
                Add a new address
              </button>
            )}

            {addressFormOpen && (
              <div className="flex flex-col gap-4">
                {savedAddresses.length > 0 && (
                  <h3 className="text-[16px] font-semibold">{selectedSaved === null ? "New address" : "Edit address"}</h3>
                )}
                <div className="grid gap-5 md:grid-cols-2">
                  {ADDRESS_FIELDS.map((spec) => (
                    <Field key={spec.name} {...fieldProps(spec)} />
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label htmlFor="checkout-notes" className="text-[15px] font-semibold">
                Delivery instructions <span className="font-normal text-espresso/70">(optional)</span>
              </label>
              <textarea
                id="checkout-notes"
                value={notes}
                maxLength={NOTES_MAX}
                rows={2}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Leave with the security guard"
                className="rounded-[22px] border border-sand bg-ivory px-[22px] py-3 text-base placeholder:text-espresso/60 focus:border-rust focus:outline-none"
              />
            </div>

            {PIN_CODE.test(address.zipcode.trim()) && (
              <p className="flex items-center gap-3 rounded-2xl bg-leaf/8 px-[18px] py-3.5 text-[15px] font-semibold text-leaf">
                <Truck size={22} strokeWidth={1.8} className="shrink-0" aria-hidden />
                Delivering to {address.zipcode.trim()}
              </p>
            )}
          </StepCard>

          {/* 03 Delivery option */}
          {deliveryStep && deliveryCharge !== null && (
            <StepCard
              id="checkout-delivery"
              step={deliveryStep}
              title="Delivery option"
              subtitle="How your order reaches you"
              locked={locked}
            >
              <div role="radiogroup" aria-label="Delivery option" className="flex flex-col gap-3">
                <OptionCard
                  name="delivery-option"
                  value="standard"
                  checked
                  onSelect={() => {}}
                  title="Standard delivery"
                  detail={delivery?.freeFrom != null ? `Free on orders of ${formatPrice(delivery.freeFrom)} or more` : null}
                  meta={deliveryCharge === 0 ? "FREE" : formatPrice(deliveryCharge)}
                />
              </div>
            </StepCard>
          )}
        </div>

        {/* Order summary */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-8">
          <section
            aria-labelledby="order-summary"
            className="flex flex-col gap-5 rounded-[22px] border border-sand bg-white p-5 md:p-7"
          >
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-4">
                <h2 id="order-summary" className="font-display text-[24px] font-semibold">
                  {source.kind === "buy" ? "Buying now" : "Order summary"}
                </h2>
                <p className="text-[15px] font-medium">
                  {units} {units === 1 ? "item" : "items"}
                </p>
              </div>
              {source.kind === "buy" && <p className="text-[14px]">Only this item is ordered. Your cart stays as it is.</p>}
            </div>

            <ul className="flex flex-col gap-4">
              {lines.map((line) => (
                <SummaryLine key={`${line.productId}|${line.label}`} line={line} />
              ))}
            </ul>

            {toFreeDelivery !== null && toFreeDelivery > 0 && delivery?.freeFrom != null && (
              <div className="flex flex-col gap-2.5">
                <p className="flex items-center gap-2 text-[14px] font-medium">
                  <Truck size={18} strokeWidth={1.8} className="shrink-0 text-rust" aria-hidden />
                  Add {formatPrice(toFreeDelivery)} more for free delivery
                </p>
                <div
                  role="progressbar"
                  aria-label="Progress to free delivery"
                  aria-valuemin={0}
                  aria-valuemax={delivery.freeFrom}
                  aria-valuenow={subtotal}
                  className="h-2 overflow-hidden rounded-[4px] bg-ivory"
                >
                  <div className="h-full rounded-[4px] bg-amber" style={{ width: `${Math.min(100, (subtotal / delivery.freeFrom) * 100)}%` }} />
                </div>
              </div>
            )}

            <div aria-hidden className="h-px bg-sand" />

            <dl className="flex flex-col gap-3 text-[16px]">
              <div className="flex justify-between gap-4">
                <dt>
                  Item total ({units} {units === 1 ? "item" : "items"})
                </dt>
                <dd className="font-semibold">{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Delivery</dt>
                <dd className="text-right font-semibold">
                  {deliveryCharge === null ? (
                    "Added when you place the order"
                  ) : deliveryCharge === 0 ? (
                    <span className="text-leaf">FREE</span>
                  ) : (
                    formatPrice(deliveryCharge)
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Taxes</dt>
                <dd className="font-semibold">Included</dd>
              </div>
            </dl>

            <div aria-hidden className="h-px bg-sand" />

            <div className="flex items-end justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <p className="font-display text-[22px] font-semibold">{held ? "Order total" : "To pay"}</p>
                <p className="text-[14px]">Inclusive of all taxes</p>
              </div>
              <p className="font-display text-[34px] leading-none font-semibold sm:text-[40px]">
                <span className="sr-only">To pay: </span>
                {formatPrice(total)}
              </p>
            </div>

            {savings > 0 && (
              <p className="rounded-full bg-leaf/8 py-2.5 text-center text-[14px] font-semibold text-leaf">
                <span aria-hidden>🎉 </span>
                You&apos;re saving {formatPrice(savings)} on this order
              </p>
            )}

            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-2xl bg-rust/8 px-4 py-3 text-[15px] text-rust">
                <CircleAlert size={18} className="mt-px shrink-0" aria-hidden />
                {error}
              </p>
            )}

            {held ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => openPayment(held)}
                  disabled={busy || !razorpayReady}
                  className="flex h-[58px] items-center justify-center gap-2 rounded-full bg-rust px-8 text-[18px] font-semibold text-white drop-shadow-[0px_8px_10px_rgba(20,10,6,0.2)] transition-colors hover:bg-brown disabled:opacity-60"
                >
                  <Lock size={18} aria-hidden />
                  {phase === "verifying" ? "Confirming payment…" : phase === "paying" ? "Waiting for payment…" : `Pay ${formatPrice(held.grandTotal)}`}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setHeld(null);
                    setDismissed(false);
                    setError(null);
                  }}
                  className="self-center text-[14px] font-semibold text-rust underline disabled:opacity-50"
                >
                  Change details and place a new order
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={busy || !razorpayReady}
                aria-busy={phase === "placing" || undefined}
                className="flex h-[58px] items-center justify-center gap-2 rounded-full bg-rust px-8 text-[18px] font-semibold text-white drop-shadow-[0px_8px_10px_rgba(20,10,6,0.2)] transition-colors hover:bg-brown disabled:opacity-60"
              >
                {phase === "placing" ? (
                  "Placing order…"
                ) : phase === "done" ? (
                  "Order placed"
                ) : !razorpayReady ? (
                  "Loading payment options…"
                ) : (
                  <>
                    Continue to payment
                    <ArrowRight size={18} aria-hidden />
                  </>
                )}
              </button>
            )}
          </section>

          <ul className="grid grid-cols-3 gap-2.5">
            {TRUST.map(({ icon: Icon, title, detail }) => (
              <li key={title} className="flex flex-col gap-1.5 rounded-[18px] bg-ivory p-3.5">
                <Icon size={22} strokeWidth={1.8} className="text-rust" aria-hidden />
                <p className="text-[14px] leading-tight font-semibold">{title}</p>
                <p className="text-[13px]">{detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </form>
    </>
  );
}

/** Figma checkout card: a numbered (or ticked, once done) header above the card's fields. */
function StepCard({
  id,
  step,
  done = false,
  title,
  subtitle,
  action,
  locked,
  compact = false,
  children,
}: {
  id: string;
  step: number;
  done?: boolean;
  title: string;
  subtitle: string;
  action?: ReactNode;
  locked: boolean;
  /** Collapsed card: header only, with less padding. */
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`flex flex-col gap-5 rounded-[22px] border border-sand bg-white px-5 md:px-[30px] ${compact ? "py-[22px]" : "py-7"}`}
    >
      <div className="flex items-center gap-3.5">
        <span
          aria-hidden
          className={`flex size-[34px] shrink-0 items-center justify-center rounded-full font-display text-[17px] font-semibold ${
            done ? "bg-rust text-white" : "bg-sand text-rust"
          }`}
        >
          {done ? <Check size={18} strokeWidth={2.5} /> : step}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id={`${id}-title`} className="font-display text-[24px] leading-tight font-semibold">
            <span className="sr-only">Step {step}: </span>
            {title}
          </h2>
          <p className="text-[15px] break-words">{subtitle}</p>
        </div>
        {action}
      </div>
      {children && (
        <fieldset disabled={locked} className="flex min-w-0 flex-col gap-5">
          <legend className="sr-only">{title}</legend>
          {children}
        </fieldset>
      )}
    </section>
  );
}

/** Figma "Radio": a ring, thick and rust when chosen. */
function Radio({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={`size-[22px] shrink-0 rounded-full bg-white ${checked ? "border-[6px] border-rust" : "border-[1.5px] border-sand"}`}
    />
  );
}

const choiceCard = (checked: boolean) =>
  `has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-rust ${
    checked ? "border-[1.5px] border-rust bg-cream" : "border border-sand bg-white hover:border-amber"
  }`;

/** Figma "Option card": radio, title and detail, and an amount or note on the right. */
function OptionCard({
  name,
  value,
  checked,
  onSelect,
  title,
  detail,
  meta,
}: {
  name: string;
  value: string;
  checked: boolean;
  onSelect: () => void;
  title: string;
  detail: string | null;
  meta?: string;
}) {
  return (
    <label className={`flex cursor-pointer items-center gap-4 rounded-[18px] px-[22px] py-[18px] transition-colors ${choiceCard(checked)}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onSelect} className="sr-only" />
      <Radio checked={checked} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[16px] font-semibold">{title}</span>
        {detail && <span className="text-[14px]">{detail}</span>}
      </span>
      {meta && <span className="shrink-0 text-[15px] font-bold text-rust">{meta}</span>}
    </label>
  );
}

/** Figma "Address card": an address from a recent order, chosen with its radio or edited with Edit. */
function SavedAddressCard({
  address,
  tag,
  checked,
  onSelect,
  onEdit,
}: {
  address: Address;
  tag: string | null;
  checked: boolean;
  onSelect: () => void;
  onEdit: () => void;
}) {
  const place = `${address.street}, ${address.city}, ${address.state} ${address.zipcode}`;
  return (
    <div className={`relative rounded-[22px] transition-colors ${choiceCard(checked)}`}>
      <label className="flex h-full cursor-pointer flex-col gap-2.5 px-6 py-[22px]">
        <input
          type="radio"
          name="saved-address"
          checked={checked}
          onChange={onSelect}
          aria-label={`${fullName(address)}, ${place}`}
          className="sr-only"
        />
        <span className="flex h-[25px] items-center gap-2.5 pr-12">
          <Radio checked={checked} />
          {tag && (
            <span className="rounded-full bg-sand px-3 py-1 text-[12px] font-bold tracking-[0.96px] text-rust">{tag}</span>
          )}
        </span>
        <span className="text-[17px] font-semibold">{fullName(address)}</span>
        <span className="text-[15px] leading-[1.5]">{place}</span>
        <span className="text-[15px] font-medium">{formatPhone(address.phone)}</span>
      </label>
      <button
        type="button"
        onClick={onEdit}
        className="absolute top-[22px] right-6 text-[14px] font-semibold text-rust hover:underline"
      >
        Edit<span className="sr-only"> this address</span>
      </button>
    </div>
  );
}

/** Figma "Summary / Line item": photo with a quantity badge, name, brand and pack, line total. */
function SummaryLine({ line }: { line: CartLineView }) {
  const detail = [line.brand, displayLabel(line.label)].filter(Boolean).join(" · ");
  return (
    <li className="flex items-center gap-4">
      <span className="relative size-[72px] shrink-0 rounded-2xl border border-sand">
        <span className="absolute inset-0 overflow-hidden rounded-2xl bg-oat">
          {line.image ? (
            <Image src={line.image} alt="" fill sizes="72px" className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-brown/40">
              <Package size={26} strokeWidth={1.4} />
            </span>
          )}
        </span>
        <span className="absolute -top-[7px] -right-1.5 rounded-full bg-espresso px-[7px] py-px text-[12px] font-bold text-white">
          <span className="sr-only">Quantity </span>
          {line.quantity}
        </span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link href={line.href} className="truncate text-[16px] font-semibold hover:text-rust">
          {line.name}
        </Link>
        {detail && <p className="truncate text-[14px]">{detail}</p>}
        {line.problem && <p className="text-[13px] font-semibold text-rust">{line.problem}</p>}
      </div>
      <p className="shrink-0 font-display text-[18px] font-semibold">{formatPrice(line.unitPrice * line.quantity)}</p>
    </li>
  );
}

/** Figma "Input / Field": label above a pill-shaped field. */
function Field({
  spec,
  value,
  error,
  onChange,
  inputRef,
}: {
  spec: FieldSpec;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
  inputRef: (el: HTMLInputElement | null) => void;
}) {
  const id = `checkout-${spec.name}`;
  const errorId = `${id}-error`;
  return (
    <div className={`flex flex-col gap-2 ${spec.wide ? "md:col-span-2" : ""}`}>
      <label htmlFor={id} className="text-[15px] font-semibold">
        {spec.label}
        {!spec.required && <span className="font-normal text-espresso/70"> (optional)</span>}
      </label>
      <input
        id={id}
        ref={inputRef}
        name={spec.name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={spec.autoComplete}
        required={spec.required}
        aria-required={spec.required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        maxLength={FIELD_MAX[spec.name]}
        {...spec.input}
        className={`h-[54px] rounded-full border bg-ivory px-[22px] text-base focus:outline-none ${
          error ? "border-rust" : "border-sand focus:border-rust"
        }`}
      />
      {error && (
        <p id={errorId} className="flex items-center gap-1.5 text-[14px] text-rust">
          <CircleAlert size={15} className="shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
