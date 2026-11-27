import { Flame, Star } from "lucide-react";
import {
  formatPrice,
  getDiscountPercent,
  type Product,
  type StockStatus,
} from "@/lib/products";

/** Star + score + (count). Renders nothing for unreviewed products. */
export function RatingLine({
  rating,
  reviews,
}: {
  rating: number;
  reviews: number;
}) {
  const score = Number(rating) || 0;
  const count = Number(reviews) || 0;
  if (count <= 0) return null;

  return (
    <div className="flex items-center gap-1 text-xs">
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
      <span className="font-semibold text-neutral-800">{score.toFixed(1)}</span>
      <span className="text-neutral-500">({count})</span>
    </div>
  );
}

/** Bold price, then struck-through old price + green discount badge. */
export function PriceBlock({ product }: { product: Product }) {
  const discount = getDiscountPercent(product.price, product.compare_price);

  return (
    <div>
      <p className="text-lg font-bold leading-tight text-neutral-900">
        {formatPrice(product.price, product.currency)}
      </p>
      {product.compare_price && discount !== null && (
        <div className="mt-0.5 flex items-center gap-2">
          <span className="text-xs text-neutral-500 line-through">
            {formatPrice(product.compare_price, product.currency)}
          </span>
          <span className="rounded bg-green-700 px-1.5 py-0.5 text-[11px] font-bold text-white">
            -{discount}%
          </span>
        </div>
      )}
    </div>
  );
}

export function StockNote({ status }: { status: StockStatus }) {
  if (status !== "low") return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-orange-600">
      <Flame className="h-3.5 w-3.5" />
      Low Stock
    </p>
  );
}

/** Fades the product image and labels it. Sits below the "+" button (z-10). */
export function OutOfStockOverlay() {
  return (
    <div className="absolute inset-0 z-[5] flex items-center justify-center bg-white/60">
      <span className="rounded-full bg-neutral-800 px-3 py-1 text-xs font-bold text-white">
        Out of Stock
      </span>
    </div>
  );
}
