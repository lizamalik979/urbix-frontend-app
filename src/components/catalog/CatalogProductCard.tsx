"use client";

import { Heart, Package, ShoppingCart, Star } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import {
  cartOptionLabel,
  formatCount,
  formatRupees,
  isOptionInStock,
  listPrice,
  sellingPrice,
  startingOptionValue,
  truncateText,
  unitPriceLabel,
  variantFor,
  type CatalogProduct,
  type ListingView,
} from "@/lib/catalog";
import { productHref } from "@/lib/product-detail";

/**
 * "regular" is the listing page's card. "compact" fits the homepage's four-across rows: a shorter
 * image well and smaller type, as in the homepage design.
 */
type CardSize = "regular" | "compact";

const SIZES = {
  regular: {
    article: "bg-white",
    image: "aspect-square",
    imageSizes: "(min-width: 1440px) 328px, (min-width: 1280px) 23vw, (min-width: 480px) 45vw, 100vw",
    body: "gap-2 px-5 pt-[18px] pb-5",
    title: "text-[21px]",
    description: "text-sm leading-[21px]",
    priceRow: "pt-2.5",
    unit: "text-[13px]",
    add: "py-3 pr-5 pl-[18px] text-[15px]",
    addIcon: 17,
  },
  compact: {
    article: "bg-cream",
    image: "h-[250px]",
    imageSizes:
      "(min-width: 1440px) 338px, (min-width: 1280px) 24vw, (min-width: 1024px) 32vw, (min-width: 480px) 50vw, 100vw",
    body: "gap-1 px-[18px] pt-4 pb-[18px]",
    title: "text-[19px]",
    description: "text-[13px] leading-5",
    priceRow: "pt-4",
    unit: "text-xs",
    add: "h-[42px] px-4 text-sm",
    addIcon: 16,
  },
} satisfies Record<CardSize, Record<string, string | number>>;

/** Longest description a card shows before cutting it off with "...". */
const DESCRIPTION_LIMIT = 150;

