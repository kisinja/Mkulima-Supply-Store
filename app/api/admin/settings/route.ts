// app/api/admin/settings/route.ts
//
//   GET  /api/admin/settings   -> { settings }
//   PUT  /api/admin/settings   -> saves the whole settings object, returns { settings }

import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { sanitizeSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

function errorResponse(err: unknown) {
  console.error("Settings API error:", err);
  const msg = err instanceof Error ? err.message : "Server error";
  const status = msg === "Forbidden" ? 403 : msg === "Unauthorized" ? 401 : 500;
  return NextResponse.json({ error: msg }, { status });
}

export async function GET() {
  try {
    await requireAdmin();
    const row = await prisma.siteSettings.findUnique({ where: { id: "main" } });
    return NextResponse.json({ settings: sanitizeSettings(row?.data) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin();

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 },
      );
    }

    // Everything is validated and cleaned here, never trusted from the browser.
    const settings = sanitizeSettings(body);
    const data = settings as unknown as Prisma.InputJsonValue;

    await prisma.siteSettings.upsert({
      where: { id: "main" },
      create: { id: "main", data },
      update: { data },
    });

    // Rebuild every page that shows settings (navbar, footer, home, about...).
    revalidatePath("/", "layout");

    return NextResponse.json({ settings });
  } catch (err) {
    return errorResponse(err);
  }
}
