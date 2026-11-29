"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  BadgeCheck,
  Check,
  Clock,
  Flame,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Shield,
  ShoppingCart,
  Star,
  Store,
  Truck,
  X,
} from "lucide-react";
import { MOCK_PRODUCTS } from "@/lib/mock-data";
import {
  formatPrice,
  getDiscountPercent,
  getStockStatus,
  type ProductDetail,
} from "@/lib/products";
import { DELIVERY_FEE } from "@/lib/store-config";
import { useCart } from "@/lib/cart-context";
import { useInternationalRequest } from "@/lib/international-request-context";
import { ProductGallery } from "@/components/product/product-gallery";
import {
  SectionSlider,
  type SectionSliderConfig,
} from "@/components/section-slider";
import api from "@/lib/api";

const MAX_QTY = 99;

const prettify = (key: string) =>
  key.replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());

const card = "rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 md:p-5";

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const { addToCart } = useCart();
  const { addItem } = useInternationalRequest();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setQuantity(1);
    setAdded(false);

    (async () => {
      try {
        const data = await api.get<{ product: ProductDetail }>(
          `/api/products/${slug}`,
        );
        if (!cancelled) setProduct(data.product);
      } catch {
        if (cancelled) return;
        const found = MOCK_PRODUCTS.find((p) => p.slug === slug);
        setProduct(found ? (found as unknown as ProductDetail) : null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 2500);
    return () => clearTimeout(t);
  }, [added]);

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary/30 lg:px-8">
        <div className="mx-auto max-w-7xl animate-pulse px-2 py-4 md:px-4 md:py-6">
          <div className="mb-3 h-4 w-64 rounded bg-neutral-200" />
          <div className="grid gap-4 lg:grid-cols-12">
            <div className={`${card} lg:col-span-9`}>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="aspect-square rounded-xl bg-neutral-100" />
                <div className="space-y-4">
                  <div className="h-7 w-3/4 rounded bg-neutral-200" />
                  <div className="h-4 w-1/2 rounded bg-neutral-200" />
                  <div className="h-9 w-1/3 rounded bg-neutral-200" />
                  <div className="h-12 w-full rounded bg-neutral-200" />
                </div>
              </div>
            </div>
            <div className="space-y-4 lg:col-span-3">
              <div className="h-40 rounded-xl bg-white ring-1 ring-black/5" />
              <div className="h-28 rounded-xl bg-white ring-1 ring-black/5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-secondary/30 px-4 py-20 text-center">
        <h1 className="mb-2 text-2xl font-bold text-neutral-900">
          Product Not Found
        </h1>
        <p className="mb-5 text-neutral-500">
          The product you are looking for does not exist.
        </p>
        <Link
          href="/products"
          className="inline-flex h-11 items-center rounded-full bg-ig-green px-6 text-sm font-semibold text-white hover:bg-ig-green/90"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  const international = product.vendor_type === "international";
  const price = Number(product.price);
  const compare = product.compare_price ? Number(product.compare_price) : null;
  const discount = getDiscountPercent(price, compare);
  const saving = discount !== null && compare ? compare - price : null;

  // International items are requests, not stock — stock rules don't apply.
  const stockKnown = !international && product.quantity != null;
  const stock = stockKnown ? getStockStatus(product) : "in";
  const outOfStock = stock === "out";
  const available = stockKnown
    ? Math.max(0, Number(product.quantity))
    : MAX_QTY;
  const maxQty = Math.max(1, Math.min(available, MAX_QTY));

  const reviews = Number(product.total_reviews) || 0;
  const rating = Number(product.rating) || 0;
  const sold = Number(product.total_sold) || 0;
  const official = /official/i.test(product.vendor_name ?? "");
  const vendorId = product.vendor_id ?? product.vendor_profile_id;

  const images = [
    ...new Set(
      [
        product.thumbnail,
        ...(Array.isArray(product.images) ? product.images : []),
      ].filter(
        (src): src is string => typeof src === "string" && src.length > 0,
      ),
    ),
  ];

  const description =
    product.description?.trim() || product.short_description?.trim() || "";

  const details: [string, string][] = [];
  if (product.brand) details.push(["Brand", product.brand]);
  if (product.category_name) details.push(["Category", product.category_name]);
  if (product.sku) details.push(["SKU", product.sku]);
  if (product.vendor_name) details.push(["Seller", product.vendor_name]);
  for (const [key, value] of Object.entries(product.specifications ?? {})) {
    if (value == null || value === "") continue;
    details.push([
      prettify(key),
      typeof value === "object" ? JSON.stringify(value) : String(value),
    ]);
  }

  // "You may also like": same category, else same brand, else same seller.
  const related: SectionSliderConfig | null = product.category_slug
    ? {
        title: `More in ${product.category_name ?? "this category"}`,
        theme: "slate",
        seeAllHref: `/products?category=${product.category_slug}`,
        queryParams: { category: product.category_slug },
        emptyMessage: "No similar products right now.",
        excludeId: product.id,
      }
    : product.brand
      ? {
          title: `More from ${product.brand}`,
          theme: "slate",
          seeAllHref: `/products?brand=${encodeURIComponent(product.brand)}`,
          queryParams: { brand: product.brand },
          emptyMessage: "No similar products right now.",
          excludeId: product.id,
        }
      : vendorId
        ? {
            title: `More from ${product.vendor_name ?? "this seller"}`,
            theme: "slate",
            seeAllHref: `/products?vendor=${vendorId}`,
            queryParams: { vendor: vendorId },
            emptyMessage: "No similar products right now.",
            excludeId: product.id,
          }
        : null;

  const handleAdd = () => {
    if (outOfStock) return;
    const qty = Math.min(quantity, maxQty);
    if (international) {
      addItem(
        {
          productId: product.id,
          name: product.name,
          slug: product.slug,
          price,
          thumbnail: product.thumbnail,
          currency: product.currency,
          vendorName: product.vendor_name || "",
        },
        qty,
      );
    } else {
      addToCart({
        id: product.id,
        name: product.name,
        slug: product.slug,
        price,
        comparePrice: compare,
        thumbnail: product.thumbnail,
        currency: product.currency,
        vendorName: product.vendor_name,
        quantity: qty,
      });
    }
    setAdded(true);
  };

  return (
    <div className="min-h-screen bg-secondary/30 pb-12 lg:px-8">
      <div className="mx-auto max-w-7xl px-2 py-4 md:px-4 md:py-6">
        {/* Breadcrumb */}
        <nav className="mb-3 flex items-center gap-1 text-xs text-neutral-500">
          <Link href="/" className="hover:text-ig-green">
            Home
          </Link>
          <span>/</span>
          <Link href="/products" className="hover:text-ig-green">
            Products
          </Link>
          {product.category_slug && (
            <>
              <span>/</span>
              <Link
                href={`/products?category=${product.category_slug}`}
                className="hover:text-ig-green"
              >
                {product.category_name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="truncate font-medium text-neutral-800">
            {product.name}
          </span>
        </nav>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-9">
            {/* Gallery + buy box */}
            <div className={card}>
              <div className="grid gap-6 md:grid-cols-2">
                <ProductGallery
                  images={images}
                  name={product.name}
                  outOfStock={outOfStock}
                />

                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                    {international && (
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                        International
                      </span>
                    )}
                    {product.brand && (
                      <p className="text-neutral-600">
                        Brand:{" "}
                        <Link
                          href={`/products?brand=${encodeURIComponent(product.brand)}`}
                          className="font-medium text-ig-green hover:underline"
                        >
                          {product.brand}
                        </Link>
                      </p>
                    )}
                  </div>

                  <h1 className="mb-3 text-xl font-bold leading-snug text-neutral-900 md:text-2xl">
                    {product.name}
                  </h1>

                  {/* Rating */}
                  <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    {reviews > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <div className="flex">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${
                                i < Math.round(rating)
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-neutral-300"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-neutral-600">
                          ({reviews} rating{reviews !== 1 ? "s" : ""})
                        </span>
                      </div>
                    ) : (
                      <span className="text-neutral-500">No ratings yet</span>
                    )}
                    {sold > 0 && (
                      <span className="text-ig-green">{sold} sold</span>
                    )}
                  </div>

                  {/* Price */}
                  <div className="mb-4 border-y border-neutral-200 py-4">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-3xl font-bold text-neutral-900">
                        {formatPrice(price, product.currency)}
                      </span>
                      {compare && discount !== null && (
                        <>
                          <span className="text-base text-neutral-500 line-through">
                            {formatPrice(compare, product.currency)}
                          </span>
                          <span className="rounded bg-green-700 px-2 py-0.5 text-sm font-bold text-white">
                            -{discount}%
                          </span>
                        </>
                      )}
                    </div>
                    {saving !== null && (
                      <p className="mt-1 text-sm font-medium text-green-700">
                        You save {formatPrice(saving, product.currency)}
                      </p>
                    )}
                  </div>

                  {/* Stock */}
                  {stockKnown && (
                    <div className="mb-4 text-sm">
                      {stock === "out" ? (
                        <p className="flex items-center gap-1.5 font-semibold text-red-600">
                          <X className="h-4 w-4" />
                          Out of stock
                        </p>
                      ) : stock === "low" ? (
                        <p className="flex items-center gap-1.5 font-semibold text-orange-600">
                          <Flame className="h-4 w-4" />
                          Only {available} left — order soon
                        </p>
                      ) : (
                        <p className="flex items-center gap-1.5 font-medium text-green-700">
                          <Check className="h-4 w-4" />
                          In stock
                        </p>
                      )}
                    </div>
                  )}

                  {/* Quantity + add */}
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex items-center rounded-lg border border-neutral-300 ${
                        outOfStock ? "opacity-50" : ""
                      }`}
                    >
                      <button
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={outOfStock || quantity <= 1}
                        className="flex h-12 w-10 items-center justify-center rounded-l-lg transition-colors hover:bg-neutral-100 disabled:pointer-events-none disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span
                        className="min-w-[40px] px-2 text-center text-sm font-semibold"
                        aria-live="polite"
                      >
                        {quantity}
                      </span>
                      <button
                        onClick={() =>
                          setQuantity((q) => Math.min(maxQty, q + 1))
                        }
                        disabled={outOfStock || quantity >= maxQty}
                        className="flex h-12 w-10 items-center justify-center rounded-r-lg transition-colors hover:bg-neutral-100 disabled:pointer-events-none disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      onClick={handleAdd}
                      disabled={outOfStock}
                      className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-lg text-base font-bold text-white shadow-sm transition-colors ${
                        outOfStock
                          ? "cursor-not-allowed bg-neutral-300"
                          : added
                            ? "bg-green-600"
                            : "bg-ig-green hover:bg-ig-green/90"
                      }`}
                    >
                      {added ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <ShoppingCart className="h-5 w-5" />
                      )}
                      {outOfStock
                        ? "Out of Stock"
                        : added
                          ? "Added!"
                          : international
                            ? "Add to Request"
                            : "Add to Cart"}
                    </button>
                  </div>

                  <p aria-live="polite" className="mt-3 min-h-[20px] text-sm">
                    {added && (
                      <>
                        Added to your {international ? "request" : "cart"}.{" "}
                        <Link
                          href={
                            international ? "/orders/international" : "/cart"
                          }
                          className="font-semibold text-ig-green hover:underline"
                        >
                          {international ? "View requests" : "View cart"}
                        </Link>
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Description + details */}
            {(description || details.length > 0) && (
              <div className={card}>
                {description && (
                  <>
                    <h2 className="mb-3 border-b border-neutral-200 pb-2 text-sm font-bold uppercase tracking-wide text-neutral-900">
                      Product Description
                    </h2>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700">
                      {description}
                    </p>
                  </>
                )}

                {details.length > 0 && (
                  <>
                    <h2
                      className={`mb-3 border-b border-neutral-200 pb-2 text-sm font-bold uppercase tracking-wide text-neutral-900 ${
                        description ? "mt-6" : ""
                      }`}
                    >
                      Details
                    </h2>
                    <dl className="grid text-sm sm:grid-cols-2 sm:gap-x-10">
                      {details.map(([label, value]) => (
                        <div
                          key={label}
                          className="flex justify-between gap-4 border-b border-neutral-100 py-2"
                        >
                          <dt className="text-neutral-500">{label}</dt>
                          <dd className="text-right font-medium text-neutral-900">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right column */}
          <aside className="space-y-4 lg:col-span-3">
            <div className={card}>
              <h2 className="mb-3 border-b border-neutral-200 pb-2 text-sm font-bold uppercase tracking-wide text-neutral-900">
                Delivery &amp; Returns
              </h2>
              <ul className="space-y-3 text-sm text-neutral-700">
                <li className="flex gap-2.5">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                  <span>Door delivery: {formatPrice(DELIVERY_FEE, "KES")}</span>
                </li>
                <li className="flex gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                  <span>Pickup station: free - choose it at checkout</span>
                </li>
                <li className="flex gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                  <span>
                    Iten &amp; Eldoret: 3–12 working hours. Other towns: 2–4
                    business days
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <Shield className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                  <span>Secure payment with M-Pesa or card</span>
                </li>
                <li className="flex gap-2.5">
                  <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                  <Link
                    href="/help/returns"
                    className="text-ig-green hover:underline"
                  >
                    Returns &amp; Refunds policy
                  </Link>
                </li>
              </ul>
            </div>

            {product.vendor_name && (
              <div className={card}>
                <h2 className="mb-3 border-b border-neutral-200 pb-2 text-sm font-bold uppercase tracking-wide text-neutral-900">
                  Seller Information
                </h2>
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ig-green-light">
                    <Store className="h-5 w-5 text-ig-green" />
                  </div>
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-neutral-900">
                      {product.vendor_name}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {official && (
                        <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                          Official Store
                        </span>
                      )}
                      {product.vendor_verified && (
                        <span className="inline-flex items-center gap-1 rounded bg-ig-green-light px-2 py-0.5 text-[11px] font-semibold text-ig-green">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Verified Seller
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {vendorId && (
                  <Link
                    href={`/products?vendor=${vendorId}`}
                    className="mt-4 block rounded-lg border border-neutral-300 py-2 text-center text-sm font-semibold text-neutral-800 transition-colors hover:border-ig-green hover:text-ig-green"
                  >
                    View all products from this seller
                  </Link>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>

      {related && <SectionSlider key={product.id} config={related} />}
    </div>
  );
}
