import {
  AlertCircle,
  CheckCircle,
  Clock,
  Package,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";

const STATUS: Record<
  string,
  { icon: LucideIcon; pill: string; label: string }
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

export function OrderStatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? {
    icon: Clock,
    pill: "bg-neutral-100 text-neutral-700",
    label: status,
  };
  const Icon = s.icon;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${s.pill}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {s.label}
    </span>
  );
}
