export type Product = {
  id: string;
  name: string;
  slug: string;
  // NOTE: Postgres `numeric` columns reach the browser as strings
  // ("8000.00"), so every consumer below coerces with Number() instead of
  // trusting these types.
  price: number;
  compare_price: number | null;
  thumbnail: string | null;
  currency: string;
  vendor_name: string | null;
  vendorName: string | null;
  vendor_verified: boolean;
  rating: number;
  total_reviews: number;
  is_featured: boolean;
  category_slug?: string;
  brand?: string | null;
  total_sold?: number;
  quantity?: number;
  low_stock_threshold?: number;
};

export function formatPrice(price: number | string, currency: string = "USD") {
  const value = Number(price);
  // Jumia-style: "KSh 14,450" — no decimals, no currency code.
  if (currency === "KES") {
    return `KSh ${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  }
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    value,
  );
}

export function getDiscountPercent(
  price: number | string,
  comparePrice: number | string | null,
) {
  const current = Number(price);
  const original = Number(comparePrice);
  if (!original || !current || original <= current) return null;
  return Math.round(((original - current) / original) * 100);
}

export type StockStatus = "in" | "low" | "out";

/**
 * Unknown quantity (e.g. mock data without the field) counts as available.
 */
export function getStockStatus(
  product: Pick<Product, "quantity" | "low_stock_threshold">,
): StockStatus {
  if (product.quantity == null) return "in";
  const quantity = Number(product.quantity);
  if (Number.isNaN(quantity)) return "in";
  if (quantity <= 0) return "out";
  const threshold = Number(product.low_stock_threshold ?? 5);
  return quantity <= threshold ? "low" : "in";
}

/** What /api/products/:slug returns on top of the list fields. */
export type ProductDetail = Product & {
  description?: string | null;
  short_description?: string | null;
  images?: string[] | null;
  sku?: string | null;
  category_name?: string | null;
  vendor_id?: string | null;
  vendor_profile_id?: string | null;
  vendor_type?: string | null;
  specifications?: Record<string, unknown> | null;
};
