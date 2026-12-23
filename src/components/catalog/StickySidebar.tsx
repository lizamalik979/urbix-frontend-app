"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Space kept between the sidebar and the site header above it, or the window's bottom edge below it. */
const GAP = 16;

/**
 * A sidebar taller than the window that never scrolls on its own: it moves with the page until its end comes into
 * view and then stays put; scrolling back up, it moves with the page until its start is in view and stays put below
 * the site header. One that fits in the window simply stays below the header.
 *
 * It's `position: sticky` with a `top` that follows the scroll: scrolling by d moves `top` by -d (so a stuck sidebar
 * travels with the page), clamped between "start below the header" and "end at the window's bottom edge".
 */
export function StickySidebar({
  label,
  className,
  children,
}: {
  label: string;
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const sidebar = ref.current;
    if (!sidebar) return;

    const headerOffset = () =>
      (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-header-height")) || 0) + GAP;

    let top = headerOffset();
    let lastScrollY = window.scrollY;

    function place(scrolledBy: number) {
      const highest = headerOffset();
      const lowest = Math.min(highest, window.innerHeight - sidebar!.offsetHeight - GAP);
      top = Math.min(highest, Math.max(lowest, top - scrolledBy));
      sidebar!.style.top = `${top}px`;
    }

    // Scroll events arrive once per frame, before paint, so the sidebar moves in step with the page
    function onScroll() {
      const y = window.scrollY;
      place(y - lastScrollY);
      lastScrollY = y;
    }
    const refit = () => place(0);

    place(0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", refit);
    // Groups opening and closing, "Show all", promos loading
    const observer = new ResizeObserver(refit);
    observer.observe(sidebar);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", refit);
      observer.disconnect();
    };
  }, []);

  return (
    <aside ref={ref} aria-label={label} className={className}>
      {children}
    </aside>
  );
}
