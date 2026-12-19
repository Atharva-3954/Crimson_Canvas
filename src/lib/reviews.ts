import "server-only";

import { getVerifiedUser } from "@/lib/auth";
import {
  QUALIFYING_REVIEW_ORDER_STATUSES,
  type ProductReviewEligibility,
  type PublicProductReviewItem,
  type PublicStudioReviewItem,
} from "@/lib/reviews-validation";
import { createClient } from "@/lib/supabase/server";

/**
 * Fetches approved reviews for one painting along with average rating and count.
 */
export async function getApprovedProductReviews(productId: string): Promise<{
  reviews: PublicProductReviewItem[];
  averageRating: number;
  totalCount: number;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reviews")
      .select("id, reviewer_name, reviewer_role, rating, comment, created_at")
      .eq("product_id", productId)
      .eq("is_approved", true)
      .order("created_at", { ascending: false });

    if (error || !data) {
      return { reviews: [], averageRating: 0, totalCount: 0 };
    }

    const reviews: PublicProductReviewItem[] = data.map((row) => ({
      id: row.id as string,
      reviewerName: row.reviewer_name as string,
      reviewerRole: (row.reviewer_role as string | null) ?? null,
      rating: row.rating as number,
      comment: row.comment as string,
      createdAt: row.created_at as string,
    }));

    const totalCount = reviews.length;
    const sum = reviews.reduce((acc, item) => acc + item.rating, 0);
    const averageRating =
      totalCount > 0 ? Math.round((sum / totalCount) * 10) / 10 : 0;

    return { reviews, averageRating, totalCount };
  } catch {
    return { reviews: [], averageRating: 0, totalCount: 0 };
  }
}

/**
 * Fetches all approved reviews for the /reviews page, linking active artworks when available.
 */
export async function getApprovedStudioReviews(): Promise<
  PublicStudioReviewItem[]
> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reviews")
      .select(
        "id, product_id, reviewer_name, reviewer_role, rating, comment, created_at"
      )
      .eq("is_approved", true)
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return [];
    }

    const productIds = Array.from(
      new Set(
        data
          .map((row) => row.product_id as string | null)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
      )
    );

    const activeProductsMap = new Map<string, { title: string; slug: string }>();
    if (productIds.length > 0) {
      const { data: productRows } = await supabase
        .from("products")
        .select("id, title, slug")
        .eq("is_active", true)
        .in("id", productIds);

      for (const product of productRows ?? []) {
        activeProductsMap.set(product.id as string, {
          title: product.title as string,
          slug: product.slug as string,
        });
      }
    }

    return data.map((row) => {
      const pid = (row.product_id as string | null) ?? null;
      const linked = pid ? activeProductsMap.get(pid) : undefined;
      return {
        id: row.id as string,
        reviewerName: row.reviewer_name as string,
        reviewerRole: (row.reviewer_role as string | null) ?? null,
        rating: row.rating as number,
        comment: row.comment as string,
        createdAt: row.created_at as string,
        productTitle: linked?.title ?? null,
        productSlug: linked?.slug ?? null,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Verifies on the server whether the signed-in visitor bought this painting and can review it.
 */
export async function getProductReviewEligibility(
  productId: string
): Promise<ProductReviewEligibility> {
  const user = await getVerifiedUser();
  if (!user) {
    return { status: "anonymous" };
  }

  try {
    const supabase = await createClient();

    const { data: existingReview, error: reviewError } = await supabase
      .from("reviews")
      .select("id, is_approved")
      .eq("user_id", user.id)
      .eq("product_id", productId)
      .maybeSingle();

    if (reviewError) {
      return { status: "not_eligible" };
    }

    if (existingReview) {
      return {
        status: "already_reviewed",
        isApproved: Boolean(existingReview.is_approved),
      };
    }

    const { data: paidOrders, error: ordersError } = await supabase
      .from("orders")
      .select("id")
      .eq("user_id", user.id)
      .in("status", [...QUALIFYING_REVIEW_ORDER_STATUSES]);

    if (ordersError || !paidOrders || paidOrders.length === 0) {
      return { status: "not_eligible" };
    }

    const orderIds = paidOrders.map((row) => row.id as string);
    const { count, error: itemsError } = await supabase
      .from("order_items")
      .select("id", { count: "exact", head: true })
      .in("order_id", orderIds)
      .eq("product_id", productId);

    if (itemsError || (count ?? 0) === 0) {
      return { status: "not_eligible" };
    }

    return {
      status: "eligible",
      defaultName: user.fullName ?? "",
    };
  } catch {
    return { status: "not_eligible" };
  }
}
