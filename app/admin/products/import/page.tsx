"use client";

import BulkProductUpload from "@/components/admin/BulkProductUpload";
import BulkProductEdit from "@/components/admin/BulkProductEdit";

const AdminImportProductsPage = () => {
  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-green-800">
          Bulk Product Import
        </h1>
        <p className="text-green-700 mt-2">
          Edit many products at once, or add new products from a CSV file.
        </p>
      </div>

      {/* Edit existing products: download Excel, edit, upload */}
      <div className="mb-12">
        <BulkProductEdit />
      </div>

      {/* Add NEW products from CSV */}
      <div className="mb-4">
        <h2 className="text-xl font-semibold text-green-800">
          Add new products (CSV)
        </h2>
        <p className="text-green-700 mt-1 text-sm">
          This only creates new products. To change products that already exist,
          use the section above.
        </p>
      </div>

      <div className="mb-12">
        <BulkProductUpload />
      </div>

      {/* Instructions */}
      <div className="mt-10 bg-green-50 border border-green-100 rounded-2xl p-8">
        <h2 className="font-semibold text-green-800 mb-4">
          How to Use CSV Import (new products)
        </h2>

        <ol className="list-decimal ml-5 space-y-3 text-green-700 text-[15px]">
          <li>
            Fill in your product data (use real <strong>category_id</strong>{" "}
            from your database).
          </li>
          <li>For images: Put full URLs separated by commas.</li>
          <li>
            For features: Separate with pipe <code>|</code> or new lines.
          </li>
          <li>
            Upload the CSV file and click{" "}
            <strong>&quot;Upload Products&quot;</strong>.
          </li>
        </ol>

        <div className="mt-6 text-xs text-green-600 bg-white p-4 rounded-xl border border-green-100">
          <strong>Note:</strong> Each row will be processed individually. Failed
          rows will be shown with details.
        </div>
      </div>
    </div>
  );
};

export default AdminImportProductsPage;
