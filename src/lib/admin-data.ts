import "server-only";

import { requireAdminOrNull } from "@/lib/auth";
import {
  ADMIN_LOW_STOCK_THRESHOLD,
  ADMIN_PRODUCTS_PAGE_SIZE,
  isValidUuid,
} from "@/lib/admin-validation";
import { escapeLikePattern } from "@/lib/shop";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AdminDashboardStats,
  AdminLatestOrder,
  AdminLowStockProduct,
  AdminProductsPageData,
} from "@/types/admin";
import type { ProductRow } from "@/types/database";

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
