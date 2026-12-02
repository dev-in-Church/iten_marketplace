// vendor_profiles.id of the "Official Stores" vendor. Used by the header nav
// and the homepage "Official Stores" section.
export const OFFICIAL_STORES_VENDOR_ID = "9f58d954-205c-4b74-b4f3-e0f1f3cbb7d7";

// Delivery pricing. There is no free delivery: door delivery costs
// DELIVERY_FEE, and collecting from a pickup station is free. Checkout and
// the backend must use the same numbers, or the total changes between pages.
export const DELIVERY_FEE = 100; // KES, door delivery
export const PICKUP_FEE = 0; // KES, collect from a pickup station

// Where vendors sign in / apply to sell. One value so the header, footer and
// hero can't point at different addresses.
export const VENDOR_PORTAL_URL = "https://vendorcenter.sporttechies.com/";

// Shown in the footer.
export const CONTACT = {
  address: "Iten Town, Elgeyo Marakwet, Kenya",
  phones: ["+254 729 520 130", "+254 795 198 141"],
  email: "sporttechies12@gmail.com",
};

// Footer social icons. Paste your real profile URLs; an empty value hides
// that icon (better than a link that goes nowhere).
export const SOCIAL_LINKS = {
  facebook: "",
  instagram: "",
  twitter: "",
  youtube: "",
};
