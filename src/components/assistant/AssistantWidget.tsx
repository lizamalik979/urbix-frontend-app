"use client";

import { ArrowUp, CircleAlert, Loader2, MessageCircle, Sparkles, Square, SquarePen, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { MAX_MESSAGE_LENGTH } from "@/lib/assistant";
import { loginHref } from "@/lib/safe-next";
import { AssistantMessage } from "./AssistantMessage";
import { useAssistant, type AssistantChat } from "./useAssistant";

/**
 * The shopping assistant (forever-backend/docs/AI_ASSISTANT.md): a chat button in the corner of every page and
 * the panel it opens. Mounted once in the root layout, so a reply keeps streaming while the shopper moves
 * between pages. Hidden entirely while the API says the assistant is off.
 *
 * The panel is not modal: on wider screens the page stays usable beside it. On phones it fills the screen and
 * shuts when a product link in it is followed.
 */
export function AssistantWidget() {
  const { ready, signedIn } = useCart();
  const chat = useAssistant(ready, signedIn);
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const { load, loaded } = chat;

  useEffect(() => {
    if (open && ready && !loaded) void load();
  }, [open, ready, loaded, load]);

  const close = useCallback(() => {
    setOpen(false);
    // The launcher is back once the panel has gone
    requestAnimationFrame(() => launcherRef.current?.focus());
  }, []);

  const closeOnPhone = useCallback(() => {
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
  }, []);

  if (chat.available !== true) return null;

  return open ? (
    <AssistantPanel chat={chat} onClose={close} onNavigate={closeOnPhone} />
  ) : (
    <button
      ref={launcherRef}
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Open the shopping assistant"
      className="fixed right-4 bottom-4 z-50 flex h-14 items-center gap-2.5 rounded-full bg-rust pr-5 pl-4 text-[15px] font-semibold text-white shadow-[0px_12px_32px_0px_rgba(20,10,6,0.28)] transition-[background-color,translate] hover:-translate-y-0.5 hover:bg-brown motion-reduce:transition-none max-sm:size-14 max-sm:justify-center max-sm:p-0 sm:right-6 sm:bottom-6"
    >
      <MessageCircle size={22} className="shrink-0" aria-hidden />
      <span className="max-sm:hidden">Ask URBIX</span>
      {chat.streaming && (
        <span className="absolute top-1 right-1 size-3 animate-pulse rounded-full border-2 border-white bg-amber" aria-hidden />
      )}
    </button>
  );
}

function AssistantPanel({
  chat,
  onClose,
  onNavigate,
}: {
  chat: AssistantChat;
  onClose: () => void;
  onNavigate: () => void;
}) {
  const titleId = useId();
  const pathname = usePathname();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  /** The shopper is reading the latest message, so new text should keep it in view. */
  const following = useRef(true);
  const [draft, setDraft] = useState("");

  const { messages, streaming, status, block } = chat;
  const lastReply = messages.at(-1)?.role === "assistant" ? messages.at(-1) : undefined;
  const waiting = streaming && lastReply !== undefined && !lastReply.text && lastReply.products.length === 0;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Keep the newest message in view while it is written, unless the shopper has scrolled up to read
  useLayoutEffect(() => {
    const list = listRef.current;
    if (list && following.current) list.scrollTop = list.scrollHeight;
  }, [messages, status, waiting]);

  // Tell screen readers when a reply has finished, rather than reading every piece as it streams in. Cleared while
  // a reply is written, so the same words are announced again for the next one; text already there on opening
  // isn't announced.
  const announcement = !streaming && lastReply ? "The assistant has replied." : "";

  async function submit(text: string) {
    if (!text.trim() || streaming || block || !chat.loaded) return;
    following.current = true;
    setDraft("");
    const sent = await chat.send(text);
    // Not sent (limit, connection): give the shopper their words back
    if (!sent) setDraft((current) => current || text);
    inputRef.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit(draft);
    }
  }

  const left = chat.messagesLeft;
  const nearLimit = left !== null && left > 0 && left <= 5;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-cream text-espresso transition-[opacity,translate] duration-200 ease-out starting:translate-y-4 starting:opacity-0 motion-reduce:transition-none sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(680px,calc(100dvh-48px))] sm:w-[420px] sm:rounded-[28px] sm:border sm:border-sand sm:shadow-[0px_24px_64px_0px_rgba(20,10,6,0.22)]"
    >
      {/* Header */}
      <header className="flex shrink-0 items-center gap-3 border-b border-sand bg-white px-4 py-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sand text-rust" aria-hidden>
          <Sparkles size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-display text-[17px] leading-tight font-semibold">
            Shopping assistant
          </h2>
          <p className="truncate text-[13px] text-espresso/60">Products, packs and delivery questions</p>
        </div>
        {messages.length > 0 && (
          <IconButton label="Start a new chat" onClick={chat.newChat} disabled={chat.loading}>
            <SquarePen size={19} />
          </IconButton>
        )}
        <IconButton label="Close the assistant" onClick={onClose}>
          <X size={21} />
        </IconButton>
      </header>

      {/* Conversation */}
      <div
        ref={listRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
        }}
        className="flex-1 overflow-y-auto overscroll-contain px-4 py-5"
      >
        {chat.loading || (!chat.loaded && !chat.error) ? (
          <p className="flex items-center justify-center gap-2 py-10 text-sm text-espresso/60">
            <Loader2 size={18} className="animate-spin" aria-hidden />
            Loading your chat…
          </p>
        ) : !chat.loaded ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-espresso/70">
            <p>We couldn&apos;t load your chat.</p>
            <button
              type="button"
              onClick={() => void chat.load()}
              className="flex h-10 items-center rounded-full border border-rust px-4 font-semibold text-rust hover:bg-sand/60"
            >
              Try again
            </button>
          </div>
        ) : messages.length === 0 ? (
          <Welcome onPick={(text) => void submit(text)} disabled={Boolean(block)} />
        ) : (
          <ol className="flex flex-col gap-5" aria-label="Conversation">
            {messages.map((message) => (
              <AssistantMessage
                key={message.id}
                message={message}
                pending={streaming && message === lastReply}
                onNavigate={onNavigate}
              />
            ))}
          </ol>
        )}

        {streaming && (waiting || status) && (
          <p className="mt-4 flex items-center gap-2 text-[13px] text-espresso/60">
            {status ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden />
                {status}…
              </>
            ) : (
              <TypingDots />
            )}
          </p>
        )}
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {/* Footer: what stops the shopper sending, else the composer */}
      <footer className="shrink-0 border-t border-sand bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div role="alert" className="empty:hidden">
          {chat.error && (
            <p className="mb-2.5 flex items-start gap-2 rounded-2xl bg-sand/60 px-3 py-2 text-[13px] text-espresso">
              <CircleAlert size={16} className="mt-px shrink-0 text-rust" aria-hidden />
              <span className="flex-1">{chat.error}</span>
              <button type="button" onClick={chat.clearError} aria-label="Dismiss" className="shrink-0 text-espresso/60 hover:text-espresso">
                <X size={15} />
              </button>
            </p>
          )}
        </div>

        {block ? (
          <BlockNotice block={block} loginTo={loginHref(pathname)} onNewChat={chat.newChat} onNavigate={onNavigate} />
        ) : (
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void submit(draft);
            }}
            className="flex items-end gap-2 rounded-[22px] border border-sand bg-ivory p-1.5 pl-4 focus-within:border-rust/50"
          >
            <label htmlFor={`${titleId}-input`} className="sr-only">
              Message the shopping assistant
            </label>
            <textarea
              id={`${titleId}-input`}
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Ask about a product, pack or delivery…"
              className="field-sizing-content max-h-32 min-h-9 flex-1 resize-none bg-transparent py-2 text-[15px] leading-[1.4] outline-none placeholder:text-espresso/45"
            />
            {streaming ? (
              <button
                type="button"
                onClick={chat.stop}
                aria-label="Stop the reply"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-espresso text-white transition-colors hover:bg-espresso/80"
              >
                <Square size={13} className="fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!draft.trim() || !chat.loaded}
                aria-label="Send"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-rust text-white transition-colors hover:bg-brown disabled:bg-espresso/20"
              >
                <ArrowUp size={19} />
              </button>
            )}
          </form>
        )}

        <p className="mt-2 text-center text-[11px] leading-snug text-espresso/50">
          {nearLimit && (
            <span className="font-semibold text-rust">
              {left} {left === 1 ? "message" : "messages"} left in this chat
              {!chat.signedIn && (
                <>
                  {" "}·{" "}
                  <Link href={loginHref(pathname)} onClick={onNavigate} className="underline">
                    sign in for more
                  </Link>
                </>
              )}
              .{" "}
            </span>
          )}
          {draft.length > MAX_MESSAGE_LENGTH - 100 ? (
            `${draft.length} / ${MAX_MESSAGE_LENGTH} characters`
          ) : (
            "Answers are AI-generated and can be wrong. Check the product page before you buy."
          )}
        </p>
      </footer>
    </section>
  );
}

