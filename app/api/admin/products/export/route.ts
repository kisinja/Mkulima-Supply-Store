// app/api/admin/products/export/route.ts
//
// Downloads every product as an Excel file the client can edit.
//   GET /api/admin/products/export                 -> active products
//   GET /api/admin/products/export?status=all      -> active + archived
//   GET /api/admin/products/export?status=archived -> archived only

import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { COLUMNS, productToRow } from "@/lib/bulk-products";

export const dynamic = "force-dynamic";

const COLUMN_WIDTHS: Record<string, number> = {
    id: 26,
    name: 32,
    category: 16,
    price: 10,
    stock: 8,
    description: 50,
    longDescription: 60,
    features: 40,
};

const INSTRUCTIONS = [
    "How to bulk-edit products",
    "",
    "1. Edit the cells in the Products sheet, then save the file as .xlsx.",
    "2. In the admin go to Import Products > Edit existing products, upload the file and click Preview changes.",
    "3. Check the preview, then click Apply changes.",
    "",
    "Rules",
    "- Do NOT change the id column. It is how each row is matched to its product.",
    "- Do NOT rename the column headings. You may delete whole columns you do not want to touch.",
    "- Do NOT add new rows. New products are added with Add product or the CSV import.",
    "- category must match a name in the Categories sheet.",
    "- features: one feature per line (Alt+Enter in Excel, Ctrl+Enter in Google Sheets starts a new line inside a cell).",
    "- Clearing a cell in description, longDescription, features, the specification columns, brand, badge, sku or imageAlt removes that value.",
    "- name, category, price and stock cannot be empty. price and stock must be numbers.",
    "- featured and isActive must be TRUE or FALSE. Leave empty to keep the current value.",
    "- Setting isActive to FALSE hides the product from the shop.",
    "- Images and slugs are not changed by this file. Use the product edit page for those.",
];

export async function GET(req: NextRequest) {
    try {
        await requireAdmin();

        const status = req.nextUrl.searchParams.get("status") ?? "active";
        const where =
            status === "all"
                ? {}
                : status === "archived"
                    ? { isActive: false }
                    : { isActive: true };

        const [products, categories] = await Promise.all([
            prisma.product.findMany({
                where,
                include: { category: true },
                orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
            }),
            prisma.category.findMany({ orderBy: { name: "asc" } }),
        ]);

        const workbook = XLSX.utils.book_new();

        const productsSheet = XLSX.utils.json_to_sheet(
            products.map(productToRow),
            { header: [...COLUMNS] },
        );
        productsSheet["!cols"] = COLUMNS.map((c) => ({
            wch: COLUMN_WIDTHS[c] ?? 16,
        }));
        XLSX.utils.book_append_sheet(workbook, productsSheet, "Products");

        const instructionsSheet = XLSX.utils.aoa_to_sheet(
            INSTRUCTIONS.map((line) => [line]),
        );
        instructionsSheet["!cols"] = [{ wch: 120 }];
        XLSX.utils.book_append_sheet(workbook, instructionsSheet, "Instructions");

        const categoriesSheet = XLSX.utils.aoa_to_sheet([
            ["Category"],
            ...categories.map((c) => [c.name]),
        ]);
        categoriesSheet["!cols"] = [{ wch: 30 }];
        XLSX.utils.book_append_sheet(workbook, categoriesSheet, "Categories");

        const buffer = XLSX.write(workbook, {
            type: "buffer",
            bookType: "xlsx",
        }) as Buffer;

        const date = new Date().toISOString().slice(0, 10);

        return new NextResponse(new Uint8Array(buffer), {
            headers: {
                "Content-Type":
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "Content-Disposition": `attachment; filename="mkulima-products-${date}.xlsx"`,
                "Cache-Control": "no-store",
            },
        });
    } catch (err) {
        console.error(err);
        const msg = err instanceof Error ? err.message : "Server error";
        const code =
            msg === "Forbidden" ? 403 : msg === "Unauthorized" ? 401 : 500;
        return NextResponse.json({ error: msg }, { status: code });
    }
}