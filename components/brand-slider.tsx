"use client";

import {
  SectionSlider,
  type SectionSliderConfig,
} from "@/components/section-slider";

// To add a new brand hub, add one entry here.
// ASSUMPTION: /api/products accepts `?brand=<name>&limit=<n>`, matched
// case-insensitively on the backend.
const BRAND_SLIDERS: SectionSliderConfig[] = [
  {
    title: "Best of Adidas",
    theme: "slate",
    seeAllHref: "/products?brand=Adidas",
    queryParams: { brand: "adidas" },
    emptyMessage: "No Adidas products available at the moment.",
    eager: true,
  },
  {
    title: "Official Nike Hub",
    theme: "orange",
    seeAllHref: "/products?brand=Nike",
    queryParams: { brand: "nike" },
    emptyMessage: "No Nike products available at the moment.",
  },
  {
    title: "Official Garmin Hub",
    theme: "blue",
    seeAllHref: "/products?brand=Garmin",
    queryParams: { brand: "garmin" },
    emptyMessage: "No Garmin products available at the moment.",
  },
  {
    title: "Official Asics Hub",
    theme: "indigo",
    seeAllHref: "/products?brand=Asics",
    queryParams: { brand: "asics" },
    emptyMessage: "No Asics products available at the moment.",
  },
];

export function BrandSliders() {
  return (
    <>
      {BRAND_SLIDERS.map((config) => (
        <SectionSlider key={config.title} config={config} />
      ))}
    </>
  );
}
