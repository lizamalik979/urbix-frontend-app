import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CatalogProductCard } from "@/components/catalog/CatalogProductCard";
import { OrderDetails } from "@/components/checkout/OrderConfirmation";
import { ACCOUNT_PATH, formatPhone, isActiveOrder, type Profile } from "@/lib/account";
import { getAddressBook, getProfile, getWishlist, getWishlistIds } from "@/lib/account-api";
import { LISTING_PATH } from "@/lib/catalog";
import { getCatalogProduct } from "@/lib/catalog-api";
import { getMyOrder, getMyOrders, ORDER_REFERENCE, type OrderSummary } from "@/lib/order-api";
import { loginHref } from "@/lib/safe-next";
import { getSessionToken } from "@/lib/session";
import { AccountSectionHeading, AccountShell, EmptyState, OutlineLink } from "./AccountShell";
import { AddressBook } from "./AddressBook";
import { OrderCard } from "./OrderCard";
import { OrderTracker } from "./OrderTracker";
import { ProfileBanner } from "./ProfileBanner";
import { ProfileForm } from "./ProfileForm";
import { QuickTiles } from "./QuickTiles";
import { WishlistGrid } from "./WishlistGrid";

/*
 * The account pages' content. Each reads the session (render inside <Suspense>) and sends the shopper to sign in,
 * and back to the same page, when there is no session or the API says it has ended. A section whose data the API
 * couldn't give is left out (the overview) or replaced by the API's message (the pages for that one thing).
 */

type SearchParams = Record<string, string | string[] | undefined>;

async function requireSession(here: string) {
  if (!(await getSessionToken())) redirect(loginHref(here));
}

/** Redirects when any of the results says the session is over. */
function checkSession(here: string, ...results: ({ ok: boolean; signedOut?: boolean } | null)[]) {
  if (results.some((r) => r && !r.ok && r.signedOut)) redirect(loginHref(here));
}

function Unavailable({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-[22px] bg-ivory px-[30px] py-7 text-[16px]">
      {message}
    </p>
  );
}

/* ------------------------------------------------------------- overview */

/** Orders read for the overview: enough for the tracker, the three recent cards and "Buy it again". */
const OVERVIEW_ORDERS = 20;
const RECENT_ORDERS = 3;
const BUY_AGAIN = 3;
const OVERVIEW_ADDRESSES = 2;

