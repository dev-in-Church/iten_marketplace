"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";
import { formatPrice, getDiscountPercent } from "@/lib/products";
import { DELIVERY_FEE } from "@/lib/store-config";
import {
  SectionSlider,
  type SectionSliderConfig,
} from "@/components/section-slider";
import { useLiveStock } from "@/hooks/use-live-stock";

const POPULAR: SectionSliderConfig = {
  title: "Popular right now",
  theme: "slate",
  seeAllHref: "/products",
  queryParams: {},
  emptyMessage: "No products available right now.",
};

const card = "rounded-xl bg-white shadow-sm ring-1 ring-black/5";

function QtyStepper({
  value,
  max,
  label,
  onChange,
}: {
  value: number;
  max?: number;
  label: string;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center rounded-lg border border-neutral-300">
      <button
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label={`Decrease quantity of ${label}`}
        className="flex h-9 w-9 items-center justify-center rounded-l-lg transition-colors hover:bg-neutral-100 disabled:pointer-events-none disabled:opacity-40"
      >
        <Minus className="h-4 w-4" />
      </button>
      <span
        className="min-w-[36px] text-center text-sm font-semibold"
        aria-live="polite"
      >
        {value}
      </span>
      <button
        onClick={() => onChange(value + 1)}
        disabled={max !== undefined && value >= max}
        aria-label={`Increase quantity of ${label}`}
        className="flex h-9 w-9 items-center justify-center rounded-r-lg transition-colors hover:bg-neutral-100 disabled:pointer-events-none disabled:opacity-40"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function CartPage() {
  const { items, count, updateQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const stock = useLiveStock(items);
  const [confirmClear, setConfirmClear] = useState(false);

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-secondary/30 pb-12 lg:px-8">
        <div className="mx-auto max-w-7xl px-2 py-4 md:px-4 md:py-8">
          <div className={`${card} px-4 py-14 text-center`}>
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-ig-green-light">
              <ShoppingBag className="h-9 w-9 text-ig-green" />
            </div>
            <h1 className="mb-1 text-2xl font-bold text-neutral-900">
              Your cart is empty
            </h1>
            <p className="mb-6 text-neutral-500">
              Browse our products and find something you love.
            </p>
            <Link
              href="/products"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-ig-green px-6 text-sm font-semibold text-white transition-colors hover:bg-ig-green/90"
            >
              <ShoppingBag className="h-4 w-4" />
              Start Shopping
            </Link>
          </div>
        </div>
        <SectionSlider config={POPULAR} />
      </div>
    );
  }

  const currency = items[0]?.currency ?? "KES";
  const subtotal = items.reduce(
    (sum, i) => sum + Number(i.price) * i.quantity,
    0,
  );
  const savings = items.reduce((sum, i) => {
    const original = Number(i.comparePrice);
    const price = Number(i.price);
    return original > price ? sum + (original - price) * i.quantity : sum;
  }, 0);
  const hasStockIssue = items.some((i) => {
    const available = stock[i.slug];
    return available !== undefined && i.quantity > available;
  });

  const checkoutLabel = `Checkout (${formatPrice(subtotal, currency)})`;
  const checkoutClass =
    "flex h-12 w-full items-center justify-center rounded-lg text-base font-bold text-white shadow-sm transition-colors";

  return (
    <div className="min-h-screen bg-secondary/30 pb-12 lg:px-8">
      <div className="mx-auto max-w-7xl px-2 py-4 md:px-4 md:py-6">
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Items */}
          <div className="lg:col-span-8">
            <div className={card}>
              <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3 md:px-5">
                <h1 className="text-lg font-bold text-neutral-900 md:text-xl">
                  Cart ({count} item{count !== 1 ? "s" : ""})
                </h1>
                {confirmClear ? (
                  <div className="flex items-center gap-3 text-sm">
                    <span className="hidden text-neutral-600 sm:inline">
                      Remove all items?
                    </span>
                    <button
                      onClick={() => {
                        clearCart();
                        setConfirmClear(false);
                      }}
                      className="font-semibold text-ig-red hover:underline"
                    >
                      Yes, clear
                    </button>
                    <button
                      onClick={() => setConfirmClear(false)}
                      className="font-semibold text-neutral-600 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmClear(true)}
                    className="text-sm font-semibold text-ig-red hover:underline"
                  >
                    Clear cart
                  </button>
                )}
              </div>

              <ul className="divide-y divide-neutral-100">
                {items.map((item) => {
                  const available = stock[item.slug];
                  const outOfStock = available === 0;
                  const tooMany =
                    available !== undefined &&
                    available > 0 &&
                    item.quantity > available;
                  const price = Number(item.price);
                  const discount = getDiscountPercent(price, item.comparePrice);

                  return (
                    <li
                      key={item.id}
                      className="flex gap-3 p-3 md:gap-4 md:p-5"
                    >
                      <Link
                        href={`/products/${item.slug}`}
                        className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-neutral-100 md:h-28 md:w-28"
                      >
                        {item.thumbnail ? (
                          <Image
                            src={item.thumbnail}
                            alt={item.name}
                            fill
                            sizes="112px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                            No image
                          </span>
                        )}
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <Link
                              href={`/products/${item.slug}`}
                              className="line-clamp-2 text-sm font-medium text-neutral-900 transition-colors hover:text-ig-green md:text-base"
                            >
                              {item.name}
                            </Link>
                            {item.vendorName && (
                              <p className="mt-0.5 text-xs text-neutral-500">
                                Sold by {item.vendorName}
                              </p>
                            )}
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-base font-bold text-neutral-900 md:text-lg">
                              {formatPrice(price, item.currency)}
                            </p>
                            {item.comparePrice && discount !== null && (
                              <p className="mt-0.5 flex items-center justify-end gap-1.5">
                                <span className="text-xs text-neutral-500 line-through">
                                  {formatPrice(
                                    item.comparePrice,
                                    item.currency,
                                  )}
                                </span>
                                <span className="rounded bg-green-700 px-1.5 py-0.5 text-[11px] font-bold text-white">
                                  -{discount}%
                                </span>
                              </p>
                            )}
                            {item.quantity > 1 && (
                              <p className="mt-0.5 text-xs text-neutral-500">
                                Subtotal{" "}
                                {formatPrice(
                                  price * item.quantity,
                                  item.currency,
                                )}
                              </p>
                            )}
                          </div>
                        </div>

                        {(outOfStock || tooMany) && (
                          <p className="mt-2 flex items-start gap-1.5 text-xs font-medium text-red-600">
                            <AlertCircle className="mt-px h-4 w-4 shrink-0" />
                            {outOfStock
                              ? "This item is now out of stock. Remove it to continue."
                              : `Only ${available} left — reduce the quantity to continue.`}
                          </p>
                        )}

                        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                          <button
                            onClick={() => removeItem(item.id)}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ig-red transition-colors hover:underline"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove
                          </button>
                          <QtyStepper
                            value={item.quantity}
                            max={available}
                            label={item.name}
                            onChange={(next) => updateQuantity(item.id, next)}
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <Link
              href="/products"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ig-green hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Continue shopping
            </Link>
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4">
            <div className={`${card} p-4 md:p-5 lg:sticky lg:top-40`}>
              <h2 className="mb-3 border-b border-neutral-200 pb-2 text-sm font-bold uppercase tracking-wide text-neutral-900">
                Cart Summary
              </h2>

              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="font-bold text-neutral-900">
                    Subtotal ({count} item{count !== 1 ? "s" : ""})
                  </dt>
                  <dd className="text-xl font-bold text-neutral-900">
                    {formatPrice(subtotal, currency)}
                  </dd>
                </div>
                {savings > 0 && (
                  <div className="flex items-center justify-between">
                    <dt className="text-neutral-600">You save</dt>
                    <dd className="font-medium text-green-700">
                      {formatPrice(savings, currency)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <dt className="text-neutral-600">Delivery</dt>
                  <dd className="text-neutral-500">Chosen at checkout</dd>
                </div>
              </dl>

              <div className="mt-4 rounded-lg bg-ig-green-light p-3 text-sm">
                <p className="mb-2 font-semibold text-ig-green">
                  Delivery options
                </p>
                <ul className="space-y-1.5 text-neutral-700">
                  <li className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <Truck className="h-4 w-4 shrink-0 text-ig-green" />
                      Door delivery
                    </span>
                    <span className="font-semibold text-neutral-900">
                      {formatPrice(DELIVERY_FEE, currency)}
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-ig-green" />
                      Pickup station
                    </span>
                    <span className="font-semibold text-green-700">Free</span>
                  </li>
                </ul>
              </div>

              <div className="mt-4">
                {hasStockIssue ? (
                  <>
                    <button
                      disabled
                      className={`${checkoutClass} cursor-not-allowed bg-neutral-300`}
                    >
                      {checkoutLabel}
                    </button>
                    <p className="mt-2 text-xs text-red-600">
                      Fix the items marked above to continue.
                    </p>
                  </>
                ) : user ? (
                  <Link
                    href="/checkout"
                    className={`${checkoutClass} bg-ig-green hover:bg-ig-green/90`}
                  >
                    {checkoutLabel}
                  </Link>
                ) : (
                  <div className="space-y-2">
                    <Link
                      href="/auth/login?redirect=/checkout"
                      className={`${checkoutClass} bg-ig-green hover:bg-ig-green/90`}
                    >
                      Sign In to Checkout
                    </Link>
                    <p className="text-center text-xs text-neutral-500">
                      {"Don't have an account? "}
                      <Link
                        href="/auth/register"
                        className="font-semibold text-ig-green hover:underline"
                      >
                        Register
                      </Link>
                    </p>
                  </div>
                )}
              </div>

              <p className="mt-3 text-center text-xs text-neutral-500">
                Secure payment with M-Pesa or card
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
