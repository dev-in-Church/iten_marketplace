"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Check,
  CreditCard,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  ShoppingBag,
  Store,
  Truck,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import {
  ITEN_DELIVERY_AREAS,
  PAYMENT_OPTIONS,
  PICKUP_STATION,
  type DeliveryArea,
  type PaymentMethod,
} from "@/lib/delivery-data";
import { formatPrice } from "@/lib/products";
import { DELIVERY_FEE, PICKUP_FEE } from "@/lib/store-config";
import { useLiveStock } from "@/hooks/use-live-stock";
import api from "@/lib/api";

type Step = "details" | "payment" | "processing" | "failed" | "success";
type Method = "" | "door" | "pickup";

const MAX_POLLS = 12; // x 5s = 60s of waiting for the M-Pesa result
const POLL_MS = 5000;

const card = "rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 md:p-6";
const inputClass =
  "h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none transition-colors focus:border-ig-green";
const labelClass = "mb-1.5 block text-sm font-medium text-neutral-800";
const primaryBtn =
  "flex h-12 items-center justify-center gap-2 rounded-lg bg-ig-green text-base font-bold text-white shadow-sm transition-colors hover:bg-ig-green/90 disabled:cursor-not-allowed disabled:bg-neutral-300";
const secondaryBtn =
  "flex h-12 items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 text-sm font-semibold text-neutral-800 transition-colors hover:border-ig-green hover:text-ig-green";

const money = (n: number) => formatPrice(n, "KES");

// 07xx / 01xx / +2547xx / 2541xx — spaces and dashes are ignored.
const isValidPhone = (value: string) =>
  /^(?:\+?254|0)[17]\d{8}$/.test(value.replace(/[\s-]/g, ""));

// The pickup station may or may not be in ITEN_DELIVERY_AREAS depending on
// how delivery-data is written, so always treat it as its own option.
const pickupArea = PICKUP_STATION as unknown as DeliveryArea;

/** Centered card used for the processing / failed / success screens. */
function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-secondary/30 px-2 py-6 md:py-10 lg:px-8">
      <div className="mx-auto max-w-xl rounded-xl bg-white p-6 text-center shadow-sm ring-1 ring-black/5 md:p-10">
        {children}
      </div>
    </div>
  );
}

