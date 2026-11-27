"use client";

import Image from "next/image";
import Link from "next/link";
import {
  OutOfStockOverlay,
  PriceBlock,
  RatingLine,
  StockNote,
} from "@/components/product/card-parts";
import { QuickAddButton } from "@/components/product/quick-add-button";
import { getStockStatus, type Product } from "@/lib/products";

export type { Product };

/**
 * Listing-page card (Jumia style): image, name, rating, price + discount,
 * a seller tag at the bottom-left and the round "+" at the bottom-right.
 */
export function ProductCard({ product }: { product: Product }) {
  const stock = getStockStatus(product);
  const outOfStock = stock === "out";
  const official = /official/i.test(product.vendor_name ?? "");

  return (
    <Link href={`/products/${product.slug}`} className="group block h-full">
      <div className="flex h-full flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5 transition-shadow duration-200 hover:shadow-lg">
        <div className="relative aspect-square overflow-hidden bg-neutral-100">
          {product.thumbnail ? (
            <Image
              src={product.thumbnail}
              alt={product.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
              No Image
            </div>
          )}
          {product.is_featured && (
            <span className="absolute left-2 top-2 z-10 rounded bg-ig-red px-2 py-0.5 text-[11px] font-bold text-white">
              Featured
            </span>
          )}
          {outOfStock && <OutOfStockOverlay />}
        </div>

        <div className="flex flex-1 flex-col gap-1 p-3">
          <h3 className="line-clamp-2 min-h-[40px] text-sm leading-5 text-neutral-800 transition-colors group-hover:text-ig-green">
            {product.name}
          </h3>
          <RatingLine rating={product.rating} reviews={product.total_reviews} />

          <div className="mt-auto pt-1">
            <PriceBlock product={product} />
            <StockNote status={stock} />
          </div>

          <div className="mt-2 flex items-end justify-between gap-2">
            <div className="flex min-w-0 flex-col items-start gap-1">
              {official ? (
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                  Official Store
                </span>
              ) : (
                <>
                  {product.vendor_verified && (
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                      Verified Seller
                    </span>
                  )}
                  {product.vendor_name && (
                    <span className="max-w-full truncate text-[11px] text-neutral-500">
                      {product.vendor_name}
                    </span>
                  )}
                </>
              )}
            </div>
            <QuickAddButton product={product} disabled={outOfStock} />
          </div>
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div
      className="flex h-full animate-pulse flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5"
      aria-hidden
    >
      <div className="aspect-square bg-neutral-100" />
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="min-h-[40px] space-y-1.5">
          <div className="h-3.5 w-full rounded bg-neutral-200" />
          <div className="h-3.5 w-3/4 rounded bg-neutral-200" />
        </div>
        <div className="mt-auto space-y-1.5 pt-1">
          <div className="h-5 w-24 rounded bg-neutral-200" />
          <div className="h-3.5 w-20 rounded bg-neutral-200" />
        </div>
        <div className="mt-2 flex items-end justify-between">
          <div className="h-4 w-20 rounded bg-neutral-200" />
          <div className="h-9 w-9 rounded-full bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}
