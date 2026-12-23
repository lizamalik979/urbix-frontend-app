"use client";

import { Loader2, Package, Search, X } from "lucide-react";
import Image from "@/components/ui/ProductImage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { MAX_QUERY_LENGTH, MIN_SUGGEST_LENGTH, cleanQuery, formatCount, formatRupees, searchHref } from "@/lib/catalog";
import type { SearchSuggestion, SearchSuggestions } from "@/lib/catalog-api";

/** Wait this long after the last keystroke before asking for suggestions. */
const DEBOUNCE_MS = 250;

/** Suggestions kept for queries already asked, so typing back over them shows them at once. */
const MAX_CACHED_QUERIES = 50;

/**
 * The header's product search. Submitting opens the listing searched for the query (/products?q=…); while typing,
 * the best matches are suggested below the box.
 *
 * Suggestions are fetched from /api/search once typing pauses (DEBOUNCE_MS), a request is cancelled as soon as the
 * query changes, and answers are kept per query. Follows the ARIA combobox pattern: focus stays in the box, ↑/↓ move
 * through the suggestions, Enter opens the highlighted one (or searches), Escape closes the list, then clears the box.
 * Without JavaScript the form still submits to the listing.
 */
export function SearchBox({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);

  const [value, setValue] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [cache, setCache] = useState<ReadonlyMap<string, SearchSuggestions>>(() => new Map());
  // The latest answered query: its suggestions stay up, dimmed, while the next query loads
  const [lastAnswered, setLastAnswered] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  // A new search from the URL (e.g. "Clear search" on the listing) replaces what is in the box
  const [syncedQuery, setSyncedQuery] = useState(initialQuery);
  if (initialQuery !== syncedQuery) {
    setSyncedQuery(initialQuery);
    setValue(initialQuery);
  }

  const query = cleanQuery(value);
  // The API ignores case, so one cache entry serves "Chilli" and "chilli"
  const key = query.toLowerCase();
  const searchable = key.length >= MIN_SUGGEST_LENGTH;
  const debouncedKey = useDebounced(key, DEBOUNCE_MS);

  useEffect(() => {
    if (!open || debouncedKey.length < MIN_SUGGEST_LENGTH || cache.has(debouncedKey)) return;

    const controller = new AbortController();
    fetch(`/api/search?${new URLSearchParams({ q: debouncedKey })}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Search suggestions responded ${res.status}`);
        return res.json() as Promise<SearchSuggestions>;
      })
      .then(
        (answer) => {
          setCache((previous) => {
            const next = new Map(previous).set(debouncedKey, answer);
            // Oldest first, so the first key is the one to drop
            if (next.size > MAX_CACHED_QUERIES) next.delete(next.keys().next().value!);
            return next;
          });
          setLastAnswered(debouncedKey);
        },
        () => {
          // Cancelled because the query moved on: not a failure
          if (!controller.signal.aborted) setFailed(debouncedKey);
        },
      );
    return () => controller.abort();
  }, [open, debouncedKey, cache]);

  const answer = cache.get(key);
  const hasFailed = failed === key && answer === undefined;
  const loading = searchable && answer === undefined && !hasFailed;
  const shown = answer ?? (loading && lastAnswered !== null ? cache.get(lastAnswered) : undefined);
  const stale = shown !== undefined && shown !== answer;

  const products = shown?.products ?? [];
  // "See all results" is the last option, unless the search is known to find nothing
  const showAll = searchable && !(answer && answer.total === 0);
  const optionCount = products.length + (showAll ? 1 : 0);
  const panelOpen = open && searchable;
  const optionId = (i: number) => `${id}-option-${i}`;

  function go(href: string) {
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
    router.push(href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!panelOpen) {
        setOpen(true);
        return;
      }
      if (optionCount === 0) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      // -1 is the box itself: moving past either end comes back to it
      setActive((current) => ((current + 1 + step + optionCount + 1) % (optionCount + 1)) - 1);
    } else if (e.key === "Escape") {
      if (panelOpen) {
        e.preventDefault();
        setOpen(false);
        setActive(-1);
      } else if (value) {
        e.preventDefault();
        setValue("");
      }
    }
  }

  return (
    <form
      role="search"
      action={searchHref("")}
      onSubmit={(e) => {
        e.preventDefault();
        if (active >= 0 && active < products.length) go(products[active].href);
        else if (query) go(searchHref(query));
        else inputRef.current?.focus();
      }}
      onBlur={(e) => {
        // Focus left the box and its list (e.g. Tab): close the list
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setOpen(false);
          setActive(-1);
        }
      }}
      // Below md the box is narrow, so the list hangs from the (sticky) header instead, edge to edge
      className="min-w-0 flex-1 md:relative"
    >
      <div className="flex h-12 items-center gap-2 rounded-full border border-sand bg-white pr-2 pl-[22px] focus-within:border-rust">
        <label htmlFor={`${id}-input`} className="sr-only">
          Search products
        </label>
        <input
          ref={inputRef}
          id={`${id}-input`}
          name="q"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={panelOpen}
          aria-controls={listId}
          aria-activedescendant={panelOpen && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search spices, namkeen, water…"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent text-[15px] leading-[22.5px] placeholder:text-espresso focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />
        {loading && open && <Loader2 size={18} aria-hidden className="shrink-0 animate-spin text-espresso/60" />}
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setValue("");
              setActive(-1);
              inputRef.current?.focus();
            }}
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-espresso/70 transition-colors hover:bg-ivory hover:text-espresso"
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        )}
        <button
          type="submit"
          aria-label="Search"
          className="flex size-9 shrink-0 items-center justify-center rounded-[18px] bg-rust text-white transition-colors hover:bg-brown"
        >
          <Search size={18} strokeWidth={2.2} />
        </button>
      </div>

      <p role="status" className="sr-only">
        {panelOpen && answer ? statusText(answer, query) : ""}
      </p>

      {panelOpen && (
        <div
          // Clicks in the list keep focus in the box, so it doesn't close before the click lands
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-3 top-full z-50 mt-2 overflow-hidden md:inset-x-0 rounded-[22px] border border-sand bg-white shadow-[0px_18px_40px_0px_rgba(20,10,6,0.14)]"
        >
          {shown === undefined &&
            (hasFailed ? (
              <PanelNote>Suggestions aren’t loading right now. Press Enter to search anyway.</PanelNote>
            ) : (
              <PanelNote>
                <Loader2 size={16} aria-hidden className="animate-spin" /> Searching…
              </PanelNote>
            ))}
          {answer?.total === 0 && (
            <PanelNote>
              No products match “{query}”. Try a shorter word or check the spelling.
            </PanelNote>
          )}

          <ul
            id={listId}
            role="listbox"
            aria-label="Search suggestions"
            aria-busy={loading}
            className={`max-h-[min(70vh,480px)] overflow-y-auto py-2 transition-opacity empty:hidden ${stale ? "opacity-60" : ""}`}
          >
            {products.map((product, i) => (
              <li key={product.id} id={optionId(i)} role="option" aria-selected={active === i}>
                <SuggestionLink
                  product={product}
                  query={query}
                  active={active === i}
                  onHover={() => setActive(i)}
                  onPick={() => go(product.href)}
                />
              </li>
            ))}
            {showAll && (
              <li
                id={optionId(products.length)}
                role="option"
                aria-selected={active === products.length}
                className={products.length > 0 ? "mt-1 border-t border-sand pt-1" : undefined}
              >
                <Link
                  href={searchHref(query)}
                  tabIndex={-1}
                  prefetch={false}
                  onMouseEnter={() => setActive(products.length)}
                  onClick={(e) => {
                    e.preventDefault();
                    go(searchHref(query));
                  }}
                  className={`flex items-center gap-3 px-5 py-3 text-[15px] font-semibold text-rust ${
                    active === products.length ? "bg-ivory" : ""
                  }`}
                >
                  <Search size={16} strokeWidth={2.2} aria-hidden />
                  <span className="min-w-0 truncate">
                    {answer && answer.total > products.length
                      ? `See all ${formatCount(answer.total)} results for “${query}”`
                      : `See all results for “${query}”`}
                  </span>
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}
    </form>
  );
}

function SuggestionLink({
  product,
  query,
  active,
  onHover,
  onPick,
}: {
  product: SearchSuggestion;
  query: string;
  active: boolean;
  onHover: () => void;
  onPick: () => void;
}) {
  return (
    <Link
      href={product.href}
      // Focus stays in the box (aria-activedescendant); keyboard users reach this with the arrow keys
      tabIndex={-1}
      prefetch={false}
      onMouseEnter={onHover}
      onClick={(e) => {
        // Modified clicks (new tab etc.) keep the browser's behaviour
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        onPick();
      }}
      className={`flex items-center gap-3 px-4 py-2.5 ${active ? "bg-ivory" : ""}`}
    >
      <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-oat text-espresso/50">
        {product.image ? (
          <Image src={product.image} alt="" fill sizes="44px" className="object-cover" />
        ) : (
          <Package size={18} aria-hidden />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px] leading-[22px]">
          <Highlight text={product.name} query={query} />
        </span>
        {product.category && <span className="truncate text-[13px] text-espresso/70">{product.category}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end text-right">
        <span className="text-[15px] font-semibold">
          {product.fromPrice && <span className="text-[12px] font-normal text-espresso/70">from </span>}
          {formatRupees(product.price)}
        </span>
        {product.was !== null && (
          <span className="text-[12px] text-espresso/60 line-through">{formatRupees(product.was)}</span>
        )}
      </span>
    </Link>
  );
}

function PanelNote({ children }: { children: ReactNode }) {
  return <p className="flex items-center gap-2 px-5 py-4 text-[15px]">{children}</p>;
}

/** `text` with the query's words set in bold wherever they occur (the API matches anywhere in a name). */
function Highlight({ text, query }: { text: string; query: string }) {
  const words = [...new Set(query.toLowerCase().split(" ").filter(Boolean))]
    // Longest first, so "chilli" wins over "chil" where both match
    .sort((a, b) => b.length - a.length)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length === 0) return text;

  // With a capturing group, split puts the matches at the odd indexes
  return text.split(new RegExp(`(${words.join("|")})`, "gi")).map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-bold">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

function statusText(answer: SearchSuggestions, query: string): string {
  if (answer.total === 0) return `No products match “${query}”.`;
  const n = answer.products.length;
  return `${n} ${n === 1 ? "suggestion" : "suggestions"}. Use the up and down arrows to choose.`;
}

/** `value`, once it has stopped changing for `delay` ms. */
function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
