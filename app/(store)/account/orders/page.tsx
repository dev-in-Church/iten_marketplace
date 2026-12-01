"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  ChevronDown,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  Phone,
  Truck,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { formatPrice } from "@/lib/products";
import api from "@/lib/api";

interface OrderItem {
  id: string;
  product_name: string;
  product_image: string | null;
  quantity: number;
  unit_price: string | number;
  total_price: string | number;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  subtotal: string | number;
  shipping_fee: string | number;
  total: string | number;
  currency?: string;
  payment_status: string;
  payment_method: string;
  shipping_address?: string | null;
  shipping_phone?: string | null;
  created_at: string;
  items?: OrderItem[];
}

type Notice = { orderId: string; tone: "success" | "error"; text: string };

const PAGE_SIZE = 10;
const MAX_POLLS = 12; // x 5s = 60s waiting for the M-Pesa result
const POLL_MS = 5000;

// States in which an order can still be paid or cancelled.
const PAYABLE = ["pending", "pending_payment", "payment_failed"];

const TABS = [
  { id: "all", label: "All", match: () => true },
  {
    id: "pay",
    label: "To pay",
    match: (o: Order) => PAYABLE.includes(o.status),
  },
  {
    id: "active",
    label: "In progress",
    match: (o: Order) =>
      ["confirmed", "processing", "shipped"].includes(o.status),
  },
  {
    id: "done",
    label: "Delivered",
    match: (o: Order) => o.status === "delivered",
  },
  {
    id: "cancelled",
    label: "Cancelled",
    match: (o: Order) => o.status === "cancelled",
  },
] as const;

const statusConfig: Record<
  string,
  { icon: React.ElementType; pill: string; label: string }
> = {
  pending: {
    icon: Clock,
    pill: "bg-amber-50 text-amber-700",
    label: "Pending",
  },
  pending_payment: {
    icon: Clock,
    pill: "bg-amber-50 text-amber-700",
    label: "Awaiting Payment",
  },
  payment_failed: {
    icon: AlertCircle,
    pill: "bg-ig-red-light text-ig-red",
    label: "Payment Failed",
  },
  confirmed: {
    icon: CheckCircle,
    pill: "bg-blue-50 text-blue-700",
    label: "Confirmed",
  },
  processing: {
    icon: Package,
    pill: "bg-blue-50 text-blue-700",
    label: "Processing",
  },
  shipped: {
    icon: Truck,
    pill: "bg-ig-green-light text-ig-green",
    label: "Shipped",
  },
  delivered: {
    icon: CheckCircle,
    pill: "bg-ig-green-light text-ig-green",
    label: "Delivered",
  },
  cancelled: {
    icon: XCircle,
    pill: "bg-ig-red-light text-ig-red",
    label: "Cancelled",
  },
};

const paymentLabel: Record<string, string> = {
  mpesa: "M-Pesa",
  card: "Card",
  cod: "Cash on delivery",
};

const card = "rounded-xl bg-white shadow-sm ring-1 ring-black/5";
const smallBtn =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

// 07xx / 01xx / +2547xx / 2541xx — spaces and dashes are ignored.
const isValidPhone = (value: string) =>
  /^(?:\+?254|0)[17]\d{8}$/.test(value.replace(/[\s-]/g, ""));

