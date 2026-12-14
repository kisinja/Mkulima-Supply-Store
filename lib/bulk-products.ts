// lib/bulk-products.ts
//
// Pure helpers for the "download products, edit in Excel, upload again" flow.
// No database or file-format code lives here, so the rules are easy to test.

export const COLUMNS = [
    "id",
    "name",
    "category",
    "price",
    "stock",
    "description",
    "longDescription",
    "features",
    "plantingSeason",
    "maturity",
    "seedType",
    "farmingMethod",
    "brand",
    "badge",
    "sku",
    "imageAlt",
    "emoji",
    "featured",
    "isActive",
] as const;

export type ColumnKey = (typeof COLUMNS)[number];
export type RawRow = Partial<Record<ColumnKey, unknown>>;

const SPEC_KEYS = [
    "plantingSeason",
    "maturity",
    "seedType",
    "farmingMethod",
] as const;

export interface ExistingProduct {
    id: string;
    name: string;
    price: number;
    stock: number;
    description: string;
    longDescription: string | null;
    features: string[];
    specifications: unknown;
    brand: string | null;
    badge: string | null;
    sku: string | null;
    imageAlt: string | null;
    emoji: string;
    featured: boolean;
    isActive: boolean;
    categoryId: string;
    category: { name: string };
}

export interface CategoryRef {
    id: string;
    name: string;
    slug: string;
}

export interface FieldChange {
    field: string;
    from: string;
    to: string;
}

export interface PatchResult {
    errors: string[];
    changes: FieldChange[];
    data: Record<string, unknown>;
}

// ---------- headers ----------

export function normalizeHeader(h: string): string {
    return h.trim().toLowerCase().replace(/[\s_\-]+/g, "");
}

const HEADER_MAP = new Map<string, ColumnKey>(
    COLUMNS.map((c) => [normalizeHeader(c), c] as [string, ColumnKey]),
);

/** Turns a spreadsheet row (any header spelling) into canonical column keys. */
export function mapRow(row: Record<string, unknown>): RawRow {
    const out: RawRow = {};
    for (const [key, value] of Object.entries(row)) {
        const col = HEADER_MAP.get(normalizeHeader(key));
        if (col) out[col] = value;
    }
    return out;
}

// ---------- value helpers ----------

export function cleanText(v: unknown): string {
    if (v === null || v === undefined) return "";
    return String(v).replace(/\r\n?/g, "\n").trim();
}

export function parseNumber(v: unknown): number | null {
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    if (typeof v !== "string") return null;
    const cleaned = v.replace(/kes|ksh/gi, "").replace(/[,\s]/g, "");
    if (cleaned === "") return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
}

/** true / false, undefined when the cell is blank, null when unreadable. */
export function parseBool(v: unknown): boolean | undefined | null {
    if (typeof v === "boolean") return v;
    if (typeof v === "number") return v === 1 ? true : v === 0 ? false : null;
    const s = cleanText(v).toLowerCase();
    if (s === "") return undefined;
    if (["true", "yes", "y", "1"].includes(s)) return true;
    if (["false", "no", "n", "0"].includes(s)) return false;
    return null;
}

export function parseFeatures(v: unknown): string[] {
    return cleanText(v)
        .split(/\n|\|/)
        .map((f) => f.trim())
        .filter(Boolean);
}

function readSpecs(specs: unknown): Record<string, unknown> {
    return specs && typeof specs === "object" && !Array.isArray(specs)
        ? (specs as Record<string, unknown>)
        : {};
}

function preview(s: string): string {
    const flat = s.replace(/\n/g, " ⏎ ");
    return flat.length > 120 ? flat.slice(0, 117) + "…" : flat;
}

// ---------- export ----------

export function productToRow(p: ExistingProduct) {
    const specs = readSpecs(p.specifications);
    return {
        id: p.id,
        name: p.name,
        category: p.category.name,
        price: p.price,
        stock: p.stock,
        description: p.description,
        longDescription: p.longDescription ?? "",
        features: p.features.join("\n"),
        plantingSeason: String(specs.plantingSeason ?? ""),
        maturity: String(specs.maturity ?? ""),
        seedType: String(specs.seedType ?? ""),
        farmingMethod: String(specs.farmingMethod ?? ""),
        brand: p.brand ?? "",
        badge: p.badge ?? "",
        sku: p.sku ?? "",
        imageAlt: p.imageAlt ?? "",
        emoji: p.emoji,
        featured: p.featured,
        isActive: p.isActive,
    };
}

// ---------- import: work out what changed ----------

