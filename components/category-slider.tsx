"use client";

import {
  SectionSlider,
  type SectionSliderConfig,
} from "@/components/section-slider";

// To add a new category hub, add one entry here.
// The backend filters categories by exact slug (`c.slug = $1`). If a slider
// is empty, check the real slug: SELECT id, name, slug FROM categories;
const CATEGORY_SLIDERS: SectionSliderConfig[] = [
  {
    title: "Supplements",
    theme: "green",
    seeAllHref: "/products?category=supplements",
    queryParams: { category: "supplements" },
    emptyMessage: "No supplement products available at the moment.",
  },
  {
    title: "Biking Gear",
    theme: "amber",
    seeAllHref: "/products?category=biking",
    queryParams: { category: "biking" },
    emptyMessage: "No biking products available at the moment.",
  },
  {
    title: "Football Essentials",
    theme: "red",
    seeAllHref: "/products?category=football",
    queryParams: { category: "football" },
    emptyMessage: "No football products available at the moment.",
  },
];

export function CategorySliders() {
  return (
    <>
      {CATEGORY_SLIDERS.map((config) => (
        <SectionSlider key={config.title} config={config} />
      ))}
    </>
  );
}
