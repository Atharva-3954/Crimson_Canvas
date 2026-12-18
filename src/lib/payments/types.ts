export interface CreatePaymentInput {
  orderId: string;
  orderNumber: string;
  amountPaise: number;
  currency: "INR";
  userId: string;
}

export interface CreatePaymentResult {
  provider: string;
  paymentOrderId: string;
}

export interface ConfirmPaymentInput {
  orderId: string;
  orderNumber: string;
  paymentOrderId: string;
  amountPaise: number;
  userId: string;
  token: string;
}

export interface ConfirmPaymentResult {
  verified: boolean;
  paymentId: string | null;
  errorMessage?: string;
}

/**
 * Provider-agnostic payment gateway contract so mock payment can be swapped for Razorpay later.
 */
export interface PaymentGateway {
  createPayment: (input: CreatePaymentInput) => Promise<CreatePaymentResult>;
  confirmPayment: (input: ConfirmPaymentInput) => Promise<ConfirmPaymentResult>;
}
