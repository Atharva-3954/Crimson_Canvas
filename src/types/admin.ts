import type {
  CouponDiscountType,
  CouponRow,
  MessageRow,
  MessageStatus,
  OrderItemRow,
  OrderRow,
  OrderStatus,
  ProductRow,
  ReviewRow,
} from "@/types/database";

export interface AdminLowStockProduct {
  id: string;
  slug: string;
  title: string;
  stock: number;
}

export interface AdminLatestOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  status: OrderStatus;
  total_paise: number;
  created_at: string;
}

export interface AdminDashboardStats {
  paidRevenuePaise: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockCount: number;
  unreadMessages: number;
  lowStockProducts: AdminLowStockProduct[];
  latestOrders: AdminLatestOrder[];
}

export interface AdminProductsPageData {
  items: ProductRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: string;
}

export type AdminProductFieldName =
  | "title"
  | "description"
  | "category"
  | "priceInr"
  | "stock"
  | "image"
  | "isActive";

export interface AdminProductActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<AdminProductFieldName, string>>;
}

export interface AdminDeactivateActionState {
  status: "idle" | "error" | "success";
  message?: string;
}

export interface AdminSimpleActionState {
  status: "idle" | "error" | "success";
  message?: string;
}

export interface AdminOrdersPageData {
  items: OrderRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: string;
  statusFilter: "all" | OrderStatus;
}

export interface AdminOrderDetailData {
  order: OrderRow;
  items: OrderItemRow[];
  coupon: {
    id: string;
    code: string;
    discount_type: CouponDiscountType;
    discount_value: number;
  } | null;
  shippingPaise: number;
}

export interface AdminMessagesPageData {
  items: MessageRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  statusFilter: "all" | MessageStatus;
  selectedMessage: MessageRow | null;
}

export type AdminReviewFilter = "all" | "pending" | "approved";

export interface AdminReviewListItem extends ReviewRow {
  product_title: string | null;
  product_slug: string | null;
}

export interface AdminReviewsPageData {
  items: AdminReviewListItem[];
  filter: AdminReviewFilter;
}

export interface AdminCouponsPageData {
  items: CouponRow[];
}

export type AdminCouponFieldName =
  | "code"
  | "discountType"
  | "discountValue"
  | "minOrderInr"
  | "maxUses"
  | "expiresAt"
  | "isActive";

export interface AdminCouponActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<AdminCouponFieldName, string>>;
}
