
import { prisma } from "@/lib/prisma";
import { sendStkPush } from "@/lib/intasend";

export const runtime = "nodejs";

export async function POST(req: Request) {
    try {
        let body: { orderId?: unknown };

        try {
            body = await req.json();
        } catch {
            return Response.json(
                { error: "Invalid JSON request body" },
                { status: 400 }
            );
        }

        const orderId =
            typeof body.orderId === "string" ? body.orderId.trim() : "";

        if (!orderId) {
            return Response.json(
                { error: "Order ID is required" },
                { status: 400 }
            );
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { user: true },
        });

        if (!order) {
            return Response.json(
                { error: "Order not found" },
                { status: 404 }
            );
        }

        if (!order.user?.email || !order.phone) {
            return Response.json(
                { error: "Customer email or phone number is missing" },
                { status: 400 }
            );
        }

        if (
            order.status === "CONFIRMED" ||
            order.status === "PROCESSING" ||
            order.status === "DELIVERED" ||
            order.status === "CANCELLED"
        ) {
            return Response.json(
                { error: `Order cannot accept payment in status ${order.status}` },
                { status: 409 }
            );
        }

        const amount = Number(order.totalAmount);

        if (!Number.isFinite(amount) || amount <= 0) {
            return Response.json(
                { error: "Invalid order amount" },
                { status: 400 }
            );
        }

        const existingPayment = await prisma.payment.findUnique({
            where: { orderId: order.id },
        });

        if (!existingPayment) {
            return Response.json(
                { error: "Payment record not found" },
                { status: 404 }
            );
        }

        if (existingPayment.status === "SUCCESS") {
            return Response.json(
                { error: "This order has already been paid" },
                { status: 409 }
            );
        }

        if (
            existingPayment.providerRef &&
            existingPayment.status === "PENDING"
        ) {
            return Response.json(
                {
                    error:
                        "A payment attempt already exists. Check its status before trying again.",
                    invoiceId: existingPayment.providerRef,
                },
                { status: 409 }
            );
        }

        const result = await sendStkPush({
            orderId: order.id,
            amount,
            phone: order.phone,
            email: order.user.email,
        });

        const invoice = result.invoice;

        if (!invoice?.invoice_id) {
            console.error("IntaSend response missing invoice ID", {
                orderId: order.id,
                state: invoice?.state,
            });

            return Response.json(
                {
                    error:
                        "IntaSend did not return an invoice ID. Check the provider dashboard before retrying.",
                },
                { status: 502 }
            );
        }

        // Save the invoice reference, but let the verified webhook
        // handle final payment confirmation and order fulfilment.
        await prisma.payment.update({
            where: { orderId: order.id },
            data: {
                provider: "INTASEND",
                providerRef: invoice.invoice_id,
            },
        });

        return Response.json({
            success: true,
            message:
                "Payment request submitted. Check the customer's M-Pesa phone.",
            invoiceId: invoice.invoice_id,
            paymentState: invoice.state ?? "UNKNOWN",
        });
    } catch (error) {
        console.error("PAYMENT COLLECTION ERROR:", error);

        return Response.json(
            {
                error:
                    error instanceof Error
                        ? error.message
                        : "Failed to initiate payment",
            },
            { status: 500 }
        );
    }
}