"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Package,
  PackagePlus,
  FileSpreadsheet,
  CheckCircle2,
  ShieldCheck,
  Info,
} from "lucide-react";

import BulkProductUpload from "@/components/admin/BulkProductUpload";
import BulkProductEdit from "@/components/admin/BulkProductEdit";

type Workflow = "update" | "import";

const workflows = [
  {
    id: "update" as const,
    title: "Bulk Update",
    subtitle: "Edit existing products",
    description:
      "Download your current catalogue and update prices, stock, descriptions and other product details in one spreadsheet.",
    icon: FileSpreadsheet,
    format: "Excel or CSV",
    action: "Preview before saving",
  },
  {
    id: "import" as const,
    title: "Bulk Import",
    subtitle: "Add new products",
    description:
      "Upload a prepared CSV file to create multiple new products without adding them individually.",
    icon: PackagePlus,
    format: "CSV only",
    action: "Creates new products",
  },
];

export default function AdminImportProductsPage() {
  const [workflow, setWorkflow] = useState<Workflow>("update");

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Breadcrumb */}
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-2 text-sm font-medium
                   text-gray-500 hover:text-[color:var(--green-600)] transition-colors"
      >
        <ArrowLeft size={16} />
        Back to products
      </Link>

      {/* Page header */}
      <div
        className="flex flex-col sm:flex-row sm:items-center
                      sm:justify-between gap-5"
      >
        <div className="flex items-start gap-4">
          <div
            className="hidden sm:flex h-14 w-14 shrink-0
                          items-center justify-center rounded-2xl
                          bg-[color:var(--green-800)] text-white shadow-sm"
          >
            <Package size={27} />
          </div>

          <div>
            <p
              className="text-xs font-semibold uppercase
                          tracking-widest text-[color:var(--green-600)] mb-1"
            >
              Catalogue management
            </p>

            <h1
              className="text-2xl sm:text-3xl font-bold
                           tracking-tight text-gray-900"
            >
              Bulk Product Management
            </h1>

            <p
              className="text-sm text-gray-500 mt-2 max-w-xl
                          leading-relaxed"
            >
              Update your existing catalogue or introduce new products using
              spreadsheet files. Manage hundreds of products without editing
              them individually.
            </p>
          </div>
        </div>

        <div
          className="inline-flex self-start items-center gap-2
                        rounded-full border border-green-200
                        bg-green-50 px-3 py-1.5 text-xs
                        font-medium text-green-700"
        >
          <ShieldCheck size={14} />
          Admin workspace
        </div>
      </div>

      {/* Workflow selection */}
      <section>
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-900">
            What would you like to do?
          </h2>

          <p className="text-xs text-gray-500 mt-1">
            Select the appropriate operation for your products.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {workflows.map((item) => {
            const Icon = item.icon;
            const active = workflow === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setWorkflow(item.id)}
                aria-pressed={active}
                className={`group relative w-full text-left
                  rounded-2xl border-2 p-5 sm:p-6
                  transition-all duration-200
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-green-500
                  ${
                    active
                      ? "border-[color:var(--green-600)] bg-white shadow-sm"
                      : "border-gray-200 bg-white hover:border-green-300"
                  }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-12 h-12 rounded-xl flex
                      items-center justify-center ${
                        active
                          ? "bg-[color:var(--green-600)] text-white"
                          : "bg-gray-100 text-gray-500"
                      }`}
                  >
                    <Icon size={24} />
                  </div>

                  {active ? (
                    <CheckCircle2 size={22} className="text-[color:var(--green-600)]" />
                  ) : (
                    <ArrowRight
                      size={20}
                      className="text-gray-300
                                 group-hover:text-green-600
                                 transition-colors"
                    />
                  )}
                </div>

                <div className="mt-4">
                  <h3
                    className={`text-lg font-bold ${
                      active ? "text-[color:var(--green-800)]" : "text-gray-800"
                    }`}
                  >
                    {item.title}
                  </h3>

                  <p className="text-sm font-medium text-gray-700 mt-1">
                    {item.subtitle}
                  </p>

                  <p className="text-sm text-gray-500 leading-relaxed mt-2">
                    {item.description}
                  </p>
                </div>

                <div
                  className="flex flex-wrap gap-2 mt-5
                                pt-4 border-t border-gray-100"
                >
                  <span
                    className="text-xs font-medium
                                   bg-gray-100 text-gray-600
                                   rounded-md px-2.5 py-1"
                  >
                    {item.format}
                  </span>

                  <span
                    className={`text-xs font-medium rounded-md
                      px-2.5 py-1 ${
                        active
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                  >
                    {item.action}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected workflow information */}
      <div
        className="flex items-start gap-3 rounded-xl
                      border border-blue-100 bg-blue-50/70
                      px-4 py-3.5"
      >
        <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />

        <div className="text-sm text-blue-800 leading-relaxed">
          {workflow === "update" ? (
            <>
              <strong>Updating existing products?</strong> Use a spreadsheet
              exported from this page. Products are matched using their unique
              IDs. This operation does not create or delete products.
            </>
          ) : (
            <>
              <strong>Importing new products?</strong> Use a CSV containing
              products you want to add. This operation creates new records and
              does not update existing products.
            </>
          )}
        </div>
      </div>

      {/* Keep both components mounted to preserve their state */}
      <section className={workflow === "update" ? "block" : "hidden"}>
        <BulkProductEdit />
      </section>

      <section className={workflow === "import" ? "block" : "hidden"}>
        <BulkProductUpload />
      </section>

      {/* Footer */}
      <div
        className="flex items-center justify-center gap-2
                      text-center text-xs text-gray-400 pb-5"
      >
        <ShieldCheck size={15} />
        Bulk product operations are restricted to authorized administrators.
      </div>
    </div>
  );
}