export async function AccountOverview() {
  await requireSession(ACCOUNT_PATH);
  const [profile, orders, book, wishlist] = await Promise.all([
    getProfile(),
    getMyOrders(1, OVERVIEW_ORDERS),
    getAddressBook(),
    getWishlistIds(),
  ]);
  checkSession(ACCOUNT_PATH, profile, orders, book, wishlist);
  if (!profile.ok) {
    return (
      <AccountShell>
        <Unavailable message={profile.message} />
      </AccountShell>
    );
  }

  const orderList = orders.ok ? orders.orders : [];
  const active = orderList.find(isActiveOrder);
  const buyAgain = await getBuyAgain(orderList);

  const stats = [
    orders.ok && { value: String(orders.total), label: orders.total === 1 ? "Order placed" : "Orders placed" },
    wishlist.ok && { value: String(wishlist.ids.length), label: "In wishlist" },
    book.ok && { value: String(book.addresses.length), label: book.addresses.length === 1 ? "Saved address" : "Saved addresses" },
  ].filter((s) => s !== false);

  return (
    <AccountShell banner={<ProfileBanner profile={profile.profile} stats={stats} />}>
      {active && (
        <section aria-labelledby="active-order" className="flex flex-col gap-5">
          <AccountSectionHeading id="active-order" eyebrow="ON ITS WAY" title="Track your order" />
          <OrderTracker order={active} />
        </section>
      )}

      <section aria-labelledby="recent-orders" className="flex flex-col gap-5">
        <AccountSectionHeading
          id="recent-orders"
          eyebrow="ORDER HISTORY"
          title="Recent orders"
          action={orderList.length > 0 && <OutlineLink href={`${ACCOUNT_PATH}/orders`}>View all orders</OutlineLink>}
        />
        {!orders.ok ? (
          <Unavailable message={orders.message} />
        ) : orderList.length === 0 ? (
          <NoOrders />
        ) : (
          <ul className="flex flex-col gap-5">
            {orderList.slice(0, RECENT_ORDERS).map((order) => (
              <li key={order.id}>
                <OrderCard order={order} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="saved-addresses" className="flex flex-col gap-5">
        <AccountSectionHeading
          id="saved-addresses"
          eyebrow="SAVED ADDRESSES"
          title="Where we deliver"
          action={
            book.ok &&
            book.addresses.length > OVERVIEW_ADDRESSES && (
              <OutlineLink href={`${ACCOUNT_PATH}/addresses`}>All addresses</OutlineLink>
            )
          }
        />
        {book.ok ? <AddressBook addresses={book.addresses} limit={OVERVIEW_ADDRESSES} /> : <Unavailable message={book.message} />}
      </section>

      <QuickTiles
        wishlistCount={wishlist.ok ? wishlist.ids.length : null}
        profileDetail={profileDetail(profile.profile)}
        orderCount={orders.ok ? orders.total : null}
      />

      {buyAgain.length > 0 && (
        <section aria-labelledby="buy-again" className="flex flex-col gap-5">
          <AccountSectionHeading
            id="buy-again"
            eyebrow="QUICK REORDER"
            title="Buy it again"
            action={<OutlineLink href={LISTING_PATH}>Shop all</OutlineLink>}
          />
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {buyAgain.map(({ product, times }) => (
              <li key={product.id}>
                <CatalogProductCard product={product} badgeOverride={`Bought ${times}×`} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </AccountShell>
  );
}

function profileDetail(profile: Profile): string {
  return profile.phone ? `${profile.name} · ${formatPhone(profile.phone)}` : "Add a mobile number for deliveries";
}

/** The products ordered most often in these orders (ties: most recently ordered first), as listing cards. */
async function getBuyAgain(orders: OrderSummary[]) {
  const times = new Map<string, number>();
  for (const order of orders) {
    if (order.fulfillmentStatus === "Cancelled") continue;
    // Count each product once per order
    for (const id of new Set(order.items.map((i) => i.productId).filter((id) => id !== null))) {
      times.set(id, (times.get(id) ?? 0) + 1);
    }
  }
  // Map keeps first-seen order, and orders come newest first, so a stable sort keeps recent ones ahead on ties
  const top = [...times].sort((a, b) => b[1] - a[1]).slice(0, BUY_AGAIN);
  const products = await Promise.all(top.map(([id]) => getCatalogProduct(id).catch(() => null)));
  return top.flatMap(([, count], i) => (products[i] ? [{ product: products[i], times: count }] : []));
}

function NoOrders() {
  return (
    <EmptyState
      title="No orders yet"
      body="When you place an order, you'll be able to track it and reorder from here."
      action={
        <Link href={LISTING_PATH} className="pt-1 text-[15px] font-semibold text-rust hover:underline">
          Start shopping
        </Link>
      }
    />
  );
}

/* --------------------------------------------------------------- orders */

const ORDERS_PER_PAGE = 10;

export async function OrdersContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const raw = (await searchParams).page;
  const requested = Math.floor(Number(Array.isArray(raw) ? raw[0] : raw));
  const page = Number.isFinite(requested) && requested >= 1 ? Math.min(requested, 1000) : 1;
  const here = page > 1 ? `${ACCOUNT_PATH}/orders?page=${page}` : `${ACCOUNT_PATH}/orders`;
  await requireSession(here);

  const result = await getMyOrders(page, ORDERS_PER_PAGE);
  checkSession(here, result);

  return (
    <section aria-labelledby="orders-title" className="flex flex-col gap-5">
      <AccountSectionHeading as="h1" id="orders-title" eyebrow="ORDER HISTORY" title="My orders" />
      {!result.ok ? (
        <Unavailable message={result.message} />
      ) : result.orders.length === 0 ? (
        page > 1 ? (
          <EmptyState
            title="No more orders"
            body="You've reached the end of your order history."
            action={
              <Link href={`${ACCOUNT_PATH}/orders`} className="pt-1 text-[15px] font-semibold text-rust hover:underline">
                Back to your latest orders
              </Link>
            }
          />
        ) : (
          <NoOrders />
        )
      ) : (
        <>
          {(() => {
            const active = page === 1 ? result.orders.find(isActiveOrder) : undefined;
            return active && <OrderTracker order={active} />;
          })()}
          <ul className="flex flex-col gap-5">
            {result.orders.map((order) => (
              <li key={order.id}>
                <OrderCard order={order} />
              </li>
            ))}
          </ul>
          {result.totalPages > 1 && <Pager page={page} totalPages={result.totalPages} />}
        </>
      )}
    </section>
  );
}

function Pager({ page, totalPages }: { page: number; totalPages: number }) {
  const href = (p: number) => (p > 1 ? `${ACCOUNT_PATH}/orders?page=${p}` : `${ACCOUNT_PATH}/orders`);
  const button =
    "flex h-12 items-center gap-2 rounded-full border border-espresso px-5 text-[15px] font-semibold transition-colors hover:bg-espresso hover:text-white";
  return (
    <nav aria-label="Order pages" className="flex items-center justify-between gap-4 pt-2">
      {page > 1 ? (
        <Link href={href(page - 1)} className={button}>
          <ChevronLeft size={18} aria-hidden />
          Newer
        </Link>
      ) : (
        <span />
      )}
      <p className="text-[15px]">
        Page {page} of {totalPages}
      </p>
      {page < totalPages ? (
        <Link href={href(page + 1)} className={button}>
          Older
          <ChevronRight size={18} aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export async function OrderContent({ params }: { params: Promise<{ orderNumber: string }> }) {
  const orderNumber = decodeURIComponent((await params).orderNumber);
  const here = `${ACCOUNT_PATH}/orders/${encodeURIComponent(orderNumber)}`;
  await requireSession(here);

  const result = ORDER_REFERENCE.test(orderNumber)
    ? await getMyOrder(orderNumber)
    : { order: null, signedOut: false, message: null };
  if (result.signedOut) redirect(loginHref(here));

  if (!result.order) {
    return (
      <EmptyState
        title="We couldn't find that order"
        body={result.message ?? "It isn't among your recent orders."}
        action={
          <Link href={`${ACCOUNT_PATH}/orders`} className="pt-1 text-[15px] font-semibold text-rust hover:underline">
            See all your orders
          </Link>
        }
      />
    );
  }
  return <OrderDetails order={result.order} context="account" />;
}

/* ------------------------------------------------------------ addresses */

export async function AddressesContent() {
  const here = `${ACCOUNT_PATH}/addresses`;
  await requireSession(here);
  const book = await getAddressBook();
  checkSession(here, book);

  return (
    <section aria-labelledby="addresses-title" className="flex flex-col gap-5">
      <AccountSectionHeading as="h1" id="addresses-title" eyebrow="SAVED ADDRESSES" title="Where we deliver" />
      {book.ok ? (
        <>
          <p className="text-[16px]">
            Your default address is chosen first at checkout. Tap the circle on a card to make it your default.
          </p>
          <AddressBook addresses={book.addresses} />
        </>
      ) : (
        <Unavailable message={book.message} />
      )}
    </section>
  );
}

/* ------------------------------------------------------------- wishlist */

export async function WishlistContent() {
  const here = `${ACCOUNT_PATH}/wishlist`;
  await requireSession(here);
  const wishlist = await getWishlist();
  checkSession(here, wishlist);

  return (
    <section aria-labelledby="wishlist-title" className="flex flex-col gap-5">
      <AccountSectionHeading
        as="h1"
        id="wishlist-title"
        eyebrow="SAVED FOR LATER"
        title="Wishlist"
        action={wishlist.ok && wishlist.products.length > 0 && <OutlineLink href={LISTING_PATH}>Shop all</OutlineLink>}
      />
      {wishlist.ok ? <WishlistGrid products={wishlist.products} /> : <Unavailable message={wishlist.message} />}
    </section>
  );
}

/* -------------------------------------------------------------- profile */

export async function ProfileContent() {
  const here = `${ACCOUNT_PATH}/profile`;
  await requireSession(here);
  const profile = await getProfile();
  checkSession(here, profile);

  return (
    <section aria-labelledby="profile-title" className="flex flex-col gap-5">
      <AccountSectionHeading as="h1" id="profile-title" eyebrow="YOUR DETAILS" title="Profile" />
      {profile.ok ? <ProfileForm profile={profile.profile} /> : <Unavailable message={profile.message} />}
    </section>
  );
}
