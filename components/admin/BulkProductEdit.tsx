"use client";

import { useRef, useState } from "react";
import {
  Download,
  Upload,
  Loader2,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { showToast } from "@/components/ui/Toaster";

interface FieldChange {
  field: string;
  from: string;
  to: string;
}

interface ProductChange {
  id: string;
  name: string;
  fields: FieldChange[];
}

interface RowError {
  row: number;
  id: string;
  name: string;
  error: string;
}

interface UpdateResult {
  applied: boolean;
  totalRows: number;
  changedCount: number;
  unchangedCount: number;
  errorCount: number;
  changes: ProductChange[];
  errors: RowError[];
}

const SHOW_PRODUCTS = 50;

export default function BulkProductEdit() {
  const [file, setFile] = useState<File | null>(null);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [busy, setBusy] = useState<"preview" | "apply" | null>(null);
  const [result, setResult] = useState<UpdateResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const downloadHref = `/api/admin/products/export${
    includeArchived ? "?status=all" : ""
  }`;

  async function send(apply: boolean) {
    if (!file || busy) return;

    setBusy(apply ? "apply" : "preview");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("apply", apply ? "true" : "false");

      const res = await fetch("/api/admin/products/bulk-update", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setResult(data as UpdateResult);

      if (apply) {
        showToast(
          `Updated ${data.changedCount} product${data.changedCount === 1 ? "" : "s"}`,
          "success",
        );
        setFile(null);
        if (inputRef.current) inputRef.current.value = "";
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Something went wrong",
        "error",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-green-100 p-8">
      <h2 className="text-xl font-semibold text-green-800">
        Edit existing products in bulk
      </h2>
      <p className="text-green-700 mt-1 text-sm">
        Download your products as an Excel file, edit descriptions, prices,
        stock and more, then upload it again.
      </p>

      {/* Step 1 */}
      <div className="mt-6">
        <p className="text-sm font-medium text-green-800 mb-2">
          1. Download your products
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={downloadHref}
            download
            className="inline-flex items-center gap-2 py-2.5 px-5 bg-green-100 hover:bg-green-200 text-green-800 rounded-xl text-sm font-medium transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Excel file
          </a>
          <label className="flex items-center gap-2 text-sm text-green-700">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
            />
            Include archived products
          </label>
        </div>
      </div>

      {/* Step 2 */}
      <div className="mt-6">
        <p className="text-sm font-medium text-green-800 mb-2">
          2. Upload the edited file
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setResult(null);
          }}
          className="block w-full text-sm text-green-700 file:mr-4 file:py-3 file:px-6
                     file:rounded-lg file:border-0 file:text-sm file:font-medium
                     file:bg-green-100 file:text-green-700 hover:file:bg-green-200
                     border border-green-200 rounded-lg py-3 px-4"
        />
        <button
          onClick={() => void send(false)}
          disabled={!file || busy !== null}
          className="mt-4 inline-flex items-center justify-center gap-2 py-3 px-6
                     bg-green-600 hover:bg-green-700 disabled:bg-green-300 disabled:cursor-not-allowed
                     text-white rounded-xl font-medium transition-colors"
        >
          {busy === "preview" ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Upload className="w-5 h-5" />
          )}
          {busy === "preview" ? "Checking file..." : "Preview changes"}
        </button>
        <p className="text-xs text-green-600 mt-2">
          Nothing is saved until you click Apply in the next step.
        </p>
      </div>

      {/* Step 3: result */}
      {result && (
        <div className="mt-8 space-y-4">
          {result.applied ? (
            <div className="flex items-start gap-3 p-5 rounded-2xl border border-green-300 bg-green-50">
              <CheckCircle className="w-6 h-6 text-green-600 mt-0.5" />
              <div>
                <p className="font-semibold text-green-800">
                  Changes saved: {result.changedCount} product
                  {result.changedCount === 1 ? "" : "s"} updated
                </p>
                {result.errorCount > 0 && (
                  <p className="text-sm text-orange-700 mt-1">
                    {result.errorCount} row{result.errorCount === 1 ? "" : "s"}{" "}
                    were skipped because of errors (listed below).
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl border border-green-200 bg-green-50">
              <p className="font-semibold text-green-800">
                {result.changedCount} product
                {result.changedCount === 1 ? "" : "s"} will change
              </p>
              <p className="text-sm text-green-700 mt-1">
                {result.unchangedCount} unchanged · {result.errorCount} with
                errors · {result.totalRows} rows read
              </p>
              {result.changedCount > 0 && (
                <button
                  onClick={() => void send(true)}
                  disabled={busy !== null}
                  className="mt-4 inline-flex items-center gap-2 py-3 px-6
                             bg-green-700 hover:bg-green-800 disabled:bg-green-300
                             text-white rounded-xl font-medium transition-colors"
                >
                  {busy === "apply" && (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  )}
                  {busy === "apply"
                    ? "Saving..."
                    : `Apply ${result.changedCount} change${result.changedCount === 1 ? "" : "s"}`}
                </button>
              )}
              {result.errorCount > 0 && result.changedCount > 0 && (
                <p className="text-xs text-orange-700 mt-2">
                  Rows with errors will be skipped. Fix them in the file and
                  upload again.
                </p>
              )}
            </div>
          )}

          {result.errorCount > 0 && (
            <div className="p-5 rounded-2xl border border-orange-300 bg-orange-50">
              <p className="flex items-center gap-2 font-semibold text-orange-800">
                <AlertTriangle className="w-5 h-5" />
                Rows with errors ({result.errorCount})
              </p>
              <ul className="mt-3 space-y-2 text-sm text-orange-900 max-h-64 overflow-auto">
                {result.errors.map((e) => (
                  <li key={`${e.row}-${e.id}`}>
                    <strong>Row {e.row}</strong>
                    {e.name ? ` (${e.name})` : ""}: {e.error}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.changes.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-medium text-green-800">
                {result.applied ? "What changed" : "Preview of changes"}
              </p>
              {result.changes.slice(0, SHOW_PRODUCTS).map((c) => (
                <div
                  key={c.id}
                  className="border border-green-100 rounded-xl p-4 bg-white"
                >
                  <p className="font-medium text-gray-900">{c.name}</p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {c.fields.map((f) => (
                      <li key={f.field} className="text-gray-700">
                        <span className="font-medium text-green-800">
                          {f.field}:
                        </span>{" "}
                        <span className="text-red-600 line-through break-words">
                          {f.from || "(empty)"}
                        </span>{" "}
                        →{" "}
                        <span className="text-green-700 break-words">
                          {f.to || "(empty)"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {result.changes.length > SHOW_PRODUCTS && (
                <p className="text-sm text-green-700">
                  ...and {result.changes.length - SHOW_PRODUCTS} more products.
                  All of them are included when you apply.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
