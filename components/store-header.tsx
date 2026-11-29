"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { useInternationalRequest } from "@/lib/international-request-context";
import { DELIVERY_FEE, OFFICIAL_STORES_VENDOR_ID } from "@/lib/store-config";
import {
  ChevronDown,
  Gift,
  Globe,
  Heart,
  HelpCircle,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Pill,
  Search,
  ShoppingCart,
  Store,
  User,
  X,
  type LucideIcon,
} from "lucide-react";

type NavLink = {
  name: string;
  href: string;
  icon: LucideIcon;
  /** Rendered as a highlighted pill (call-to-action). */
  highlight?: boolean;
};

// One list feeds both the desktop nav bar and the mobile drawer.
// To add a category, add an entry — slug must match categories.slug exactly.
const NAV_LINKS: NavLink[] = [
  {
    name: "International Request",
    href: "/international",
    icon: Globe,
    highlight: true,
  },
  {
    name: "Official Stores",
    href: `/products?vendor=${OFFICIAL_STORES_VENDOR_ID}`,
    icon: Store,
  },
  { name: "Supplements", href: "/products?category=supplements", icon: Pill },
  { name: "Curio Shop", href: "/products?category=curio", icon: Gift },
];

const HELP_LINKS = [
  { name: "Help Center", href: "/help" },
  { name: "Place your Order", href: "/help/place-order" },
  { name: "Payment Options", href: "/help/payment-options" },
  { name: "Delivery Timelines & Track your Order", href: "/help/track-order" },
  { name: "Returns & Refunds", href: "/help/returns" },
  { name: "Warranty", href: "/help/warranty" },
];

const TOP_BAR_KEY = "runnermkt:topbar-dismissed";

const headerBtn =
  "relative flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-[15px] font-medium text-neutral-900 transition-colors hover:bg-black/10 md:px-3";
const menuPanel =
  "absolute right-0 z-50 mt-2 flex flex-col rounded-xl bg-white py-1.5 text-neutral-800 shadow-xl ring-1 ring-black/5";
const menuItem =
  "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-neutral-800 transition-colors hover:bg-neutral-100";

function CountBadge({ value }: { value: number }) {
  if (value <= 0) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-ig-green px-1 text-[10px] font-bold text-white">
      {value > 99 ? "99+" : value}
    </span>
  );
}

/** One search box for both desktop and mobile (a real form: Enter + button). */
function SearchBar({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    (document.activeElement as HTMLElement | null)?.blur();
    router.push(`/products?search=${encodeURIComponent(q)}`);
  };

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className="relative flex w-full items-center rounded-full border border-transparent bg-[#F1F1F2] p-1 pl-4 transition-colors focus-within:border-ig-green/60 focus-within:bg-white"
    >
      <Search className="h-5 w-5 shrink-0 text-neutral-600" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search products, brands and categories"
        aria-label="Search products"
        className={`h-8 w-full min-w-0 bg-transparent pl-2 pr-24 text-neutral-800 outline-none placeholder:text-neutral-500 ${
          compact ? "text-xs" : "text-sm"
        }`}
      />
      <button
        type="submit"
        className="absolute bottom-1 right-1 top-1 rounded-full bg-ig-green px-5 text-sm font-bold text-white transition-colors hover:bg-ig-green/90"
      >
        Search
      </button>
    </form>
  );
}

