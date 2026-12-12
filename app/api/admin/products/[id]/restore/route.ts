// app/api/admin/products/[id]/restore/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function POST(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    try {
        await requireAdmin();

        const { id } = await params;

        await prisma.product.update({
            where: { id },
            data: { isActive: true },
        });

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error(err);

        const msg = err instanceof Error ? err.message : "Server error";
        const status =
            msg === "Forbidden" ? 403 : msg === "Unauthorized" ? 401 : 500;

        return NextResponse.json({ error: msg }, { status });
    }
}