function Steps({ current }: { current: "details" | "payment" }) {
  const steps = [
    { id: "details", label: "Delivery" },
    { id: "payment", label: "Payment" },
  ] as const;

  return (
    <ol className="mb-4 flex items-center gap-3 text-sm">
      {steps.map((s, i) => {
        const done = current === "payment" && s.id === "details";
        const active = current === s.id;
        return (
          <li key={s.id} className="flex items-center gap-3">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                done || active
                  ? "bg-ig-green text-white"
                  : "bg-neutral-200 text-neutral-500"
              }`}
            >
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span
              className={
                active ? "font-semibold text-neutral-900" : "text-neutral-500"
              }
            >
              {s.label}
            </span>
            {i < steps.length - 1 && (
              <span className="h-px w-8 bg-neutral-300 md:w-14" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function MethodOption({
  active,
  onClick,
  icon,
  title,
  price,
  free = false,
  description,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  title: string;
  price: string;
  free?: boolean;
  description: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-colors ${
        active
          ? "border-ig-green bg-ig-green-light"
          : "border-neutral-200 bg-white hover:border-ig-green/50"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          active ? "bg-ig-green text-white" : "bg-neutral-100 text-neutral-700"
        }`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="font-semibold text-neutral-900">{title}</span>
          <span
            className={`text-sm font-bold ${free ? "text-green-700" : "text-neutral-900"}`}
          >
            {price}
          </span>
        </span>
        <span className="mt-0.5 block text-xs text-neutral-600">
          {description}
        </span>
      </span>
    </button>
  );
}

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, clearCart } = useCart();
  const stock = useLiveStock(items);

  const [step, setStep] = useState<Step>("details");
  const [method, setMethod] = useState<Method>("");
  const [selectedArea, setSelectedArea] = useState("");
  const [additionalAddress, setAdditionalAddress] = useState("");
  const [phone, setPhone] = useState(user?.phone || "");
  const [mpesaPhone, setMpesaPhone] = useState(user?.phone || "");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("mpesa");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [checkoutRequestId, setCheckoutRequestId] = useState<string | null>(
    null,
  );
  const [paymentStatus, setPaymentStatus] = useState("pending");
  const [pollingCount, setPollingCount] = useState(0);
  const [error, setError] = useState("");

  // The user object can arrive after first render — fill the phone fields
  // once it does, without overwriting anything already typed.
  useEffect(() => {
    if (!user?.phone) return;
    setPhone((p) => p || user.phone);
    setMpesaPhone((p) => p || user.phone);
  }, [user?.phone]);

  const doorAreas = useMemo(
    () =>
      ITEN_DELIVERY_AREAS.filter(
        (a) => a.type !== "pickup" && a.id !== PICKUP_STATION.id,
      ),
    [],
  );

  const areaGroups = useMemo(
    () =>
      [
        {
          label: "Town Center",
          items: doorAreas.filter((a) => a.type === "center"),
        },
        {
          label: "Training Camps",
          items: doorAreas.filter((a) => a.type === "camp"),
        },
        {
          label: "Estates & Other Areas",
          items: doorAreas.filter((a) => a.type === "estate"),
        },
        {
          label: "Other areas",
          items: doorAreas.filter(
            (a) => !["center", "camp", "estate"].includes(a.type),
          ),
        },
      ].filter((g) => g.items.length > 0),
    [doorAreas],
  );

  const selectedDoorArea = doorAreas.find((a) => a.id === selectedArea);

  // Cart maths done here with real numbers (prices can arrive as strings).
  const subtotal = items.reduce(
    (sum, i) => sum + Number(i.price) * i.quantity,
    0,
  );
  // No free delivery: door delivery costs DELIVERY_FEE; pickup is free.
  // The backend must apply the same rule — this is only what we display.
  const deliveryFee = method === "door" ? DELIVERY_FEE : PICKUP_FEE;
  const total = subtotal + deliveryFee;

  const stockProblems = items.filter((i) => {
    const available = stock[i.slug];
    return available !== undefined && i.quantity > available;
  });

  // Returning from Paystack
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatusParam = urlParams.get("payment");
    const reference = urlParams.get("reference");
    const orderIdParam = urlParams.get("orderId");

    if (paymentStatusParam === "success" && reference) {
      clearCart();
      setStep("success");
      window.history.replaceState({}, "", "/checkout");
    } else if (paymentStatusParam === "failed") {
      setError("Payment failed. Please try again.");
      setStep("payment");
      window.history.replaceState({}, "", "/checkout");
    } else if (orderIdParam && reference) {
      const verifyPayment = async () => {
        setVerifying(true);
        try {
          // The API answers { status: true, success: true, ... } — there is
          // no nested `data`, so checking verifyRes.data?.status always failed.
          const verifyRes = await api.get<{
            status?: boolean;
            success?: boolean;
          }>(
            `/api/payments/paystack-verify?reference=${encodeURIComponent(reference)}&orderId=${encodeURIComponent(orderIdParam)}`,
          );
          if (verifyRes.status || verifyRes.success) {
            clearCart();
            setStep("success");
          } else {
            setError("Payment verification failed. Please try again.");
            setStep("payment");
          }
        } catch (err) {
          console.error("Verification error:", err);
          setError("Payment verification failed. Please contact support.");
          setStep("payment");
        } finally {
          setVerifying(false);
          window.history.replaceState({}, "", "/checkout");
        }
      };
      verifyPayment();
    }
  }, [clearCart]);

  // Poll for the M-Pesa result
  const pollPaymentStatus = useCallback(async () => {
    if (!checkoutRequestId || paymentStatus !== "pending") return;

    try {
      const result = await api.get<{ status: string; orderStatus?: string }>(
        `/api/mpesa/status/${checkoutRequestId}`,
      );

      if (result.status === "completed") {
        setPaymentStatus("completed");
        clearCart();
        setStep("success");
        setLoading(false);
      } else if (result.status === "failed" || result.status === "cancelled") {
        setPaymentStatus("failed");
        setStep("failed");
        setLoading(false);
      } else {
        setPollingCount((prev) => prev + 1);
      }
    } catch {
      setPollingCount((prev) => prev + 1);
    }
  }, [checkoutRequestId, paymentStatus, clearCart]);

  useEffect(() => {
    if (
      step === "processing" &&
      paymentMethod === "mpesa" &&
      checkoutRequestId &&
      pollingCount < MAX_POLLS
    ) {
      const timer = setTimeout(pollPaymentStatus, POLL_MS);
      return () => clearTimeout(timer);
    }
  }, [step, paymentMethod, checkoutRequestId, pollingCount, pollPaymentStatus]);

  // Don't spin forever: after the last poll, move to the "failed" screen,
  // which offers a retry and explains the order is saved.
  useEffect(() => {
    if (
      step === "processing" &&
      paymentMethod === "mpesa" &&
      checkoutRequestId &&
      pollingCount >= MAX_POLLS
    ) {
      setPaymentStatus("failed");
      setLoading(false);
      setStep("failed");
    }
  }, [step, paymentMethod, checkoutRequestId, pollingCount]);

  if (verifying) {
    return (
      <Screen>
        <Loader2 className="mx-auto mb-5 h-14 w-14 animate-spin text-ig-green" />
        <h1 className="text-xl font-bold text-neutral-900">
          Confirming your payment…
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Please don&apos;t close this page.
        </p>
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen>
        <h1 className="mb-2 text-2xl font-bold text-neutral-900">
          Please Sign In
        </h1>
        <p className="mb-5 text-neutral-500">
          You need to be signed in to checkout.
        </p>
        <Link
          href="/auth/login?redirect=/checkout"
          className={`${primaryBtn} mx-auto w-48`}
        >
          Sign In
        </Link>
      </Screen>
    );
  }

  if (
    items.length === 0 &&
    step !== "success" &&
    step !== "failed" &&
    step !== "processing"
  ) {
    return (
      <Screen>
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-ig-green-light">
          <ShoppingBag className="h-9 w-9 text-ig-green" />
        </div>
        <h1 className="mb-1 text-2xl font-bold text-neutral-900">
          No items to checkout
        </h1>
        <p className="mb-5 text-neutral-500">
          Add some items to your cart first.
        </p>
        <Link href="/products" className={`${primaryBtn} mx-auto w-56`}>
          Browse Products
        </Link>
      </Screen>
    );
  }

  const handleContinueToPayment = () => {
    setError("");
    if (stockProblems.length > 0) {
      setError(
        "Some items in your cart are no longer available in that quantity.",
      );
      return;
    }
    if (!method) {
      setError("Please choose how you want to receive your order");
      return;
    }
    if (method === "door" && !selectedArea) {
      setError("Please select your delivery area");
      return;
    }
    if (!isValidPhone(phone)) {
      setError("Please enter a valid phone number, e.g. 0712 345 678");
      return;
    }
    setStep("payment");
  };

  const handlePayment = async () => {
    setError("");

    if (paymentMethod === "mpesa" && !isValidPhone(mpesaPhone)) {
      setError("Please enter a valid M-Pesa phone number, e.g. 0712 345 678");
      return;
    }
    const option = PAYMENT_OPTIONS.find((o) => o.id === paymentMethod);
    if (option?.maxOrder && total > option.maxOrder) {
      setError(
        `${option.name} is limited to orders up to ${money(option.maxOrder)}`,
      );
      return;
    }

    setLoading(true);
    setPollingCount(0);
    setPaymentStatus("pending");

    try {
      const shippingAddress =
        method === "pickup"
          ? `Pickup: ${pickupArea.name} - ${pickupArea.description}`
          : `${selectedDoorArea?.name ?? ""}${additionalAddress ? `, ${additionalAddress}` : ""}`;

      const orderData = await api.post<{
        order: { id: string; order_number: string };
      }>("/api/orders", {
        shippingAddress,
        shippingPhone: phone,
        paymentMethod,
        deliveryAreaId: method === "pickup" ? PICKUP_STATION.id : selectedArea,
      });

      setOrderId(orderData.order.id);
      setOrderNumber(orderData.order.order_number);
      setStep("processing");

      if (paymentMethod === "mpesa") {
        const mpesaData = await api.post<{ checkoutRequestId: string }>(
          "/api/mpesa/order-payment",
          { orderId: orderData.order.id, phone: mpesaPhone },
        );
        setCheckoutRequestId(mpesaData.checkoutRequestId);
      } else if (paymentMethod === "card") {
        const paystackData = await api.post<{
          status: boolean;
          data: {
            reference: string;
            authorizationUrl: string;
            accessCode: string;
          };
        }>("/api/payments/paystack-init", { orderId: orderData.order.id });

        if (paystackData.data?.authorizationUrl) {
          localStorage.setItem("pending_order_id", orderData.order.id);
          window.location.href = paystackData.data.authorizationUrl;
        } else {
          throw new Error("Failed to initialize Paystack payment");
        }
      } else if (paymentMethod === "cod") {
        setTimeout(() => {
          clearCart();
          setStep("success");
          setLoading(false);
        }, 1500);
      }
    } catch (err: unknown) {
      console.error("handlePayment error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to process order. Please try again.",
      );
      setStep("payment");
      setLoading(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!orderId) return;

    setError("");
    setLoading(true);
    setPollingCount(0);
    setPaymentStatus("pending");
    setStep("processing");

    try {
      const mpesaData = await api.post<{ checkoutRequestId: string }>(
        "/api/mpesa/retry-payment",
        { orderId, phone: mpesaPhone },
      );
      setCheckoutRequestId(mpesaData.checkoutRequestId);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to retry payment.");
      setStep("failed");
      setLoading(false);
    }
  };

  if (step === "success") {
    return (
      <Screen>
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-ig-green-light">
          <Check className="h-10 w-10 text-ig-green" />
        </div>
        <h1 className="mb-2 text-2xl font-bold text-neutral-900">
          Order placed successfully!
        </h1>
        <p className="mb-2 text-neutral-600">
          Order #{orderNumber || orderId?.slice(0, 8)} has been confirmed.
        </p>
        <p className="mb-6 text-sm text-neutral-500">
          {paymentMethod === "mpesa" && "Payment received via M-Pesa."}
          {paymentMethod === "card" &&
            "Your card has been charged successfully."}
          {paymentMethod === "cod" &&
            "Please have cash ready when your order arrives."}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/account/orders" className={`${primaryBtn} sm:px-8`}>
            View Orders
          </Link>
          <Link href="/products" className={secondaryBtn}>
            Continue Shopping
          </Link>
        </div>
      </Screen>
    );
  }

  if (step === "failed") {
    return (
      <Screen>
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-ig-red-light">
          <X className="h-10 w-10 text-ig-red" />
        </div>
        <h1 className="mb-2 text-2xl font-bold text-neutral-900">
          Payment not confirmed
        </h1>
        <p className="mb-2 text-neutral-600">
          We didn&apos;t get an M-Pesa confirmation. This could be due to:
        </p>
        <ul className="mb-5 space-y-1 text-sm text-neutral-500">
          <li>Cancelled transaction</li>
          <li>Insufficient M-Pesa balance</li>
          <li>Wrong PIN entered</li>
          <li>Timeout</li>
        </ul>
        <div className="mx-auto mb-5 max-w-sm rounded-lg bg-neutral-50 p-4 text-left">
          <label className={labelClass} htmlFor="retry-phone">
            M-Pesa phone number
          </label>
          <input
            id="retry-phone"
            type="tel"
            placeholder="0712 345 678"
            value={mpesaPhone}
            onChange={(e) => setMpesaPhone(e.target.value)}
            className={inputClass}
          />
        </div>
        {error && <p className="mb-4 text-sm text-ig-red">{error}</p>}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            onClick={handleRetryPayment}
            disabled={loading}
            className={`${primaryBtn} sm:px-8`}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Retry Payment
          </button>
          <Link href="/account/orders" className={secondaryBtn}>
            View Orders
          </Link>
        </div>
        <p className="mt-5 text-xs text-neutral-500">
          Your order has been saved. If you already paid, it will update on your
          orders page shortly, and you can also pay later from there.
        </p>
      </Screen>
    );
  }

  if (step === "processing") {
    return (
      <Screen>
        <Loader2 className="mx-auto mb-6 h-14 w-14 animate-spin text-ig-green" />
        <h1 className="mb-2 text-2xl font-bold text-neutral-900">
          Processing your order
        </h1>
        {paymentMethod === "mpesa" && (
          <>
            <p className="mb-1 text-neutral-600">
              An M-Pesa prompt has been sent to {mpesaPhone}
            </p>
            <p className="mb-4 text-sm text-neutral-500">
              Enter your M-Pesa PIN to complete payment.
            </p>
            <div className="mx-auto max-w-sm rounded-lg bg-ig-green-light p-4">
              <div className="flex items-center justify-center gap-2 text-ig-green">
                <Phone className="h-5 w-5" />
                <span className="font-medium">Check your phone</span>
              </div>
            </div>
            <p className="mt-4 text-xs text-neutral-500">
              Waiting for confirmation… ({Math.min(pollingCount * 5, 60)}s)
            </p>
          </>
        )}
        {paymentMethod === "card" && (
          <p className="text-neutral-600">
            Redirecting to Paystack secure payment page…
          </p>
        )}
        {paymentMethod === "cod" && (
          <p className="text-neutral-600">Confirming your order…</p>
        )}
      </Screen>
    );
  }

  return (
    <div className="min-h-screen bg-secondary/30 pb-12 lg:px-8">
      <div className="mx-auto max-w-6xl px-2 py-4 md:px-4 md:py-6">
        <Link
          href="/cart"
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ig-green hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to cart
        </Link>

        <Steps current={step === "payment" ? "payment" : "details"} />

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {step === "details" && (
              <div className={card}>
                <h1 className="mb-4 flex items-center gap-2 text-lg font-bold text-neutral-900">
                  <Truck className="h-5 w-5 text-ig-green" />
                  How would you like to receive your order?
                </h1>

                {stockProblems.length > 0 && (
                  <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    <p className="mb-1 flex items-center gap-1.5 font-semibold">
                      <AlertCircle className="h-4 w-4" />
                      Some items need attention
                    </p>
                    <ul className="mb-2 list-disc pl-6">
                      {stockProblems.map((i) => (
                        <li key={i.id}>
                          {i.name} —{" "}
                          {stock[i.slug] === 0
                            ? "out of stock"
                            : `only ${stock[i.slug]} left`}
                        </li>
                      ))}
                    </ul>
                    <Link href="/cart" className="font-semibold underline">
                      Go back to your cart to fix this
                    </Link>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="mb-4 rounded-lg bg-ig-red-light p-3 text-sm text-ig-red"
                  >
                    {error}
                  </div>
                )}

                <div
                  role="radiogroup"
                  aria-label="Delivery method"
                  className="grid gap-3 sm:grid-cols-2"
                >
                  <MethodOption
                    active={method === "door"}
                    onClick={() => setMethod("door")}
                    icon={<Truck className="h-5 w-5" />}
                    title="Door delivery"
                    price={money(DELIVERY_FEE)}
                    description="Delivered to your area in Iten"
                  />
                  <MethodOption
                    active={method === "pickup"}
                    onClick={() => setMethod("pickup")}
                    icon={<Store className="h-5 w-5" />}
                    title="Pickup station"
                    price="Free"
                    free
                    description={`Collect at ${pickupArea.name}`}
                  />
                </div>

                {method === "door" && (
                  <div className="mt-5 space-y-4">
                    <div>
                      <label className={labelClass} htmlFor="area">
                        Select your area in Iten *
                      </label>
                      <select
                        id="area"
                        value={selectedArea}
                        onChange={(e) => setSelectedArea(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Choose delivery area…</option>
                        {areaGroups.map((group) => (
                          <optgroup key={group.label} label={group.label}>
                            {group.items.map((area) => (
                              <option key={area.id} value={area.id}>
                                {area.name}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      {selectedDoorArea?.estimatedDays && (
                        <p className="mt-1.5 text-xs text-neutral-500">
                          Estimated delivery: {selectedDoorArea.estimatedDays}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className={labelClass} htmlFor="address">
                        Additional address details (optional)
                      </label>
                      <input
                        id="address"
                        placeholder="e.g. Room number, building name, landmark"
                        value={additionalAddress}
                        onChange={(e) => setAdditionalAddress(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                {method === "pickup" && (
                  <div className="mt-5 rounded-lg bg-ig-green-light p-4 text-sm">
                    <p className="flex items-center gap-2 font-semibold text-ig-green">
                      <MapPin className="h-4 w-4" />
                      {pickupArea.name}
                    </p>
                    <p className="mt-1 text-neutral-700">
                      {pickupArea.description}
                    </p>
                    {pickupArea.estimatedDays && (
                      <p className="mt-1 text-xs text-neutral-600">
                        Estimated: {pickupArea.estimatedDays}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-5">
                  <label className={labelClass} htmlFor="phone">
                    Phone number *
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                    <input
                      id="phone"
                      type="tel"
                      placeholder="0712 345 678"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    We&apos;ll call this number to coordinate your{" "}
                    {method === "pickup" ? "pickup" : "delivery"}.
                  </p>
                </div>

                <button
                  onClick={handleContinueToPayment}
                  disabled={stockProblems.length > 0}
                  className={`${primaryBtn} mt-6 w-full`}
                >
                  Continue to Payment
                </button>
              </div>
            )}

            {step === "payment" && (
              <div className={card}>
                <h1 className="mb-4 text-lg font-bold text-neutral-900">
                  Select payment method
                </h1>

                <div className="mb-5 flex items-start justify-between gap-3 rounded-lg bg-neutral-50 p-3 text-sm">
                  <p className="min-w-0 text-neutral-700">
                    <span className="font-semibold">
                      {method === "pickup" ? "Pickup" : "Door delivery"}:
                    </span>{" "}
                    {method === "pickup"
                      ? pickupArea.name
                      : selectedDoorArea?.name}{" "}
                    · {method === "pickup" ? "Free" : money(DELIVERY_FEE)}
                  </p>
                  <button
                    onClick={() => setStep("details")}
                    className="shrink-0 font-semibold text-ig-green hover:underline"
                  >
                    Change
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 rounded-lg bg-ig-red-light p-3 text-sm text-ig-red"
                  >
                    {error}
                  </div>
                )}

                <div className="mb-6 space-y-3">
                  {PAYMENT_OPTIONS.map((option) => {
                    const isDisabled =
                      !!option.maxOrder && total > option.maxOrder;
                    const selected = paymentMethod === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() =>
                          !isDisabled && setPaymentMethod(option.id)
                        }
                        disabled={isDisabled}
                        className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition-colors ${
                          selected
                            ? "border-ig-green bg-ig-green-light"
                            : isDisabled
                              ? "cursor-not-allowed border-neutral-200 bg-neutral-50 opacity-50"
                              : "border-neutral-200 hover:border-ig-green/50"
                        }`}
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                            selected
                              ? "bg-ig-green text-white"
                              : "bg-neutral-100 text-neutral-700"
                          }`}
                        >
                          {option.icon === "mpesa" && (
                            <span className="text-xs font-bold">M</span>
                          )}
                          {option.icon === "card" && (
                            <CreditCard className="h-5 w-5" />
                          )}
                          {option.icon === "cash" && (
                            <Banknote className="h-5 w-5" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-neutral-900">
                            {option.name}
                          </span>
                          <span className="block text-xs text-neutral-600">
                            {option.description}
                          </span>
                          {isDisabled && option.maxOrder && (
                            <span className="mt-1 block text-xs text-ig-red">
                              Max order: {money(option.maxOrder)}
                            </span>
                          )}
                        </span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            selected
                              ? "border-ig-green bg-ig-green"
                              : "border-neutral-400"
                          }`}
                        >
                          {selected && <Check className="h-3 w-3 text-white" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === "mpesa" && (
                  <div className="mb-6 rounded-lg bg-ig-green-light p-4">
                    <label className={labelClass} htmlFor="mpesa-phone">
                      M-Pesa phone number
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                      <input
                        id="mpesa-phone"
                        type="tel"
                        placeholder="0712 345 678"
                        value={mpesaPhone}
                        onChange={(e) => setMpesaPhone(e.target.value)}
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                    <p className="mt-2 text-xs text-neutral-600">
                      You&apos;ll get an M-Pesa prompt on this number.
                    </p>
                  </div>
                )}

                {paymentMethod === "cod" && (
                  <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    <div>
                      <p className="text-sm font-medium text-amber-800">
                        Cash on Delivery
                      </p>
                      <p className="mt-1 text-xs text-amber-700">
                        Please have exact cash ready. Our delivery agent may not
                        have change.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setStep("details")}
                    className={secondaryBtn}
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <button
                    onClick={handlePayment}
                    disabled={loading}
                    className={`${primaryBtn} flex-1`}
                  >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {paymentMethod === "cod"
                      ? "Place Order"
                      : `Pay ${money(total)}`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Order summary */}
          <aside className="lg:col-span-4">
            <div className={`${card} lg:sticky lg:top-40`}>
              <div className="mb-3 flex items-center justify-between border-b border-neutral-200 pb-2">
                <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-900">
                  Order Summary
                </h2>
                <Link
                  href="/cart"
                  className="text-xs font-semibold text-ig-green hover:underline"
                >
                  Edit cart
                </Link>
              </div>

              <ul className="mb-4 max-h-60 space-y-3 overflow-y-auto">
                {items.map((item) => (
                  <li key={item.id} className="flex gap-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                      {item.thumbnail && (
                        <Image
                          src={item.thumbnail}
                          alt={item.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium text-neutral-900">
                        {item.name}
                      </p>
                      <p className="text-xs text-neutral-500">
                        Qty: {item.quantity}
                      </p>
                      <p className="text-sm font-semibold text-neutral-900">
                        {money(Number(item.price) * item.quantity)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <dl className="space-y-2 border-t border-neutral-200 pt-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-neutral-600">Subtotal</dt>
                  <dd className="font-medium text-neutral-900">
                    {money(subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-600">Delivery</dt>
                  <dd className="font-medium">
                    {!method ? (
                      <span className="text-neutral-500">Choose an option</span>
                    ) : deliveryFee === 0 ? (
                      <span className="text-green-700">Free (pickup)</span>
                    ) : (
                      <span className="text-neutral-900">
                        {money(deliveryFee)}
                      </span>
                    )}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-3">
                  <dt className="text-base font-bold text-neutral-900">
                    Total
                  </dt>
                  <dd className="text-xl font-bold text-neutral-900">
                    {money(total)}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
