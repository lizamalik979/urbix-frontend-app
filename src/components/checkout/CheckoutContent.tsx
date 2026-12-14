import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buyerApi } from "@/lib/buyer-api";
import { cartLines, isProductId, isVariantLabel, MAX_LINE_QUANTITY, MAX_ORDER_LINES, normalizeCart } from "@/lib/cart";
import { describeLine, describeLines, type CartLineView } from "@/lib/cart-lines";
import { LISTING_PATH } from "@/lib/catalog";
import { DEFAULT_COUNTRY, type Address, type CheckoutSource } from "@/lib/checkout";
import { getDeliveryPolicy } from "@/lib/delivery-api";
import { asRecord, asString } from "@/lib/json";
import { getSavedAddresses } from "@/lib/order-api";
import { getProductDetail } from "@/lib/product-api";
import { productHref } from "@/lib/product-detail";
import { loginHref } from "@/lib/safe-next";
import { getSessionToken } from "@/lib/session";
import { CheckoutForm } from "./CheckoutForm";

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? null;

/** The URL of this checkout, to come back to after signing in. */
function checkoutUrl(params: SearchParams): string {
  const query = new URLSearchParams();
  for (const name of ["buy", "variant", "qty"]) {
    const value = first(params[name]);
    if (value !== null) query.set(name, value);
  }
  const search = query.toString();
  return search ? `/checkout?${search}` : "/checkout";
}

/**
 * Everything on /checkout that depends on the shopper: reads the session, so render it inside <Suspense>.
 * Signed-out shoppers are sent to sign in (Proxy does this before rendering when there's no cookie at all;
 * this covers expired sessions). Items come from "Buy now" parameters when present, else from the server cart.
 */
export async function CheckoutContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const here = checkoutUrl(params);
  if (!(await getSessionToken())) redirect(loginHref(here));

  const profile = await buyerApi("/user/profile");
  if (!profile.ok && profile.signedOut) redirect(loginHref(here));
  const user = profile.ok ? asRecord(profile.data) : null;
  if (asString(user?.role) === "admin") {
    return (
      <Problem
        message="You're signed in with an admin account, which can't place orders. Sign in with a customer account to check out."
        link={{ href: loginHref(here), label: "Sign in with another account" }}
      />
    );
  }

  const buyId = first(params.buy);
  let source: CheckoutSource;
  let lines: CartLineView[];

  if (buyId !== null) {
    // "Buy now": just this product, option and quantity
    const label = first(params.variant) ?? "";
    const quantity = Number(first(params.qty) ?? "1");
    const valid = isProductId(buyId) && isVariantLabel(label) && Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_LINE_QUANTITY;
    const product = valid ? await getProductDetail(buyId).catch(() => undefined) : null;
    if (product === undefined) return <Problem message="We can't reach URBIX right now. Please refresh the page in a moment." />;
    if (!product) {
      return (
        <Problem
          message="We couldn't find the product you wanted to buy. It may no longer be available."
          link={{ href: LISTING_PATH, label: "Browse products" }}
        />
      );
    }
    const line = describeLine(product, { productId: buyId, label, quantity });
    if (!line.offered) {
      return (
        <Problem
          message={`That option of ${product.name} isn't sold any more. Choose another one on the product page.`}
          link={{ href: productHref(product.id), label: `Back to ${product.name}` }}
        />
      );
    }
    source = { kind: "buy", line: { productId: buyId, label, quantity } };
    lines = [line];
  } else {
    const cart = await buyerApi("/cart/get", { body: {} });
    if (!cart.ok && cart.signedOut) redirect(loginHref(here));
    if (!cart.ok) return <Problem message={cart.message} link={{ href: "/cart", label: "Back to your cart" }} />;
    const refs = cartLines(normalizeCart(cart.data));
    lines = await describeLines(refs).catch(() => []);
    if (lines.length === 0) {
      return (
        <Problem
          message={refs.length > 0 ? "We couldn't load the items in your cart. Please try again in a moment." : "Your cart is empty."}
          link={{ href: LISTING_PATH, label: "Shop all products" }}
        />
      );
    }
    if (lines.length > MAX_ORDER_LINES) {
      return (
        <Problem
          message={`An order can have at most ${MAX_ORDER_LINES} different items. Remove some from your cart to check out.`}
          link={{ href: "/cart", label: "Back to your cart" }}
        />
      );
    }
    source = { kind: "cart" };
  }

  // Prefill from the account: name, email and mobile
  const [firstName = "", ...rest] = (asString(user?.name) ?? "").split(/\s+/);
  const prefill: Address = {
    firstName,
    lastName: rest.join(" "),
    email: asString(user?.email) ?? "",
    phone: asString(user?.phone) ?? "",
    street: "",
    city: "",
    state: "",
    zipcode: "",
    country: DEFAULT_COUNTRY,
  };

  const [delivery, savedAddresses] = await Promise.all([getDeliveryPolicy(), getSavedAddresses()]);

  return (
    <CheckoutForm
      lines={lines}
      source={source}
      prefill={prefill}
      savedAddresses={savedAddresses}
      delivery={delivery}
      checkoutUrl={here}
    />
  );
}

function Problem({ message, link }: { message: string; link?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[28px] border border-sand bg-ivory px-6 py-8">
      <p role="alert" className="text-[17px]">
        {message}
      </p>
      <Link
        href={link?.href ?? "/cart"}
        className="flex items-center gap-2 rounded-full border-[1.5px] border-rust bg-white px-6 py-3 text-[16px] font-semibold text-rust transition-colors hover:bg-rust hover:text-white"
      >
        <ArrowLeft size={18} aria-hidden />
        {link?.label ?? "Back to your cart"}
      </Link>
    </div>
  );
}

/** Same layout as the checkout form while the shopper's data loads. */
export function CheckoutSkeleton() {
  const block = "animate-pulse rounded-[22px] bg-ivory";
  return (
    <div aria-busy aria-label="Loading checkout" className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_480px]">
      <div className="flex flex-col gap-5">
        <div className={`h-[90px] ${block}`} />
        <div className={`h-[420px] ${block}`} />
        <div className={`h-[200px] ${block}`} />
        <div className={`h-[360px] ${block}`} />
      </div>
      <div className={`h-[640px] ${block}`} />
    </div>
  );
}
