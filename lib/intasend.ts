
const INTASEND_URL =
    "https://api.intasend.com/api/v1/payment/mpesa-stk-push/";

interface SendStkPushParams {
    phone: string;
    amount: number | string;
    orderId: string;
    email: string;
}

interface IntaSendInvoice {
    invoice_id?: string;
    state?: string;
    api_ref?: string;
    value?: number | string;
    currency?: string;
    provider_ref?: string | null;
    mpesa_reference?: string | null;
    failed_reason?: string | null;
    failed_code?: string | null;
}

interface IntaSendResponse {
    invoice?: IntaSendInvoice;
    detail?: string;
    message?: string;
    error?: string;
}

function normalizePhone(phone: string): string {
    const cleaned = phone.replace(/\D/g, "");

    let normalized: string;

    if (cleaned.startsWith("0")) {
        normalized = `254${cleaned.slice(1)}`;
    } else if (cleaned.startsWith("254")) {
        normalized = cleaned;
    } else {
        throw new Error(
            "Invalid phone number. Use 07XXXXXXXX, 01XXXXXXXX, or the international format 254XXXXXXXXX."
        );
    }

    // Kenyan mobile numbers in international format:
    // 254 followed by 7 or 1 and eight more digits.
    if (!/^254[17]\d{8}$/.test(normalized)) {
        throw new Error(
            "Invalid Kenyan mobile number. Check the number and try again."
        );
    }

    return normalized;
}

export async function sendStkPush({
    phone,
    amount,
    orderId,
    email,
}: SendStkPushParams): Promise<IntaSendResponse> {
    const secretKey = process.env.INTASEND_SECRET_KEY;

    if (!secretKey) {
        throw new Error("INTASEND_SECRET_KEY is not configured");
    }

    const normalizedPhone = normalizePhone(phone);
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        throw new Error("Invalid payment amount");
    }

    if (!orderId.trim()) {
        throw new Error("Order ID is required");
    }

    if (!email.trim()) {
        throw new Error("Customer email is required");
    }

    const payload = {
        phone_number: normalizedPhone,
        amount: numericAmount,
        currency: "KES",
        api_ref: orderId,
        email: email.trim(),
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);

    try {
        const response = await fetch(INTASEND_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${secretKey}`,
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify(payload),
            signal: controller.signal,
            cache: "no-store",
        });

        let data: IntaSendResponse;

        try {
            data = (await response.json()) as IntaSendResponse;
        } catch {
            throw new Error(
                `IntaSend returned an invalid response (HTTP ${response.status})`
            );
        }

        // Log operational details without exposing customer information
        // or the secret key.
        console.info("IntaSend collection response", {
            httpStatus: response.status,
            orderId,
            invoiceId: data.invoice?.invoice_id ?? null,
            state: data.invoice?.state ?? null,
        });

        if (!response.ok) {
            const providerMessage =
                data.detail ?? data.message ?? data.error;

            throw new Error(
                providerMessage ||
                `IntaSend rejected the request (HTTP ${response.status})`
            );
        }

        return data;
    } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
            throw new Error(
                "The IntaSend request timed out. Check the provider dashboard before retrying, because the request may have been received."
            );
        }

        throw error;
    } finally {
        clearTimeout(timeout);
    }
}