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

export function HomeProductCard({ product }: { product: Product }) {
  const stock = getStockStatus(product);
  const outOfStock = stock === "out";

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
              sizes="(max-width: 640px) 160px, 200px"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
              No Image
            </div>
          )}
          {outOfStock && <OutOfStockOverlay />}
          <QuickAddButton
            product={product}
            disabled={outOfStock}
            className="absolute right-2 top-2 z-10"
          />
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
        </div>
      </div>
    </Link>
  );
}

export function HomeProductCardSkeleton() {
  return (
    <div
      className="flex h-full animate-pulse flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5"
      aria-hidden
    >
      <div className="relative aspect-square bg-neutral-100">
        <div className="absolute right-2 top-2 h-9 w-9 rounded-full bg-neutral-200" />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="min-h-[40px] space-y-1.5">
          <div className="h-3.5 w-full rounded bg-neutral-200" />
          <div className="h-3.5 w-3/4 rounded bg-neutral-200" />
        </div>
        <div className="mt-auto space-y-1.5 pt-1">
          <div className="h-5 w-24 rounded bg-neutral-200" />
          <div className="h-3.5 w-20 rounded bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}
