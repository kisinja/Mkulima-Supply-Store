import React from "react";
import Link from "next/link";
import { Leaf } from "lucide-react";
import {
  SOCIAL_KEYS,
  type SiteSettings,
  type SocialKey,
} from "@/lib/site-settings";

const SOCIAL_LABELS: Record<SocialKey, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X",
  tiktok: "TikTok",
  youtube: "YouTube",
  linkedin: "LinkedIn",
};

const Footer = ({ settings }: { settings: SiteSettings }) => {
  const { brand, footer, logo } = settings;
  const socials = SOCIAL_KEYS.filter((k) => footer.socials[k]);
  const phoneHref = footer.phone.replace(/[^\d+]/g, "");
  const footerLogo = logo.desktopUrl || logo.mobileUrl;

  return (
    <footer className="pt-20 bg-[color:var(--green-900)] text-white/70">
      {/* Main Footer */}
      <div className="mx-auto max-w-7xl px-6 py-14 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3">
              {footerLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={footerLogo}
                  alt={brand.name}
                  style={{ height: Math.min(logo.desktopHeight, 56) }}
                  className="w-auto"
                />
              ) : (
                <div className="w-8 h-8 bg-transparent rounded-full flex items-center justify-center border-white">
                  <Leaf size={16} className="text-white" />
                </div>
              )}
              {(!footerLogo || logo.showName) && (
                <Link
                  href="/"
                  className="inline-block text-xl font-bold text-white"
                >
                  {brand.name}
                </Link>
              )}
            </div>

            {footer.description && (
              <p className="mt-4 max-w-sm text-sm leading-6 text-white/60">
                {footer.description}
              </p>
            )}

            <div className="mt-5 space-y-2 text-sm">
              {footer.address && <p>📍 {footer.address}</p>}

              {footer.phone && (
                <p>
                  📞{" "}
                  <a
                    href={`tel:${phoneHref}`}
                    className="transition hover:text-white"
                  >
                    {footer.phone}
                  </a>
                </p>
              )}

              {footer.whatsapp && (
                <p>
                  💬{" "}
                  <a
                    href={`https://wa.me/${footer.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-green-300 transition hover:text-green-200"
                  >
                    Chat with us on WhatsApp
                  </a>
                </p>
              )}

              {footer.email && (
                <p>
                  ✉️{" "}
                  <a
                    href={`mailto:${footer.email}`}
                    className="transition hover:text-white"
                  >
                    {footer.email}
                  </a>
                </p>
              )}
            </div>

            {socials.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {socials.map((k) => (
                  <a
                    key={k}
                    href={footer.socials[k]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/80 transition hover:border-white/50 hover:text-white"
                  >
                    {SOCIAL_LABELS[k]}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Shop */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Shop
            </h3>

            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link href="/shop" className="transition hover:text-white">
                  Shop Agricultural Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Resources
            </h3>

            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link href="/blog" className="transition hover:text-white">
                  Agriculture Blog
                </Link>
              </li>

              <li>
                <Link href="/about" className="transition hover:text-white">
                  About Us
                </Link>
              </li>

              <li>
                <Link href="/contact" className="transition hover:text-white">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Information
            </h3>

            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link href="/shipping" className="transition hover:text-white">
                  Shipping & Delivery
                </Link>
              </li>

              <li>
                <Link href="/returns" className="transition hover:text-white">
                  Returns & Refunds
                </Link>
              </li>

              <li>
                <Link
                  href="/privacy-policy"
                  className="transition hover:text-white"
                >
                  Privacy Policy
                </Link>
              </li>

              <li>
                <Link href="/terms" className="transition hover:text-white">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-5 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>
            © {new Date().getFullYear()} {brand.name}. All rights reserved.
          </p>

          {footer.tagline && <p>{footer.tagline}</p>}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
