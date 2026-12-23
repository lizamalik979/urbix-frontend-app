"use client";

import { Heart, ShoppingCart, Star } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import type { Product } from "@/lib/home-content";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [size, setSize] = useState(product.defaultSize);
  const [wishlisted, setWishlisted] = useState(false);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[22px] border border-sand bg-cream shadow-[0px_12px_32px_0px_rgba(20,10,6,0.09)] transition-shadow hover:shadow-[0px_16px_40px_0px_rgba(20,10,6,0.14)]">
      <div className="relative h-[236px] overflow-hidden bg-oat">
        <a
          href="#"
          aria-label={product.name}
          className={
            product.imageFit === "inset"
              ? "absolute inset-x-0 top-[10%] h-[86%]"
              : "absolute inset-0"
          }
        >
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(min-width: 1440px) 254px, (min-width: 1280px) 18vw, (min-width: 640px) 33vw, 50vw"
            className={`transition-transform duration-500 group-hover:scale-105 ${
              product.imageFit === "inset" ? "object-contain" : "object-cover"
            }`}
          />
        </a>

        {product.badge && (
          <span className="absolute top-3.5 left-3.5 flex h-[30px] items-center gap-1.5 rounded-full bg-rust px-3 text-[13px] font-semibold text-white">
            <Star size={13} className="shrink-0" />
            {product.badge}
          </span>
        )}

        <button
          type="button"
          aria-label={`${wishlisted ? "Remove" : "Add"} ${product.name} ${wishlisted ? "from" : "to"} wishlist`}
          aria-pressed={wishlisted}
          onClick={() => setWishlisted((w) => !w)}
          className={`absolute top-3.5 right-3.5 flex size-9 items-center justify-center rounded-[18px] drop-shadow-[0px_2px_4px_rgba(0,0,0,0.08)] transition-colors ${
            wishlisted ? "bg-sand" : "bg-white hover:bg-ivory"
          }`}
        >
          <Heart
            size={18}
            strokeWidth={1.8}
            className={wishlisted ? "fill-rust text-rust" : undefined}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-[18px] pt-4 pb-[18px]">
        <p className="text-xs font-bold tracking-[1.44px] text-rust">
          {product.brand}
        </p>
        <h3 className="pt-1 font-display text-[19px] font-medium">
          <a href="#" className="hover:text-rust">
            {product.name}
          </a>
        </h3>

        <div
          role="radiogroup"
          aria-label={`${product.name} size`}
          className="flex flex-wrap gap-2 pt-3"
        >
          {product.sizes.map((option) => {
            const selected = option === size;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setSize(option)}
                className={`flex h-7 items-center rounded-full border px-3 text-[13px] font-semibold transition-colors ${
                  selected
                    ? "border-rust bg-rust text-white"
                    : "border-sand bg-white text-espresso hover:border-rust"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <div>
            <p className="font-display text-[25px] leading-[27.5px] font-semibold">
              {product.price}
            </p>
            <p className="text-xs">{product.unitPrice}</p>
          </div>
          <button
            type="button"
            onClick={() => addItem(product.id, size, 1, product.name)}
            className="flex h-[42px] shrink-0 items-center gap-[7px] rounded-full bg-rust px-4 text-sm font-semibold text-white transition-colors hover:bg-brown"
          >
            <ShoppingCart size={16} className="shrink-0" />
            Add
            <span className="sr-only">
              {product.name}, {size}, to cart
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
