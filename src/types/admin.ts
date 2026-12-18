import type { OrderStatus, ProductRow } from "@/types/database";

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
