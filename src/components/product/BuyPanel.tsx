"use client";

import { Minus, Plus, ShoppingCart } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isSignedIn } from "@/app/actions/cart";
import { useCart } from "@/components/cart/CartProvider";
import { buyNowHref } from "@/lib/checkout";
import { loginHref } from "@/lib/safe-next";
import {
  availability,
  comparisonPrice,
  formatCount,
  formatPrice,
  isValueOffered,
  listPrice,
  selectionLabel,
  selectValue,
  unitPrice,
  type DetailOption,
  type ProductDetail,
  type Selection,
} from "@/lib/product-detail";
import { RatingStars } from "./RatingStars";
import { useVariantSelection } from "./VariantSelection";

const MAX_QUANTITY = 20;

/**
 * Title, price and purchase options for the selected variant. Rendered as a fragment so each block sits
 * directly in the buy-box column and shares its spacing.
 */
export function BuyPanel() {
  const router = useRouter();
  const { addItem } = useCart();
  const { product, selection, choose: chooseValue, view } = useVariantSelection();
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState<"add" | "buy" | null>(null);
  const [buyError, setBuyError] = useState<string | null>(null);

  const price = unitPrice(product, selection);
  const was = listPrice(product, selection);
  const perUnit = comparisonPrice(product, selection, price);
  const stock = availability(product, selection);
  // Capped by the product's total stock too, as the cart and checkout are (describeLine in cart-lines.ts)
  const maxQty = Math.min(MAX_QUANTITY, stock.maxQty ?? Infinity, stock.stock ?? Infinity, product.stock);
  const canBuy = stock.offered && maxQty >= stock.minQty;
  const qty = Math.min(Math.max(quantity, stock.minQty), Math.max(stock.minQty, maxQty));

  const choose = (name: string, value: string) => {
    chooseValue(name, value);
    setQuantity(1);
  };

  const addToCart = async () => {
    setBusy("add");
    await addItem(product.id, selectionLabel(product, selection), qty, product.name);
    setBusy(null);
  };

  /** Checks out just this variant and quantity; the cart is left alone. Signed-out shoppers sign in first. */
  const buyNow = async () => {
    setBusy("buy");
    setBuyError(null);
    const checkout = buyNowHref(product.id, selectionLabel(product, selection), qty);
    try {
      router.push((await isSignedIn()) ? checkout : loginHref(checkout));
    } catch {
      setBuyError("We couldn't start checkout. Check your connection and try again.");
      setBusy(null);
    }
  };

  return (
    <>
      <div className="flex flex-col items-start gap-2.5">
        {product.brand && (
          <p className="text-[14px] font-bold tracking-[1.96px] text-rust uppercase">{product.brand}</p>
        )}
        <h1 className="font-display text-[36px] leading-[1.15] font-semibold tracking-[-0.72px] md:text-5xl md:leading-[54px] md:tracking-[-0.96px]">
          {product.name}
          {view.title && (
            <span className="mt-1.5 block font-sans text-[18px] leading-[1.35] font-semibold tracking-normal text-rust md:text-[20px]">
              {view.title}
            </span>
          )}
        </h1>
        {view.description && (
          <p className="text-[16px] leading-[26px] whitespace-pre-line md:text-[18px] md:leading-[27px]">
            {view.description}
          </p>
        )}
        <a
          href="#reviews"
          className="flex flex-wrap items-center gap-2 pt-1 text-[16px] hover:[&_.count]:underline"
        >
          <RatingStars rating={product.rating.average} size={18} gap={8} />
          {product.rating.count > 0 ? (
            <>
              <span className="font-semibold">
                <span className="sr-only">Rated </span>
                {product.rating.average}
                <span className="sr-only"> out of 5</span>
              </span>
              <span className="count">
                ({formatCount(product.rating.count)} {product.rating.count === 1 ? "review" : "reviews"})
              </span>
            </>
          ) : (
            <span className="count">No reviews yet</span>
          )}
          {product.rating.tag && (
            <span className="rounded-full bg-sand px-3.5 py-1.5 text-[13px] font-semibold text-rust">
              {product.rating.tag}
            </span>
          )}
        </a>
      </div>

      <div className="flex flex-col items-start gap-1">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-display text-[44px] leading-[55px] font-semibold">{formatPrice(price)}</span>
          {was > price && (
            <>
              <span className="text-[20px] line-through opacity-60">
                <span className="sr-only">Was </span>
                {formatPrice(was)}
              </span>
              <span className="self-center rounded-full bg-sand px-3 py-1 text-[14px] font-semibold text-rust">
                {Math.round((1 - price / was) * 100)}% off
              </span>
            </>
          )}
          {perUnit && <span className="text-[17px]">{perUnit}</span>}
        </p>
        <p className="text-[14px]">Inclusive of all taxes</p>
      </div>

      {product.options.some(isChoosable) && <hr className="border-sand" />}

      {product.options.filter(isChoosable).map((option) => (
        <OptionPicker
          key={option.name}
          product={product}
          option={option}
          selection={selection}
          onChoose={(value) => choose(option.name, value)}
        />
      ))}

      {!canBuy ? (
        <p role="status" className="text-[16px] font-semibold text-rust">
          {stock.offered ? "Out of stock" : "This combination isn't available"}
        </p>
      ) : (
        stock.low &&
        stock.stock !== null && (
          <p role="status" className="text-[16px] font-semibold text-rust">
            Only {stock.stock} left
          </p>
        )
      )}

      <div className="flex flex-wrap items-center gap-3.5 sm:flex-nowrap">
        <div className="flex h-[60px] shrink-0 items-center gap-5 rounded-full border border-sand bg-white px-5">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={!canBuy || qty <= stock.minQty}
            onClick={() => setQuantity(qty - 1)}
            className="transition-colors hover:text-rust disabled:opacity-35 disabled:hover:text-espresso"
          >
            <Minus size={18} strokeWidth={1.8} />
          </button>
          <output
            aria-live="polite"
            aria-label="Quantity"
            className="min-w-3 text-center font-display text-[20px] font-semibold"
          >
            {qty}
          </output>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={!canBuy || qty >= maxQty}
            onClick={() => setQuantity(qty + 1)}
            className="transition-colors hover:text-rust disabled:opacity-35 disabled:hover:text-espresso"
          >
            <Plus size={18} strokeWidth={1.8} />
          </button>
        </div>
        <button
          type="button"
          disabled={!canBuy || busy !== null}
          aria-busy={busy === "add" || undefined}
          onClick={addToCart}
          className="flex h-[60px] min-w-[180px] flex-1 items-center justify-center gap-3 rounded-full bg-rust text-[18px] font-semibold text-white drop-shadow-[0px_8px_10px_rgba(20,10,6,0.2)] transition-colors hover:bg-brown disabled:opacity-50 disabled:hover:bg-rust"
        >
          <ShoppingCart size={20} className="shrink-0" />
          {busy === "add" ? "Adding…" : "Add to cart"}
        </button>
        <button
          type="button"
          disabled={!canBuy || busy !== null}
          aria-busy={busy === "buy" || undefined}
          onClick={buyNow}
          className="flex h-[60px] min-w-[140px] flex-1 items-center justify-center rounded-full border-[1.5px] border-rust bg-white text-[18px] font-semibold text-rust transition-colors hover:bg-rust hover:text-white disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-rust"
        >
          {busy === "buy" ? "One moment…" : "Buy now"}
        </button>
      </div>
      {buyError && (
        <p role="alert" className="text-[15px] font-semibold text-rust">
          {buyError}
        </p>
      )}
    </>
  );
}

