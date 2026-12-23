"use client";

import { Check, CircleAlert, Package, ShoppingCart, Star } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useCart } from "@/components/cart/CartProvider";
import type { CartAction, ChatMessage, ChatProduct } from "@/lib/assistant";
import { displayLabel } from "@/lib/cart";
import { formatRupees } from "@/lib/catalog";
import { productHref } from "@/lib/product-detail";

/** One message in the assistant panel: the shopper's on the right, the assistant's with its cards and buttons. */
export function AssistantMessage({
  message,
  pending,
  onNavigate,
}: {
  message: ChatMessage;
  /** This reply is still being written. */
  pending: boolean;
  /** A link in the message was followed. */
  onNavigate: () => void;
}) {
  if (message.role === "user") {
    return (
      <li className="flex justify-end">
        <p className="max-w-[85%] rounded-[20px] rounded-br-md bg-rust px-4 py-2.5 text-[15px] leading-[1.45] break-words whitespace-pre-wrap text-white">
          {message.text}
        </p>
      </li>
    );
  }

  const empty = !message.text && message.products.length === 0 && message.actions.length === 0;
  if (empty && pending) return null;

  return (
    <li className="flex flex-col gap-3">
      {message.text && <FormattedText text={message.text} />}

      {message.products.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Suggested products">
          {message.products.map((product, i) => (
            <ChatProductCard key={`${product.id}-${product.option ?? ""}-${i}`} product={product} onNavigate={onNavigate} />
          ))}
        </ul>
      )}

      {message.actions.length > 0 && (
        <div className="flex flex-col gap-2">
          {message.actions.map((action, i) => (
            <CartActionButton key={`${action.productId}-${action.option}-${i}`} action={action} />
          ))}
        </div>
      )}

      {message.error ? (
        <p className="flex items-start gap-2 text-[13px] text-rust">
          <CircleAlert size={15} className="mt-0.5 shrink-0" aria-hidden />
          {message.error}
        </p>
      ) : (
        message.incomplete &&
        !pending && <p className="text-[13px] text-espresso/55">{empty ? "Reply stopped." : "Reply stopped early."}</p>
      )}
    </li>
  );
}

/* ------------------------------------------------------------------ text */

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;

/**
 * The reply as plain text (the API's contract): blank lines split paragraphs and lines starting with "- " are
 * bullets. **Bold** is honoured too, in case the model uses it anyway; no other markup is interpreted.
 */
function FormattedText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let bullets: string[] = [];

  const flush = () => {
    if (paragraph.length > 0) {
      blocks.push(
        <p key={blocks.length}>
          {paragraph.map((line, i) => (
            <span key={i}>
              {i > 0 && <br />}
              <Inline text={line} />
            </span>
          ))}
        </p>,
      );
      paragraph = [];
    }
    if (bullets.length > 0) {
      blocks.push(
        <ul key={blocks.length} className="flex list-disc flex-col gap-1 pl-5 marker:text-rust">
          {bullets.map((line, i) => (
            <li key={i}>
              <Inline text={line} />
            </li>
          ))}
        </ul>,
      );
      bullets = [];
    }
  };

  for (const line of text.split("\n")) {
    if (!line.trim()) flush();
    else if (BULLET.test(line)) {
      if (paragraph.length > 0) flush();
      bullets.push(line.replace(BULLET, ""));
    } else {
      if (bullets.length > 0) flush();
      paragraph.push(line);
    }
  }
  flush();

  return <div className="flex flex-col gap-2.5 text-[15px] leading-[1.55] break-words text-espresso">{blocks}</div>;
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((part, i) => (i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part));
}

/* ----------------------------------------------------------------- cards */

