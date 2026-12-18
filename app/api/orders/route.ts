import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();

    const body = await req.json().catch(() => null);

    if (!body) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { items, phone, address, totalAmount, name } = body;

    // ---- VALIDATION ----
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    if (!name?.trim() || !phone?.trim() || !address?.trim()) {
      return NextResponse.json(
        { error: "Missing customer details (name, phone, address required)" },
        { status: 400 },
      );
    }

    // ---- LOAD PRODUCTS FROM DB (never trust client prices) ----
    const productIds = [
      ...new Set(
        items
          .map((item: { productId?: string }) => item.productId)
          .filter((id: string | undefined): id is string => Boolean(id)),
      ),
    ];

    if (productIds.length === 0) {
      return NextResponse.json(
        { error: "Cart items are invalid" },
        { status: 400 },
      );
    }

    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      select: { id: true, price: true, name: true, stock: true },
    });

    const productById = new Map(dbProducts.map((p) => [p.id, p]));

    // Reject inactive / missing products and build trusted line items
    const orderItems: { productId: string; quantity: number; price: number }[] =
      [];
    let computedTotal = 0;

    for (const item of items) {
      const productId = item?.productId as string | undefined;
      const quantity = Number(item?.quantity);

      if (!productId || !Number.isFinite(quantity) || quantity < 1) {
        return NextResponse.json(
          { error: "One or more cart items are invalid" },
          { status: 400 },
        );
      }

      const product = productById.get(productId);
      if (!product) {
        return NextResponse.json(
          {
            error:
              "One or more products in your cart are no longer available. Please remove them and try again.",
          },
          { status: 400 },
        );
      }

      if (product.stock < quantity) {
        return NextResponse.json(
          {
            error: `"${product.name}" only has ${product.stock} in stock.`,
          },
          { status: 400 },
        );
      }

      const lineTotal = product.price * quantity;
      computedTotal += lineTotal;
      orderItems.push({
        productId: product.id,
        quantity,
        price: product.price, // always from database
      });
    }

    // ---- CREATE ORDER ----
    const order = await prisma.order.create({
      data: {
        userId: session.userId,
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        totalAmount: computedTotal,
        items: {
          create: orderItems,
        },
      },
      include: {
        items: { include: { product: true } },
      },
    });

    // ---- CREATE PAYMENT ----
    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "INTASEND",
        amount: computedTotal,
        phone: phone.trim(),
      },
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error("ORDER ERROR:", err);

    return NextResponse.json(
      { error: "Unable to create the order. Please try again." },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const session = await requireAuth();

    const orders = await prisma.order.findMany({
      where: { userId: session.userId },
      include: {
        items: {
          include: {
            product: {
              select: { name: true, emoji: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ orders });
  } catch (err) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
