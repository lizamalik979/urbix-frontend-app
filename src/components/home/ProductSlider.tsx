"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** How long each position holds before the slider moves on by one card. */
const AUTOPLAY_MS = 4000;
/** A mouse drag shorter than this is still a click. */
const DRAG_THRESHOLD = 6;

/** Cards in view at each breakpoint; the gap is 16px (gap-4). Phones show one card with the next peeking in. */
const SLIDE_WIDTHS = {
  4: "basis-[82%] min-[480px]:basis-[calc((100%-16px)/2)] lg:basis-[calc((100%-32px)/3)] xl:basis-[calc((100%-48px)/4)]",
  5: "basis-[62%] sm:basis-[calc((100%-32px)/3)] xl:basis-[calc((100%-64px)/5)]",
} as const;

/**
 * A row of cards that advances on its own, one card at a time, and rewinds to the start after the last.
 * People can also move it themselves: swipe on touch screens, scroll sideways on a trackpad, drag with a mouse,
 * use the arrow buttons or the arrow keys. Autoplay pauses while the pointer or keyboard focus is on the row,
 * while the row is off screen or the tab hidden, and never runs for people who ask for reduced motion.
 */
export function ProductSlider({
  children,
  columns = 4,
  label,
}: {
  children: ReactNode;
  columns?: 4 | 5;
  /** Accessible name for the carousel. */
  label: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const slides = Children.toArray(children);

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  // Bumped whenever the person moves the row, so autoplay waits a full interval before moving it again.
  const [interaction, setInteraction] = useState(0);

  const drag = useRef<{ x: number; scrollLeft: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  // Set when a drag ends, so the click the browser fires next doesn't open the card under the pointer.
  const suppressClick = useRef(false);

  const scrollable = !atStart || !atEnd;

  /** Width of one card plus the gap after it. */
  const step = useCallback(() => {
    const track = trackRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    if (!track || !first) return 0;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return first.offsetWidth + gap;
  }, []);

  const updateEdges = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setAtStart(track.scrollLeft <= 2);
    setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 2);
  }, []);

  /** Moves by one card; past either end it wraps round to the other. */
  const move = useCallback(
    (direction: 1 | -1) => {
      const track = trackRef.current;
      if (!track) return;
      const max = track.scrollWidth - track.clientWidth;
      if (direction === 1 && track.scrollLeft >= max - 2) {
        track.scrollTo({ left: 0, behavior: "smooth" });
      } else if (direction === -1 && track.scrollLeft <= 2) {
        track.scrollTo({ left: max, behavior: "smooth" });
      } else {
        track.scrollBy({ left: direction * step(), behavior: "smooth" });
      }
    },
    [step],
  );

  const moveByHand = (direction: 1 | -1) => {
    move(direction);
    setInteraction((n) => n + 1);
  };

  // Edge state follows the scroll position and the row's size.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(track);
    return () => observer.disconnect();
  }, [updateEdges, slides.length]);

  // Only play while the row is on screen.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const paused = hovered || focused || dragging || !visible || reducedMotion || !scrollable;

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") move(1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [paused, move, interaction]);

  // Mouse drag. Touch and pen use the browser's own swipe scrolling, which already snaps.
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    suppressClick.current = false;
    if (e.pointerType !== "mouse" || e.button !== 0 || !trackRef.current) return;
    drag.current = { x: e.clientX, scrollLeft: trackRef.current.scrollLeft, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const track = trackRef.current;
    if (!state || !track) return;
    const delta = e.clientX - state.x;
    if (!state.moved) {
      if (Math.abs(delta) < DRAG_THRESHOLD) return;
      state.moved = true;
      setDragging(true);
      track.setPointerCapture(e.pointerId);
    }
    track.scrollLeft = state.scrollLeft - delta;
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const track = trackRef.current;
    drag.current = null;
    if (!state?.moved || !track) return;
    if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId);
    // Settle on the nearest card, leaning in the direction of the drag.
    const width = step();
    if (width > 0) {
      const travelled = track.scrollLeft - state.scrollLeft;
      const cards = travelled / width;
      const rounded = Math.abs(cards) < 0.15 ? 0 : cards > 0 ? Math.ceil(cards) : Math.floor(cards);
      track.scrollTo({ left: state.scrollLeft + rounded * width, behavior: "smooth" });
    }
    setDragging(false);
    setInteraction((n) => n + 1);
    suppressClick.current = true;
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className="relative"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
      // Keyboard focus pauses; a mouse click on an arrow leaves focus on it but shouldn't stop the row for good.
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget && e.target !== trackRef.current) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          moveByHand(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          moveByHand(-1);
        }
      }}
    >
      <div
        ref={trackRef}
        tabIndex={0}
        aria-label={`${label}: use the arrow keys to scroll`}
        onScroll={updateEdges}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onTouchStart={() => setInteraction((n) => n + 1)}
        onWheel={(e) => {
          if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) setInteraction((n) => n + 1);
        }}
        // A drag that moved must not also open the card it ended on.
        onClickCapture={(e) => {
          if (suppressClick.current) {
            suppressClick.current = false;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        // Padding gives the cards' shadows room (a scrolling row clips whatever overflows it); negative margins keep the layout.
        className={`relative -mx-5 -mt-6 -mb-12 flex scroll-px-5 gap-4 overflow-x-auto overscroll-x-contain px-5 pt-6 pb-12 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rust [&::-webkit-scrollbar]:hidden ${
          dragging ? "cursor-grabbing snap-none select-none" : "snap-x snap-mandatory sm:cursor-grab"
        }`}
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            className={`flex shrink-0 grow-0 snap-start flex-col *:flex-1 ${SLIDE_WIDTHS[columns]}`}
          >
            {slide}
          </div>
        ))}
      </div>

      {scrollable && (
        <>
          <button
            type="button"
            aria-label="Previous products"
            onClick={() => moveByHand(-1)}
            className="absolute top-1/2 -left-3 z-10 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-espresso drop-shadow-[0px_6px_9px_rgba(0,0,0,0.14)] transition-transform hover:scale-105 sm:flex xl:-left-6"
          >
            <ChevronLeft size={22} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            aria-label="Next products"
            onClick={() => moveByHand(1)}
            className="absolute top-1/2 -right-3 z-10 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-espresso drop-shadow-[0px_6px_9px_rgba(0,0,0,0.14)] transition-transform hover:scale-105 sm:flex xl:-right-6"
          >
            <ChevronRight size={22} strokeWidth={2.4} />
          </button>
        </>
      )}
    </div>
  );
}