export function CatalogProductCard({
  product,
  view = "grid",
  size = "regular",
  showBestsellerBadge = true,
  badgeOverride,
}: {
  product: CatalogProduct;
  view?: ListingView;
  size?: CardSize;
  /** Off where the whole section is bestsellers, so the badge doesn't repeat on every card. */
  showBestsellerBadge?: boolean;
  /** Shown in place of the bestseller / discount badge (e.g. "Bought 3×" on the account page). */
  badgeOverride?: string;
}) {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const wishlist = useWishlist();
  const wishlisted = wishlist.isSaved(product.id);

  // Cards don't offer a pack choice: they sell the cheapest pack in stock, priced as "Starting from ₹…" when there are
  // others, and it decides the photo, stock, cart line and which variant the product page opens on
  const option = useMemo(() => startingOptionValue(product), [product]);
  const hasChoices = (product.option?.values.length ?? 0) > 1;
  const description = truncateText(product.description, DESCRIPTION_LIMIT);
  const variant = variantFor(product, option);
  const href = productHref(product.id, variant?.label);
  const price = sellingPrice(product, option);
  const was = listPrice(product, option);
  // A per-100 g price for the smallest pack would overstate what the larger packs cost
  const unit = hasChoices ? null : unitPriceLabel(price, variant?.netWeight ?? option);
  const image = variant?.image ?? product.image;
  const inStock = isOptionInStock(product, option);
  const percentOff = was > price ? Math.round((1 - price / was) * 100) : 0;
  const badge =
    badgeOverride ??
    (product.bestseller && showBestsellerBadge ? "Bestseller" : percentOff > 0 ? `${percentOff}% off` : null);
  const isList = view === "list";
  const s = SIZES[size];

  return (
    <article
      className={`group flex h-full overflow-hidden rounded-[22px] border border-sand ${s.article} shadow-[0px_12px_32px_0px_rgba(20,10,6,0.09)] transition-shadow hover:shadow-[0px_16px_40px_0px_rgba(20,10,6,0.14)] ${
        isList ? "flex-col sm:flex-row" : "flex-col"
      }`}
    >
      <div
        className={`relative ${s.image} shrink-0 overflow-hidden bg-oat ${isList ? "w-full sm:w-[260px]" : "w-full"}`}
      >
        <Link href={href} aria-label={product.name} className="absolute inset-0">
          {image ? (
            <Image
              src={image}
              alt={product.name}
              fill
              sizes={isList ? "(min-width: 640px) 260px, 100vw" : s.imageSizes}
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <span className="flex size-full items-center justify-center text-brown/40">
              <Package size={56} strokeWidth={1.4} />
            </span>
          )}
        </Link>

        {badge && (
          <span className="absolute top-3.5 left-3.5 flex items-center gap-1.5 rounded-full bg-rust px-3 py-[7px] text-[13px] font-semibold text-white">
            <Star size={13} className="shrink-0" />
            {badge}
          </span>
        )}

        <button
          type="button"
          aria-label={`${wishlisted ? "Remove" : "Add"} ${product.name} ${wishlisted ? "from" : "to"} wishlist`}
          aria-pressed={wishlisted}
          aria-busy={wishlist.pending.has(product.id) || undefined}
          onClick={() => void wishlist.toggle(product.id, product.name)}
          className={`absolute top-3.5 right-3 flex size-10 items-center justify-center rounded-full shadow-[0px_2px_8px_0px_rgba(20,10,6,0.1)] transition-colors ${
            wishlisted ? "bg-sand" : "bg-white hover:bg-ivory"
          }`}
        >
          <Heart size={18} strokeWidth={1.8} className={wishlisted ? "fill-rust text-rust" : undefined} />
        </button>
      </div>

      <div className={`flex flex-1 flex-col ${s.body}`}>
        {(product.brand || product.ratingCount > 0) && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-bold tracking-[1.44px] text-rust uppercase">{product.brand}</p>
            {product.ratingCount > 0 && (
              <p className="flex shrink-0 items-center gap-[5px] text-[13px]">
                <Star size={14} className="fill-amber text-amber" aria-hidden />
                <span className="font-semibold">{product.rating.toFixed(1)}</span>
                <span>({formatCount(product.ratingCount)})</span>
                <span className="sr-only">
                  out of 5, from {formatCount(product.ratingCount)} ratings
                </span>
              </p>
            )}
          </div>
        )}

        <h3 className={`font-display ${s.title} font-medium`}>
          <Link href={href} className="hover:text-rust">
            {product.name}
          </Link>
        </h3>

        {description && (
          <p className={`${s.description} text-espresso/70`}>
            {description}
          </p>
        )}

        <div className={`mt-auto flex items-center justify-between gap-2 ${s.priceRow}`}>
          <div>
            {hasChoices && <p className={`${s.unit} font-medium`}>Starting from</p>}
            <p className="flex items-baseline gap-2">
              <span className="font-display text-[25px] font-semibold">{formatRupees(price)}</span>
              {was > price && (
                <span className="text-sm line-through opacity-60">
                  <span className="sr-only">was </span>
                  {formatRupees(was)}
                </span>
              )}
            </p>
            {unit && <p className={s.unit}>{unit}</p>}
          </div>
          <button
            type="button"
            disabled={!inStock || adding}
            aria-busy={adding || undefined}
            onClick={async () => {
              setAdding(true);
              await addItem(product.id, cartOptionLabel(product, option), 1, product.name);
              setAdding(false);
            }}
            className={`flex shrink-0 items-center gap-2 rounded-full bg-rust ${s.add} font-semibold text-white transition-colors hover:bg-brown disabled:cursor-not-allowed disabled:bg-espresso/30`}
          >
            <ShoppingCart size={s.addIcon} className="shrink-0" />
            {inStock ? "Add" : "Sold out"}
            {inStock && (
              <span className="sr-only">
                {product.name}
                {option ? `, ${option},` : ""} to cart
              </span>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
