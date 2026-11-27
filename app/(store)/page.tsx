import { Fragment } from "react";
import { HeroSlider } from "@/components/hero-slider";
import { SectionSlider } from "@/components/section-slider";
import { CategoryCircles } from "@/components/category-circles";
import { StoreSEOText } from "@/components/store-seo-text";
import { HOME_SECTIONS } from "@/lib/home-sections";

// The category circles appear after this many product sections.
const CATEGORY_CIRCLES_AFTER = 2;

export default function HomePage() {
  return (
    <div className="bg-secondary/30 min-h-screen pb-12 antialiased lg:px-8">
      <section className="mx-auto max-w-7xl px-2 pt-3 md:px-4 md:pt-4">
        <HeroSlider />
      </section>

      {HOME_SECTIONS.map((config, i) => (
        <Fragment key={config.title}>
          <SectionSlider config={config} />
          {i === CATEGORY_CIRCLES_AFTER - 1 && <CategoryCircles />}
        </Fragment>
      ))}

      <StoreSEOText />
    </div>
  );
}
