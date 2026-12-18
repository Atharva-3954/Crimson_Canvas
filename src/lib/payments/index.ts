import "server-only";
import { mockPaymentGateway } from "@/lib/payments/mock-gateway";
import type { PaymentGateway } from "@/lib/payments/types";

export const paymentGateway: PaymentGateway = mockPaymentGateway;
