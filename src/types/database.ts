export type UserRole = "customer" | "admin";

export type CouponDiscountType = "percent" | "fixed_paise";

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type MessageStatus = "new" | "read" | "replied" | "archived";

export interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  price_paise: number;
  medium: string | null;
  dimensions: string | null;
  stock: number;
  image_path: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CouponRow {
  id: string;
  code: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  min_order_paise: number;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_address: string;
  coupon_id: string | null;
  subtotal_paise: number;
  discount_paise: number;
  total_paise: number;
  currency: "INR";
  status: OrderStatus;
  payment_provider: string;
  payment_order_id: string | null;
  payment_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  product_title: string;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  user_id: string | null;
  product_id: string | null;
  reviewer_name: string;
  reviewer_role: string | null;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  is_approved: boolean;
  created_at: string;
  updated_at: string;
}

export interface MessageRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  phone: string | null;
  message: string;
  status: MessageStatus;
  created_at: string;
  updated_at: string;
}

export interface CartItemRow {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  updated_at: string;
}

export interface WishlistItemRow {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
}

