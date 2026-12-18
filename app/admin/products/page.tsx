"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { showToast } from "@/components/ui/Toaster";

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  stock: number;
  emoji: string;
  badge: string | null;
  featured: boolean;
  isActive: boolean;
  category: Category;
  images: string[] | null;
}

type StatusView = "active" | "archived";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [stockFilter, setStockFilter] = useState("");
  const [statusView, setStatusView] = useState<StatusView>("active");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const PER_PAGE = 10;

  const loadProducts = useCallback(async () => {
    try {
      const r = await fetch(`/api/admin/products?status=${statusView}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed to load products");
      setProducts(d.products ?? []);
    } catch (error) {
      setProducts([]);
      showToast(
        error instanceof Error ? error.message : "Failed to load products",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [statusView]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function changeStatusView(next: StatusView) {
    if (next === statusView) return;
    setLoading(true);
    setPage(1);
    setStatusView(next);
  }

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category.name))].sort(),
    [products],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.name.toLowerCase().includes(q);
      const matchC = !catFilter || p.category.name === catFilter;
      const matchS =
        !stockFilter ||
        (stockFilter === "ok" && p.stock > 5) ||
        (stockFilter === "low" && p.stock > 0 && p.stock <= 5) ||
        (stockFilter === "out" && p.stock === 0);
      return matchQ && matchC && matchS;
    });
  }, [products, search, catFilter, stockFilter]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const slice = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const deleteProduct = async (product: Product) => {
    if (busyId) return;

    const ok = window.confirm(
      `Delete "${product.name}"?\n\nIf it appears in existing orders it will be hidden from the shop instead, and those orders stay intact.`,
    );
    if (!ok) return;

    setBusyId(product.id);

    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete product");
      }

      showToast(
        data.mode === "archived"
          ? "Product has existing orders, so it was hidden instead of deleted."
          : "Product deleted successfully!",
        "success",
      );

      await loadProducts();
      setPage(1);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong";
      showToast(message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const restoreProduct = async (product: Product) => {
    if (busyId) return;

    setBusyId(product.id);

    try {
      const response = await fetch(
        `/api/admin/products/${product.id}/restore`,
        { method: "POST" },
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Failed to restore product");
      }

      showToast("Product restored and visible in the shop again.", "success");

      await loadProducts();
      setPage(1);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong";
      showToast(message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const stats = useMemo(
    () => ({
      total: products.length,
      inStock: products.filter((p) => p.stock > 5).length,
      lowStock: products.filter((p) => p.stock > 0 && p.stock <= 5).length,
      featured: products.filter((p) => p.featured).length,
    }),
    [products],
  );

  function stockStyle(stock: number) {
    if (stock === 0) return "text-red-600 font-medium";
    if (stock <= 5) return "text-amber-600 font-medium";
    return "text-[var(--green-600)] font-medium";
  }

  function stockLabel(stock: number) {
    if (stock === 0) return "Out of stock";
    if (stock <= 5) return `Low (${stock})`;
    return `${stock} units`;
  }

  function ProductActions({ product }: { product: Product }) {
    return (
      <div className="flex items-center gap-1.5">
        <Link
          href={`/admin/products/${product.id}/edit`}
          className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 text-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-colors text-sm"
          aria-label={`Edit ${product.name}`}
        >
          ✏️
        </Link>
        {product.isActive ? (
          <button
            type="button"
            onClick={() => deleteProduct(product)}
            disabled={busyId === product.id}
            title="Delete product"
            aria-label={`Delete ${product.name}`}
            className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 text-gray-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors text-sm disabled:opacity-50"
          >
            🗑️
          </button>
        ) : (
          <button
            type="button"
            onClick={() => restoreProduct(product)}
            disabled={busyId === product.id}
            title="Restore product"
            className="px-2.5 h-8 flex items-center justify-center rounded-md border border-gray-200 text-gray-500 hover:text-[var(--green-700)] hover:border-[var(--green-400)] hover:bg-[var(--green-50)] transition-colors text-xs font-medium disabled:opacity-50"
          >
            Restore
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-display text-gray-900">
            Products
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage your agrovet inventory
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[var(--green-600)] hover:bg-[var(--green-700)] text-white text-sm font-medium rounded-lg transition-colors w-full sm:w-auto"
        >
          + Add product
        </Link>
      </div>

      {/* Active / Archived switch */}
      <div className="flex gap-1 mb-4 border-b border-gray-100 overflow-y-hidden">
        {(
          [
            { key: "active", label: "Active" },
            { key: "archived", label: "Archived" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => changeStatusView(tab.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap ${
              statusView === tab.key
                ? "border-[var(--green-600)] text-[var(--green-700)]"
                : "border-transparent text-gray-400 hover:text-gray-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {statusView === "archived" && (
        <p className="text-xs text-gray-500 mb-4 leading-relaxed">
          Archived products are hidden from the shop. They are kept because they
          appear in existing orders. Restore one to sell it again.
        </p>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          {
            label: statusView === "active" ? "Total products" : "Archived",
            value: stats.total,
            color: "text-gray-900",
          },
          {
            label: "In stock",
            value: stats.inStock,
            color: "text-[var(--green-600)]",
          },
          {
            label: "Low stock",
            value: stats.lowStock,
            color: "text-amber-600",
          },
          { label: "Featured", value: stats.featured, color: "text-gray-900" },
        ].map((s) => (
          <div key={s.label} className="bg-gray-50 rounded-xl p-3 sm:p-4">
            <p className="text-[10px] sm:text-xs uppercase tracking-wide text-gray-400 mb-1">
              {s.label}
            </p>
            <p
              className={`text-xl sm:text-2xl font-medium tabular-nums ${s.color}`}
            >
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1 min-w-0">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none">
            🔍
          </span>
          <input
            className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[var(--green-400)]"
            placeholder="Search products…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2">
          <select
            className="px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none min-w-0 sm:min-w-[140px]"
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            className="px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none min-w-0 sm:min-w-[140px]"
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All stock</option>
            <option value="ok">In stock</option>
            <option value="low">Low stock (≤5)</option>
            <option value="out">Out of stock</option>
          </select>
        </div>
      </div>

      {/* ── Mobile card list (below md) ── */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="py-16 text-center text-gray-400 text-sm">
            Loading…
          </div>
        ) : slice.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">
            {statusView === "archived"
              ? "No archived products"
              : "No products found"}
          </div>
        ) : (
          slice.map((p) => (
            <div
              key={p.id}
              className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-lg bg-[var(--green-50)] flex items-center justify-center text-xl flex-shrink-0 overflow-hidden">
                  {p.images && p.images.length > 0 ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    p.emoji
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 text-sm leading-snug break-words">
                        {p.name}
                        {!p.isActive && (
                          <span className="ml-1.5 inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-500 align-middle">
                            Archived
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5 truncate">
                        {p.slug}
                      </p>
                    </div>
                    <ProductActions product={p} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                    <span className="font-medium text-gray-900">
                      KES {p.price.toLocaleString()}
                    </span>
                    <span className={stockStyle(p.stock)}>
                      {stockLabel(p.stock)}
                    </span>
                    <span className="inline-flex px-2 py-0.5 rounded-full font-medium bg-[var(--green-100)] text-[var(--green-700)] capitalize">
                      {p.category.name}
                    </span>
                    {p.badge && (
                      <span className="inline-flex px-2 py-0.5 rounded-full font-medium bg-amber-50 text-amber-700">
                        {p.badge}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── Desktop table (md and up) ── */}
      <div className="hidden md:block bg-white border border-gray-100 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {[
                  "Product",
                  "Price (KES)",
                  "Stock",
                  "Category",
                  "Badge",
                  "",
                ].map((h, i) => (
                  <th
                    key={`${h}-${i}`}
                    className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wide whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    Loading…
                  </td>
                </tr>
              ) : slice.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    {statusView === "archived"
                      ? "No archived products"
                      : "No products found"}
                  </td>
                </tr>
              ) : (
                slice.map((p) => (
                  <tr
                    key={p.id}
                    className="border-t border-gray-50 hover:bg-gray-50/60 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[var(--green-50)] flex items-center justify-center text-lg flex-shrink-0 overflow-hidden">
                          {p.images && p.images.length > 0 ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.images[0]}
                              alt={p.name}
                              className="w-full h-full object-cover rounded-lg"
                            />
                          ) : (
                            p.emoji
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate max-w-[220px] lg:max-w-none">
                            {p.name}
                            {!p.isActive && (
                              <span className="ml-2 inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-500 align-middle">
                                Archived
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-gray-400 truncate max-w-[220px]">
                            {p.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                      {p.price.toLocaleString()}
                    </td>
                    <td
                      className={`px-4 py-3 whitespace-nowrap ${stockStyle(p.stock)}`}
                    >
                      {stockLabel(p.stock)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--green-100)] text-[var(--green-700)] whitespace-nowrap capitalize">
                        {p.category.name}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {p.badge ? (
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 whitespace-nowrap">
                          {p.badge}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <ProductActions product={p} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {!loading && filtered.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4 px-1 text-xs text-gray-400">
          <span className="text-center sm:text-left">
            Showing {(page - 1) * PER_PAGE + 1}–
            {Math.min(page * PER_PAGE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex flex-wrap justify-center sm:justify-end gap-1">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-2.5 h-7 rounded-md text-xs border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((n) => {
                // On small screens show fewer page buttons
                if (totalPages <= 7) return true;
                return n === 1 || n === totalPages || Math.abs(n - page) <= 1;
              })
              .map((n, idx, arr) => {
                const prev = arr[idx - 1];
                const showEllipsis = prev !== undefined && n - prev > 1;
                return (
                  <span key={n} className="flex items-center gap-1">
                    {showEllipsis && (
                      <span className="px-1 text-gray-300">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPage(n)}
                      className={`w-7 h-7 rounded-md text-xs border transition-colors ${
                        page === n
                          ? "bg-[var(--green-600)] text-white border-[var(--green-600)]"
                          : "border-gray-200 text-gray-500 hover:bg-gray-50"
                      }`}
                    >
                      {n}
                    </button>
                  </span>
                );
              })}
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-2.5 h-7 rounded-md text-xs border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
