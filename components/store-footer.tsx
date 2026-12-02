import Link from "next/link";
import Image from "next/image";
import {
  ArrowUp,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Store,
  Twitter,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import {
  CONTACT,
  OFFICIAL_STORES_VENDOR_ID,
  SOCIAL_LINKS,
  VENDOR_PORTAL_URL,
} from "@/lib/store-config";
import { PICKUP_STATION } from "@/lib/delivery-data";

const SHOP_LINKS = [
  { label: "All Products", href: "/products" },
  {
    label: "Official Stores",
    href: `/products?vendor=${OFFICIAL_STORES_VENDOR_ID}`,
  },
  { label: "Supplements", href: "/products?category=supplements" },
  { label: "Running", href: "/products?category=running" },
  { label: "Football", href: "/products?category=football" },
  { label: "Gym & Fitness", href: "/products?category=gym-fitness" },
  { label: "International Request", href: "/international" },
];

const HELP_LINKS = [
  { label: "Help Center", href: "/help" },
  { label: "Place your Order", href: "/help/place-order" },
  { label: "Payment Options", href: "/help/payment-options" },
  { label: "Delivery & Tracking", href: "/help/track-order" },
  { label: "Returns & Refunds", href: "/help/returns" },
  { label: "Warranty", href: "/help/warranty" },
];

const SOCIALS: {
  key: keyof typeof SOCIAL_LINKS;
  label: string;
  icon: LucideIcon;
}[] = [
  { key: "facebook", label: "Facebook", icon: Facebook },
  { key: "instagram", label: "Instagram", icon: Instagram },
  { key: "twitter", label: "Twitter", icon: Twitter },
  { key: "youtube", label: "YouTube", icon: Youtube },
];

const linkClass =
  "text-sm text-white/70 transition-colors hover:text-white hover:underline";
const headingClass = "mb-4 text-sm font-bold uppercase tracking-wider";

export function StoreFooter() {
  const socials = SOCIALS.filter((s) => SOCIAL_LINKS[s.key]);

  return (
    <footer className="bg-ig-black text-white">
      <a
        href="#"
        className="flex items-center justify-center gap-2 bg-white/5 py-3 text-sm font-semibold transition-colors hover:bg-white/10"
      >
        <ArrowUp className="h-4 w-4" />
        Back to top
      </a>

      <div className="mx-auto max-w-7xl px-4 py-10 md:py-12 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Image
              src="/images/logo.png"
              alt="RunnerMKT"
              width={140}
              height={48}
              className="mb-4 h-12 w-auto brightness-0 invert"
            />
            <p className="mb-4 text-sm leading-relaxed text-white/70">
              Kenya&apos;s leading multi-vendor sports equipment marketplace.
              Quality gear from verified vendors, delivered to your doorstep.
            </p>

            {socials.length > 0 && (
              <div className="flex items-center gap-3">
                {socials.map(({ key, label, icon: Icon }) => (
                  <a
                    key={key}
                    href={SOCIAL_LINKS[key]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="rounded-full bg-white/10 p-2 transition-colors hover:bg-ig-green"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Shop */}
          <nav aria-label="Shop">
            <h3 className={headingClass}>Shop</h3>
            <ul className="space-y-2.5">
              {SHOP_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={VENDOR_PORTAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${linkClass} inline-flex items-center gap-1.5`}
                >
                  <Store className="h-3.5 w-3.5" />
                  Sell on RunnerMKT
                </a>
              </li>
            </ul>
          </nav>

          {/* Help */}
          <nav aria-label="Customer service">
            <h3 className={headingClass}>Customer Service</h3>
            <ul className="space-y-2.5">
              {HELP_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="col-span-2 md:col-span-1">
            <h3 className={headingClass}>Contact Us</h3>
            <ul className="space-y-3 text-sm text-white/70">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                <span>{CONTACT.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                <span className="flex flex-col">
                  {CONTACT.phones.map((phone) => (
                    <a
                      key={phone}
                      href={`tel:${phone.replace(/\s/g, "")}`}
                      className="transition-colors hover:text-white hover:underline"
                    >
                      {phone}
                    </a>
                  ))}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                <a
                  href={`mailto:${CONTACT.email}`}
                  className="break-all transition-colors hover:text-white hover:underline"
                >
                  {CONTACT.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Store className="mt-0.5 h-4 w-4 shrink-0 text-ig-green" />
                <span>
                  <span className="block font-medium text-white/90">
                    {PICKUP_STATION.name}
                  </span>
                  {PICKUP_STATION.description}
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 md:flex-row">
          <div className="flex flex-col items-center gap-2 md:items-start">
            <p className="text-sm text-white/50">
              &copy; {new Date().getFullYear()} RunnerMKT. All rights reserved.
            </p>
            <p className="flex items-center gap-3 text-xs text-white/50">
              <Link href="/terms" className="hover:text-white hover:underline">
                Terms &amp; Conditions
              </Link>
              <span aria-hidden>·</span>
              <Link
                href="/privacy"
                className="hover:text-white hover:underline"
              >
                Privacy Policy
              </Link>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-white/50">We accept</span>
            <Image
              src="/images/mpesa.svg"
              alt="M-PESA"
              width={140}
              height={48}
              className="h-8 w-auto md:h-9"
            />
            <Image
              src="/images/visa.svg"
              alt="Visa"
              width={140}
              height={48}
              className="h-8 w-auto rounded-md md:h-9"
            />
            <Image
              src="/images/mastercard.svg"
              alt="Mastercard"
              width={140}
              height={48}
              className="h-8 w-auto rounded-md md:h-9"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
