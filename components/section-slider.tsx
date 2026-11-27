"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  HomeProductCard,
  HomeProductCardSkeleton,
  type Product,
} from "@/components/home-product-card";
import { ScrollArrow } from "@/components/scroll-arrow";
import { useScrollButtons } from "@/hooks/use-scroll-buttons";
import api from "@/lib/api";

const PRODUCTS_PER_SLIDER = 9;

// Same width for skeletons and real cards so nothing shifts on load.
const ITEM_WIDTH = "w-[160px] sm:w-[190px] lg:w-[200px] shrink-0";

/**
 * Jumia-style tinted panels. Class names are written out in full (not
 * built dynamically) so Tailwind can see them.
 */
export const THEMES = {
  slate: {
    panel: "bg-slate-100",
    title: "text-slate-900",
    subtitle: "text-slate-600",
    pill: "bg-slate-900 text-white hover:bg-slate-700",
  },
  orange: {
    panel: "bg-orange-50",
    title: "text-orange-600",
    subtitle: "text-orange-700/80",
    pill: "bg-orange-500 text-white hover:bg-orange-600",
  },
  blue: {
    panel: "bg-blue-50",
    title: "text-blue-600",
    subtitle: "text-blue-700/80",
    pill: "bg-blue-600 text-white hover:bg-blue-700",
  },
  indigo: {
    panel: "bg-indigo-50",
    title: "text-indigo-700",
    subtitle: "text-indigo-700/80",
    pill: "bg-indigo-600 text-white hover:bg-indigo-700",
  },
  green: {
    panel: "bg-ig-green-light",
    title: "text-ig-green",
    subtitle: "text-ig-green/80",
    pill: "bg-ig-green text-white hover:bg-ig-green/90",
  },
  amber: {
    panel: "bg-amber-50",
    title: "text-amber-700",
    subtitle: "text-amber-700/80",
    pill: "bg-amber-500 text-white hover:bg-amber-600",
  },
  purple: {
    panel: "bg-purple-50",
    title: "text-purple-700",
    subtitle: "text-purple-700/80",
    pill: "bg-purple-600 text-white hover:bg-purple-700",
  },
  // Solid, high-impact panel (like Jumia's Flash Sales).
  red: {
    panel: "bg-red-600",
    title: "text-white",
    subtitle: "text-white/80",
    pill: "bg-white text-red-600 hover:bg-red-50",
  },
} as const;

export type SliderTheme = keyof typeof THEMES;

export type SectionSliderConfig = {
  title: string;
  subtitle?: string;
  theme: SliderTheme;
  seeAllHref: string;
  /** Extra query params sent to /api/products, e.g. { brand: "adidas" } or { category: "football" }. */
  queryParams: Record<string, string>;
  emptyMessage: string;
  /** Render immediately instead of waiting to scroll into view. */
  eager?: boolean;
  /** Hide this product id (e.g. the product page being viewed). */
  excludeId?: string;
};

/**
 * One product slider, driven entirely by `config`. It fetches its own
 * products and only starts once it's about to enter the viewport
 * (unless `eager`).
 */
export function SectionSlider({ config }: { config: SectionSliderConfig }) {
  const theme = THEMES[config.theme];
  const sliderRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(!!config.eager);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const { canScrollLeft, canScrollRight, scrollByPage } = useScrollButtons(
    sliderRef,
    inView,
    loading,
  );

  // Only start fetching once the section is about to enter the viewport.
  useEffect(() => {
    if (config.eager || inView) return;
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [config.eager, inView]);

  // Fetch this section's own products once it's in view.
  useEffect(() => {
    if (!inView) return;

    // No AbortController on purpose — @/lib/api's get() takes a params
    // object as its 2nd argument, not fetch options. A plain flag gives the
    // same "no setState after unmount" protection.
    let cancelled = false;
    let retryTimeout: NodeJS.Timeout;
    let isRetrying = false;

    const fetchProducts = async () => {
      if (cancelled) return;

      try {
        const params = new URLSearchParams({
          ...config.queryParams,
          // fetch one extra so hiding `excludeId` still leaves a full row
          limit: String(PRODUCTS_PER_SLIDER + (config.excludeId ? 1 : 0)),
        });
        const data = await api.get<{ products: Product[] }>(
          `/api/products?${params.toString()}`,
        );

        if (!cancelled) {
          const list = (data.products ?? []).filter(
            (p) => p.id !== config.excludeId,
          );
          setProducts(list.slice(0, PRODUCTS_PER_SLIDER));
          setLoading(false);
        }
      } catch (error) {
        if (cancelled) return;
        console.error(`Failed to fetch products for "${config.title}":`, error);

        if (!isRetrying) {
          isRetrying = true;
          retryTimeout = setTimeout(() => {
            isRetrying = false;
            if (!cancelled) fetchProducts();
          }, 3000);
        }
      }
    };

    fetchProducts();

    return () => {
      cancelled = true;
      if (retryTimeout) clearTimeout(retryTimeout);
    };
    // queryParams is a module-level constant per config; key off its
    // serialized form so the effect doesn't depend on object identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    inView,
    JSON.stringify(config.queryParams),
    config.title,
    config.excludeId,
  ]);

  const showSkeleton = loading || !inView;

  return (
    <section ref={sectionRef} className="mx-auto max-w-7xl px-2 py-3 md:px-4">
      <div className={`rounded-2xl p-3 md:p-5 ${theme.panel}`}>
        <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
          <div className="min-w-0">
            <h2
              className={`truncate text-xl font-extrabold tracking-tight md:text-3xl ${theme.title}`}
            >
              {config.title}
            </h2>
            {config.subtitle && (
              <p className={`mt-0.5 truncate text-sm ${theme.subtitle}`}>
                {config.subtitle}
              </p>
            )}
          </div>
          <Link
            href={config.seeAllHref}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors md:px-5 md:py-2 ${theme.pill}`}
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

          <div
            ref={sliderRef}
            className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide"
          >
            {showSkeleton ? (
              Array.from({ length: PRODUCTS_PER_SLIDER }).map((_, i) => (
                <div key={i} className={ITEM_WIDTH}>
                  <HomeProductCardSkeleton />
                </div>
              ))
            ) : products.length > 0 ? (
              products.map((product) => (
                <div key={product.id} className={ITEM_WIDTH}>
                  <HomeProductCard product={product} />
                </div>
              ))
            ) : (
              <p className="px-2 py-4 text-sm text-neutral-600">
                {config.emptyMessage}
              </p>
            )}
          </div>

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
