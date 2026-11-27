"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ScrollArrow } from "@/components/scroll-arrow";
import { useScrollButtons } from "@/hooks/use-scroll-buttons";
import { MOCK_CATEGORIES } from "@/lib/categories-panel";

/**
 * Each circle loads /images/categories/<slug>.webp — a small square image
 * (about 240×240, ~10–20 KB). `slug` is the same value used in the link
 * (/products?category=<slug>). While a file is missing, the circle shows
 * the category's first letter instead of a broken image.
 */
function CategoryCircle({ name, slug }: { name: string; slug: string }) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // An image can fail before React attaches onError (server-rendered HTML),
  // so also check once on mount.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  return (
    <Link
      href={`/products?category=${slug}`}
      className="group flex flex-col items-center gap-2"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-full bg-neutral-100 ring-1 ring-black/10 transition-shadow duration-200 group-hover:shadow-md group-hover:ring-2 group-hover:ring-ig-green">
        {failed ? (
          <span className="flex h-full w-full items-center justify-center bg-ig-green-light text-3xl font-bold text-ig-green">
            {name.charAt(0)}
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imgRef}
            src={`/images/categories/${slug}.webp`}
            alt=""
            width={240}
            height={240}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <span className="line-clamp-2 text-center text-xs font-semibold leading-tight text-neutral-800 transition-colors group-hover:text-ig-green sm:text-sm">
        {name}
      </span>
    </Link>
  );
}

/**
 * One scrolling row in a white panel (same header style as the product
 * sections). Place it between product sections, not directly under the hero.
 */
export function CategoryCircles() {
  const scrollerRef = useRef<HTMLUListElement>(null);
  const { canScrollLeft, canScrollRight, scrollByPage } =
    useScrollButtons(scrollerRef);

  return (
    <section
      aria-label="Shop by category"
      className="mx-auto max-w-7xl px-2 py-3 md:px-4"
    >
      <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5 md:p-5">
        <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
          <h2 className="truncate text-xl font-extrabold tracking-tight text-neutral-900 md:text-3xl">
            Shop by Category
          </h2>
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 md:px-5 md:py-2"
          >
            See All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative">
          <ScrollArrow
            direction="left"
            disabled={!canScrollLeft}
            onClick={() => scrollByPage("left")}
          />

          <ul
            ref={scrollerRef}
            className="flex gap-4 overflow-x-auto pb-1 scrollbar-hide md:gap-6"
          >
            {MOCK_CATEGORIES.map((cat) => (
              <li
                key={cat.slug}
                className="w-[84px] shrink-0 sm:w-24 md:w-28 lg:w-32"
              >
                <CategoryCircle name={cat.name} slug={cat.slug} />
              </li>
            ))}
          </ul>

          <ScrollArrow
            direction="right"
            disabled={!canScrollRight}
            onClick={() => scrollByPage("right")}
          />
        </div>
      </div>
    </section>
  );
}
