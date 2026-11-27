import type { SectionSliderConfig } from "@/components/section-slider";
import { OFFICIAL_STORES_VENDOR_ID } from "@/lib/store-config";

/**
 * Homepage product sections, in the order they appear on the page.
 * To add one, add an entry. Only the first is `eager`; the rest load when
 * they are scrolled near.
 *
 * - brand:    queryParams { brand: "<name>" }   (case-insensitive)
 * - category: queryParams { category: "<slug>" } (exact slug)
 * - vendor:   queryParams { vendor: "<uuid>" }   — find ids with
 *             SELECT id, store_name FROM vendor_profiles;
 */
export const HOME_SECTIONS: SectionSliderConfig[] = [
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
  {
    title: "Official Stores",
    subtitle: "Verified sellers, authentic gear",
    theme: "purple",
    seeAllHref: `/products?vendor=${OFFICIAL_STORES_VENDOR_ID}`,
    queryParams: { vendor: OFFICIAL_STORES_VENDOR_ID },
    emptyMessage: "No products from Official Stores available at the moment.",
  },
];
