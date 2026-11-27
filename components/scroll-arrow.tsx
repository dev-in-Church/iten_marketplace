"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

/** Round white arrow that sits on the edge of a scroller (desktop only). */
export function ScrollArrow({
  direction,
  disabled,
  onClick,
}: {
  direction: "left" | "right";
  disabled: boolean;
  onClick: () => void;
}) {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;
  const side =
    direction === "left"
      ? "left-0 -translate-x-1/2"
      : "right-0 translate-x-1/2";

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={`Scroll ${direction}`}
      className={`group absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white shadow-lg transition-all duration-200 hover:scale-110 active:scale-95 disabled:pointer-events-none disabled:opacity-0 lg:flex ${side}`}
    >
      <Icon className="h-5 w-5 text-foreground transition-colors group-hover:text-ig-green" />
    </button>
  );
}
