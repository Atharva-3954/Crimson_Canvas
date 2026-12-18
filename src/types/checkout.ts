export type CheckoutFieldName =
  | "customerName"
  | "customerEmail"
  | "customerPhone"
  | "addressLine1"
  | "city"
  | "state"
  | "postalCode";

export interface CreateOrderResponse {
  ok: boolean;
  orderNumber?: string;
  error?: string;
  fieldErrors?: Partial<Record<CheckoutFieldName, string>>;
}

export interface ConfirmPaymentResponse {
  ok: boolean;
  paid: boolean;
  alreadyPaid?: boolean;
  cancelled?: boolean;
  orderNumber?: string;
  message?: string;
  error?: string;
}
