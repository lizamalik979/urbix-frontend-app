import { House, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BRANDS_PATH } from "@/lib/brands";
import { listingHref, parseListingParams } from "@/lib/catalog";
import { getNavCategories } from "@/lib/catalog-api";
import { AccountLink, AccountMenu } from "./AccountMenu";
import { AnnouncementBar } from "./AnnouncementBar";
import { CartLink } from "./CartLink";

const navLinkBase =
  "flex h-[52px] shrink-0 items-center border-b-2 text-[15px] leading-[22.5px] font-semibold transition-colors";

function navLinkClass(current: boolean) {
  return `${navLinkBase} ${current ? "border-rust text-rust" : "border-transparent hover:border-sand"}`;
}

/** URL of the listing filtered to one category (the listing filters by category name). */
const categoryHref = (name: string) => listingHref(parseListingParams({}), { category: name });

/**
 * `active`: "home", "account" (highlights the account control), "brands" (the Our Brands page), or the name of
 * the category to highlight;
 * anything else highlights nothing.
 */
export async function SiteHeader({ active = "home" }: { active?: string }) {
  const homeActive = active === "home";
  const accountActive = active === "account";
  const categories = await getNavCategories();

  return (
    <header className="sticky top-0 z-50">
      <AnnouncementBar />
      <div className="border-b border-sand bg-white">
        <div className="page-container flex h-[84px] items-center gap-4 md:gap-10">
          <Link href="/" aria-label="URBIX home" className="shrink-0">
            <Image
              src="/icons/logo-urbix.svg"
              width={69}
              height={68.26}
              alt="URBIX"
              className="h-[52px] w-auto md:h-[68.26px]"
            />
          </Link>

          <form
            role="search"
            action="/search"
            className="flex h-12 min-w-0 flex-1 items-center justify-between rounded-full border border-sand bg-white pr-2 pl-[22px] focus-within:border-rust"
          >
            <label htmlFor="site-search" className="sr-only">
              Search products
            </label>
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder="Search spices, namkeen, water…"
              className="min-w-0 flex-1 bg-transparent text-[15px] leading-[22.5px] placeholder:text-espresso focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex size-9 shrink-0 items-center justify-center rounded-[18px] bg-rust text-white transition-colors hover:bg-brown"
            >
              <Search size={18} strokeWidth={2.2} />
            </button>
          </form>

          <div className="flex shrink-0 items-center gap-6">
            {/* Reads the session cookie: streams in after the static shell */}
            <Suspense fallback={<AccountLink current={accountActive} />}>
              <AccountMenu current={accountActive} />
            </Suspense>
            <CartLink />
          </div>
        </div>

        <nav
          aria-label="Main"
          className="page-container flex h-[52px] items-center gap-[34px] overflow-x-auto [scrollbar-width:none] lg:justify-center"
        >
          <Link
            href="/"
            aria-label="Home"
            aria-current={homeActive ? "page" : undefined}
            className={navLinkClass(homeActive)}
          >
            <House size={20} className={homeActive ? "text-rust" : undefined} />
          </Link>
          {categories.map((category) => {
            const current = category.name === active;
            return (
              <Link
                key={category.id}
                href={categoryHref(category.name)}
                aria-current={current ? "page" : undefined}
                className={navLinkClass(current)}
              >
                {category.name}
              </Link>
            );
          })}
          {categories.length > 0 && <span aria-hidden className="h-5 w-px shrink-0 bg-brown" />}
          <Link
            href={BRANDS_PATH}
            aria-current={active === "brands" ? "page" : undefined}
            className={navLinkClass(active === "brands")}
          >
            Our Brands
          </Link>
          <a href="#" className={navLinkClass(false)}>
            Recipes
          </a>
        </nav>
      </div>
    </header>
  );
}
