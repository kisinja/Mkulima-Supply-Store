"use client";

import { useRef, useState } from "react";
import {
  Upload,
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  FileUp,
  FileSpreadsheet,
  PackagePlus,
  X,
  Copy,
  Info,
  List,
  RefreshCw,
  ChevronDown,
} from "lucide-react";

import { showToast } from "@/components/ui/Toaster";

interface Category {
  id: string;
  name: string;
  emoji?: string;
}

interface ImportRowError {
  row: number;
  error: string;
  rowData?: Record<string, unknown>;
}

interface ImportSuccess {
  row: number;
  name: string;
  id: string;
}

interface ImportResult {
  message?: string;
  successes: number;
  errors: number;
  details?: {
    successes?: ImportSuccess[];
    errors?: ImportRowError[];
  };
}

const CSV_HEADERS = [
  "name",
  "description",
  "long_description",
  "price",
  "stock",
  "category_id",
  "emoji",
  "badge",
  "featured",
  "is_active",
  "features",
  "images",
  "specifications",
];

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
    /at\s+\S+\s+\(/,
    /[A-Z]:\\Users\\/i,
    /\/home\/|\/Users\//i,
    /node_modules/i,
    /__next|__TURBO/i,
    /Cannot read propert/i,
    /undefined is not/i,
  ];

  const looksTechnical =
    message.length > 160 ||
    technicalPatterns.some((pattern) => pattern.test(message));

  if (looksTechnical) {
    return "Something went wrong while importing products. Please try again. If the problem continues, contact support.";
  }

  return message;
}

