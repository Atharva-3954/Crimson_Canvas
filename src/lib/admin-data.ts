import "server-only";

import { requireAdminOrNull } from "@/lib/auth";
import {
  ADMIN_LOW_STOCK_THRESHOLD,
  ADMIN_MESSAGES_PAGE_SIZE,
  ADMIN_ORDERS_PAGE_SIZE,
  ADMIN_PRODUCTS_PAGE_SIZE,
  isValidUuid,
} from "@/lib/admin-validation";
import { escapeLikePattern } from "@/lib/shop";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AdminCouponsPageData,
  AdminDashboardStats,
  AdminLatestOrder,
  AdminLowStockProduct,
  AdminMessagesPageData,
  AdminOrderDetailData,
  AdminOrdersPageData,
  AdminProductsPageData,
  AdminReviewFilter,
  AdminReviewListItem,
  AdminReviewsPageData,
} from "@/types/admin";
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

const PAID_ORDER_STATUSES = [
  "paid",
  "processing",
  "shipped",
  "delivered",
] as const;

function sanitizePostgrestOrTerm(term: string): string {
  return escapeLikePattern(term).replace(/[(),]/g, " ");
}

export type AdminDataResult<T> =
  | { status: "unauthorized" }
  | { status: "error"; message: string }
  | { status: "ok"; data: T };

/**
 * Loads live dashboard metrics on the server for a verified admin user.
 * Never cached so stock, revenue, and order counts always reflect live state.
 */
export async function getAdminDashboardData(): Promise<
  AdminDataResult<AdminDashboardStats>
> {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return { status: "unauthorized" };
  }

  try {
    const supabase = createAdminClient();

    const [
      totalOrdersRes,
      pendingOrdersRes,
      paidOrdersRes,
      lowStockRes,
      unreadMessagesRes,
      latestOrdersRes,
    ] = await Promise.all([
      supabase.from("orders").select("id", { count: "exact", head: true }),
      supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("orders")
        .select("total_paise")
        .in("status", [...PAID_ORDER_STATUSES]),
      supabase
        .from("products")
        .select("id, slug, title, stock", { count: "exact" })
        .eq("is_active", true)
        .lte("stock", ADMIN_LOW_STOCK_THRESHOLD)
        .order("stock", { ascending: true })
        .order("title", { ascending: true })
        .limit(6),
      supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("status", "new"),
      supabase
        .from("orders")
        .select(
          "id, order_number, customer_name, customer_email, status, total_paise, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    const firstError =
      totalOrdersRes.error ??
      pendingOrdersRes.error ??
      paidOrdersRes.error ??
      lowStockRes.error ??
      unreadMessagesRes.error ??
      latestOrdersRes.error;

    if (firstError) {
      console.error("[admin-dashboard] Supabase query failed:", {
        code: firstError.code,
        message: firstError.message,
      });
      return {
        status: "error",
        message: "Unable to load studio metrics right now. Please try again.",
      };
    }

    const paidRevenuePaise = (paidOrdersRes.data ?? []).reduce((sum, order) => {
      const amount = typeof order.total_paise === "number" ? order.total_paise : 0;
      return sum + Math.max(0, amount);
    }, 0);

    return {
      status: "ok",
      data: {
        paidRevenuePaise,
        totalOrders: totalOrdersRes.count ?? 0,
        pendingOrders: pendingOrdersRes.count ?? 0,
        lowStockCount: lowStockRes.count ?? 0,
        unreadMessages: unreadMessagesRes.count ?? 0,
        lowStockProducts: (lowStockRes.data ?? []) as AdminLowStockProduct[],
        latestOrders: (latestOrdersRes.data ?? []) as AdminLatestOrder[],
      },
    };
  } catch (error) {
    console.error("[admin-dashboard] Unexpected failure:", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      status: "error",
      message: "Unable to load studio metrics right now. Please try again.",
    };
  }
}

/**
 * Loads paginated products (active and inactive) for the admin products table.
 */
export async function getAdminProductsPageData({
  query,
  page,
}: {
  query: string;
  page: number;
}): Promise<AdminDataResult<AdminProductsPageData>> {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return { status: "unauthorized" };
  }

  try {
    const supabase = createAdminClient();
    const safePage = Math.max(1, page);
    const from = (safePage - 1) * ADMIN_PRODUCTS_PAGE_SIZE;
    const to = from + ADMIN_PRODUCTS_PAGE_SIZE - 1;

    let builder = supabase
      .from("products")
      .select(
        "id, slug, title, description, category, price_paise, medium, dimensions, stock, image_path, is_active, created_at, updated_at",
        { count: "exact" }
      );

    if (query.length > 0) {
      const escaped = sanitizePostgrestOrTerm(query);
      if (escaped.trim().length > 0) {
        builder = builder.or(
          `title.ilike.%${escaped}%,category.ilike.%${escaped}%,slug.ilike.%${escaped}%`
        );
      }
    }

    const { data, count, error } = await builder
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to);

    if (error) {
      console.error("[admin-products] Supabase query failed:", {
        code: error.code,
        message: error.message,
      });
      return {
        status: "error",
        message: "Unable to load products right now. Please try again.",
      };
    }

    const totalCount = count ?? 0;
    const totalPages = Math.max(
      1,
      Math.ceil(totalCount / ADMIN_PRODUCTS_PAGE_SIZE)
    );

    return {
      status: "ok",
      data: {
        items: (data ?? []) as ProductRow[],
        totalCount,
        page: safePage,
        pageSize: ADMIN_PRODUCTS_PAGE_SIZE,
        totalPages,
        query,
      },
    };
  } catch (error) {
    console.error("[admin-products] Unexpected failure:", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      status: "error",
      message: "Unable to load products right now. Please try again.",
    };
  }
}

