import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/auth";
import {
  QUALIFYING_REVIEW_ORDER_STATUSES,
  type ReviewFieldName,
  type ReviewSubmitResponse,
  reviewSubmissionSchema,
} from "@/lib/reviews-validation";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const user = await getVerifiedUser();
  if (!user) {
    return NextResponse.json<ReviewSubmitResponse>(
      { ok: false, error: "Please log in to submit a review." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ReviewSubmitResponse>(
      { ok: false, error: "Invalid review request payload." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json<ReviewSubmitResponse>(
      { ok: false, error: "Invalid review submission." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  const parsed = reviewSubmissionSchema.safeParse({
    productId: typeof record.productId === "string" ? record.productId : "",
    rating:
      typeof record.rating === "number"
        ? record.rating
        : typeof record.rating === "string" && /^\d+$/.test(record.rating.trim())
          ? Number.parseInt(record.rating.trim(), 10)
          : 0,
    reviewerName:
      typeof record.reviewerName === "string" ? record.reviewerName : "",
    reviewerRole:
      typeof record.reviewerRole === "string" ? record.reviewerRole : "",
    comment: typeof record.comment === "string" ? record.comment : "",
  });

  if (!parsed.success) {
    const fieldErrors: Partial<Record<ReviewFieldName, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && !fieldErrors[key as ReviewFieldName]) {
        fieldErrors[key as ReviewFieldName] = issue.message;
      }
    }

    return NextResponse.json<ReviewSubmitResponse>(
      {
        ok: false,
        error: "Please fix the highlighted fields before submitting.",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const supabase = await createClient();
    const productId = parsed.data.productId.toLowerCase();

    const [productRes, existingReviewRes, ordersRes] = await Promise.all([
      supabase
        .from("products")
        .select("id, is_active")
        .eq("id", productId)
        .maybeSingle(),
      supabase
        .from("reviews")
        .select("id")
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .maybeSingle(),
      supabase
        .from("orders")
        .select("id")
        .eq("user_id", user.id)
        .in("status", [...QUALIFYING_REVIEW_ORDER_STATUSES]),
    ]);

    if (productRes.error || existingReviewRes.error || ordersRes.error) {
      return NextResponse.json<ReviewSubmitResponse>(
        {
          ok: false,
          error: "Unable to verify review eligibility right now. Please try again.",
        },
        { status: 500 }
      );
    }

    if (!productRes.data || !productRes.data.is_active) {
      return NextResponse.json<ReviewSubmitResponse>(
        { ok: false, error: "This painting is not available for reviews." },
        { status: 404 }
      );
    }

    if (existingReviewRes.data) {
      return NextResponse.json<ReviewSubmitResponse>(
        {
          ok: false,
          error: "You have already submitted a review for this painting.",
        },
        { status: 409 }
      );
    }

    const paidOrders = ordersRes.data ?? [];
    if (paidOrders.length === 0) {
      return NextResponse.json<ReviewSubmitResponse>(
        {
          ok: false,
          error: "Only customers who have purchased this painting can leave a review.",
        },
        { status: 403 }
      );
    }

    const orderIds = paidOrders.map((row) => row.id as string);
    const { count: matchingItems, error: itemsError } = await supabase
      .from("order_items")
      .select("id", { count: "exact", head: true })
      .in("order_id", orderIds)
      .eq("product_id", productId);

    if (itemsError) {
      return NextResponse.json<ReviewSubmitResponse>(
        {
          ok: false,
          error: "Unable to verify your purchase right now. Please try again.",
        },
        { status: 500 }
      );
    }

    if ((matchingItems ?? 0) === 0) {
      return NextResponse.json<ReviewSubmitResponse>(
        {
          ok: false,
          error: "Only customers who have purchased this painting can leave a review.",
        },
        { status: 403 }
      );
    }

    // Store user_id strictly from verified session and display only the entered name.
    const { error: insertError } = await supabase.from("reviews").insert({
      user_id: user.id,
      product_id: productId,
      reviewer_name: parsed.data.reviewerName,
      reviewer_role: parsed.data.reviewerRole || null,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      is_approved: false,
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json<ReviewSubmitResponse>(
          {
            ok: false,
            error: "You have already submitted a review for this painting.",
          },
          { status: 409 }
        );
      }

      console.error("[reviews] Insert failed:", { code: insertError.code });
      return NextResponse.json<ReviewSubmitResponse>(
        {
          ok: false,
          error: "Unable to submit your review right now. Please try again.",
        },
        { status: 500 }
      );
    }

    revalidatePath("/admin/reviews");

    return NextResponse.json<ReviewSubmitResponse>(
      {
        ok: true,
        message: "Thanks! Your review will appear after approval.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json<ReviewSubmitResponse>(
      {
        ok: false,
        error: "Unable to submit your review right now. Please try again.",
      },
      { status: 500 }
    );
  }
}