function OrderCard({
  order,
  defaultPhone,
  busy,
  polling,
  error,
  notice,
  onPayMpesa,
  onPayCard,
  onCancel,
}: {
  order: Order;
  defaultPhone: string;
  busy: boolean;
  polling: boolean;
  error: string;
  notice: Notice | null;
  onPayMpesa: (order: Order, phone: string) => void;
  onPayCard: (order: Order) => void;
  onCancel: (order: Order) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [phone, setPhone] = useState(defaultPhone);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const status = statusConfig[order.status] ?? statusConfig.pending;
  const StatusIcon = status.icon;
  const items = order.items ?? [];
  const itemCount = items.reduce((n, i) => n + (Number(i.quantity) || 0), 0);
  const currency = order.currency || "KES";
  const money = (n: string | number) => formatPrice(Number(n) || 0, currency);
  const shippingFee = Number(order.shipping_fee) || 0;

  const canPay =
    PAYABLE.includes(order.status) &&
    order.payment_status !== "paid" &&
    (order.payment_method === "mpesa" || order.payment_method === "card");
  const canCancel = PAYABLE.includes(order.status);

  return (
    <article className={`${card} p-4 md:p-5`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-neutral-900">
            Order #{order.order_number}
          </p>
          <p className="mt-0.5 text-xs text-neutral-500">
            Placed on{" "}
            {new Date(order.created_at).toLocaleDateString("en-KE", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${status.pill}`}
        >
          <StatusIcon className="h-3.5 w-3.5" />
          {status.label}
        </span>
      </div>

      {/* Items + total */}
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          {items.slice(0, 4).map((item) => (
            <div
              key={item.id}
              title={item.product_name}
              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-neutral-100 ring-1 ring-black/5"
            >
              {item.product_image && (
                <Image
                  src={item.product_image}
                  alt={item.product_name}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              )}
            </div>
          ))}
          {items.length > 4 && (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-xs font-semibold text-neutral-600">
              +{items.length - 4}
            </span>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs text-neutral-500">
            {itemCount} item{itemCount !== 1 ? "s" : ""}
          </p>
          <p className="text-lg font-bold text-neutral-900">
            {money(order.total)}
          </p>
        </div>
      </div>

      {/* Result of a payment started from this page */}
      {notice && (
        <p
          role="status"
          className={`mt-4 rounded-lg p-3 text-sm ${
            notice.tone === "success"
              ? "bg-ig-green-light text-ig-green"
              : "bg-ig-red-light text-ig-red"
          }`}
        >
          {notice.text}
        </p>
      )}

      {/* Waiting for the M-Pesa PIN */}
      {polling && (
        <div className="mt-4 flex items-start gap-3 rounded-lg bg-amber-50 p-3">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-800">
              Check your phone
            </p>
            <p className="mt-0.5 text-xs text-amber-700">
              Enter your M-Pesa PIN to complete the payment. We&apos;ll update
              this order as soon as it&apos;s confirmed.
            </p>
          </div>
        </div>
      )}

      {!polling && order.status === "payment_failed" && (
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-ig-red-light p-3 text-sm text-ig-red">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          Your payment was not completed. You can try again below.
        </p>
      )}

      {!polling && order.status === "pending_payment" && (
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          Waiting for payment. If you missed the M-Pesa prompt, you can send a
          new one below.
        </p>
      )}

      {/* Pay panel (M-Pesa) */}
      {!polling && showPay && order.payment_method === "mpesa" && (
        <div className="mt-4 rounded-lg bg-ig-green-light p-4">
          <label
            htmlFor={`phone-${order.id}`}
            className="mb-1.5 block text-sm font-medium text-neutral-800"
          >
            M-Pesa phone number
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                id={`phone-${order.id}`}
                type="tel"
                placeholder="0712 345 678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 w-full rounded-lg border border-neutral-300 bg-white pl-10 pr-3 text-sm outline-none focus:border-ig-green"
              />
            </div>
            <button
              onClick={() => onPayMpesa(order, phone)}
              disabled={busy}
              className={`${smallBtn} bg-ig-green text-white hover:bg-ig-green/90`}
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Send M-Pesa prompt
            </button>
          </div>
          {error && <p className="mt-2 text-xs text-ig-red">{error}</p>}
        </div>
      )}

      {!polling && error && !showPay && (
        <p className="mt-3 text-xs text-ig-red">{error}</p>
      )}

      {/* Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
        <button
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ig-green hover:underline"
        >
          {expanded ? "Hide details" : "View details"}
          <ChevronDown
            className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {canCancel && !polling && !confirmCancel && (
            <button
              onClick={() => setConfirmCancel(true)}
              className={`${smallBtn} border border-neutral-300 text-neutral-700 hover:border-ig-red hover:text-ig-red`}
            >
              Cancel order
            </button>
          )}
          {confirmCancel && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-neutral-600">Cancel this order?</span>
              <button
                onClick={() => {
                  setConfirmCancel(false);
                  onCancel(order);
                }}
                disabled={busy}
                className="font-semibold text-ig-red hover:underline"
              >
                Yes, cancel
              </button>
              <button
                onClick={() => setConfirmCancel(false)}
                className="font-semibold text-neutral-600 hover:underline"
              >
                Keep it
              </button>
            </div>
          )}

          {canPay && !polling && order.payment_method === "mpesa" && (
            <button
              onClick={() => setShowPay((v) => !v)}
              className={`${smallBtn} bg-ig-green text-white hover:bg-ig-green/90`}
            >
              {order.status === "payment_failed" ? "Retry payment" : "Pay now"}
            </button>
          )}
          {canPay && !polling && order.payment_method === "card" && (
            <button
              onClick={() => onPayCard(order)}
              disabled={busy}
              className={`${smallBtn} bg-ig-green text-white hover:bg-ig-green/90`}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              Pay with card
            </button>
          )}
        </div>
      </div>

      {/* Details */}
      {expanded && (
        <div className="mt-4 space-y-4 border-t border-neutral-100 pt-4 text-sm">
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                  {item.product_image && (
                    <Image
                      src={item.product_image}
                      alt=""
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-medium text-neutral-900">
                    {item.product_name}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {item.quantity} × {money(item.unit_price)}
                  </p>
                </div>
                <p className="shrink-0 font-semibold text-neutral-900">
                  {money(item.total_price)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="space-y-1.5 rounded-lg bg-neutral-50 p-3">
            <div className="flex justify-between">
              <dt className="text-neutral-600">Subtotal</dt>
              <dd className="font-medium text-neutral-900">
                {money(order.subtotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-600">Delivery</dt>
              <dd className="font-medium text-neutral-900">
                {shippingFee === 0 ? "Free" : money(shippingFee)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-1.5">
              <dt className="font-bold text-neutral-900">Total</dt>
              <dd className="font-bold text-neutral-900">
                {money(order.total)}
              </dd>
            </div>
          </dl>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-neutral-50 p-3">
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-neutral-500">
                Delivery
              </p>
              {order.shipping_address && (
                <p className="flex items-start gap-1.5 text-neutral-800">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                  {order.shipping_address}
                </p>
              )}
              {order.shipping_phone && (
                <p className="mt-1 flex items-center gap-1.5 text-neutral-600">
                  <Phone className="h-4 w-4 shrink-0 text-ig-green" />
                  {order.shipping_phone}
                </p>
              )}
            </div>
            <div className="rounded-lg bg-neutral-50 p-3">
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-neutral-500">
                Payment
              </p>
              <p className="text-neutral-800">
                {paymentLabel[order.payment_method] ?? order.payment_method}
              </p>
              <p
                className={`mt-1 text-xs font-semibold ${
                  order.payment_status === "paid"
                    ? "text-green-700"
                    : "text-neutral-500"
                }`}
              >
                {order.payment_status === "paid"
                  ? "Paid"
                  : order.payment_method === "cod"
                    ? "Pay on delivery"
                    : "Unpaid"}
              </p>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");

  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{
    orderId: string;
    text: string;
  } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  // An M-Pesa prompt we're waiting on
  const [payment, setPayment] = useState<{
    orderId: string;
    checkoutRequestId: string;
    count: number;
  } | null>(null);

  useEffect(() => {
    if (!authLoading && !user)
      router.push("/auth/login?redirect=/account/orders");
  }, [user, authLoading, router]);

  const loadPage = useCallback(async (nextPage: number) => {
    const data = await api.get<{ orders: Order[]; total: number }>(
      "/api/orders",
      { page: String(nextPage), limit: String(PAGE_SIZE) },
    );
    return data;
  }, []);

  const loadFirstPage = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const data = await loadPage(1);
      setOrders(data.orders ?? []);
      setTotal(data.total ?? data.orders?.length ?? 0);
      setPage(1);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [loadPage]);

  useEffect(() => {
    if (user) loadFirstPage();
  }, [user, loadFirstPage]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await loadPage(page + 1);
      setOrders((prev) => [...prev, ...(data.orders ?? [])]);
      setPage((p) => p + 1);
    } catch {
      /* keep what we have; the button stays so they can try again */
    } finally {
      setLoadingMore(false);
    }
  };

  const patchOrder = (id: string, changes: Partial<Order>) =>
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, ...changes } : o)),
    );

  // Poll the M-Pesa result for the prompt we just sent.
  useEffect(() => {
    if (!payment) return;

    if (payment.count >= MAX_POLLS) {
      patchOrder(payment.orderId, { status: "payment_failed" });
      setNotice({
        orderId: payment.orderId,
        tone: "error",
        text: "We didn't get a payment confirmation. If you already paid, this order will update shortly — otherwise you can try again.",
      });
      setPayment(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get<{ status: string }>(
          `/api/mpesa/status/${payment.checkoutRequestId}`,
        );
        if (res.status === "completed") {
          patchOrder(payment.orderId, {
            status: "confirmed",
            payment_status: "paid",
          });
          setNotice({
            orderId: payment.orderId,
            tone: "success",
            text: "Payment received. Your order is confirmed!",
          });
          setPayment(null);
        } else if (
          ["failed", "cancelled", "insufficient_funds"].includes(res.status)
        ) {
          patchOrder(payment.orderId, { status: "payment_failed" });
          setNotice({
            orderId: payment.orderId,
            tone: "error",
            text: "The payment wasn't completed. You can try again.",
          });
          setPayment(null);
        } else {
          setPayment((p) => (p ? { ...p, count: p.count + 1 } : p));
        }
      } catch {
        setPayment((p) => (p ? { ...p, count: p.count + 1 } : p));
      }
    }, POLL_MS);

    return () => clearTimeout(timer);
  }, [payment]);

  const handlePayMpesa = async (order: Order, phone: string) => {
    if (!isValidPhone(phone)) {
      setActionError({
        orderId: order.id,
        text: "Please enter a valid M-Pesa number, e.g. 0712 345 678",
      });
      return;
    }
    setActionError(null);
    setNotice(null);
    setBusyOrderId(order.id);
    try {
      const res = await api.post<{ checkoutRequestId: string }>(
        "/api/mpesa/order-payment",
        { orderId: order.id, phone },
      );
      patchOrder(order.id, { status: "pending_payment" });
      setPayment({
        orderId: order.id,
        checkoutRequestId: res.checkoutRequestId,
        count: 0,
      });
    } catch (err) {
      setActionError({
        orderId: order.id,
        text: err instanceof Error ? err.message : "Failed to send the prompt.",
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handlePayCard = async (order: Order) => {
    setActionError(null);
    setNotice(null);
    setBusyOrderId(order.id);
    try {
      const res = await api.post<{ data?: { authorizationUrl?: string } }>(
        "/api/payments/paystack-init",
        { orderId: order.id },
      );
      const url = res.data?.authorizationUrl;
      if (!url) throw new Error("Could not start the card payment.");
      localStorage.setItem("pending_order_id", order.id);
      window.location.href = url;
    } catch (err) {
      setActionError({
        orderId: order.id,
        text:
          err instanceof Error
            ? err.message
            : "Could not start the card payment.",
      });
      setBusyOrderId(null);
    }
  };

  const handleCancel = async (order: Order) => {
    setActionError(null);
    setNotice(null);
    setBusyOrderId(order.id);
    try {
      await api.put(`/api/orders/${order.id}/cancel`);
      patchOrder(order.id, { status: "cancelled" });
    } catch (err) {
      setActionError({
        orderId: order.id,
        text:
          err instanceof Error ? err.message : "Could not cancel the order.",
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  if (authLoading || !user) return null;

  const activeTab = TABS.find((t) => t.id === tab) ?? TABS[0];
  const visible = orders.filter(activeTab.match);

  return (
    <div className="min-h-screen bg-secondary/30 pb-12 lg:px-8">
      <div className="mx-auto max-w-4xl px-2 py-4 md:px-4 md:py-6">
        <Link
          href="/account"
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ig-green hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Account
        </Link>

        <h1 className="mb-4 text-xl font-bold text-neutral-900 md:text-2xl">
          My Orders
          {!loading && !loadError && total > 0 && (
            <span className="ml-2 text-sm font-normal text-neutral-500">
              ({total})
            </span>
          )}
        </h1>

        {/* Filter tabs */}
        {!loading && !loadError && orders.length > 0 && (
          <div className="scrollbar-hide -mx-2 mb-4 flex gap-2 overflow-x-auto px-2 md:mx-0 md:px-0">
            {TABS.map((t) => {
              const count = orders.filter(t.match).length;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  aria-pressed={active}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-ig-green text-white"
                      : "bg-white text-neutral-700 ring-1 ring-black/10 hover:ring-ig-green"
                  }`}
                >
                  {t.label}
                  {t.id !== "all" && count > 0 && (
                    <span
                      className={`rounded-full px-1.5 text-xs ${
                        active ? "bg-white/25" : "bg-neutral-100"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className={`${card} animate-pulse p-5`}>
                <div className="mb-3 h-4 w-1/3 rounded bg-neutral-200" />
                <div className="mb-4 h-3 w-1/2 rounded bg-neutral-200" />
                <div className="flex gap-2">
                  <div className="h-14 w-14 rounded-lg bg-neutral-100" />
                  <div className="h-14 w-14 rounded-lg bg-neutral-100" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className={`${card} px-4 py-14 text-center`}>
            <p className="mb-1 text-lg font-semibold text-neutral-900">
              Couldn&apos;t load your orders
            </p>
            <p className="mb-4 text-sm text-neutral-500">
              Check your connection and try again.
            </p>
            <button
              onClick={loadFirstPage}
              className="h-10 rounded-full bg-ig-green px-6 text-sm font-semibold text-white hover:bg-ig-green/90"
            >
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className={`${card} px-4 py-14 text-center`}>
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-ig-green-light">
              <Package className="h-9 w-9 text-ig-green" />
            </div>
            <h2 className="mb-1 text-lg font-bold text-neutral-900">
              No orders yet
            </h2>
            <p className="mb-5 text-neutral-500">
              When you place your first order, it will appear here.
            </p>
            <Link
              href="/products"
              className="inline-flex h-11 items-center rounded-full bg-ig-green px-6 text-sm font-semibold text-white hover:bg-ig-green/90"
            >
              Shop Now
            </Link>
          </div>
        ) : visible.length === 0 ? (
          <div className={`${card} px-4 py-12 text-center`}>
            <p className="mb-3 text-neutral-600">
              No orders in &ldquo;{activeTab.label}&rdquo;.
            </p>
            <button
              onClick={() => setTab("all")}
              className="text-sm font-semibold text-ig-green hover:underline"
            >
              Show all orders
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {visible.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                defaultPhone={user.phone || order.shipping_phone || ""}
                busy={busyOrderId === order.id}
                polling={payment?.orderId === order.id}
                error={
                  actionError?.orderId === order.id ? actionError.text : ""
                }
                notice={notice?.orderId === order.id ? notice : null}
                onPayMpesa={handlePayMpesa}
                onPayCard={handlePayCard}
                onCancel={handleCancel}
              />
            ))}

            {orders.length < total && (
              <div className="pt-2 text-center">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-neutral-300 bg-white px-6 text-sm font-semibold text-neutral-800 transition-colors hover:border-ig-green hover:text-ig-green disabled:opacity-50"
                >
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                  Load more orders
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
