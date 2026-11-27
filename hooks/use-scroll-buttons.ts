"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";

/**
 * Tracks whether a horizontally scrolling element can scroll left/right and
 * gives a "scroll one page" helper. `active` delays listening (e.g. until a
 * lazy section is mounted); `remeasureKey` re-checks when content changes.
 */
export function useScrollButtons(
  ref: RefObject<HTMLElement | null>,
  active = true,
  remeasureKey?: unknown,
) {
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 5);
  }, [ref]);

  useEffect(() => {
    if (!active) return;
    const el = ref.current;
    if (!el) return;

    const timeoutId = setTimeout(update, 100);

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", update, { passive: true });

    return () => {
      clearTimeout(timeoutId);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", update);
    };
  }, [ref, active, remeasureKey, update]);

  const scrollByPage = useCallback(
    (direction: "left" | "right") => {
      const el = ref.current;
      if (!el) return;
      el.scrollBy({
        left: (direction === "left" ? -1 : 1) * el.clientWidth * 0.8,
        behavior: "smooth",
      });
    },
    [ref],
  );

  return { canScrollLeft, canScrollRight, scrollByPage };
}
