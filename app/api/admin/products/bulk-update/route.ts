// app/api/admin/products/bulk-update/route.ts
//
// Updates EXISTING products from an edited export file (.xlsx or .csv).
// Rows are matched by the id column. Nothing is created or deleted here.
//
//   POST multipart/form-data  file=<upload>  apply=false  -> preview only
//   POST multipart/form-data  file=<upload>  apply=true   -> save changes

import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import * as XLSX from "xlsx";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import {
    buildPatch,
    cleanText,
    mapRow,
    normalizeHeader,
    type FieldChange,
} from "@/lib/bulk-products";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 2000;

interface RowError {
    row: number;
    id: string;
    name: string;
    error: string;
}

interface ProductChange {
    id: string;
    name: string;
    fields: FieldChange[];
}

const bad = (error: string, status = 400) =>
    NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
    try {
        await requireAdmin();

        const formData = await req.formData();
        const file = formData.get("file");
        const apply = formData.get("apply") === "true";

        if (!(file instanceof File)) return bad("No file uploaded");
        if (file.size === 0) return bad("The file is empty");
        if (file.size > MAX_BYTES) return bad("File is too large (5MB maximum)");

        // ---- read the spreadsheet ----
        const lower = file.name.toLowerCase();
        let workbook: XLSX.WorkBook;

        try {
            if (lower.endsWith(".csv")) {
                workbook = XLSX.read(await file.text(), { type: "string" });
            } else if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
                workbook = XLSX.read(Buffer.from(await file.arrayBuffer()), {
                    type: "buffer",
                });
            } else {
                return bad("Upload an .xlsx or .csv file");
            }
        } catch {
            return bad("Could not read this file. Is it a valid Excel or CSV file?");
        }

        const sheetName =
            workbook.SheetNames.find((n) => n.trim().toLowerCase() === "products") ??
            workbook.SheetNames[0];
        if (!sheetName) return bad("The file has no sheets");

        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
            workbook.Sheets[sheetName],
            { defval: "", raw: true },
        );

        if (rows.length === 0) return bad("No product rows found in the file");
        if (rows.length > MAX_ROWS) {
            return bad(`Too many rows (${rows.length}). Maximum is ${MAX_ROWS}.`);
        }
        if (!Object.keys(rows[0]).some((k) => normalizeHeader(k) === "id")) {
            return bad(
                'The "id" column is missing. Use a file downloaded from this page and do not delete the id column.',
            );
        }

        // ---- load what is currently in the database ----
        const mapped = rows.map(mapRow);
        const ids = [
            ...new Set(mapped.map((r) => cleanText(r.id)).filter(Boolean)),
        ];

        const [existingList, categories] = await Promise.all([
            prisma.product.findMany({
                where: { id: { in: ids } },
                include: { category: true },
            }),
            prisma.category.findMany({
                select: { id: true, name: true, slug: true },
            }),
        ]);
        const byId = new Map(existingList.map((p) => [p.id, p]));

        // ---- work out the changes row by row ----
        const seen = new Set<string>();
        const changes: ProductChange[] = [];
        const updates: { id: string; data: Record<string, unknown> }[] = [];
        const errors: RowError[] = [];
        let unchanged = 0;
        let blankRows = 0;

        mapped.forEach((raw, index) => {
            const row = index + 2; // row 1 is the heading row
            const name = cleanText(raw.name);

            if (Object.values(rows[index]).every((v) => cleanText(v) === "")) {
                blankRows++;
                return;
            }

            const id = cleanText(raw.id);
            if (!id) {
                errors.push({
                    row,
                    id: "",
                    name,
                    error:
                        "Missing id. This tool only updates existing products; new products go through Add product or CSV import.",
                });
                return;
            }
            if (seen.has(id)) {
                errors.push({ row, id, name, error: "Duplicate id (already used in an earlier row)" });
                return;
            }
            seen.add(id);

            const existing = byId.get(id);
            if (!existing) {
                errors.push({
                    row,
                    id,
                    name,
                    error: "No product with this id (was it deleted?)",
                });
                return;
            }

            const result = buildPatch(raw, existing, categories);

            if (result.errors.length > 0) {
                errors.push({
                    row,
                    id,
                    name: name || existing.name,
                    error: result.errors.join("; "),
                });
                return;
            }
            if (result.changes.length === 0) {
                unchanged++;
                return;
            }

            changes.push({ id, name: existing.name, fields: result.changes });
            updates.push({ id, data: result.data });
        });

        // ---- save (only when asked) ----
        if (apply && updates.length > 0) {
            await prisma.$transaction(
                updates.map((u) =>
                    prisma.product.update({
                        where: { id: u.id },
                        data: u.data as Prisma.ProductUncheckedUpdateInput,
                    }),
                ),
            );
            revalidatePath("/", "layout");
        }

        return NextResponse.json({
            applied: apply && updates.length > 0,
            totalRows: mapped.length - blankRows,
            changedCount: changes.length,
            unchangedCount: unchanged,
            errorCount: errors.length,
            changes,
            errors,
        });
    } catch (err) {
        console.error("Bulk update error:", err);
        const msg = err instanceof Error ? err.message : "Server error";
        const code =
            msg === "Forbidden" ? 403 : msg === "Unauthorized" ? 401 : 500;
        return NextResponse.json({ error: msg }, { status: code });
    }
}