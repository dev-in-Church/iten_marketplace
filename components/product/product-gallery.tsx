"use client";

import { useState, type MouseEvent } from "react";
import Image from "next/image";
import { OutOfStockOverlay } from "@/components/product/card-parts";

/**
 * Main image with hover-zoom (desktop) and a thumbnail strip when the
 * product has more than one image.
 */
export function ProductGallery({
  images,
  name,
  outOfStock = false,
}: {
  images: string[];
  name: string;
  outOfStock?: boolean;
}) {
  const [active, setActive] = useState(0);
  const current = images[Math.min(active, images.length - 1)];

  // Move the zoom origin with the cursor — via CSS variables, so the mouse
  // moving never triggers a React re-render.
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty(
      "--zoom-x",
      `${((e.clientX - rect.left) / rect.width) * 100}%`,
    );
    e.currentTarget.style.setProperty(
      "--zoom-y",
      `${((e.clientY - rect.top) / rect.height) * 100}%`,
    );
  };

  return (
    <div>
      <div
        className="group relative aspect-square overflow-hidden rounded-xl bg-white ring-1 ring-black/5 md:cursor-zoom-in"
        onMouseMove={onMove}
      >
        {current ? (
          <Image
            key={current}
            src={current}
            alt={name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 40vw"
            className="object-contain transition-transform duration-200 md:group-hover:scale-150"
            style={{ transformOrigin: "var(--zoom-x, 50%) var(--zoom-y, 50%)" }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
            No Image
          </div>
        )}
        {outOfStock && <OutOfStockOverlay />}
      </div>

      {images.length > 1 && (
        <ul className="scrollbar-hide mt-3 flex gap-2 overflow-x-auto p-0.5">
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                onClick={() => setActive(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === active}
                className={`relative block h-16 w-16 overflow-hidden rounded-lg bg-white ring-2 transition-shadow ${
                  i === active
                    ? "ring-ig-green"
                    : "ring-black/10 hover:ring-neutral-400"
                }`}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
