"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, ShoppingCart, Check } from "lucide-react";
import { useCart } from "@/store/cart";
import type { Product } from "@/types";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import { whatsappHref, type ProductPageSettings } from "@/lib/site-settings";

interface Props {
  product: Product;
  shopName: string;
  whatsappNumber: string;
  settings: ProductPageSettings;
}

export default function ProductBuyBox({
  product,
  shopName,
  whatsappNumber,
  settings,
}: Props) {
  const { addItem, updateQty, openCart, items } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [pageUrl, setPageUrl] = useState(
    process.env.NEXT_PUBLIC_SITE_URL
      ? `${process.env.NEXT_PUBLIC_SITE_URL}/product/${product.slug}`
      : "",
  );

  useEffect(() => {
    setPageUrl(window.location.href.split("#")[0]);
  }, []);

  const inStock = product.stock > 0;
  const maxQty = inStock ? product.stock : 1;
  const total = product.price * qty;

  function addToCart() {
    if (!inStock) return;
    const existing = items.find((i) => i.product.id === product.id);
    if (existing) {
      updateQty(product.id, Math.min(existing.quantity + qty, maxQty));
    } else {
      addItem(product);
      if (qty > 1) updateQty(product.id, qty);
    }
    setAdded(true);
    openCart();
    setTimeout(() => setAdded(false), 1500);
  }

  const price = (n: number) => `KSh ${n.toLocaleString()}`;
  const link = pageUrl ? `\n${pageUrl}` : "";

  const deliveryHref = whatsappHref(
    whatsappNumber,
    inStock
      ? `Hello ${shopName}, I would like to order:\n${qty} x ${product.name} (${price(product.price)} each, total ${price(total)})\n\nPlease tell me the delivery cost to my town:${link}`
      : `Hello ${shopName}, is "${product.name}" available soon?${link}`,
  );
  const bulkHref = whatsappHref(
    whatsappNumber,
    `Hello ${shopName}, I would like bulk pricing for ${product.name}.\nQuantity needed:${link}`,
  );

  return (
    <div className="mt-8 space-y-4">
      {/* Quantity */}
      <div className="flex items-center justify-between">
        <span className="font-semibold text-[var(--green-900)]">Quantity</span>
        <div className="inline-flex items-center overflow-hidden rounded-xl border-2 border-black/10 bg-white">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            aria-label="Decrease quantity"
            className="flex h-11 w-11 items-center justify-center text-[var(--green-900)] transition-colors hover:bg-black/5 disabled:opacity-30"
          >
            <Minus size={18} />
          </button>
          <span
            className="min-w-[3rem] text-center text-lg font-semibold text-[var(--green-900)]"
            aria-live="polite"
          >
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            disabled={qty >= maxQty}
            aria-label="Increase quantity"
            className="flex h-11 w-11 items-center justify-center text-[var(--green-900)] transition-colors hover:bg-black/5 disabled:opacity-30"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {settings.deliveryNote && (
        <p className="text-sm text-black/60">{settings.deliveryNote}</p>
      )}

      {/* Primary: WhatsApp */}
      {settings.showWhatsapp && deliveryHref && (
        <a
          href={deliveryHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#128c4a] px-6 text-base font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#0e7a40] hover:shadow-lg"
        >
          <WhatsAppIcon size={22} />
          {settings.whatsappLabel}
        </a>
      )}

      {/* Secondary: Add to cart */}
      <button
        type="button"
        onClick={addToCart}
        disabled={!inStock}
        className={`flex h-14 w-full items-center justify-center gap-3 rounded-xl border-2 px-6 text-base font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
          added
            ? "border-emerald-600 bg-emerald-600 text-white"
            : "border-[var(--green-700)] bg-white text-[var(--green-700)] hover:bg-[var(--green-50)]"
        }`}
      >
        {added ? (
          <>
            <Check size={20} /> Added to cart
          </>
        ) : (
          <>
            <ShoppingCart size={20} />
            {inStock ? "Add to cart" : "Out of stock"}
          </>
        )}
      </button>

      {/* Bulk */}
      {settings.showBulk && bulkHref && (
        <div className="text-center">
          <a
            href={bulkHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-[var(--green-700)] underline underline-offset-4 hover:text-[var(--green-900)]"
          >
            {settings.bulkLabel} →
          </a>
        </div>
      )}
    </div>
  );
}