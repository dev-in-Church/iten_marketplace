"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type HeroSlide = {
  title: string;
  cta: string;
  ctaLink: string;
  /** 1248×357 (3.5:1) — shown from 768px up. */
  desktop: string;
  /** 712×348 (2.05:1) — shown below 768px. */
  mobile: string;
};

// Put the desktop files in public/images/hero/ (or change the paths).
// Use static WebP/JPG — not animated GIFs (they are what made the page flicker).
const HERO_SLIDES: HeroSlide[] = [
  {
    title: "Gear Up for Greatness",
    cta: "Shop Now",
    ctaLink: "/products",
    desktop: "/images/hero/banner2.jpg",
    mobile: "/images/reebok.gif",
  },
  {
    title: "Running Season is Here",
    cta: "Explore Running",
    ctaLink: "/products",
    desktop: "/images/hero/banner2.jpg",
    mobile: "/images/asics.gif",
  },
  {
    title: "Become a Vendor",
    cta: "Start Selling",
    ctaLink: "/products",
    desktop: "/images/hero/banner1.png",
    mobile: "/images/adidas.gif",
  },
];

// Set these to the real pixel size of your PHONE banners. The phone banner
// takes its height from the image itself (so it is never cropped); these
// numbers only reserve space while the image loads.
const MOBILE_ART = { width: 712, height: 348 };

const AUTOPLAY_MS = 5000;
const SWIPE_THRESHOLD_PX = 40;

export function HeroSlider() {
  const multiple = HERO_SLIDES.length > 1;
  const [idx, setIdx] = useState(0);
  const [interacting, setInteracting] = useState(false);
  const [visible, setVisible] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const next = useCallback(
    () => setIdx((p) => (p + 1) % HERO_SLIDES.length),
    [],
  );
  const prev = useCallback(
    () => setIdx((p) => (p - 1 + HERO_SLIDES.length) % HERO_SLIDES.length),
    [],
  );

  // Don't keep changing slides while the banner is scrolled out of view —
  // otherwise it is mid-transition (or freshly swapped) when you scroll back.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const paused = interacting || !visible;

  // `idx` in the deps restarts the 5s countdown after a manual click/swipe.
  useEffect(() => {
    if (paused || !multiple) return;
    const id = setInterval(next, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [next, paused, idx, multiple]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    setInteracting(true);
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    setInteracting(false);
    if (start === null) return;
    const dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX) return;
    if (dx < 0) next();
    else prev();
  };

  return (
    <div
      ref={rootRef}
      className="group relative grid overflow-hidden rounded-2xl bg-neutral-200 shadow-sm md:aspect-[1248/357]"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured promotions"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/*
        Slides are stacked and cross-faded. There is no wide moving track,
        so the browser never has to keep a 3×-viewport-wide layer alive.
        The box uses the art's own aspect ratio, so nothing is cropped.
      */}
      {HERO_SLIDES.map((slide, i) => {
        const active = i === idx;
        const external = slide.ctaLink.startsWith("http");
        return (
          <Link
            key={slide.title}
            href={slide.ctaLink}
            {...(external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            aria-label={`${slide.title} — ${slide.cta}`}
            aria-hidden={!active}
            tabIndex={active ? 0 : -1}
            className={`col-start-1 row-start-1 block transition-opacity duration-500 ease-out motion-reduce:transition-none md:absolute md:inset-0 ${
              active ? "z-10 opacity-100" : "z-0 opacity-0"
            }`}
          >
            <picture>
              <source media="(min-width: 768px)" srcSet={slide.desktop} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slide.mobile}
                alt={slide.title}
                width={MOBILE_ART.width}
                height={MOBILE_ART.height}
                loading="eager"
                decoding="async"
                draggable={false}
                className="block h-auto w-full object-cover md:h-full"
              />
            </picture>
          </Link>
        );
      })}

      {multiple && (
        <>
          <button
            onClick={prev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 md:flex md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
          >
            <ChevronLeft className="h-5 w-5 text-foreground" />
          </button>

          <button
            onClick={next}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white shadow-md transition-all duration-200 hover:scale-110 active:scale-95 md:flex md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
          >
            <ChevronRight className="h-5 w-5 text-foreground" />
          </button>

          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/40 px-3 py-1.5">
            {HERO_SLIDES.map((slide, i) => (
              <button
                key={slide.title}
                onClick={() => setIdx(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === idx}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === idx ? "w-6 bg-white" : "w-2 bg-white/60 hover:bg-white"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