export function StoreHeader() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { count: requestCount } = useInternationalRequest();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"account" | "help" | null>(null);
  const menusRef = useRef<HTMLDivElement>(null);
  const [topBarOpen, setTopBarOpen] = useState(true);

  // Remember a dismissed announcement for the rest of this browser session.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(TOP_BAR_KEY) === "1") setTopBarOpen(false);
    } catch {
      /* storage unavailable (e.g. private mode) — just show the strip */
    }
  }, []);

  const closeTopBar = () => {
    setTopBarOpen(false);
    try {
      sessionStorage.setItem(TOP_BAR_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  const headerRef = useRef<HTMLElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);

  // The header is position:fixed, so it no longer takes up space in the
  // page. A spacer holds that space and tracks the header's height — also
  // while the announcement strip collapses. Set via the DOM (not state), so
  // it never re-renders the header.
  useEffect(() => {
    const header = headerRef.current;
    const spacer = spacerRef.current;
    if (!header || !spacer) return;
    const sync = () => {
      spacer.style.height = `${header.offsetHeight}px`;
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  const toggleMenu = (menu: "account" | "help") =>
    setOpenMenu((current) => (current === menu ? null : menu));
  const closeMenus = () => setOpenMenu(null);

  // Close dropdowns on outside click; Escape closes everything.
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Lock body scroll when the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  return (
    <>
      {/* Holds the header's place in the page (see effect above). The class
          is only a first-paint estimate before the real height is measured. */}
      <div ref={spacerRef} aria-hidden className="h-[8.25rem]" />

      {/* The whole header (strip + main bar + nav) stays at the top. */}
      <header ref={headerRef} className="fixed inset-x-0 top-0 z-40 shadow-md">
        {/* Announcement strip — dismissible; collapses smoothly */}
        <div
          className={`grid bg-ig-green-light text-xs text-ig-green transition-all duration-300 ${
            topBarOpen ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5">
              <p className="min-w-0 truncate">
                Delivery KSh {DELIVERY_FEE} · Free when you pick up from a
                pickup station
              </p>
              <div className="flex shrink-0 items-center gap-3">
                <Link
                  href="https://vendor.runnermkt.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden transition-colors hover:underline md:block"
                >
                  Sell on RunnerMKT
                </Link>
                <button
                  onClick={closeTopBar}
                  aria-label="Dismiss announcement"
                  className="rounded-full p-0.5 transition-colors hover:bg-ig-green/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main bar — change bg-amber-400 to bg-white for Jumia's white look */}
        <div className="bg-amber-400">
          <div className="mx-auto max-w-7xl px-3 py-2 md:px-4 md:py-3">
            <div className="flex items-center gap-2 md:gap-6">
              <button
                className="-ml-1 rounded-lg p-1.5 hover:bg-black/10 md:hidden"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-6 w-6" />
              </button>

              <Link href="/" className="shrink-0">
                <Image
                  src="/images/logo.png"
                  alt="RunnerMKT - Sports Equipment Marketplace"
                  width={140}
                  height={48}
                  className="h-auto w-28 md:w-40"
                  priority
                />
              </Link>

              <div className="hidden flex-1 md:block">
                <div className="mx-auto max-w-2xl">
                  <SearchBar />
                </div>
              </div>

              <div className="ml-auto flex items-center gap-0.5 md:gap-1">
                <div
                  ref={menusRef}
                  className="flex items-center gap-0.5 md:gap-1"
                >
                  {/* Account */}
                  <div className="relative">
                    <button
                      className={`${headerBtn} ${openMenu === "account" ? "bg-black/10" : ""}`}
                      onClick={() => toggleMenu("account")}
                      aria-haspopup="menu"
                      aria-expanded={openMenu === "account"}
                    >
                      <User className="h-5 w-5 stroke-[2]" />
                      <span className="hidden md:inline">
                        {user ? user.firstName : "Account"}
                      </span>
                      <ChevronDown
                        className={`hidden h-4 w-4 transition-transform duration-200 md:block ${openMenu === "account" ? "rotate-180" : ""}`}
                      />
                    </button>

                    {openMenu === "account" && (
                      <div className={`${menuPanel} w-56`} role="menu">
                        {user ? (
                          <>
                            <Link
                              href="/account"
                              className={menuItem}
                              onClick={closeMenus}
                            >
                              <User className="h-4 w-4" />
                              My Account
                            </Link>
                            <Link
                              href="/account/orders"
                              className={menuItem}
                              onClick={closeMenus}
                            >
                              <Package className="h-4 w-4" />
                              Orders
                            </Link>
                            <Link
                              href="/account/wishlist"
                              className={menuItem}
                              onClick={closeMenus}
                            >
                              <Heart className="h-4 w-4" />
                              Wishlist
                            </Link>
                            <hr className="my-1 border-neutral-100" />
                            <button
                              onClick={() => {
                                logout();
                                closeMenus();
                              }}
                              className={`${menuItem} font-medium text-ig-red`}
                            >
                              <LogOut className="h-4 w-4" />
                              Sign Out
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="p-3">
                              <Link
                                href="/auth/login"
                                onClick={closeMenus}
                                className="flex h-10 items-center justify-center rounded-lg bg-ig-green text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-ig-green/90"
                              >
                                Sign In
                              </Link>
                            </div>
                            <hr className="border-neutral-100" />
                            <Link
                              href="/auth/register"
                              className={menuItem}
                              onClick={closeMenus}
                            >
                              <User className="h-4 w-4" />
                              Create Account
                            </Link>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Help */}
                  <div className="relative">
                    <button
                      className={`${headerBtn} ${openMenu === "help" ? "bg-black/10" : ""}`}
                      onClick={() => toggleMenu("help")}
                      aria-haspopup="menu"
                      aria-expanded={openMenu === "help"}
                    >
                      <HelpCircle className="h-5 w-5 stroke-[2]" />
                      <span className="hidden md:inline">Help</span>
                      <ChevronDown
                        className={`hidden h-4 w-4 transition-transform duration-200 md:block ${openMenu === "help" ? "rotate-180" : ""}`}
                      />
                    </button>

                    {openMenu === "help" && (
                      <div className={`${menuPanel} w-72`} role="menu">
                        {HELP_LINKS.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            className="w-full px-4 py-2 text-sm transition-colors hover:bg-neutral-100"
                            onClick={closeMenus}
                          >
                            {link.name}
                          </Link>
                        ))}

                        <hr className="mx-4 my-2 border-neutral-100" />

                        <div className="space-y-2 px-3 pb-2">
                          <Link
                            href="/chat"
                            onClick={closeMenus}
                            className="flex h-10 items-center justify-center gap-2 rounded-lg bg-ig-green text-sm font-bold text-white shadow-sm transition-colors hover:bg-ig-green/90"
                          >
                            <MessageSquare className="h-4 w-4 fill-white" />
                            Live Chat
                          </Link>
                          <Link
                            href="https://wa.me/yournumber"
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={closeMenus}
                            className="flex h-10 items-center justify-center gap-2 rounded-lg border border-[#25D366] bg-white text-sm font-bold text-[#25D366] transition-colors hover:bg-neutral-50"
                          >
                            <svg
                              className="h-5 w-5 fill-[#25D366]"
                              viewBox="0 0 24 24"
                            >
                              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397 0 11.966 0c3.179.001 6.169 1.24 8.413 3.488 2.245 2.248 3.481 5.239 3.481 8.42 0 6.607-5.337 11.954-11.966 11.954-2.001-.001-3.973-.5-5.74-1.455L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.742.002-2.602-1.01-5.05-2.85-6.892-1.84-1.842-4.29-2.856-6.891-2.858-5.44 0-9.863 4.37-9.867 9.743-.001 1.73.475 3.42 1.378 4.917l-.983 3.591 3.724-.969z" />
                            </svg>
                            WhatsApp
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* International requests */}
                <Link href="/orders/international" className={headerBtn}>
                  <Package className="h-5 w-5 stroke-[2]" />
                  <span className="hidden md:inline">Requests</span>
                  <CountBadge value={requestCount} />
                </Link>

                {/* Cart */}
                <Link href="/cart" className={headerBtn}>
                  <ShoppingCart className="h-5 w-5 stroke-[2]" />
                  <span className="hidden md:inline">Cart</span>
                  <CountBadge value={count} />
                </Link>
              </div>
            </div>

            {/* Mobile search */}
            <div className="mt-2 md:hidden">
              <SearchBar compact />
            </div>
          </div>
        </div>

        {/* Category nav (desktop) */}
        <nav
          aria-label="Main"
          className="hidden border-b border-neutral-200 bg-white md:block"
        >
          <div className="mx-auto max-w-7xl px-4">
            <ul className="scrollbar-hide flex items-center gap-1 overflow-x-auto">
              {NAV_LINKS.map((link) => {
                const Icon = link.icon;
                return (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className={`flex items-center gap-2 whitespace-nowrap text-[15px] font-medium transition-colors ${
                        link.highlight
                          ? "my-1.5 rounded-full bg-ig-green-light px-4 py-1.5 text-ig-green hover:bg-ig-green/20"
                          : "px-3 py-2.5 text-neutral-800 hover:text-ig-green"
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                      {link.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </header>

      {/* Mobile drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`fixed inset-0 z-50 transition-all duration-300 md:hidden ${
          mobileMenuOpen
            ? "visible opacity-100"
            : "pointer-events-none invisible opacity-0"
        }`}
      >
        <div
          className="absolute inset-0 bg-black/50"
          onClick={() => setMobileMenuOpen(false)}
        />

        <div
          className={`absolute bottom-0 left-0 top-0 flex w-72 max-w-[80vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-4">
            <span className="text-lg font-bold text-neutral-900">Menu</span>
            <button
              className="rounded-full p-1 transition-colors hover:bg-neutral-100"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-6 w-6 text-neutral-500" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-4 py-4">
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Shop
            </p>
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => {
                const Icon = link.icon;
                return (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-ig-green-light ${
                        link.highlight ? "text-ig-green" : "text-neutral-800"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {link.name}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 space-y-1 border-t border-border pt-4">
              <Link
                href="https://vendorcenter.sporttechies.com/"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-ig-green hover:bg-ig-green-light"
              >
                Sell on RunnerMKT
              </Link>
            </div>
          </nav>
        </div>
      </div>
    </>
  );
}