function ChatProductCard({ product, onNavigate }: { product: ChatProduct; onNavigate: () => void }) {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const href = productHref(product.id, product.option);
  const option = displayLabel(product.cartLabel);

  return (
    <li className="flex gap-3 rounded-[18px] border border-sand bg-white p-2.5">
      <Link
        href={href}
        onClick={onNavigate}
        tabIndex={-1}
        aria-hidden
        className="relative size-[76px] shrink-0 overflow-hidden rounded-[14px] bg-oat"
      >
        {product.image ? (
          <Image src={product.image} alt="" fill sizes="76px" className="object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center text-brown/40">
            <Package size={28} strokeWidth={1.4} />
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center justify-between gap-2">
          {product.brand && (
            <p className="truncate text-[11px] font-bold tracking-[1.2px] text-rust uppercase">{product.brand}</p>
          )}
          {product.ratingCount > 0 && (
            <p className="ml-auto flex shrink-0 items-center gap-1 text-xs">
              <Star size={12} className="fill-amber text-amber" aria-hidden />
              <span className="font-semibold">{product.rating.toFixed(1)}</span>
              <span className="sr-only">out of 5</span>
            </p>
          )}
        </div>
        <Link
          href={href}
          onClick={onNavigate}
          className="line-clamp-2 font-display text-[15px] leading-tight font-medium hover:text-rust"
        >
          {product.name}
        </Link>
        {option && <p className="truncate text-xs text-espresso/60">{option}</p>}

        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <p className="flex items-baseline gap-1.5">
            <span className="font-display text-[17px] font-semibold">{formatRupees(product.price)}</span>
            {product.mrp && (
              <span className="text-xs line-through opacity-60">
                <span className="sr-only">was </span>
                {formatRupees(product.mrp)}
              </span>
            )}
          </p>
          <button
            type="button"
            disabled={!product.inStock || adding}
            aria-busy={adding || undefined}
            onClick={async () => {
              setAdding(true);
              await addItem(product.id, product.cartLabel, 1, product.name);
              setAdding(false);
            }}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-rust px-3 text-[13px] font-semibold text-white transition-colors hover:bg-brown disabled:cursor-not-allowed disabled:bg-espresso/30"
          >
            <ShoppingCart size={14} className="shrink-0" aria-hidden />
            {product.inStock ? "Add" : "Sold out"}
            {product.inStock && (
              <span className="sr-only">
                {product.name}
                {option ? `, ${option},` : ""} to cart
              </span>
            )}
          </button>
        </div>
      </div>
    </li>
  );
}

/* --------------------------------------------------------------- actions */

/** How long "Added" shows before the button can be used again. */
const ADDED_MS = 3000;

/** The assistant's suggested cart line. Nothing is added until the shopper taps it. */
function CartActionButton({ action }: { action: CartAction }) {
  const { addItem } = useCart();
  const [state, setState] = useState<"idle" | "adding" | "added">("idle");
  const option = displayLabel(action.option);

  useEffect(() => {
    if (state !== "added") return;
    const timer = window.setTimeout(() => setState("idle"), ADDED_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  return (
    <button
      type="button"
      disabled={state !== "idle"}
      aria-busy={state === "adding" || undefined}
      onClick={async () => {
        setState("adding");
        const ok = await addItem(action.productId, action.option, action.quantity, action.name);
        setState(ok ? "added" : "idle");
      }}
      className={`flex min-h-11 w-full items-center gap-2.5 rounded-full border px-4 py-2 text-left text-[14px] font-semibold transition-colors ${
        state === "added"
          ? "border-leaf/40 bg-leaf/10 text-leaf"
          : "border-rust bg-white text-rust hover:bg-sand/60 disabled:opacity-60"
      }`}
    >
      {state === "added" ? (
        <Check size={17} className="shrink-0" aria-hidden />
      ) : (
        <ShoppingCart size={17} className="shrink-0" aria-hidden />
      )}
      <span className="min-w-0 flex-1">
        {state === "added" ? "Added: " : "Add to cart: "}
        {action.quantity > 1 && `${action.quantity} × `}
        {action.name}
        {option && <span className="font-medium text-espresso/60"> ({option})</span>}
      </span>
      {action.price !== null && state !== "added" && (
        <span className="shrink-0 font-display">{formatRupees(action.price * action.quantity)}</span>
      )}
    </button>
  );
}
