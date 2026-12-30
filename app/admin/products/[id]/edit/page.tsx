// app/admin/products/[id]/edit/page.tsx

"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";

import ImageUploader from "@/components/admin/ImageUploader";

interface Category {
  id: string;
  name: string;
  emoji: string;
}

interface ProductForm {
  name: string;
  description: string;
  longDescription: string;
  features: string;
  plantingSeason: string;
  maturity: string;
  seedType: string;
  farmingMethod: string;
  packSize: string;
  price: string;
  stock: string;
  emoji: string;
  badge: string;
  featured: boolean;
  isActive: boolean;
  categoryId: string;
  images: string[];
}

const EMPTY: ProductForm = {
  name: "",
  description: "",
  longDescription: "",
  features: "",
  plantingSeason: "",
  maturity: "",
  seedType: "",
  farmingMethod: "",
  packSize: "",
  price: "",
  stock: "0",
  emoji: "📦",
  badge: "",
  featured: false,
  isActive: true,
  categoryId: "",
  images: [],
};

export default function EditProductPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [form, setForm] = useState<ProductForm>(EMPTY);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);

        const [productRes, categoryRes] = await Promise.all([
          fetch(`/api/admin/products/${id}`),
          fetch("/api/admin/categories"),
        ]);

        const productData = await productRes.json();
        const categoryData = await categoryRes.json();

        if (!productRes.ok) {
          throw new Error(productData.error || "Failed to load product");
        }

        const p = productData.product;
        const specs = p.specifications || {};

        setForm({
          name: p.name || "",
          description: p.description || "",
          longDescription: p.longDescription || "",
          features: Array.isArray(p.features) ? p.features.join("\n") : "",
          plantingSeason: specs.plantingSeason || "",
          maturity: specs.maturity || "",
          seedType: specs.seedType || "",
          farmingMethod: specs.farmingMethod || "",
          packSize: specs.packSize || "",
          price: String(p.price ?? ""),
          stock: String(p.stock ?? 0),
          emoji: p.emoji || "📦",
          badge: p.badge || "",
          featured: Boolean(p.featured),
          isActive: p.isActive !== false,
          categoryId: p.categoryId || "",
          images: Array.isArray(p.images) ? p.images : [],
        });

        setCategories(
          Array.isArray(categoryData)
            ? categoryData
            : categoryData.categories || [],
        );
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : "Failed to load product");
      } finally {
        setLoading(false);
      }
    }

    void loadData();
  }, [id]);

  function set(key: keyof ProductForm, val: string | boolean | string[]) {
    setForm((prev) => ({
      ...prev,
      [key]: val,
    }));
  }

  async function handleSave() {
    try {
      setError("");

      if (!form.name.trim() || !form.price || !form.categoryId) {
        setError("Name, price and category are required.");
        return;
      }

      setSaving(true);

      const specifications = {
        plantingSeason: form.plantingSeason,
        maturity: form.maturity,
        seedType: form.seedType,
        farmingMethod: form.farmingMethod,
        packSize: form.packSize,
      };

      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          stock: Number(form.stock),
          badge: form.badge || null,
          features: form.features
            .split("\n")
            .map((f) => f.trim())
            .filter(Boolean),
          specifications,
          images: form.images,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to update product");
      }

      router.push("/admin/products");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to update product");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveToggle() {
    const nextActive = !form.isActive;
    const action = nextActive ? "restore" : "archive";

    const ok = window.confirm(
      nextActive
        ? `Restore "${form.name}"?\n\nIt will become visible in the shop again.`
        : `Archive "${form.name}"?\n\nIt will be hidden from the shop. Existing orders stay intact.`,
    );
    if (!ok) return;

    try {
      setError("");
      setArchiving(true);

      if (nextActive) {
        // Prefer dedicated restore endpoint if available
        const res = await fetch(`/api/admin/products/${id}/restore`, {
          method: "POST",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          // Fallback to PATCH
          const patchRes = await fetch(`/api/admin/products/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isActive: true }),
          });
          const patchData = await patchRes.json().catch(() => ({}));
          if (!patchRes.ok) {
            throw new Error(
              patchData.error || data.error || "Failed to restore product",
            );
          }
        }
      } else {
        const res = await fetch(`/api/admin/products/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: false }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to archive product");
        }
      }

      setForm((prev) => ({
        ...prev,
        isActive: nextActive,
        featured: nextActive ? prev.featured : false,
      }));
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : `Failed to ${action} product`,
      );
    } finally {
      setArchiving(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete "${form.name}"?\n\nIf it appears in existing orders it will be archived instead, and those orders stay intact.`,
      )
    ) {
      return;
    }

    try {
      setDeleting(true);
      setError("");

      const res = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to delete product");
      }

      router.push("/admin/products");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to delete product");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-6 text-sm text-gray-500">
        <span className="mr-2 animate-pulse">⏳</span>
        Loading product...
      </div>
    );
  }

  const busy = saving || archiving || deleting;

  return (
    <div className="min-h-screen bg-[var(--cream,#fefcf8)]">
      <div className="mx-auto max-w-6xl p-4 sm:p-6 md:p-8">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-gray-500">
              <button
                type="button"
                onClick={() => router.push("/admin/products")}
                className="transition-colors hover:text-[var(--green-700)]"
              >
                Products
              </button>
              <span>/</span>
              <span className="truncate text-gray-800">Edit Product</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl leading-tight text-[var(--green-900)] sm:text-3xl md:text-4xl">
                Edit Product
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${form.isActive
                    ? "bg-[var(--green-100)] text-[var(--green-700)]"
                    : "bg-gray-100 text-gray-600"
                  }`}
              >
                {form.isActive ? "Active" : "Archived"}
              </span>
            </div>

            <p className="mt-2 max-w-xl text-sm text-gray-500 sm:text-base">
              Update product information, specifications, inventory and media.
            </p>
          </div>

          <div className="hidden items-center gap-2 rounded-xl border border-[var(--green-100)] bg-[var(--green-50)] px-4 py-2 md:flex">
            <span className="text-lg">🌿</span>
            <span className="text-sm font-medium text-[var(--green-700)]">
              Mkulima Supply Store Admin
            </span>
          </div>
        </div>

        {!form.isActive && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            This product is archived and hidden from the shop. Restore it to
            make it visible again.
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
          {/* LEFT */}
          <div className="space-y-6">
            {/* Basic Information */}
            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm sm:rounded-3xl">
              <div className="border-b border-gray-100 px-4 py-4 sm:px-6 sm:py-5">
                <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                  Basic Information
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Main product identity and descriptions.
                </p>
              </div>

              <div className="space-y-5 p-4 sm:p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_100px]">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Product Name
                    </label>
                    <input
                      value={form.name}
                      onChange={(e) => set("name", e.target.value)}
                      className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Emoji
                    </label>
                    <input
                      value={form.emoji}
                      onChange={(e) => set("emoji", e.target.value)}
                      className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-center text-2xl focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Short Description
                  </label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    className="w-full resize-y rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Detailed Description
                  </label>
                  <textarea
                    rows={6}
                    value={form.longDescription}
                    onChange={(e) => set("longDescription", e.target.value)}
                    className="w-full resize-y rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                  />
                </div>
              </div>
            </section>

            {/* Images */}
            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm sm:rounded-3xl">
              <div className="border-b border-gray-100 px-4 py-4 sm:px-6 sm:py-5">
                <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                  Product Images
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Upload multiple images. The first image becomes the primary
                  storefront image.
                </p>
              </div>
              <div className="p-4 sm:p-6">
                <ImageUploader
                  images={form.images}
                  onChange={(urls) => set("images", urls)}
                  emoji={form.emoji}
                />
              </div>
            </section>

            {/* Features */}
            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm sm:rounded-3xl">
              <div className="border-b border-gray-100 px-4 py-4 sm:px-6 sm:py-5">
                <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                  Product Features
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Add one feature per line.
                </p>
              </div>
              <div className="p-4 sm:p-6">
                <textarea
                  rows={7}
                  value={form.features}
                  onChange={(e) => set("features", e.target.value)}
                  className="w-full resize-y rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                />
              </div>
            </section>

            {/* Specifications */}
            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm sm:rounded-3xl">
              <div className="border-b border-gray-100 px-4 py-4 sm:px-6 sm:py-5">
                <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                  Specifications
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-5 p-4 sm:p-6 md:grid-cols-2">
                {(
                  [
                    ["plantingSeason", "Planting Season"],
                    ["maturity", "Maturity"],
                    ["seedType", "Seed Type"],
                    ["farmingMethod", "Farming Method"],
                    ["packSize", "Pack Size (e.g. 2 kg pack)"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      {label}
                    </label>
                    <input
                      value={form[key]}
                      onChange={(e) => set(key, e.target.value)}
                      className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Pricing */}
            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm sm:rounded-3xl">
              <div className="border-b border-gray-100 px-4 py-4 sm:px-6 sm:py-5">
                <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                  Pricing & Inventory
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-5 p-4 sm:p-6 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Price (KES)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={(e) => set("price", e.target.value)}
                    className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => set("stock", e.target.value)}
                    className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                  />
                </div>
              </div>
            </section>

            {/* Settings */}
            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm sm:rounded-3xl">
              <div className="border-b border-gray-100 px-4 py-4 sm:px-6 sm:py-5">
                <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                  Product Settings
                </h2>
              </div>
              <div className="space-y-5 p-4 sm:p-6">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Category
                    </label>
                    <select
                      value={form.categoryId}
                      onChange={(e) => set("categoryId", e.target.value)}
                      className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                    >
                      <option value="">Select category</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.emoji} {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Badge
                    </label>
                    <input
                      value={form.badge}
                      onChange={(e) => set("badge", e.target.value)}
                      placeholder="e.g. Best Seller"
                      className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-gray-50 px-4 py-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      Featured Product
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Highlight this product on the storefront.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.featured}
                    aria-label="Toggle featured product"
                    disabled={!form.isActive}
                    onClick={() => set("featured", !form.featured)}
                    className={`relative h-7 w-14 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-40 ${form.featured ? "bg-[var(--green-600)]" : "bg-gray-300"
                      }`}
                  >
                    <span
                      className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200 ${form.featured ? "translate-x-7" : "translate-x-0"
                        }`}
                    />
                  </button>
                </div>
              </div>
            </section>

            {/* Mobile actions */}
            <div className="flex flex-col gap-3 xl:hidden">
              <button
                type="button"
                onClick={handleSave}
                disabled={busy}
                className="w-full rounded-2xl bg-[var(--green-600)] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--green-700)] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/admin/products")}
                  disabled={busy}
                  className="rounded-2xl border border-gray-200 px-4 py-3 text-sm font-medium transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleArchiveToggle}
                  disabled={busy}
                  className="rounded-2xl border border-amber-200 px-4 py-3 text-sm font-medium text-amber-800 transition hover:bg-amber-50 disabled:opacity-50"
                >
                  {archiving
                    ? form.isActive
                      ? "Archiving..."
                      : "Restoring..."
                    : form.isActive
                      ? "Archive"
                      : "Restore"}
                </button>
              </div>
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy}
                className="w-full rounded-2xl border border-red-200 px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Product"}
              </button>
            </div>

          </div>

          {/* RIGHT — sticky preview + actions (desktop) */}
          <div className="hidden space-y-6 xl:block">
            <div className="sticky top-6 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
              <div className="border-b border-gray-100 px-6 py-5">
                <h2 className="text-lg font-semibold text-gray-900">
                  Live Preview
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Storefront appearance preview.
                </p>
              </div>

              <div className="p-6">
                <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white">
                  <div className="relative aspect-[4/3] overflow-hidden bg-[var(--green-50)]">
                    {form.images.length > 0 ? (
                      <Image
                        src={form.images[0]}
                        alt={form.name || "Product"}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-7xl">
                        {form.emoji}
                      </div>
                    )}

                    {form.badge && (
                      <div className="absolute left-3 top-3 rounded-full bg-[var(--green-600)] px-3 py-1 text-xs font-semibold text-white shadow-lg">
                        {form.badge}
                      </div>
                    )}

                    {!form.isActive && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-gray-700">
                          Archived
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <h3 className="line-clamp-2 text-lg font-semibold text-gray-900">
                      {form.name || "Product Name"}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {categories.find((c) => c.id === form.categoryId)?.name ||
                        "Category"}
                    </p>
                    <div className="mt-4">
                      <p className="text-2xl font-bold text-[var(--green-700)]">
                        {form.price
                          ? `KES ${Number(form.price).toLocaleString()}`
                          : "KES 0"}
                      </p>
                    </div>
                    {form.description && (
                      <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-gray-500">
                        {form.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={busy}
                    className="w-full rounded-2xl bg-[var(--green-600)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--green-700)] disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => router.push("/admin/products")}
                      disabled={busy}
                      className="rounded-2xl border border-gray-200 px-4 py-3 text-sm font-medium transition hover:bg-gray-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleArchiveToggle}
                      disabled={busy}
                      className="rounded-2xl border border-amber-200 px-4 py-3 text-sm font-medium text-amber-800 transition hover:bg-amber-50 disabled:opacity-50"
                    >
                      {archiving
                        ? form.isActive
                          ? "Archiving..."
                          : "Restoring..."
                        : form.isActive
                          ? "Archive"
                          : "Restore"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={busy}
                    className="w-full rounded-2xl border border-red-200 px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    {deleting ? "Deleting..." : "Delete Product"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}