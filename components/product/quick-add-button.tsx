"use client";

import { useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";
import { useAddToCart } from "@/hooks/use-add-to-cart";
import type { Product } from "@/lib/products";

/**
 * Small round "+" button. Turns green with a check for ~1.4s after adding,
 * and is disabled (greyed) when the product is out of stock.
 */
export function QuickAddButton({
  product,
  disabled = false,
  className = "",
}: {
  product: Product;
  disabled?: boolean;
  className?: string;
}) {
  const addToCart = useAddToCart(product);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1400);
    return () => clearTimeout(t);
  }, [added]);

  const state = disabled
    ? "cursor-not-allowed bg-neutral-300"
    : added
      ? "bg-ig-green shadow-md"
      : "bg-neutral-900 shadow-md hover:scale-110 hover:bg-ig-green active:scale-95";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        addToCart(e);
        setAdded(true);
      }}
      aria-label={
        disabled
          ? "Out of stock"
          : added
            ? "Added to cart"
            : `Add ${product.name} to cart`
      }
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-all duration-200 ${state} ${className}`}
    >
      {added && !disabled ? (
        <Check className="h-4 w-4" />
      ) : (
        <Plus className="h-5 w-5" />
      )}
    </button>
  );
}