/**
 * Compares one spreadsheet row with the product in the database.
 * Only columns that are present in the file are looked at, so deleting a
 * whole column never wipes that field. Slug, images and ratings are never
 * touched by this flow.
 */
export function buildPatch(
    raw: RawRow,
    existing: ExistingProduct,
    categories: CategoryRef[],
): PatchResult {
    const errors: string[] = [];
    const changes: FieldChange[] = [];
    const data: Record<string, unknown> = {};

    const change = (
        field: string,
        from: string,
        to: string,
        key: string,
        value: unknown,
    ) => {
        changes.push({ field, from: preview(from), to: preview(to) });
        data[key] = value;
    };

    // name (required)
    if ("name" in raw) {
        const v = cleanText(raw.name);
        if (!v) errors.push("Name cannot be empty");
        else if (v !== existing.name.trim()) {
            change("name", existing.name, v, "name", v);
        }
    }

    // category (required, matched by name, slug or id)
    if ("category" in raw) {
        const v = cleanText(raw.category);
        if (!v) {
            errors.push("Category cannot be empty");
        } else {
            const key = v.toLowerCase();
            const cat = categories.find(
                (c) =>
                    c.name.trim().toLowerCase() === key ||
                    c.slug.toLowerCase() === key ||
                    c.id === v,
            );
            if (!cat) errors.push(`Category "${v}" does not exist`);
            else if (cat.id !== existing.categoryId) {
                change("category", existing.category.name, cat.name, "categoryId", cat.id);
            }
        }
    }

    // price (required)
    if ("price" in raw) {
        const n = parseNumber(raw.price);
        if (n === null || n < 0) {
            errors.push(`Price "${cleanText(raw.price)}" is not a valid amount`);
        } else if (n !== existing.price) {
            change("price", String(existing.price), String(n), "price", n);
        }
    }

    // stock (required, whole number)
    if ("stock" in raw) {
        const n = parseNumber(raw.stock);
        if (n === null || n < 0 || !Number.isInteger(n)) {
            errors.push(`Stock "${cleanText(raw.stock)}" must be a whole number`);
        } else if (n !== existing.stock) {
            change("stock", String(existing.stock), String(n), "stock", n);
        }
    }

    // description
    if ("description" in raw) {
        const v = cleanText(raw.description);
        const old = existing.description.trim();
        if (v !== old) change("description", old, v, "description", v);
    }

    // longDescription
    if ("longDescription" in raw) {
        const v = cleanText(raw.longDescription);
        const old = (existing.longDescription ?? "").trim();
        if (v !== old) change("longDescription", old, v, "longDescription", v);
    }

    // features (one per line, or separated by |)
    if ("features" in raw) {
        const next = parseFeatures(raw.features);
        const prev = existing.features.map((f) => f.trim()).filter(Boolean);
        if (JSON.stringify(next) !== JSON.stringify(prev)) {
            change("features", prev.join("\n"), next.join("\n"), "features", next);
        }
    }

    // specifications: four fixed fields stored inside one JSON column
    const specs = readSpecs(existing.specifications);
    const nextSpecs: Record<string, unknown> = { ...specs };
    let specsChanged = false;
    for (const key of SPEC_KEYS) {
        if (!(key in raw)) continue;
        const v = cleanText(raw[key]);
        const old = String(specs[key] ?? "").trim();
        if (v !== old) {
            changes.push({ field: key, from: preview(old), to: preview(v) });
            nextSpecs[key] = v;
            specsChanged = true;
        }
    }
    if (specsChanged) data.specifications = nextSpecs;

    // optional text fields: blank cell clears the value
    for (const key of ["brand", "badge", "sku", "imageAlt"] as const) {
        if (!(key in raw)) continue;
        const v = cleanText(raw[key]);
        const old = (existing[key] ?? "").trim();
        if (v !== old) change(key, old, v, key, v === "" ? null : v);
    }

    // emoji: cannot be empty, so a blank cell means "leave as is"
    if ("emoji" in raw) {
        const v = cleanText(raw.emoji);
        if (v !== "" && v !== existing.emoji) {
            change("emoji", existing.emoji, v, "emoji", v);
        }
    }

    // true/false fields: a blank cell means "leave as is"
    for (const key of ["featured", "isActive"] as const) {
        if (!(key in raw)) continue;
        const b = parseBool(raw[key]);
        if (b === undefined) continue;
        if (b === null) {
            errors.push(`${key} must be TRUE or FALSE (got "${cleanText(raw[key])}")`);
        } else if (b !== existing[key]) {
            change(key, String(existing[key]), String(b), key, b);
        }
    }

    return { errors, changes, data };
}