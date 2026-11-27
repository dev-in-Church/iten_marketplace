"use client";

import {
  SectionSlider,
  type SectionSliderConfig,
} from "@/components/section-slider";
import { OFFICIAL_STORES_VENDOR_ID } from "@/lib/store-config";

// The backend's vendor filter matches `vp.id = $1` (the vendor's UUID).
// Look IDs up with: SELECT id, store_name FROM vendor_profiles ORDER BY store_name;
const VENDOR_SLIDERS: SectionSliderConfig[] = [
  {
    title: "Official Stores",
    subtitle: "Verified sellers, authentic gear",
    theme: "purple",
    seeAllHref: `/products?vendor=${OFFICIAL_STORES_VENDOR_ID}`,
    queryParams: { vendor: OFFICIAL_STORES_VENDOR_ID },
    emptyMessage: "No products from Official Stores available at the moment.",
    eager: true,
  },
  {
    // TODO: replace with the real vendor name + id.
    title: "Vendor Name Here",
    theme: "slate",
    seeAllHref: "/products?vendor=REPLACE_WITH_VENDOR_ID",
    queryParams: { vendor: "REPLACE_WITH_VENDOR_ID" },
    emptyMessage: "No products from this vendor available at the moment.",
  },
];

export function VendorSliders() {
  return (
    <>
      {VENDOR_SLIDERS.map((config) => (
        <SectionSlider key={config.title} config={config} />
      ))}
    </>
  );
}
