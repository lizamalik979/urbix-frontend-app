"use client";

import { ChevronLeft, ChevronRight, Heart, Package, Star } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import { useState } from "react";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { useVariantSelection } from "./VariantSelection";

const arrowClass =
  "absolute top-1/2 flex size-[41.6px] -translate-y-1/2 items-center justify-center rounded-full bg-white drop-shadow-[0px_3.2px_4.8px_rgba(20,10,6,0.12)] transition-colors hover:bg-ivory";

/** Photos of the selected variant (or the product's when it has none of its own), with the cover first. */
export function ProductGallery() {
  const { product, view, badge } = useVariantSelection();
  const { images } = view;
  const productName = product.name;
  const [index, setIndex] = useState(0);
  const wishlist = useWishlist();
  const wishlisted = wishlist.isSaved(product.id);

  // Picking another variant swaps the photos: start again from its cover
  const imagesKey = images.map((image) => image.src).join("\n");
  const [shownKey, setShownKey] = useState(imagesKey);
  if (shownKey !== imagesKey) {
    setShownKey(imagesKey);
    setIndex(0);
  }

  const current = images[Math.min(index, images.length - 1)];
  const step = (delta: number) =>
    setIndex((i) => (i + delta + images.length) % images.length);

  return (
    <div className="flex flex-col gap-6">
      <div className="relative aspect-[648/496] overflow-hidden rounded-[22.4px] bg-oat shadow-[0px_14.4px_32px_0px_rgba(20,10,6,0.1)]">
        {current ? (
          <Image
            key={current.src}
            src={current.src}
            alt={current.alt}
            fill
            priority={index === 0}
            sizes="(min-width: 1440px) 648px, (min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
        ) : (
          <span role="img" aria-label={`No photo of ${productName} yet`} className="flex size-full items-center justify-center text-brown/40">
            <Package size={96} strokeWidth={1.2} />
          </span>
        )}

        {badge && (
          <span className="absolute top-[19.2px] left-[19.2px] flex items-center gap-[6.4px] rounded-full bg-rust px-[12.8px] py-[7.2px] text-[12px] font-semibold text-white">
            <Star size={12} className="shrink-0" />
            {badge}
          </span>
        )}

        <button
          type="button"
          aria-label={`${wishlisted ? "Remove" : "Add"} ${productName} ${wishlisted ? "from" : "to"} wishlist`}
          aria-pressed={wishlisted}
          aria-busy={wishlist.pending.has(product.id) || undefined}
          onClick={() => void wishlist.toggle(product.id, productName)}
          className={`absolute top-[19px] right-[25.4px] flex size-[41.6px] items-center justify-center rounded-full drop-shadow-[0px_1.6px_3.2px_rgba(20,10,6,0.1)] transition-colors ${
            wishlisted ? "bg-sand" : "bg-white hover:bg-ivory"
          }`}
        >
          <Heart
            size={17.6}
            strokeWidth={1.8}
            className={wishlisted ? "fill-rust text-rust" : undefined}
          />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => step(-1)}
              className={`${arrowClass} left-[19.2px]`}
            >
              <ChevronLeft size={17.6} strokeWidth={2} />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => step(1)}
              className={`${arrowClass} right-[26.4px]`}
            >
              <ChevronRight size={17.6} strokeWidth={2} />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <ul className="grid grid-cols-4 gap-3 sm:gap-4">
          {images.map((image, i) => {
            const selected = i === index;
            return (
              <li key={image.src}>
                <button
                  type="button"
                  aria-label={`Show image ${i + 1} of ${images.length}`}
                  aria-current={selected ? "true" : undefined}
                  onClick={() => setIndex(i)}
                  className={`relative block aspect-[150/130] w-full overflow-hidden rounded-[18px] transition-colors ${
                    selected ? "border-3 border-rust" : "border border-sand hover:border-amber"
                  }`}
                >
                  <Image
                    src={image.src}
                    alt=""
                    fill
                    sizes="(min-width: 1440px) 150px, (min-width: 1024px) 11vw, 25vw"
                    className="object-cover"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