/** Ways in for an empty chat. Generic on purpose: what the store sells comes from the assistant, not this file. */
const STARTERS = [
  "Help me choose something",
  "What are the delivery charges?",
  "What's popular right now?",
];

function Welcome({ onPick, disabled }: { onPick: (text: string) => void; disabled: boolean }) {
  return (
    <div className="flex flex-col gap-4 py-2">
      <div className="rounded-[20px] bg-white p-4 shadow-[0px_4px_16px_0px_rgba(20,10,6,0.05)]">
        <p className="font-display text-[17px] font-semibold">Hi! How can I help?</p>
        <p className="mt-1 text-[14px] leading-[1.5] text-espresso/70">
          I can find products, compare packs and prices, check what&apos;s in stock and answer delivery questions. I
          can suggest items for your cart, but I&apos;ll only add them when you tap.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {STARTERS.map((text) => (
          <button
            key={text}
            type="button"
            disabled={disabled}
            onClick={() => onPick(text)}
            className="rounded-full border border-sand bg-white px-3.5 py-2 text-[13px] font-medium transition-colors hover:border-rust/40 hover:text-rust disabled:opacity-50"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function BlockNotice({
  block,
  loginTo,
  onNewChat,
  onNavigate,
}: {
  block: NonNullable<AssistantChat["block"]>;
  loginTo: string;
  onNewChat: () => void;
  onNavigate: () => void;
}) {
  const signIn = (
    <Link
      href={loginTo}
      onClick={onNavigate}
      className="flex h-10 items-center rounded-full bg-rust px-4 text-sm font-semibold text-white hover:bg-brown"
    >
      Sign in
    </Link>
  );
  const fresh = (
    <button
      type="button"
      onClick={onNewChat}
      className="flex h-10 items-center rounded-full border border-rust px-4 text-sm font-semibold text-rust hover:bg-sand/60"
    >
      Start a new chat
    </button>
  );

  const [text, actions] =
    block === "login_required"
      ? ["You've used all the messages for guests in this chat. Sign in to keep chatting.", [signIn]]
      : block === "session_login_required"
        ? ["This chat belongs to an account. Sign in to carry on, or start a new chat.", [signIn, fresh]]
        : ["This chat is full. Start a new chat to keep going.", [fresh]];

  return (
    <div className="flex flex-col items-center gap-2.5 py-1 text-center">
      <p className="text-[14px] leading-[1.45]">{text}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {actions.map((node, i) => (
          <span key={i}>{node}</span>
        ))}
      </div>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-10 shrink-0 items-center justify-center rounded-full text-espresso/70 transition-colors hover:bg-ivory hover:text-espresso disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function TypingDots() {
  return (
    <span className="flex items-center gap-1 py-1" aria-label="The assistant is typing">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-1.5 animate-bounce rounded-full bg-espresso/40 motion-reduce:animate-none"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}