export default function BulkProductUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const [result, setResult] = useState<ImportResult | null>(null);

  const [error, setError] = useState("");

  const [categories, setCategories] = useState<Category[]>([]);

  const [categoriesLoading, setCategoriesLoading] = useState(false);

  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  const [showCategories, setShowCategories] = useState(false);

  const [categoriesError, setCategoriesError] = useState("");

  const [copiedCategory, setCopiedCategory] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  function downloadTemplate() {
    // Download an empty template so example products
    // cannot accidentally be imported.
    const csvContent = `${CSV_HEADERS.join(",")}\r\n`;

    const blob = new Blob(["\uFEFF", csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "mkulima-product-import-template.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    showToast("CSV template downloaded.", "success");
  }

  async function loadCategories() {
    if (categoriesLoading) return;

    setCategoriesLoading(true);
    setCategoriesError("");

    try {
      const res = await fetch("/api/admin/categories", {
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || data.error || "Unable to load categories.",
        );
      }

      const categoryList = Array.isArray(data) ? data : data.categories;

      if (!Array.isArray(categoryList)) {
        throw new Error("Invalid category response.");
      }

      setCategories(categoryList);
      setCategoriesLoaded(true);
    } catch (err) {
      setCategoriesError(
        err instanceof Error ? err.message : "Unable to load categories.",
      );
    } finally {
      setCategoriesLoading(false);
    }
  }

  function toggleCategories() {
    if (showCategories) {
      setShowCategories(false);
      return;
    }

    setShowCategories(true);

    if (!categoriesLoaded && !categoriesLoading) {
      void loadCategories();
    }
  }

  async function copyCategoryId(id: string) {
    try {
      await navigator.clipboard.writeText(id);

      setCopiedCategory(id);
      showToast("Category ID copied.", "success");
    } catch {
      showToast(
        "Unable to copy automatically. Select and copy the ID manually.",
        "error",
      );
    }
  }

  function selectFile(selectedFile: File | null) {
    if (loading) return;

    setResult(null);
    setError("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!/\.csv$/i.test(selectedFile.name)) {
      setError("Only CSV files are supported for new products.");
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected CSV file is empty.");
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      return;
    }

    setFile(selectedFile);
  }

  function reset() {
    if (loading) return;

    setFile(null);
    setResult(null);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function handleUpload() {
    if (!file || loading) return;

    const confirmed = window.confirm(
      "This operation will create new products in your catalogue. " +
        "Valid rows will be saved immediately. Do you want to continue?",
    );

    if (!confirmed) return;

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const formData = new FormData();

      formData.append("file", file);

      const res = await fetch("/api/admin/products/bulk-upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Unable to import products.");
      }

      if (
        typeof data.successes !== "number" ||
        typeof data.errors !== "number"
      ) {
        throw new Error("Invalid import response.");
      }

      const response = data as ImportResult;

      setResult(response);

      if (response.successes > 0) {
        showToast(
          response.errors > 0
            ? `Imported ${response.successes} products. ${response.errors} rows failed.`
            : `Successfully imported ${response.successes} products.`,
          "success",
        );
      } else {
        showToast(
          response.errors > 0
            ? "No products were imported. Review the errors."
            : "No product rows were imported.",
          "error",
        );
      }

      // Clear the submitted file to prevent accidental
      // re-importing of products that were already created.
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (err) {
      const raw =
        err instanceof Error ? err.message : "Unable to upload the file.";
      const message = getFriendlyError(raw);

      setError(
        `${message} Check the product catalogue before retrying, ` +
          "as some rows may already have been processed.",
      );

      // Require intentional file selection before retrying.
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }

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
                          rounded-xl bg-green-50
                          text-[color:var(--green-600)]"
          >
            <PackagePlus size={25} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Import new products
            </h2>

            <p
              className="text-sm text-gray-500 mt-1
                          leading-relaxed max-w-2xl"
            >
              Prepare a CSV spreadsheet containing your new products and upload
              it to add them to the store catalogue.
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-7 space-y-8">
        {/* Step indicators */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {[
            { number: 1, label: "Get template" },
            { number: 2, label: "Prepare CSV" },
            { number: 3, label: "Import products" },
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
              Download the import template
            </h3>

            <p
              className="text-sm text-gray-500 mt-1
                          leading-relaxed"
            >
              Use our prepared CSV template to ensure your spreadsheet contains
              the correct column headings.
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
                  className="w-11 h-11 shrink-0
                                flex items-center
                                justify-center rounded-lg
                                bg-green-100 text-green-700"
                >
                  <FileSpreadsheet size={23} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    New product import template
                  </p>

                  <p className="text-xs text-gray-500 mt-1">
                    Empty CSV · All supported columns
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex items-center
                           justify-center gap-2 rounded-lg
                           bg-[color:var(--green-600)] hover:bg-[color:var(--green-700)]
                           px-4 py-2.5 text-sm font-medium
                           text-white transition-colors"
              >
                <Download size={17} />
                Download template
              </button>
            </div>
          </div>
        </section>

        {/* Step 2 */}
        <section className="border-t border-gray-100 pt-7 space-y-5">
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
              Prepare your product information
            </h3>

            <p
              className="text-sm text-gray-500 mt-1
                          leading-relaxed"
            >
              Open the template in Excel or Google Sheets. Add one new product
              per row, then save the spreadsheet as a CSV file.
            </p>
          </div>

          {/* Required fields */}
          <div
            className="rounded-xl border border-gray-200
                          overflow-hidden"
          >
            <div
              className="px-4 py-3.5 bg-gray-50
                            border-b border-gray-200"
            >
              <p className="text-sm font-semibold text-gray-800">
                Required product fields
              </p>

              <p className="text-xs text-gray-500 mt-1">
                These three fields must be provided for every product.
              </p>
            </div>

            <div className="divide-y divide-gray-100">
              {[
                {
                  field: "name",
                  description: "The name of your new product.",
                  example: "Hybrid Maize Seeds 2kg",
                },
                {
                  field: "price",
                  description: "The selling price in Kenyan shillings.",
                  example: "850",
                },
                {
                  field: "category_id",
                  description: "The ID of an existing product category.",
                  example: "Copy from the category reference below",
                },
              ].map((item) => (
                <div
                  key={item.field}
                  className="grid grid-cols-1 sm:grid-cols-[140px_1fr]
                             gap-2 sm:gap-4 p-4"
                >
                  <div>
                    <code
                      className="text-xs font-semibold
                                     bg-green-50 text-green-800
                                     px-2 py-1 rounded"
                    >
                      {item.field}
                    </code>
                  </div>

                  <div>
                    <p className="text-sm text-gray-700">{item.description}</p>

                    <p className="text-xs text-gray-500 mt-1">
                      Example: {item.example}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Category reference */}
          <div
            className="rounded-xl border border-gray-200
                          overflow-hidden"
          >
            <button
              type="button"
              onClick={toggleCategories}
              aria-expanded={showCategories}
              className="w-full flex items-center gap-3
                         p-4 text-left hover:bg-gray-50
                         transition-colors"
            >
              <div
                className="w-10 h-10 shrink-0
                              rounded-lg bg-green-50
                              text-green-700 flex
                              items-center justify-center"
              >
                <List size={20} />
              </div>

              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-800">
                  Category ID reference
                </p>

                <p className="text-xs text-gray-500 mt-1">
                  View and copy IDs from your existing categories.
                </p>
              </div>

              <ChevronDown
                size={19}
                className={`text-gray-400 transition-transform ${
                  showCategories ? "rotate-180" : ""
                }`}
              />
            </button>

            {showCategories && (
              <div className="border-t border-gray-100 p-4 space-y-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void loadCategories()}
                    disabled={categoriesLoading}
                    className="inline-flex items-center gap-1.5
                               text-xs font-medium text-green-700
                               hover:text-green-900
                               disabled:opacity-50"
                  >
                    <RefreshCw
                      size={14}
                      className={categoriesLoading ? "animate-spin" : ""}
                    />
                    Refresh categories
                  </button>
                </div>

                {categoriesLoading ? (
                  <div
                    className="flex items-center
                                  justify-center gap-2 py-6
                                  text-sm text-gray-500"
                  >
                    <Loader2 size={19} className="animate-spin" />
                    Loading categories...
                  </div>
                ) : categoriesError ? (
                  <div
                    role="alert"
                    className="rounded-lg bg-red-50
                               p-3 text-sm text-red-700"
                  >
                    {categoriesError}
                  </div>
                ) : categories.length === 0 ? (
                  <p
                    className="text-sm text-gray-500
                                text-center py-5"
                  >
                    No categories found. Create a product category before
                    importing.
                  </p>
                ) : (
                  <div
                    className="divide-y divide-gray-100
                                  max-h-72 overflow-y-auto"
                  >
                    {categories.map((category) => (
                      <div
                        key={category.id}
                        className="flex items-center
                                   justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p
                            className="text-sm font-medium
                                        text-gray-800"
                          >
                            {category.emoji ? `${category.emoji} ` : ""}
                            {category.name}
                          </p>

                          <code
                            className="block mt-1 text-xs
                                           text-gray-500
                                           break-all select-all"
                          >
                            {category.id}
                          </code>
                        </div>

                        <button
                          type="button"
                          onClick={() => void copyCategoryId(category.id)}
                          className="shrink-0 inline-flex
                                     items-center gap-1.5
                                     rounded-md px-2.5 py-2
                                     bg-gray-100 text-xs
                                     font-medium text-gray-600
                                     hover:bg-green-100
                                     hover:text-green-800
                                     transition-colors"
                        >
                          {copiedCategory === category.id ? (
                            <CheckCircle2
                              size={14}
                              className="text-green-600"
                            />
                          ) : (
                            <Copy size={14} />
                          )}

                          {copiedCategory === category.id
                            ? "Copied"
                            : "Copy ID"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Additional field instructions */}
          <details className="rounded-xl border border-gray-200">
            <summary
              className="cursor-pointer p-4
                                text-sm font-semibold
                                text-gray-800"
            >
              Optional fields and formatting instructions
            </summary>

            <div
              className="border-t border-gray-100
                            p-4 space-y-4 text-sm"
            >
              {[
                {
                  field: "description / long_description",
                  description: "Short and detailed product descriptions.",
                },
                {
                  field: "stock",
                  description:
                    "Available quantity. Enter a whole number such as 50. Defaults to 0.",
                },
                {
                  field: "emoji / badge",
                  description: "Optional product emoji and promotional badge.",
                },
                {
                  field: "features",
                  description:
                    "Separate features using the pipe character (|) or new lines inside a cell.",
                },
                {
                  field: "images",
                  description:
                    "Full image URLs separated by commas. Keep multiple URLs inside the same spreadsheet cell.",
                },
                {
                  field: "featured",
                  description:
                    "Enter lowercase true to feature the product, or false.",
                },
                {
                  field: "is_active",
                  description:
                    "Enter lowercase true to make the product visible, or false to keep it hidden. Defaults to true.",
                },
                {
                  field: "specifications",
                  description:
                    'Optional valid JSON object, such as {"origin":"Kenya"}.',
                },
              ].map((item) => (
                <div key={item.field}>
                  <code
                    className="text-xs font-semibold
                                   text-green-800
                                   break-all"
                  >
                    {item.field}
                  </code>

                  <p className="text-gray-500 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </details>
        </section>

        {/* Step 3 */}
        <section className="border-t border-gray-100 pt-7 space-y-4">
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
              Upload and import products
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              Select your completed CSV spreadsheet.
            </p>
          </div>

          {/* Import warning */}
          <div
            className="flex items-start gap-3
                          bg-amber-50 border
                          border-amber-200 rounded-xl p-4"
          >
            <AlertTriangle
              size={20}
              className="text-amber-600 shrink-0 mt-0.5"
            />

            <div>
              <p className="text-sm font-semibold text-amber-900">
                This operation creates new products
              </p>

              <p
                className="text-sm text-amber-800
                            mt-1 leading-relaxed"
              >
                Unlike Bulk Update, valid products are saved immediately during
                import. Uploading products that already exist may create
                duplicates.
              </p>
            </div>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".csv"
            disabled={loading}
            className="hidden"
            onChange={(e) => selectFile(e.target.files?.[0] ?? null)}
          />

          {file ? (
            <div
              className="flex items-center gap-3
                            rounded-xl border border-green-200
                            bg-green-50/50 p-4"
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
                  {formatFileSize(file.size)} · CSV document
                </p>
              </div>

              <button
                type="button"
                onClick={reset}
                disabled={loading}
                aria-label="Remove selected CSV file"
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
              onClick={() => inputRef.current?.click()}
              disabled={loading}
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

              <span className="text-sm font-semibold text-gray-800">
                Click to select your CSV file
              </span>

              <span className="text-xs text-gray-500 mt-2">
                Supported file format: .csv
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
              onClick={() => void handleUpload()}
              disabled={!file || loading}
              className="inline-flex justify-center items-center
                         gap-2 rounded-xl px-5 py-3
                         bg-[color:var(--green-600)] hover:bg-[color:var(--green-700)]
                         text-white text-sm font-semibold
                         disabled:bg-gray-200
                         disabled:text-gray-400
                         disabled:cursor-not-allowed
                         transition-colors"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Upload size={18} />
              )}

              {loading ? "Importing products..." : "Import new products"}
            </button>

            <p
              className="text-xs text-gray-500
                          flex items-center gap-1.5"
            >
              <Info size={15} className="shrink-0" />
              Each spreadsheet row is processed individually.
            </p>
          </div>

          {loading && (
            <div
              role="status"
              className="rounded-xl bg-blue-50
                         border border-blue-100 p-4
                         flex items-start gap-3"
            >
              <Loader2
                size={21}
                className="animate-spin text-blue-600 shrink-0"
              />

              <div>
                <p className="text-sm font-semibold text-blue-800">
                  Processing your product catalogue
                </p>

                <p className="text-xs text-blue-700 mt-1">
                  Keep this page open until the import results are displayed.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Import results */}
        {result && (
          <section className="border-t border-gray-100 pt-7 space-y-5">
            <div>
              <p
                className="text-xs uppercase tracking-wider
                            font-semibold text-green-700"
              >
                Import report
              </p>

              <h3 className="text-base font-semibold text-gray-900 mt-1">
                Import results
              </h3>
            </div>

            {/* Summary statistics */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                {
                  label: "Total processed",
                  value: result.successes + result.errors,
                  color: "text-gray-900",
                  bg: "bg-gray-50",
                },
                {
                  label: "Products created",
                  value: result.successes,
                  color: "text-green-700",
                  bg: "bg-green-50",
                },
                {
                  label: "Failed rows",
                  value: result.errors,
                  color: "text-amber-700",
                  bg: "bg-amber-50",
                },
              ].map((stat) => (
                <div key={stat.label} className={`rounded-xl p-4 ${stat.bg}`}>
                  <p className="text-xs font-medium text-gray-500">
                    {stat.label}
                  </p>

                  <p
                    className={`text-2xl font-bold
                                 mt-2 tabular-nums ${stat.color}`}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Result message */}
            <div
              role="status"
              className={`rounded-xl border p-4
                flex items-start gap-3 ${
                  result.errors > 0 || result.successes === 0
                    ? "bg-amber-50 border-amber-200"
                    : "bg-green-50 border-green-200"
                }`}
            >
              {result.errors > 0 || result.successes === 0 ? (
                <AlertTriangle size={23} className="text-amber-600 shrink-0" />
              ) : (
                <CheckCircle2 size={23} className="text-green-600 shrink-0" />
              )}

              <div>
                <p className="text-sm font-semibold text-gray-800">
                  {result.successes === 0
                    ? "No products were imported"
                    : result.errors > 0
                      ? "Import completed with some errors"
                      : "Import completed successfully"}
                </p>

                <p className="text-sm text-gray-600 mt-1">
                  {result.successes} new products were created.
                  {result.errors > 0 &&
                    ` ${result.errors} rows could not be imported.`}
                </p>

                {result.errors > 0 && result.successes > 0 && (
                  <p className="text-xs text-amber-800 mt-2">
                    Only correct and re-upload the failed rows. Uploading the
                    entire file again may create duplicate products.
                  </p>
                )}
              </div>
            </div>

            {/* Successful products */}
            {Boolean(result.details?.successes?.length) && (
              <details
                className="rounded-xl border
                                  border-gray-200 overflow-hidden"
              >
                <summary
                  className="cursor-pointer bg-gray-50
                                    p-4 text-sm font-semibold
                                    text-green-800"
                >
                  View successfully imported products ({result.successes})
                </summary>

                <div
                  className="max-h-80 overflow-y-auto
                                divide-y divide-gray-100"
                >
                  {result.details?.successes?.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 p-4">
                      <CheckCircle2
                        size={18}
                        className="text-green-600 shrink-0"
                      />

                      <div className="min-w-0">
                        <p
                          className="text-sm font-medium
                                      text-gray-800 break-words"
                        >
                          {item.name}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          Spreadsheet row {item.row}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            )}

            {/* Failed products */}
            {Boolean(result.details?.errors?.length) && (
              <details
                open
                className="rounded-xl border
                           border-amber-200 overflow-hidden"
              >
                <summary
                  className="cursor-pointer bg-amber-50
                                    p-4 text-sm font-semibold
                                    text-amber-800"
                >
                  View failed rows ({result.errors})
                </summary>

                <div
                  className="divide-y divide-gray-100
                                max-h-96 overflow-y-auto"
                >
                  {result.details?.errors?.map((item, index) => (
                    <div key={`${item.row}-${index}`} className="p-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="rounded-md bg-red-50
                                         text-red-700 text-xs
                                         font-semibold px-2 py-1"
                        >
                          Row {item.row}
                        </span>

                        {item.rowData?.name != null && (
                          <span
                            className="text-sm
                                           font-medium text-gray-800
                                           break-all"
                          >
                            {String(item.rowData.name)}
                          </span>
                        )}
                      </div>

                      <p
                        className="text-sm text-red-600
                                    leading-relaxed break-words"
                      >
                        {item.error}
                      </p>

                      {item.rowData && (
                        <details>
                          <summary
                            className="cursor-pointer
                                              text-xs
                                              text-gray-500"
                          >
                            View original row data
                          </summary>

                          <pre
                            className="mt-2 rounded-lg
                                          bg-gray-50
                                          border border-gray-100
                                          p-3 text-xs
                                          text-gray-600
                                          whitespace-pre-wrap
                                          break-all overflow-auto"
                          >
                            {JSON.stringify(item.rowData, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            )}

            <div
              className="flex justify-end pt-4
                            border-t border-gray-100"
            >
              <button
                type="button"
                onClick={reset}
                disabled={loading}
                className="inline-flex items-center
                           justify-center gap-2 rounded-xl
                           border border-gray-200
                           px-5 py-3 text-sm font-medium
                           text-gray-600 hover:bg-gray-50
                           disabled:opacity-50
                           transition-colors"
              >
                <RefreshCw size={16} />
                Start another import
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
