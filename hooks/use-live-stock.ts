"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import type { ProductDetail } from "@/lib/products";

/**
 * Current stock (keyed by product slug) for the given cart lines.
 * Cart lines only remember what was true when they were added, so look each
 * one up again. Lines whose lookup fails, and international items (which are
 * requests, not stock), are simply absent from the result = "unknown".
 */
export function useLiveStock(items: { slug: string }[]) {
  const [stockBySlug, setStockBySlug] = useState<Record<string, number>>({});
  const key = [...new Set(items.map((i) => i.slug))].join("|");

  useEffect(() => {
    if (!key) return;
    let cancelled = false;

    Promise.all(
      key.split("|").map(async (slug) => {
        try {
          const data = await api.get<{ product: ProductDetail }>(
            `/api/products/${slug}`,
          );
          return [slug, data.product] as const;
        } catch {
          return [slug, null] as const;
        }
      }),
    ).then((entries) => {
      if (cancelled) return;
      const next: Record<string, number> = {};
      for (const [slug, product] of entries) {
        if (!product || product.vendor_type === "international") continue;
        const quantity = Number(product.quantity);
        if (product.quantity != null && !Number.isNaN(quantity)) {
          next[slug] = quantity;
        }
      }
      setStockBySlug(next);
    });

    return () => {
      cancelled = true;
    };
  }, [key]);

  return stockBySlug;
}
