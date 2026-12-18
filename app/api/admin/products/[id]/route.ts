// app/api/admin/products/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();

    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Server error";

    return NextResponse.json(
      { error: msg },
      { status: msg === "Forbidden" ? 403 : 401 },
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();

    const { id } = await params;

    const data = await req.json();

    const {
      name,
      description,
      longDescription,
      features,
      specifications,
      price,
      stock,
      emoji,
      badge,
      featured,
      isActive,
      categoryId,
      images,
    } = data;

    // Allow archive/restore-only updates without full form validation
    const isStatusOnly =
      typeof isActive === "boolean" &&
      name === undefined &&
      price === undefined &&
      categoryId === undefined;

    if (!isStatusOnly && (!name || price === undefined || !categoryId)) {
      return NextResponse.json(
        { error: "Name, price and category are required" },
        { status: 400 },
      );
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Status-only update (archive / unarchive from edit page)
    if (isStatusOnly) {
      const product = await prisma.product.update({
        where: { id },
        data: {
          isActive: Boolean(isActive),
          // Don't feature archived products
          ...(isActive === false ? { featured: false } : {}),
        },
        include: { category: true },
      });
      return NextResponse.json({ product });
    }

    const parsedFeatures = Array.isArray(features)
      ? features
      : typeof features === "string"
        ? features
            .split("\n")
            .map((f: string) => f.trim())
            .filter(Boolean)
        : [];

    const parsedSpecifications =
      typeof specifications === "object" && specifications !== null
        ? specifications
        : {};

    // Only regenerate slug when the name actually changed
    const nameChanged =
      typeof name === "string" && name.trim() && name.trim() !== existing.name;

    const product = await prisma.product.update({
      where: { id },
      data: {
        name,
        ...(nameChanged
          ? {
              slug:
                slugify(name)
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/(^-|-$)/g, "") +
                "-" +
                Date.now(),
            }
          : {}),
        description: description || "",
        longDescription: longDescription || "",
        features: parsedFeatures,
        specifications: parsedSpecifications,
        price: Number(price),
        stock: Number(stock) || 0,
        emoji: emoji || "📦",
        badge: badge || null,
        featured: Boolean(featured),
        ...(typeof isActive === "boolean"
          ? { isActive: Boolean(isActive) }
          : {}),
        categoryId,
        images: Array.isArray(images) ? images : [],
      },
      include: {
        category: true,
      },
    });

    return NextResponse.json({ product });
  } catch (err) {
    console.error(err);

    const msg = err instanceof Error ? err.message : "Server error";

    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();

    const { id } = await params;

    const orderCount = await prisma.orderItem.count({
      where: { productId: id },
    });

    // Has orders: keep the product row so order history stays intact
    if (orderCount > 0) {
      await prisma.product.update({
        where: { id },
        data: { isActive: false, featured: false },
      });
      return NextResponse.json({ success: true, mode: "archived" });
    }

    // No orders: safe to remove completely
    await prisma.$transaction([
      prisma.review.deleteMany({ where: { productId: id } }),
      prisma.product.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true, mode: "deleted" });
  } catch (err) {
    console.error(err);
    const msg = err instanceof Error ? err.message : "Server error";
    const status =
      msg === "Forbidden" ? 403 : msg === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
