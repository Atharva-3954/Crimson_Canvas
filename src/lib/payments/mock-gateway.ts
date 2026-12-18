import "server-only";
import crypto from "node:crypto";
import type {
  ConfirmPaymentInput,
  ConfirmPaymentResult,
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentGateway,
} from "@/lib/payments/types";

function getMockSecret(): string {
  const secret = process.env.PAYMENT_MOCK_SECRET?.trim();
  if (!secret) {
    throw new Error("PAYMENT_MOCK_SECRET_MISSING");
  }
  return secret;
}

function buildSignaturePayload(input: {
  orderId: string;
  orderNumber: string;
  paymentOrderId: string;
  amountPaise: number;
  userId: string;
}): string {
  return `${input.orderId}|${input.orderNumber}|${input.paymentOrderId}|${input.amountPaise}|${input.userId}`;
}

/**
 * Generates an HMAC-SHA256 signature on the server for a pending mock payment.
 */
export function signMockPaymentToken(input: {
  orderId: string;
  orderNumber: string;
  paymentOrderId: string;
  amountPaise: number;
  userId: string;
}): string {
  const secret = getMockSecret();
  return crypto
    .createHmac("sha256", secret)
    .update(buildSignaturePayload(input))
    .digest("hex");
}

function verifyMockPaymentToken(
  input: ConfirmPaymentInput
): boolean {
  if (!input.token || !/^[0-9a-f]{64}$/i.test(input.token)) {
    return false;
  }

  const expectedHex = signMockPaymentToken({
    orderId: input.orderId,
    orderNumber: input.orderNumber,
    paymentOrderId: input.paymentOrderId,
    amountPaise: input.amountPaise,
    userId: input.userId,
  });

  const provided = Buffer.from(input.token.toLowerCase(), "hex");
  const expected = Buffer.from(expectedHex, "hex");

  if (provided.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(provided, expected);
}

/**
 * Server-signed mock payment gateway implementation (no real money or external API keys).
 */
export const mockPaymentGateway: PaymentGateway = {
  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    // Ensure server secret is configured before issuing a mock payment intent.
    getMockSecret();
    const randomPart = crypto.randomBytes(6).toString("hex");
    return {
      provider: "mock",
      paymentOrderId: `mock_ord_${input.orderNumber.toLowerCase()}_${randomPart}`,
    };
  },

  async confirmPayment(
    input: ConfirmPaymentInput
  ): Promise<ConfirmPaymentResult> {
    if (!verifyMockPaymentToken(input)) {
      return {
        verified: false,
        paymentId: null,
        errorMessage: "Invalid payment verification signature.",
      };
    }

    const randomPart = crypto.randomBytes(8).toString("hex");
    return {
      verified: true,
      paymentId: `mock_pay_${randomPart}`,
    };
  },
};