/**
 * Fetches a single product by UUID for editing (includes inactive products).
 */
export async function getAdminProductById(
  id: string
): Promise<AdminDataResult<ProductRow | null>> {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return { status: "unauthorized" };
  }

  if (!isValidUuid(id)) {
    return { status: "ok", data: null };
  }

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("products")
      .select(
        "id, slug, title, description, category, price_paise, medium, dimensions, stock, image_path, is_active, created_at, updated_at"
      )
      .eq("id", id.trim())
      .maybeSingle();

    if (error) {
      console.error("[admin-product-edit] Supabase query failed:", {
        code: error.code,
        message: error.message,
      });
      return {
        status: "error",
        message: "Unable to load this painting right now. Please try again.",
      };
    }

    return { status: "ok", data: (data as ProductRow | null) ?? null };
  } catch (error) {
    console.error("[admin-product-edit] Unexpected failure:", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      status: "error",
      message: "Unable to load this painting right now. Please try again.",
    };
  }
}

/**
 * Loads paginated orders with search (order number / customer email) and status filter.
 */
export async function getAdminOrdersPageData({
  query,
  statusFilter,
  page,
}: {
  query: string;
  statusFilter: "all" | OrderStatus;
  page: number;
}): Promise<AdminDataResult<AdminOrdersPageData>> {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return { status: "unauthorized" };
  }

  try {
    const supabase = createAdminClient();
    const safePage = Math.max(1, page);
    const from = (safePage - 1) * ADMIN_ORDERS_PAGE_SIZE;
    const to = from + ADMIN_ORDERS_PAGE_SIZE - 1;

    let builder = supabase
      .from("orders")
      .select(
        "id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address, coupon_id, subtotal_paise, discount_paise, total_paise, currency, status, payment_provider, payment_order_id, payment_id, created_at, updated_at",
        { count: "exact" }
      );

    if (statusFilter !== "all") {
      builder = builder.eq("status", statusFilter);
    }

    if (query.length > 0) {
      const escaped = sanitizePostgrestOrTerm(query);
      if (escaped.trim().length > 0) {
        builder = builder.or(
          `order_number.ilike.%${escaped}%,customer_email.ilike.%${escaped}%`
        );
      }
    }

    const { data, count, error } = await builder
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to);

    if (error) {
      console.error("[admin-orders] Supabase query failed:", {
        code: error.code,
        message: error.message,
      });
      return {
        status: "error",
        message: "Unable to load orders right now. Please try again.",
      };
    }

    const totalCount = count ?? 0;
    const totalPages = Math.max(
      1,
      Math.ceil(totalCount / ADMIN_ORDERS_PAGE_SIZE)
    );

    return {
      status: "ok",
      data: {
        items: (data ?? []) as OrderRow[],
        totalCount,
        page: safePage,
        pageSize: ADMIN_ORDERS_PAGE_SIZE,
        totalPages,
        query,
        statusFilter,
      },
    };
  } catch (error) {
    console.error("[admin-orders] Unexpected failure:", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      status: "error",
      message: "Unable to load orders right now. Please try again.",
    };
  }
}

/**
 * Loads full customer, shipping, item snapshot, coupon, and payment details for one order.
 */