/** Brand is shown above the title, not offered as a choice. */
function isChoosable(option: DetailOption) {
  return option.name.toLowerCase() !== "brand";
}

/**
 * One attribute's values: photo tiles when every value has its own photo (e.g. flavours), otherwise pills
 * with each value's price (e.g. pack sizes).
 */
function OptionPicker({
  product,
  option,
  selection,
  onChoose,
}: {
  product: ProductDetail;
  option: DetailOption;
  selection: Selection;
  onChoose: (value: string) => void;
}) {
  const current = selection[option.name];
  const photos = option.values.length > 1 && option.values.every((v) => v.image);

  return (
    <div className="flex flex-col gap-3">
      <p className="flex gap-1.5 text-[16px]">
        <span className="font-semibold">{option.name}:</span>
        {current}
      </p>
      <div
        role="radiogroup"
        aria-label={option.name}
        className={
          photos
            ? "relative -mx-5 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:px-0"
            : "flex flex-wrap gap-3"
        }
      >
        {option.values.map(({ value, image }) => {
          const selected = value === current;
          const offered = isValueOffered(product, option.name, value);
          const common = {
            type: "button" as const,
            role: "radio",
            "aria-checked": selected,
            disabled: !offered,
            onClick: () => onChoose(value),
          };

          if (photos && image) {
            return (
              <button key={value} {...common} className="group flex w-[118px] shrink-0 flex-col items-center gap-2 disabled:opacity-40">
                <span
                  className={`relative block h-[104px] w-full overflow-hidden rounded-2xl transition-colors ${
                    selected ? "border-[2.5px] border-rust" : "border border-sand group-hover:border-amber"
                  }`}
                >
                  <Image src={image} alt="" fill sizes="118px" className="object-cover" />
                </span>
                <span className={`text-[14px] whitespace-nowrap ${selected ? "font-semibold text-rust" : "group-hover:text-rust"}`}>
                  {value}
                </span>
              </button>
            );
          }

          const price = unitPrice(product, selectValue(product, selection, option.name, value));
          return (
            <button
              key={value}
              {...common}
              className={`flex items-center gap-2.5 rounded-full border px-6 py-[13px] text-[16px] transition-colors disabled:line-through disabled:opacity-40 ${
                selected ? "border-rust bg-rust text-white" : "border-sand bg-white enabled:hover:border-rust"
              }`}
            >
              <span className="font-semibold">{value}</span>
              <span className={selected ? "text-white/80" : undefined}>{formatPrice(price)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
