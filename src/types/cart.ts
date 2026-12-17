export interface CartStoredItem {
  productId: string;
  quantity: number;
}

export interface CartSummaryLineItem {
  productId: string;
  slug: string;
  title: string;
  category: string;
  imagePath: string;
  unitPricePaise: number;
  stock: number;
  quantity: number;
  requestedQuantity: number;
  quantityClamped: boolean;
  lineTotalPaise: number;
}

export interface CartUnavailableItem {
  productId: string;
  title: string | null;
  reason: "unavailable" | "out_of_stock";
}

export interface CouponSummaryState {
  applied: boolean;
  code: string;
  discountPaise: number;
  message: string;
}

export interface CartSummaryResponse {
  items: CartSummaryLineItem[];
  unavailableItems: CartUnavailableItem[];
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  coupon: CouponSummaryState | null;
}

export interface WishlistProductSummary {
  id: string;
  slug: string;
  title: string;
  category: string;
  pricePaise: number;
  stock: number;
  imagePath: string;
}

export interface WishlistSummaryResponse {
  items: WishlistProductSummary[];
  unavailableIds: string[];
}
