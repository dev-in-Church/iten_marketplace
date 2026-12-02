"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Clock,
  Globe,
  Heart,
  HelpCircle,
  LogOut,
  Package,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { formatPrice } from "@/lib/products";
import { OrderStatusBadge } from "@/components/account/order-status-badge";
import api from "@/lib/api";

interface OrderSummary {
  id: string;
  order_number: string;
  status: string;
  total: string | number;
  currency?: string;
  payment_status: string;
  payment_method: string;
  created_at: string;
}

type MenuItem = {
  href: string;
  icon: LucideIcon;
  label: string;
  desc: string;
  /** false = the page doesn't exist yet; shown as "Coming soon" instead of a link that 404s. */
  ready: boolean;
};

// Flip `ready` to true once the page exists.
const MENU: MenuItem[] = [
  {
    href: "/account/orders",
    icon: Package,
    label: "My Orders",
    desc: "Track and manage your orders",
    ready: true,
  },
  {
    href: "/orders/international",
    icon: Globe,
    label: "International Requests",
    desc: "Items you've requested from abroad",
    ready: true,
  },
  {
    href: "/account/wishlist",
    icon: Heart,
    label: "Wishlist",
    desc: "Products you have saved",
    ready: false,
  },
  {
    href: "/account/profile",
    icon: Settings,
    label: "Profile Settings",
    desc: "Update your personal info",
    ready: false,
  },
  {
    href: "/help",
    icon: HelpCircle,
    label: "Help Center",
    desc: "Delivery, payments and returns",
    ready: true,
  },
];

const PAYABLE = ["pending", "pending_payment", "payment_failed"];

const card = "rounded-xl bg-white shadow-sm ring-1 ring-black/5";

export default function AccountPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const signingOut = useRef(false);
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [ordersFailed, setOrdersFailed] = useState(false);

  useEffect(() => {
    if (!loading && !user && !signingOut.current) {
      router.push("/auth/login?redirect=/account");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api
      .get<{ orders: OrderSummary[] }>("/api/orders", {
        page: "1",
        limit: "10",
      })
      .then((data) => {
        if (!cancelled) setOrders(data.orders ?? []);
      })
      .catch(() => {
        if (!cancelled) setOrdersFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSignOut = async () => {
    signingOut.current = true;
    await logout();
    router.push("/");
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-secondary/30 lg:px-8">
        <div className="mx-auto max-w-4xl animate-pulse space-y-4 px-2 py-4 md:px-4 md:py-6">
          <div className="h-24 rounded-xl bg-white ring-1 ring-black/5" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-28 rounded-xl bg-white ring-1 ring-black/5" />
            <div className="h-28 rounded-xl bg-white ring-1 ring-black/5" />
          </div>
        </div>
      </div>
    );
  }

  const initials =
    `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() ||
    "U";

  const toPay = (orders ?? []).filter(
    (o) =>
      PAYABLE.includes(o.status) &&
      o.payment_status !== "paid" &&
      (o.payment_method === "mpesa" || o.payment_method === "card"),
  ).length;

  return (
    <div className="min-h-screen bg-secondary/30 pb-12 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-4 px-2 py-4 md:px-4 md:py-6">
        {/* Profile */}
        <div className={`${card} flex items-center gap-4 p-4 md:p-6`}>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ig-green text-xl font-bold text-white md:h-16 md:w-16">
            {initials}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-neutral-900 md:text-xl">
              {user.firstName} {user.lastName}
            </h1>
            <p className="truncate text-sm text-neutral-500">{user.email}</p>
            {user.phone && (
              <p className="truncate text-sm text-neutral-500">{user.phone}</p>
            )}
          </div>
        </div>

        {/* Needs attention */}
        {toPay > 0 && (
          <Link
            href="/account/orders"
            className="flex items-center gap-3 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200 transition-colors hover:bg-amber-100"
          >
            <Clock className="h-5 w-5 shrink-0 text-amber-600" />
            <p className="min-w-0 flex-1 text-sm font-medium text-amber-900">
              You have {toPay} order{toPay !== 1 ? "s" : ""} waiting for
              payment.
            </p>
            <span className="shrink-0 text-sm font-semibold text-amber-800">
              Pay now
            </span>
          </Link>
        )}

        {/* Menu */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MENU.map((item) => {
            const Icon = item.icon;
            const body = (
              <>
                <div className="mb-3 flex items-start justify-between">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full ${
                      item.ready
                        ? "bg-ig-green-light text-ig-green"
                        : "bg-neutral-100 text-neutral-400"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  {item.ready &&
                    item.href === "/account/orders" &&
                    toPay > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                        {toPay} to pay
                      </span>
                    )}
                  {!item.ready && (
                    <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-500">
                      Coming soon
                    </span>
                  )}
                </div>
                <h2
                  className={`font-semibold ${item.ready ? "text-neutral-900 group-hover:text-ig-green" : "text-neutral-500"} transition-colors`}
                >
                  {item.label}
                </h2>
                <p className="mt-1 text-xs text-neutral-500">{item.desc}</p>
              </>
            );

            return item.ready ? (
              <Link
                key={item.href}
                href={item.href}
                className={`${card} group p-4 transition-shadow hover:shadow-lg md:p-5`}
              >
                {body}
              </Link>
            ) : (
              <div
                key={item.href}
                aria-disabled
                className={`${card} cursor-not-allowed p-4 opacity-70 md:p-5`}
              >
                {body}
              </div>
            );
          })}
        </div>

        {/* Recent orders */}
        <section className={`${card} p-4 md:p-5`}>
          <div className="mb-3 flex items-center justify-between border-b border-neutral-200 pb-2">
            <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-900">
              Recent Orders
            </h2>
            <Link
              href="/account/orders"
              className="text-sm font-semibold text-ig-green hover:underline"
            >
              View all
            </Link>
          </div>

          {ordersFailed ? (
            <p className="py-4 text-sm text-neutral-500">
              Couldn&apos;t load your orders right now.
            </p>
          ) : orders === null ? (
            <div className="animate-pulse space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-12 rounded-lg bg-neutral-100" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="py-6 text-center">
              <p className="mb-3 text-sm text-neutral-500">
                You haven&apos;t placed any orders yet.
              </p>
              <Link
                href="/products"
                className="inline-flex h-10 items-center rounded-full bg-ig-green px-5 text-sm font-semibold text-white hover:bg-ig-green/90"
              >
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {orders.slice(0, 3).map((order) => (
                <li key={order.id}>
                  <Link
                    href="/account/orders"
                    className="flex items-center gap-3 py-3 transition-colors hover:text-ig-green"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-neutral-900">
                        Order #{order.order_number}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {new Date(order.created_at).toLocaleDateString(
                          "en-KE",
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          },
                        )}{" "}
                        ·{" "}
                        {formatPrice(
                          Number(order.total) || 0,
                          order.currency || "KES",
                        )}
                      </p>
                    </div>
                    <OrderStatusBadge status={order.status} />
                    <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <button
          onClick={handleSignOut}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-ig-red px-5 text-sm font-semibold text-ig-red transition-colors hover:bg-ig-red-light"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
