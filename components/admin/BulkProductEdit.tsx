"use client";

import { useRef, useState } from "react";
import {
  Download,
  Upload,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  FileUp,
  X,
  Info,
  ArrowRight,
  Save,
  ListChecks,
  RefreshCw,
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
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const FIELD_LABELS: Record<string, string> = {
  name: "Product name",
  price: "Price",
  stock: "Stock quantity",
  description: "Short description",
  longDescription: "Long description",
  category: "Category",
  featured: "Featured product",
  isActive: "Product visibility",
  features: "Features",
  specifications: "Specifications",
  plantingSeason: "Planting season",
  maturity: "Maturity",
  seedType: "Seed type",
  farmingMethod: "Farming method",
  brand: "Brand",
  badge: "Badge",
  sku: "SKU",
  imageAlt: "Image description",
  emoji: "Emoji",
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Keep technical server errors out of the UI. */
function getFriendlyError(message: string): string {
  const technicalPatterns = [
    /TURBOPACK/i,
    /prisma\./i,
    /is not a function/i,
    /Server has closed the connection/i,
    /ECONNRESET|ECONNREFUSED|ETIMEDOUT/i,
    /at\s+\S+\s+\(/, // stack frames
    /[A-Z]:\\Users\\/i, // Windows paths
    /\/home\/|\/Users\//i, // Unix paths
    /node_modules/i,
    /__next|__TURBO/i,
    /Cannot read propert/i,
    /undefined is not/i,
  ];

  const looksTechnical =
    message.length > 160 ||
    technicalPatterns.some((pattern) => pattern.test(message));

  if (looksTechnical) {
    return "Something went wrong while processing the spreadsheet. Please try again. If the problem continues, contact support.";
  }

  return message;
}

export default function BulkProductEdit() {
  const [file, setFile] = useState<File | null>(null);
  const [includeArchived, setIncludeArchived] = useState(false);

  const [busy, setBusy] = useState<"preview" | "apply" | null>(null);

  const [result, setResult] = useState<UpdateResult | null>(null);

  const [finished, setFinished] = useState(false);
  const [showAllChanges, setShowAllChanges] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const [error, setError] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);

  const downloadHref = `/api/admin/products/export${
    includeArchived ? "?status=all" : ""
  }`;

  function selectFile(selectedFile: File | null) {
    if (busy) return;

    setResult(null);
    setFinished(false);
    setShowAllChanges(false);
    setShowConfirmModal(false);
    setError("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!/\.(xlsx|xls|csv)$/i.test(selectedFile.name)) {
      setError("Please select an Excel or CSV file.");
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty.");
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("The file exceeds the 5 MB upload limit.");
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    setFile(selectedFile);
  }

  function reset() {
    if (busy) return;

    setFile(null);
    setResult(null);
    setFinished(false);
    setError("");
    setShowAllChanges(false);
    setShowConfirmModal(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function send(apply: boolean) {
    if (!file || busy) return;

    // Applying changes requires a successful preview.
    if (apply && (!result || finished || result.changedCount === 0)) {
      return;
    }

    setBusy(apply ? "apply" : "preview");
    setError("");
    setShowConfirmModal(false);

    if (!apply) {
      setResult(null);
      setFinished(false);
      setShowAllChanges(false);
    }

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
        throw new Error(data.error || "Unable to process the spreadsheet.");
      }

      const response = data as UpdateResult;

      setResult(response);

      if (apply) {
        setFinished(true);

        if (response.changedCount > 0) {
          showToast(
            `Updated ${response.changedCount} product${
              response.changedCount === 1 ? "" : "s"
            }.`,
            "success",
          );
        } else {
          showToast(
            response.errorCount > 0
              ? "No products updated. Review the row errors."
              : "No additional changes were required.",
            response.errorCount > 0 ? "error" : "success",
          );
        }

        setFile(null);

        if (inputRef.current) {
          inputRef.current.value = "";
        }
      } else {
        showToast("Spreadsheet preview is ready.", "success");
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Something went wrong.";
      const message = getFriendlyError(raw);

      setError(message);
      setResult(null);
      setFinished(false);

      showToast(message, "error");
    } finally {
      setBusy(null);
    }
  }

  const visibleChanges = showAllChanges
    ? (result?.changes ?? [])
    : (result?.changes.slice(0, SHOW_PRODUCTS) ?? []);

  return (
    <div
      className="bg-white border border-gray-200
                    rounded-2xl shadow-sm overflow-hidden"
    >
      {/* Component heading */}
      <div className="border-b border-gray-100 p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <div
            className="flex h-12 w-12 shrink-0
                          items-center justify-center
                          rounded-xl bg-green-50 text-[color:var(--green-600)]"
          >
            <FileSpreadsheet size={25} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Update existing products
            </h2>

            <p
              className="text-sm text-gray-500 mt-1
                          leading-relaxed max-w-2xl"
            >
              Export your current products, make changes in Excel or Google
              Sheets, then upload the edited spreadsheet for review.
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-7 space-y-8">
        {/* Step indicators */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {[
            { number: 1, label: "Download" },
            { number: 2, label: "Edit & upload" },
            { number: 3, label: "Review & apply" },
          ].map((step) => (
            <div
              key={step.number}
              className="flex flex-col sm:flex-row
                         items-center sm:items-start
                         gap-2 rounded-xl bg-gray-50
                         p-3 text-center sm:text-left"
            >
              <span
                className="h-7 w-7 shrink-0 flex
                               items-center justify-center
                               rounded-full bg-green-100
                               text-green-800 text-xs font-bold"
              >
                {step.number}
              </span>

              <span
                className="text-xs sm:text-sm
                               font-medium text-gray-700
                               sm:pt-1"
              >
                {step.label}
              </span>
            </div>
          ))}
        </div>

        {/* Step 1 */}
        <section className="space-y-4">
          <div>
            <p
              className="text-xs uppercase tracking-wider
                          font-semibold text-green-700"
            >
              Step 01
            </p>

            <h3
              className="text-base font-semibold
                           text-gray-900 mt-1"
            >
              Download your current catalogue
            </h3>

            <p
              className="text-sm text-gray-500 mt-1
                          leading-relaxed"
            >
              Your spreadsheet includes product information, available
              categories and instructions for editing.
            </p>
          </div>

          <div
            className="rounded-xl border border-gray-200
                          bg-gray-50/70 p-4 sm:p-5"
          >
            <div
              className="flex flex-col sm:flex-row
                            sm:items-center
                            sm:justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div
                  className="h-11 w-11 shrink-0
                                rounded-lg bg-green-100
                                text-green-700 flex
                                items-center justify-center"
                >
                  <FileSpreadsheet size={23} />
                </div>

                <div>
                  <p className="font-semibold text-sm text-gray-800">
                    Product catalogue
                  </p>

                  <p className="text-xs text-gray-500 mt-1">
                    Excel spreadsheet (.xlsx)
                  </p>
                </div>
              </div>

              <a
                href={downloadHref}
                download
                className="inline-flex items-center justify-center
                           gap-2 rounded-lg bg-[color:var(--green-600)]
                           hover:bg-[color:var(--green-700)] text-white
                           px-4 py-2.5 text-sm font-medium
                           transition-colors"
              >
                <Download size={17} />
                Download Excel
              </a>
            </div>

            <label
              className="flex items-start gap-3 mt-4
                              pt-4 border-t border-gray-200
                              cursor-pointer"
            >
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[color:var(--green-600)]"
              />

              <div>
                <p className="text-sm font-medium text-gray-700">
                  Include archived products
                </p>

                <p className="text-xs text-gray-500 mt-1">
                  Include both active and inactive products in the exported
                  spreadsheet.
                </p>
              </div>
            </label>
          </div>
        </section>

        {/* Editing instructions */}
        <div
          className="rounded-xl bg-amber-50/70
                        border border-amber-200 p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={19}
              className="text-amber-600 shrink-0 mt-0.5"
            />

            <div>
              <p className="text-sm font-semibold text-amber-900">
                Important spreadsheet rules
              </p>

              <ul
                className="list-disc pl-4 mt-2 space-y-1.5
                             text-sm text-amber-800"
              >
                <li>Do not change or remove product IDs.</li>

                <li>Do not add new rows or rename column headings.</li>

                <li>
                  Remove entire columns you do not intend to update. Clearing
                  certain cells removes their existing values.
                </li>

                <li>
                  Images and product slugs cannot be changed using this
                  workflow.
                </li>

                <li>
                  Setting isActive to FALSE hides a product from the store.
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Step 2 */}
        <section className="border-t border-gray-100 pt-7 space-y-4">
          <div>
            <p
              className="text-xs uppercase tracking-wider
                          font-semibold text-green-700"
            >
              Step 02
            </p>

            <h3
              className="text-base font-semibold
                           text-gray-900 mt-1"
            >
              Upload your edited spreadsheet
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              Select the file containing your product updates.
            </p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            disabled={busy !== null}
            className="hidden"
            onChange={(e) => selectFile(e.target.files?.[0] ?? null)}
          />

          {file ? (
            <div
              className="flex items-center gap-3
                            border border-green-200 bg-green-50/50
                            rounded-xl p-4"
            >
              <div
                className="h-11 w-11 shrink-0
                              flex items-center justify-center
                              rounded-lg bg-green-100
                              text-green-700"
              >
                <FileSpreadsheet size={24} />
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className="text-sm font-semibold
                              text-gray-800 break-all"
                >
                  {file.name}
                </p>

                <p className="text-xs text-gray-500 mt-1">
                  {formatFileSize(file.size)} · Ready for preview
                </p>
              </div>

              <button
                type="button"
                onClick={reset}
                disabled={busy !== null}
                aria-label="Remove selected spreadsheet"
                className="p-2 rounded-lg text-gray-400
                           hover:bg-white hover:text-red-600
                           disabled:opacity-40 transition-colors"
              >
                <X size={19} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => inputRef.current?.click()}
              className="w-full flex flex-col items-center
                         justify-center rounded-xl border-2
                         border-dashed border-gray-200
                         bg-gray-50/50 hover:border-green-400
                         hover:bg-green-50/40 px-5 py-9
                         transition-colors disabled:opacity-50"
            >
              <div
                className="h-12 w-12 rounded-full
                              bg-green-100 text-green-700
                              flex items-center justify-center mb-3"
              >
                <FileUp size={24} />
              </div>

              <span className="font-semibold text-sm text-gray-800">
                Click to select a spreadsheet
              </span>

              <span className="text-xs text-gray-500 mt-2">
                XLSX, XLS or CSV · Maximum 5 MB
              </span>

              <span
                className="mt-4 text-sm font-semibold
                               text-[color:var(--green-600)]"
              >
                Browse files
              </span>
            </button>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg
                         border border-red-200 bg-red-50
                         p-3 text-sm text-red-700"
            >
              <AlertTriangle size={17} className="shrink-0" />
              {error}
            </div>
          )}

          <div
            className="flex flex-col sm:flex-row
                          sm:items-center gap-3"
          >
            <button
              type="button"
              onClick={() => void send(false)}
              disabled={!file || busy !== null}
              className="inline-flex justify-center items-center
                         gap-2 rounded-xl px-5 py-3
                         bg-[color:var(--green-600)] hover:bg-[color:var(--green-700)]
                         text-white text-sm font-semibold
                         disabled:bg-gray-200
                         disabled:text-gray-400
                         disabled:cursor-not-allowed
                         transition-colors"
            >
              {busy === "preview" ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Upload size={18} />
              )}

              {busy === "preview"
                ? "Checking spreadsheet..."
                : "Preview changes"}
            </button>

            <p
              className="text-xs text-gray-500
                          flex items-center gap-1.5"
            >
              <Info size={15} className="shrink-0" />
              No changes are saved during preview.
            </p>
          </div>
        </section>

        {/* Step 3 */}
        <section className="border-t border-gray-100 pt-7 space-y-5">
          <div>
            <p
              className="text-xs uppercase tracking-wider
                          font-semibold text-green-700"
            >
              Step 03
            </p>

            <h3
              className="text-base font-semibold
                           text-gray-900 mt-1"
            >
              Review and apply changes
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              Check the affected products before confirming.
            </p>
          </div>

          {!result && (
            <div
              className="flex flex-col items-center
                            justify-center py-10 px-4
                            rounded-xl border border-dashed
                            border-gray-200 text-center"
            >
              <ListChecks size={32} className="text-gray-300" />

              <p
                className="text-sm font-medium
                            text-gray-600 mt-3"
              >
                No preview available
              </p>

              <p className="text-xs text-gray-400 mt-1 max-w-sm">
                Upload your edited spreadsheet and click Preview changes to see
                the results here.
              </p>
            </div>
          )}

          {result && (
            <div className="space-y-5">
              {/* Statistics */}
              <div
                className="grid grid-cols-2
                              lg:grid-cols-4 gap-3"
              >
                {[
                  {
                    label: "Rows processed",
                    value: result.totalRows,
                    color: "text-gray-900",
                    bg: "bg-gray-50",
                  },
                  {
                    label: finished ? "Updated" : "Will change",
                    value: result.changedCount,
                    color: "text-green-700",
                    bg: "bg-green-50",
                  },
                  {
                    label: "Unchanged",
                    value: result.unchangedCount,
                    color: "text-blue-700",
                    bg: "bg-blue-50",
                  },
                  {
                    label: "Errors",
                    value: result.errorCount,
                    color: "text-amber-700",
                    bg: "bg-amber-50",
                  },
                ].map((stat) => (
                  <div key={stat.label} className={`rounded-xl p-4 ${stat.bg}`}>
                    <p className="text-xs font-medium text-gray-500">
                      {stat.label}
                    </p>

                    <p
                      className={`text-2xl font-bold mt-2
                                   tabular-nums ${stat.color}`}
                    >
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Status message */}
              <div
                role="status"
                className={`flex items-start gap-3 p-4
                  rounded-xl border ${
                    result.errorCount > 0
                      ? "bg-amber-50 border-amber-200"
                      : "bg-green-50 border-green-200"
                  }`}
              >
                {result.errorCount > 0 ? (
                  <AlertTriangle
                    size={22}
                    className="text-amber-600 shrink-0"
                  />
                ) : (
                  <CheckCircle2 size={22} className="text-green-600 shrink-0" />
                )}

                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    {finished
                      ? "Update operation completed"
                      : result.changedCount > 0
                        ? "Your changes are ready for review"
                        : "No product changes detected"}
                  </p>

                  <p className="text-sm text-gray-600 mt-1">
                    {finished
                      ? `${result.changedCount} products were updated.`
                      : `${result.changedCount} products have proposed changes.`}

                    {result.errorCount > 0 &&
                      ` ${result.errorCount} invalid rows ${
                        finished ? "were" : "will be"
                      } skipped.`}
                  </p>
                </div>
              </div>

              {/* Row errors */}
              {result.errors.length > 0 && (
                <details
                  className="rounded-xl border
                                    border-amber-200
                                    overflow-hidden"
                >
                  <summary
                    className="cursor-pointer bg-amber-50
                                      px-4 py-4 text-sm font-semibold
                                      text-amber-800"
                  >
                    View spreadsheet errors ({result.errorCount})
                  </summary>

                  <div
                    className="divide-y divide-gray-100
                                  max-h-80 overflow-y-auto"
                  >
                    {result.errors.map((item) => (
                      <div key={`${item.row}-${item.id}`} className="p-4">
                        <p className="text-sm font-semibold text-gray-800">
                          Row {item.row}
                          {item.name ? ` — ${item.name}` : ""}
                        </p>

                        <p
                          className="text-sm text-red-600 mt-1
                                      break-words"
                        >
                          {item.error}
                        </p>
                      </div>
                    ))}
                  </div>
                </details>
              )}

              {/* Product changes */}
              {result.changes.length > 0 && (
                <div className="space-y-3">
                  <div
                    className="flex items-center
                                  justify-between gap-3"
                  >
                    <h4 className="text-sm font-semibold text-gray-900">
                      {finished ? "Changes made" : "Proposed product changes"}
                    </h4>

                    <span className="text-xs text-gray-500">
                      {result.changes.length} products
                    </span>
                  </div>

                  <div
                    className="space-y-3 max-h-[650px]
                                  overflow-y-auto pr-1"
                  >
                    {visibleChanges.map((product) => (
                      <div
                        key={product.id}
                        className="rounded-xl border
                                   border-gray-200 overflow-hidden"
                      >
                        <div
                          className="bg-gray-50
                                        border-b border-gray-100
                                        p-4 flex items-center
                                        justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p
                              className="font-semibold text-sm
                                          text-gray-900 break-words"
                            >
                              {product.name}
                            </p>

                            <p className="text-xs text-gray-500 mt-1">
                              Product update
                            </p>
                          </div>

                          <span
                            className="shrink-0 text-xs
                                           font-medium rounded-md
                                           bg-green-100
                                           text-green-700 px-2 py-1"
                          >
                            {product.fields.length} field(s)
                          </span>
                        </div>

                        <div className="divide-y divide-gray-100">
                          {product.fields.map((field) => (
                            <div key={field.field} className="p-4 space-y-2">
                              <p
                                className="text-xs font-semibold
                                            uppercase tracking-wide
                                            text-gray-500"
                              >
                                {FIELD_LABELS[field.field] || field.field}
                              </p>

                              <div
                                className="grid grid-cols-1
                                              sm:grid-cols-[1fr_auto_1fr]
                                              gap-2 items-center"
                              >
                                <div
                                  className="rounded-lg
                                                bg-red-50 p-3
                                                min-w-0"
                                >
                                  <p
                                    className="text-[11px]
                                                font-medium
                                                text-red-500 mb-1"
                                  >
                                    Previous value
                                  </p>

                                  <p
                                    className="text-sm text-red-700
                                                line-through
                                                break-words
                                                whitespace-pre-wrap"
                                  >
                                    {field.from || "(empty)"}
                                  </p>
                                </div>

                                <ArrowRight
                                  size={17}
                                  className="hidden sm:block
                                             text-gray-400"
                                />

                                <div
                                  className="rounded-lg
                                                bg-green-50 p-3
                                                min-w-0"
                                >
                                  <p
                                    className="text-[11px]
                                                font-medium
                                                text-green-600 mb-1"
                                  >
                                    New value
                                  </p>

                                  <p
                                    className="text-sm text-green-800
                                                break-words
                                                whitespace-pre-wrap"
                                  >
                                    {field.to || "(empty)"}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {result.changes.length > SHOW_PRODUCTS && (
                    <button
                      type="button"
                      onClick={() => setShowAllChanges((previous) => !previous)}
                      className="w-full rounded-lg border
                                 border-gray-200 px-4 py-3
                                 text-sm font-medium
                                 text-green-700 hover:bg-green-50
                                 transition-colors"
                    >
                      {showAllChanges
                        ? "Show fewer products"
                        : `Show all ${result.changes.length} products`}
                    </button>
                  )}

                  <p className="text-xs text-gray-500">
                    Long text values may be shortened in this preview. All valid
                    changes are included when you apply the spreadsheet.
                  </p>
                </div>
              )}

              {/* Final actions */}
              <div
                className="flex flex-col sm:flex-row
                              sm:items-center sm:justify-end
                              gap-3 pt-5 border-t border-gray-100"
              >
                <button
                  type="button"
                  onClick={reset}
                  disabled={busy !== null}
                  className="inline-flex items-center
                             justify-center gap-2 rounded-xl
                             border border-gray-200
                             px-5 py-3 text-sm font-medium
                             text-gray-600 hover:bg-gray-50
                             disabled:opacity-50
                             transition-colors"
                >
                  <RefreshCw size={16} />

                  {finished ? "Start another update" : "Start over"}
                </button>

                {!finished && result.changedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(true)}
                    disabled={!file || busy !== null}
                    className="inline-flex items-center
                               justify-center gap-2 rounded-xl
                               bg-[color:var(--green-600)] hover:bg-[color:var(--green-800)]
                               px-5 py-3 text-sm font-semibold
                               text-white disabled:opacity-50
                               disabled:cursor-not-allowed
                               transition-colors"
                  >
                    <Save size={18} />
                    {`Apply ${result.changedCount} product updates`}
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Confirmation modal */}
      {showConfirmModal && result && (
        <div
          className="fixed inset-0 z-50 flex items-center
                     justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={() => !busy && setShowConfirmModal(false)}
          />

          {/* Modal panel */}
          <div
            className="relative w-full max-w-md rounded-2xl
                       border border-gray-200 bg-white
                       shadow-xl overflow-hidden"
          >
            <div className="p-6 sm:p-7">
              <div className="flex items-start gap-4">
                <div
                  className="flex h-11 w-11 shrink-0
                             items-center justify-center
                             rounded-xl bg-amber-50
                             text-amber-600"
                >
                  <AlertTriangle size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3
                    id="confirm-modal-title"
                    className="text-lg font-semibold text-gray-900"
                  >
                    Confirm product updates
                  </h3>

                  <p className="mt-2 text-sm text-gray-600 leading-relaxed">
                    Apply the proposed changes to{" "}
                    <span className="font-semibold text-gray-900">
                      {result.changedCount} product
                      {result.changedCount === 1 ? "" : "s"}
                    </span>
                    ?
                  </p>

                  <p className="mt-2 text-sm text-gray-500 leading-relaxed">
                    The server will validate the spreadsheet again before
                    saving. This action cannot be undone from this screen.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => !busy && setShowConfirmModal(false)}
                  disabled={busy !== null}
                  aria-label="Close"
                  className="p-1.5 rounded-lg text-gray-400
                             hover:bg-gray-100 hover:text-gray-600
                             disabled:opacity-40 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div
              className="flex flex-col-reverse sm:flex-row
                         sm:justify-end gap-3 px-6 sm:px-7
                         py-4 bg-gray-50 border-t border-gray-100"
            >
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={busy !== null}
                className="inline-flex items-center justify-center
                           rounded-xl border border-gray-200
                           px-5 py-2.5 text-sm font-medium
                           text-gray-700 hover:bg-white
                           disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void send(true)}
                disabled={busy !== null}
                className="inline-flex items-center justify-center
                           gap-2 rounded-xl bg-[color:var(--green-600)]
                           hover:bg-[color:var(--green-700)] px-5 py-2.5
                           text-sm font-semibold text-white
                           disabled:opacity-50
                           disabled:cursor-not-allowed
                           transition-colors"
              >
                {busy === "apply" ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Saving changes...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Apply {result.changedCount} update
                    {result.changedCount === 1 ? "" : "s"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
