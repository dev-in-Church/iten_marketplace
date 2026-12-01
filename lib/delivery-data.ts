import { DELIVERY_FEE, PICKUP_FEE } from "@/lib/store-config";

// Iten delivery areas - training camps and known locations.
// NOTE: the server keeps its own copy of these ids (backend config/delivery.js).
// If you add or rename an area, update both.
export interface DeliveryArea {
  id: string;
  name: string;
  type: "camp" | "estate" | "center" | "pickup";
  // Door delivery is one flat fee, pickup is free (see lib/store-config.ts).
  fee: number;
  estimatedDays: string;
  description?: string;
}

export const ITEN_DELIVERY_AREAS: DeliveryArea[] = [
  // Training Camps
  {
    id: "lornah-kiplagat",
    name: "Lornah Kiplagat High Altitude Training Camp",
    type: "camp",
    fee: DELIVERY_FEE,
    estimatedDays: "Same day",
  },
  {
    id: "kerio-view",
    name: "Kerio View",
    type: "camp",
    fee: DELIVERY_FEE,
    estimatedDays: "Same day",
  },
  {
    id: "st-patricks",
    name: "St. Patrick's High School Area",
    type: "camp",
    fee: DELIVERY_FEE,
    estimatedDays: "Same day",
  },
  {
    id: "kechei",
    name: "Kechei Centre",
    type: "camp",
    fee: DELIVERY_FEE,
    estimatedDays: "Same day",
  },
  {
    id: "runix",
    name: "RUN'IX",
    type: "camp",
    fee: DELIVERY_FEE,
    estimatedDays: "Same day",
  },
  {
    id: "kiprun",
    name: "Kiprun Camp",
    type: "camp",
    fee: DELIVERY_FEE,
    estimatedDays: "1-2 days",
  },
  {
    id: "jc",
    name: "JC Iten Guest House",
    type: "camp",
    fee: DELIVERY_FEE,
    estimatedDays: "1-2 days",
  },

  // Town centre
  {
    id: "iten-town",
    name: "Iten Town Center",
    type: "center",
    fee: DELIVERY_FEE,
    estimatedDays: "Same day",
  },

  // Main Pickup Station
  {
    id: "sporttechies-pickup",
    name: "SportTechies Innovations Pickup Station",
    type: "pickup",
    fee: PICKUP_FEE,
    estimatedDays: "Same day",
    description: "Opp. Iten Police Station, Next to Tirop's Angels",
  },
];

export const PICKUP_STATION = ITEN_DELIVERY_AREAS.find(
  (a) => a.id === "sporttechies-pickup",
)!;

/**
 * Door delivery costs DELIVERY_FEE; pickup stations are free. No free-delivery
 * threshold. (`_subtotal` is kept only so older callers still compile.)
 */
export function getDeliveryFee(areaId: string, _subtotal?: number): number {
  const area = ITEN_DELIVERY_AREAS.find((a) => a.id === areaId);
  if (!area) return 0; // nothing chosen yet
  return area.type === "pickup" ? PICKUP_FEE : DELIVERY_FEE;
}

// Payment methods
export type PaymentMethod = "mpesa" | "card" | "cod";

export interface PaymentOption {
  id: PaymentMethod;
  name: string;
  description: string;
  icon: string;
  available: boolean;
  minOrder?: number;
  maxOrder?: number;
}

export const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: "mpesa",
    name: "M-Pesa",
    description: "Pay instantly via Safaricom M-Pesa",
    icon: "mpesa",
    available: true,
  },
  {
    id: "card",
    name: "Card Payment",
    description: "Visa, Mastercard, AMEX accepted",
    icon: "card",
    available: true,
  },
  {
    id: "cod",
    name: "Cash on Delivery",
    description: "Pay when you receive your order",
    icon: "cash",
    available: true,
    maxOrder: 20000, // COD limit — keep equal to COD_MAX_ORDER in backend config/delivery.js
  },
];

// Sports brands for homepage
export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo: string;
}

export const FEATURED_BRANDS: Brand[] = [
  {
    id: "adidas",
    name: "Adidas",
    slug: "adidas",
    logo: "/images/brands/adidas.svg",
  },
  { id: "nike", name: "Nike", slug: "nike", logo: "/images/brands/nike.svg" },
  { id: "puma", name: "Puma", slug: "puma", logo: "/images/brands/puma.svg" },
  {
    id: "under-armour",
    name: "Under Armour",
    slug: "under-armour",
    logo: "/images/brands/ua.svg",
  },
  {
    id: "asics",
    name: "Asics",
    slug: "asics",
    logo: "/images/brands/asics.svg",
  },
  {
    id: "reebok",
    name: "Reebok",
    slug: "reebok",
    logo: "/images/brands/reebok.svg",
  },
  {
    id: "new-balance",
    name: "New Balance",
    slug: "new-balance",
    logo: "/images/brands/nb.svg",
  },
  {
    id: "brooks",
    name: "Brooks",
    slug: "brooks",
    logo: "/images/brands/brooks.svg",
  },
  {
    id: "kiprun",
    name: "Kiprun",
    slug: "kiprun",
    logo: "/images/brands/kiprun.png",
  },
  { id: "fila", name: "Fila", slug: "fila", logo: "/images/brands/fila.svg" },
  {
    id: "garmin",
    name: "Garmin",
    slug: "garmin",
    logo: "/images/brands/garmin.svg",
  },
  // slug was "fila" (copy-paste slip)
  { id: "enda", name: "Enda", slug: "enda", logo: "/images/brands/enda.png" },
];