export async function getAdminOrderDetail(
  id: string
): Promise<AdminDataResult<AdminOrderDetailData | null>> {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return { status: "unauthorized" };
  }

  if (!isValidUuid(id)) {
    return { status: "ok", data: null };
  }

  try {
    const supabase = createAdminClient();
    const { data: orderData, error: orderError } = await supabase
      .from("orders")
      .select(
        "id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address, coupon_id, subtotal_paise, discount_paise, total_paise, currency, status, payment_provider, payment_order_id, payment_id, created_at, updated_at"
      )
      .eq("id", id.trim())
      .maybeSingle();

    if (orderError) {
      console.error("[admin-order-detail] Order query failed:", {
        code: orderError.code,
        message: orderError.message,
      });
      return {
        status: "error",
        message: "Unable to load order details right now. Please try again.",
      };
    }

    const order = (orderData as OrderRow | null) ?? null;
    if (!order) {
      return { status: "ok", data: null };
    }

    const [itemsRes, couponRes] = await Promise.all([
      supabase
        .from("order_items")
        .select(
          "id, order_id, product_id, product_title, unit_price_paise, quantity, line_total_paise, created_at"
        )
        .eq("order_id", order.id)
        .order("created_at", { ascending: true }),
      order.coupon_id
        ? supabase
            .from("coupons")
            .select("id, code, discount_type, discount_value")
            .eq("id", order.coupon_id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

    if (itemsRes.error || couponRes.error) {
      const err = itemsRes.error ?? couponRes.error;
      console.error("[admin-order-detail] Related items query failed:", {
        code: err?.code,
        message: err?.message,
      });
      return {
        status: "error",
        message: "Unable to load order items right now. Please try again.",
      };
    }

    const discountedSubtotal = Math.max(
      0,
      order.subtotal_paise - order.discount_paise
    );
    const shippingPaise = Math.max(0, order.total_paise - discountedSubtotal);

    return {
      status: "ok",
      data: {
        order,
        items: (itemsRes.data ?? []) as OrderItemRow[],
        coupon: couponRes.data
          ? {
              id: couponRes.data.id as string,
              code: couponRes.data.code as string,
              discount_type: couponRes.data
                .discount_type as CouponDiscountType,
              discount_value: couponRes.data.discount_value as number,
            }
          : null,
        shippingPaise,
      },
    };
  } catch (error) {
    console.error("[admin-order-detail] Unexpected failure:", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      status: "error",
      message: "Unable to load order details right now. Please try again.",
    };
  }
}

/**
 * Loads paginated visitor messages and the currently opened inquiry if selected.
 */
export async function getAdminMessagesPageData({
  statusFilter,
  page,
  selectedId,
}: {
  statusFilter: "all" | MessageStatus;
  page: number;
  selectedId: string | null;
}): Promise<AdminDataResult<AdminMessagesPageData>> {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return { status: "unauthorized" };
  }

  try {
    const supabase = createAdminClient();
    const safePage = Math.max(1, page);
    const from = (safePage - 1) * ADMIN_MESSAGES_PAGE_SIZE;
    const to = from + ADMIN_MESSAGES_PAGE_SIZE - 1;

    let listBuilder = supabase
      .from("messages")
      .select(
        "id, name, email, subject, phone, message, status, created_at, updated_at",
        { count: "exact" }
      );

    if (statusFilter !== "all") {
      listBuilder = listBuilder.eq("status", statusFilter);
    }

    const [listRes, selectedRes] = await Promise.all([
      listBuilder
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to),
      selectedId
        ? supabase
            .from("messages")
            .select(
              "id, name, email, subject, phone, message, status, created_at, updated_at"
            )
            .eq("id", selectedId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

    const firstError = listRes.error ?? selectedRes.error;
    if (firstError) {
      console.error("[admin-messages] Supabase query failed:", {
        code: firstError.code,
        message: firstError.message,
      });
      return {
        status: "error",
        message: "Unable to load messages right now. Please try again.",
      };
    }

    const items = (listRes.data ?? []) as MessageRow[];
    const totalCount = listRes.count ?? 0;
    const totalPages = Math.max(
      1,
      Math.ceil(totalCount / ADMIN_MESSAGES_PAGE_SIZE)
    );
    const selectedMessage =
      ((selectedRes.data as MessageRow | null) ?? null) || items[0] || null;

    return {
      status: "ok",
      data: {
        items,
        totalCount,
        page: safePage,
        pageSize: ADMIN_MESSAGES_PAGE_SIZE,
        totalPages,
        statusFilter,
        selectedMessage,
      },
    };
  } catch (error) {
    console.error("[admin-messages] Unexpected failure:", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      status: "error",
      message: "Unable to load messages right now. Please try again.",
    };
  }
}

/**
 * Loads all reviews (with optional product metadata) for admin moderation.
 */
export async function getAdminReviewsPageData({
  filter,
}: {
  filter: AdminReviewFilter;
}): Promise<AdminDataResult<AdminReviewsPageData>> {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return { status: "unauthorized" };
  }

  try {
    const supabase = createAdminClient();
    let builder = supabase
      .from("reviews")
      .select(
        "id, user_id, product_id, reviewer_name, reviewer_role, rating, comment, is_approved, created_at, updated_at"
      );

    if (filter === "pending") {
      builder = builder.eq("is_approved", false);
    } else if (filter === "approved") {
      builder = builder.eq("is_approved", true);
    }

    const { data: reviewRows, error } = await builder.order("created_at", {
      ascending: false,
    });

    if (error) {
      console.error("[admin-reviews] Supabase query failed:", {
        code: error.code,
        message: error.message,
      });
      return {
        status: "error",
        message: "Unable to load reviews right now. Please try again.",
      };
    }

    const reviews = (reviewRows ?? []) as ReviewRow[];
    const productIds = Array.from(
      new Set(
        reviews
          .map((item) => item.product_id)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
      )
    );

    const productMap = new Map<string, { title: string; slug: string }>();
    if (productIds.length > 0) {
      const { data: productRows, error: productsError } = await supabase
        .from("products")
        .select("id, title, slug")
        .in("id", productIds);

      if (productsError) {
        console.error("[admin-reviews] Product lookup warning:", {
          code: productsError.code,
          message: productsError.message,
        });
      } else {
        for (const product of productRows ?? []) {
          productMap.set(product.id as string, {
            title: product.title as string,
            slug: product.slug as string,
          });
        }
      }
    }

    const items: AdminReviewListItem[] = reviews.map((review) => {
      const linked = review.product_id
        ? productMap.get(review.product_id)
        : undefined;
      return {
        ...review,
        product_title: linked?.title ?? null,
        product_slug: linked?.slug ?? null,
      };
    });

    return {
      status: "ok",
      data: {
        items,
        filter,
      },
    };
  } catch (error) {
    console.error("[admin-reviews] Unexpected failure:", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      status: "error",
      message: "Unable to load reviews right now. Please try again.",
    };
  }
}

/**
 * Loads all coupons for the studio coupon management table.
 */
export async function getAdminCouponsPageData(): Promise<
  AdminDataResult<AdminCouponsPageData>
> {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return { status: "unauthorized" };
  }

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("coupons")
      .select(
        "id, code, discount_type, discount_value, min_order_paise, max_uses, used_count, expires_at, is_active, created_at, updated_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[admin-coupons] Supabase query failed:", {
        code: error.code,
        message: error.message,
      });
      return {
        status: "error",
        message: "Unable to load coupons right now. Please try again.",
      };
    }

    return {
      status: "ok",
      data: {
        items: (data ?? []) as CouponRow[],
      },
    };
  } catch (error) {
    console.error("[admin-coupons] Unexpected failure:", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      status: "error",
      message: "Unable to load coupons right now. Please try again.",
    };
  }
}

/**
 * Fetches a single coupon by UUID for editing.
 */
export async function getAdminCouponById(
  id: string
): Promise<AdminDataResult<CouponRow | null>> {
  const admin = await requireAdminOrNull();
  if (!admin) {
    return { status: "unauthorized" };
  }

  if (!isValidUuid(id)) {
    return { status: "ok", data: null };
  }

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("coupons")
      .select(
        "id, code, discount_type, discount_value, min_order_paise, max_uses, used_count, expires_at, is_active, created_at, updated_at"
      )
      .eq("id", id.trim())
      .maybeSingle();

    if (error) {
      console.error("[admin-coupon-edit] Supabase query failed:", {
        code: error.code,
        message: error.message,
      });
      return {
        status: "error",
        message: "Unable to load this coupon right now. Please try again.",
      };
    }

    return {
      status: "ok",
      data: (data as CouponRow | null) ?? null,
    };
  } catch (error) {
    console.error("[admin-coupon-edit] Unexpected failure:", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return {
      status: "error",
      message: "Unable to load this coupon right now. Please try again.",
    };
  }
}
