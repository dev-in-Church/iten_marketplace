"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  ProductCard,
  ProductCardSkeleton,
  type Product,
} from "@/components/product-card";
import { MOCK_CATEGORIES } from "@/lib/mock-data";
import api from "@/lib/api";

const PAGE_SIZE = 24;

// Brands with real stock first. A brand that arrives via the URL but isn't
// listed here is added to the sidebar automatically.
const BRANDS = [
  "Adidas",
  "Nike",
  "Asics",
  "Garmin",
  "Puma",
  "Reebok",
  "Fila",
  "USN",
  "Under Armour",
  "Wilson",
  "Speedo",
  "Giant",
  "PowerBlock",
];

// "" = no sort param → backend's default (verified vendors, best sellers,
// then newest), which has proper tie-breakers for stable pagination.
const SORT_OPTIONS = [
  { value: "", label: "Recommended" },
  { value: "popular", label: "Popularity" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

const FILTER_KEYS = [
  "category",
  "brand",
  "vendor",
  "search",
  "sort",
  "minPrice",
  "maxPrice",
  "featured",
] as const;

const prettify = (slug: string) =>
  slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const categoryLabel = (slug: string) =>
  MOCK_CATEGORIES.find((c) => c.slug === slug)?.name ?? prettify(slug);

const sectionTitle =
  "border-b border-neutral-200 pb-2 text-xs font-bold uppercase tracking-wide text-neutral-900";

const optionClass = (active: boolean) =>
  `block w-full rounded-md px-3 py-1.5 text-left text-sm transition-colors ${
    active
      ? "bg-ig-green-light font-semibold text-ig-green"
      : "text-neutral-700 hover:bg-neutral-100"
  }`;

function getPageWindow(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const nums = [...new Set([1, pages, page - 1, page, page + 1])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = 0;
  for (const n of nums) {
    if (n - prev > 1) out.push("…");
    out.push(n);
    prev = n;
  }
  return out;
}

function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;
  const btn =
    "flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm font-medium transition-colors";

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex items-center justify-center gap-1.5"
    >
      <button
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className={`${btn} border border-neutral-200 bg-white hover:border-ig-green disabled:pointer-events-none disabled:opacity-40`}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {getPageWindow(page, pages).map((item, i) =>
        item === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-neutral-400">
            …
          </span>
        ) : (
          <button
            key={item}
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            className={`${btn} ${
              item === page
                ? "bg-ig-green text-white"
                : "border border-neutral-200 bg-white text-neutral-700 hover:border-ig-green"
            }`}
          >
            {item}
          </button>
        ),
      )}

      <button
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        aria-label="Next page"
        className={`${btn} border border-neutral-200 bg-white hover:border-ig-green disabled:pointer-events-none disabled:opacity-40`}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

export default function ProductsPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // The URL is the single source of truth for every filter.
  const category = searchParams.get("category") ?? "";
  const brand = searchParams.get("brand") ?? "";
  const vendor = searchParams.get("vendor") ?? "";
  const search = searchParams.get("search") ?? "";
  const sort = searchParams.get("sort") ?? "";
  const minPrice = searchParams.get("minPrice") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";
  const featured = searchParams.get("featured") === "true";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const queryKey = searchParams.toString();

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  // Local, editable copies of the text/price inputs.
  const [searchInput, setSearchInput] = useState(search);
  const [minInput, setMinInput] = useState(minPrice);
  const [maxInput, setMaxInput] = useState(maxPrice);

  const updateParams = useCallback(
    (
      changes: Record<string, string | null>,
      options?: { keepPage?: boolean },
    ) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      if (!options?.keepPage) next.delete("page");
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  // Keep the inputs in step with URL changes made elsewhere (header search,
  // "See All" links, back/forward).
  useEffect(() => setSearchInput(search), [search]);
  useEffect(() => {
    setMinInput(minPrice);
    setMaxInput(maxPrice);
  }, [minPrice, maxPrice]);

  // Debounced search-as-you-type.
  useEffect(() => {
    if (searchInput === search) return;
    const t = setTimeout(
      () => updateParams({ search: searchInput.trim() || null }),
      450,
    );
    return () => clearTimeout(t);
  }, [searchInput, search, updateParams]);

  // Lock page scroll while the mobile filter drawer is open.
  useEffect(() => {
    document.body.style.overflow = showFilters ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showFilters]);

  // Fetch whenever the URL's query string changes.
  useEffect(() => {
    let cancelled = false;
    let retryTimeout: NodeJS.Timeout;
    let attempts = 0;

    const sp = new URLSearchParams(queryKey);
    const params: Record<string, string> = {
      limit: String(PAGE_SIZE),
      page: sp.get("page") || "1",
    };
    for (const key of FILTER_KEYS) {
      const value = sp.get(key);
      if (value) params[key] = value;
    }

    const load = async () => {
      setLoading(true);
      setError(false);
      try {
        const data = await api.get<{
          products: Product[];
          pagination?: { total: number; pages: number };
        }>("/api/products", params);
        if (cancelled) return;
        setProducts(data.products ?? []);
        setTotal(data.pagination?.total ?? data.products?.length ?? 0);
        setPages(data.pagination?.pages ?? 1);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch products:", err);
        attempts += 1;
        if (attempts < 3) {
          retryTimeout = setTimeout(load, 2000);
        } else {
          setError(true);
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
      clearTimeout(retryTimeout);
    };
  }, [queryKey, reloadKey]);

  const vendorName = vendor ? (products[0]?.vendor_name ?? null) : null;

  const title = vendor
    ? (vendorName ?? "Store")
    : brand
      ? brand
      : category
        ? categoryLabel(category)
        : search
          ? `Results for "${search}"`
          : featured
            ? "Featured Products"
            : "All Products";

  const chips: { label: string; keys: string[] }[] = [];
  if (search) chips.push({ label: `Search: ${search}`, keys: ["search"] });
  if (category)
    chips.push({ label: categoryLabel(category), keys: ["category"] });
  if (brand) chips.push({ label: brand, keys: ["brand"] });
  if (vendor)
    chips.push({
      label: `Store: ${vendorName ?? "Selected"}`,
      keys: ["vendor"],
    });
  if (minPrice || maxPrice)
    chips.push({
      label: `KSh ${minPrice || "0"} – ${maxPrice || "any"}`,
      keys: ["minPrice", "maxPrice"],
    });
  if (featured) chips.push({ label: "Featured", keys: ["featured"] });

  const applyPrice = () => {
    let min = minInput;
    let max = maxInput;
    if (min && max && Number(min) > Number(max)) [min, max] = [max, min];
    updateParams({ minPrice: min || null, maxPrice: max || null });
  };

  const brandOptions = [...BRANDS];
  if (brand && !BRANDS.some((b) => b.toLowerCase() === brand.toLowerCase())) {
    brandOptions.unshift(brand);
  }
  const categoryOptions = MOCK_CATEGORIES.map((c) => ({
    slug: c.slug,
    name: c.name,
  }));
  if (category && !categoryOptions.some((c) => c.slug === category)) {
    categoryOptions.unshift({ slug: category, name: categoryLabel(category) });
  }

  const filterPanel = (
    <div className="space-y-6">
      <section>
        <h2 className={sectionTitle}>Search</h2>
        <div className="relative mt-3">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products…"
            className="h-10 w-full rounded-md border border-neutral-300 bg-white pl-3 pr-9 text-sm outline-none focus:border-ig-green"
          />
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        </div>
      </section>

      <section>
        <h2 className={sectionTitle}>Category</h2>
        <ul className="mt-2 space-y-0.5">
          <li>
            <button
              onClick={() => updateParams({ category: null })}
              className={optionClass(!category)}
            >
              All Categories
            </button>
          </li>
          {categoryOptions.map((cat) => (
            <li key={cat.slug}>
              <button
                onClick={() => updateParams({ category: cat.slug })}
                className={optionClass(category === cat.slug)}
              >
                {cat.name}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className={sectionTitle}>Brand</h2>
        <ul className="mt-2 max-h-72 space-y-0.5 overflow-y-auto">
          <li>
            <button
              onClick={() => updateParams({ brand: null })}
              className={optionClass(!brand)}
            >
              All Brands
            </button>
          </li>
          {brandOptions.map((b) => (
            <li key={b}>
              <button
                onClick={() => updateParams({ brand: b })}
                className={optionClass(brand.toLowerCase() === b.toLowerCase())}
              >
                {b}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className={sectionTitle}>Price (KSh)</h2>
        <div className="mt-3 flex items-center gap-2">
          <input
            inputMode="numeric"
            placeholder="Min"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && applyPrice()}
            className="h-10 w-full min-w-0 rounded-md border border-neutral-300 bg-white px-3 text-sm outline-none focus:border-ig-green"
          />
          <span className="text-neutral-400">–</span>
          <input
            inputMode="numeric"
            placeholder="Max"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && applyPrice()}
            className="h-10 w-full min-w-0 rounded-md border border-neutral-300 bg-white px-3 text-sm outline-none focus:border-ig-green"
          />
        </div>
        <button
          onClick={applyPrice}
          className="mt-2 h-10 w-full rounded-md bg-ig-green text-sm font-semibold text-white transition-colors hover:bg-ig-green/90"
        >
          Apply
        </button>
      </section>
    </div>
  );

  const gridClass = "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4";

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
          {title !== "All Products" && (
            <>
              <span>/</span>
              <span className="font-medium text-neutral-800">{title}</span>
            </>
          )}
        </nav>

        <div className="flex gap-5">
          {/* Sidebar (desktop) */}
          <aside className="hidden w-64 shrink-0 lg:block">
            <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5">
              {filterPanel}
            </div>
          </aside>

          {/* Results */}
          <div className="min-w-0 flex-1">
            <div className="rounded-xl bg-white shadow-sm ring-1 ring-black/5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4">
                <h1 className="min-w-0 text-xl font-bold text-neutral-900 md:text-2xl">
                  {title}{" "}
                  <span className="text-sm font-normal text-neutral-500">
                    {loading
                      ? "(loading…)"
                      : `(${total} product${total !== 1 ? "s" : ""} found)`}
                  </span>
                </h1>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowFilters(true)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-neutral-300 px-4 text-sm font-medium lg:hidden"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    Filters
                  </button>
                  <label className="flex items-center gap-2 text-sm text-neutral-600">
                    <span className="hidden sm:inline">Sort by:</span>
                    <select
                      value={sort}
                      onChange={(e) =>
                        updateParams({ sort: e.target.value || null })
                      }
                      className="h-10 rounded-full border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-900 outline-none focus:border-ig-green"
                    >
                      {SORT_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {/* Active filter chips */}
              {chips.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 px-4 py-3">
                  {chips.map((chip) => (
                    <button
                      key={chip.label}
                      onClick={() =>
                        updateParams(
                          Object.fromEntries(chip.keys.map((k) => [k, null])),
                        )
                      }
                      aria-label={`Remove filter ${chip.label}`}
                      className="inline-flex items-center gap-1 rounded-full bg-ig-green-light px-3 py-1 text-xs font-semibold text-ig-green transition-colors hover:bg-ig-green/20"
                    >
                      {chip.label}
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ))}
                  <button
                    onClick={() => router.push(pathname, { scroll: false })}
                    className="text-xs font-semibold text-neutral-500 underline-offset-2 hover:text-ig-green hover:underline"
                  >
                    Clear all
                  </button>
                </div>
              )}

              <div className="p-3 md:p-4">
                {loading ? (
                  <div className={gridClass}>
                    {Array.from({ length: 12 }).map((_, i) => (
                      <ProductCardSkeleton key={i} />
                    ))}
                  </div>
                ) : error ? (
                  <div className="py-16 text-center">
                    <p className="mb-1 text-lg font-semibold text-neutral-900">
                      Couldn&apos;t load products
                    </p>
                    <p className="mb-4 text-sm text-neutral-500">
                      Check your connection and try again.
                    </p>
                    <button
                      onClick={() => setReloadKey((k) => k + 1)}
                      className="h-10 rounded-full bg-ig-green px-6 text-sm font-semibold text-white hover:bg-ig-green/90"
                    >
                      Retry
                    </button>
                  </div>
                ) : products.length === 0 ? (
                  <div className="py-16 text-center">
                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100">
                      <PackageSearch className="h-8 w-8 text-neutral-400" />
                    </div>
                    <p className="mb-1 text-lg font-semibold text-neutral-900">
                      No products found
                    </p>
                    <p className="mb-4 text-sm text-neutral-500">
                      Try adjusting your search or filters.
                    </p>
                    <button
                      onClick={() => router.push(pathname, { scroll: false })}
                      className="h-10 rounded-full border border-neutral-300 px-6 text-sm font-semibold hover:border-ig-green hover:text-ig-green"
                    >
                      Clear all filters
                    </button>
                  </div>
                ) : (
                  <>
                    <div className={gridClass}>
                      {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                    <Pagination
                      page={page}
                      pages={pages}
                      onChange={(n) => {
                        updateParams(
                          { page: n > 1 ? String(n) : null },
                          { keepPage: true },
                        );
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile filter drawer */}
      {showFilters && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-white lg:hidden">
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
            <h2 className="text-lg font-bold">Filters</h2>
            <button
              onClick={() => setShowFilters(false)}
              aria-label="Close filters"
              className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-neutral-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">{filterPanel}</div>
          <div className="border-t border-neutral-200 p-4">
            <button
              onClick={() => setShowFilters(false)}
              className="h-11 w-full rounded-full bg-ig-green text-sm font-semibold text-white hover:bg-ig-green/90"
            >
              {loading
                ? "Show results"
                : `Show ${total} product${total !== 1 ? "s" : ""}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
