import type { Metadata } from "next";
import { CheckoutClient } from "@/components/shop/CheckoutClient";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Checkout | Mkulima Supply Store",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="font-display text-3xl text-[color:var(--green-800)] mb-2">Checkout</h1>
      <p className="text-gray-500 mb-8">
        Complete your order. Pay via M-Pesa or place via WhatsApp.
      </p>
      <CheckoutClient />
    </div>
  );
}
