"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getVerifiedUser } from "@/lib/auth";
import {
  adminCouponFormSchema,
  canTransitionOrderStatus,
  isValidOrderStatus,
  isValidUuid,
  parseNonNegativeRupeesToPaise,
  parseOptionalExpiryIso,
  parsePositiveWholeNumber,
  parseRupeesToPaise,
} from "@/lib/admin-validation";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AdminCouponActionState,
  AdminCouponFieldName,
  AdminSimpleActionState,
} from "@/types/admin";
import type { MessageStatus, OrderStatus } from "@/types/database";

async function verifyAdminUser() {
  const user = await getVerifiedUser();
  if (!user || user.role !== "admin") {
    return null;
  }
  return user;
}

function readStringField(formData: FormData, key: string): string {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw : "";
}

function readCheckboxField(formData: FormData, key: string): boolean {
  const raw = formData.get(key);
  return raw === "on" || raw === "true" || raw === "1";
}

function collectCouponFieldErrors(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>
): Partial<Record<AdminCouponFieldName, string>> {
  const fieldErrors: Partial<Record<AdminCouponFieldName, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (
      typeof key === "string" &&
      !fieldErrors[key as AdminCouponFieldName]
    ) {
      fieldErrors[key as AdminCouponFieldName] = issue.message;
    }
  }
  return fieldErrors;
}

// ---------------------------------------------------------------------------
// Orders Fulfilment Status Actions
// ---------------------------------------------------------------------------

/**
 * Transitions an order's fulfilment status only when valid and unchanged concurrently.
 * Uses a conditional WHERE (id AND status = expectedStatus) so two admins never overwrite blindly.
 */
export async function updateOrderStatusAction(
  orderId: string,
  expectedStatus: OrderStatus,
  nextStatus: OrderStatus
): Promise<AdminSimpleActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required to update orders.",
    };
  }

  if (
    !isValidUuid(orderId) ||
    !isValidOrderStatus(expectedStatus) ||
    !isValidOrderStatus(nextStatus)
  ) {
    return {
      status: "error",
      message: "Invalid order or status selection.",
    };
  }

  if (!canTransitionOrderStatus(expectedStatus, nextStatus)) {
    return {
      status: "error",
      message: `Orders in "${expectedStatus}" status cannot be changed to "${nextStatus}".`,
    };
  }

  const supabase = createAdminClient();
  const cleanId = orderId.trim();

  const { data: updatedRows, error: updateError } = await supabase
    .from("orders")
    .update({ status: nextStatus })
    .eq("id", cleanId)
    .eq("status", expectedStatus)
    .select("id, status");

  if (updateError) {
    console.error("[admin-orders] Status update failed:", {
      code: updateError.code,
      message: updateError.message,
    });
    return {
      status: "error",
      message: "Unable to update order status right now. Please try again.",
    };
  }

  if (!updatedRows || updatedRows.length === 0) {
    const { data: currentOrder } = await supabase
      .from("orders")
      .select("status")
      .eq("id", cleanId)
      .maybeSingle();

    if (!currentOrder) {
      return {
        status: "error",
        message: "This order could not be found.",
      };
    }

    return {
      status: "error",
      message: `This order changed in the meantime (currently "${currentOrder.status}"). Please refresh before updating.`,
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${cleanId}`);
  revalidatePath("/account/orders");

  return {
    status: "success",
    message: `Order marked as ${nextStatus}.`,
  };
}

// ---------------------------------------------------------------------------
// Messages Inbox Actions
// ---------------------------------------------------------------------------

/**
 * Updates a contact inquiry's status ("read" or "replied") and refreshes dashboard counts.
 */
export async function updateMessageStatusAction(
  messageId: string,
  nextStatus: Extract<MessageStatus, "read" | "replied">
): Promise<AdminSimpleActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required to manage messages.",
    };
  }

  if (!isValidUuid(messageId)) {
    return {
      status: "error",
      message: "Invalid message identifier.",
    };
  }

  if (nextStatus !== "read" && nextStatus !== "replied") {
    return {
      status: "error",
      message: "Invalid message status.",
    };
  }

  const supabase = createAdminClient();
  const { data: updatedRows, error } = await supabase
    .from("messages")
    .update({ status: nextStatus })
    .eq("id", messageId.trim())
    .select("id");

  if (error) {
    console.error("[admin-messages] Status update failed:", {
      code: error.code,
      message: error.message,
    });
    return {
      status: "error",
      message: "Unable to update message status right now. Please try again.",
    };
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      status: "error",
      message: "Message not found.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/messages");

  return {
    status: "success",
    message:
      nextStatus === "replied"
        ? "Message marked as replied."
        : "Message marked as read.",
  };
}

// ---------------------------------------------------------------------------
// Reviews Moderation Actions
// ---------------------------------------------------------------------------

/**
 * Approves or unapproves a collector review.
 */
export async function setReviewApprovalAction(
  reviewId: string,
  approve: boolean
): Promise<AdminSimpleActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required to moderate reviews.",
    };
  }

  if (!isValidUuid(reviewId)) {
    return {
      status: "error",
      message: "Invalid review identifier.",
    };
  }

  const supabase = createAdminClient();
  const { data: updatedRows, error } = await supabase
    .from("reviews")
    .update({ is_approved: Boolean(approve) })
    .eq("id", reviewId.trim())
    .select("id");

  if (error) {
    console.error("[admin-reviews] Approval update failed:", {
      code: error.code,
      message: error.message,
    });
    return {
      status: "error",
      message: "Unable to update this review right now. Please try again.",
    };
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      status: "error",
      message: "Review not found.",
    };
  }

  revalidatePath("/admin/reviews");
  revalidatePath("/reviews");

  return {
    status: "success",
    message: approve
      ? "Review approved for public display."
      : "Review hidden from public pages.",
  };
}

/**
 * Permanently deletes a review record.
 */
export async function deleteReviewAction(
  reviewId: string
): Promise<AdminSimpleActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required to delete reviews.",
    };
  }

  if (!isValidUuid(reviewId)) {
    return {
      status: "error",
      message: "Invalid review identifier.",
    };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("reviews")
    .delete()
    .eq("id", reviewId.trim());

  if (error) {
    console.error("[admin-reviews] Delete failed:", {
      code: error.code,
      message: error.message,
    });
    return {
      status: "error",
      message: "Unable to delete this review right now. Please try again.",
    };
  }

  revalidatePath("/admin/reviews");
  revalidatePath("/reviews");

  return {
    status: "success",
    message: "Review deleted.",
  };
}

// ---------------------------------------------------------------------------
// Coupons Management Actions
// ---------------------------------------------------------------------------

function buildCouponPayload(formData: FormData):
  | {
      ok: true;
      data: {
        code: string;
        discount_type: "percent" | "fixed_paise";
        discount_value: number;
        min_order_paise: number;
        max_uses: number | null;
        expires_at: string | null;
        is_active: boolean;
      };
    }
  | {
      ok: false;
      state: AdminCouponActionState;
    } {
  const parsed = adminCouponFormSchema.safeParse({
    code: readStringField(formData, "code"),
    discountType: readStringField(formData, "discountType"),
    discountValue: readStringField(formData, "discountValue"),
    minOrderInr: readStringField(formData, "minOrderInr"),
    maxUses: readStringField(formData, "maxUses"),
    expiresAt: readStringField(formData, "expiresAt"),
    isActive: readCheckboxField(formData, "isActive"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      state: {
        status: "error",
        message: "Please fix the highlighted fields before saving.",
        fieldErrors: collectCouponFieldErrors(parsed.error.issues),
      },
    };
  }

  const discountValue =
    parsed.data.discountType === "percent"
      ? parsePositiveWholeNumber(parsed.data.discountValue)
      : parseRupeesToPaise(parsed.data.discountValue);

  const minOrderPaise = parseNonNegativeRupeesToPaise(parsed.data.minOrderInr);
  const maxUses = parsed.data.maxUses
    ? parsePositiveWholeNumber(parsed.data.maxUses)
    : null;
  const expiryParsed = parseOptionalExpiryIso(parsed.data.expiresAt);

  if (
    discountValue === null ||
    minOrderPaise === null ||
    (parsed.data.maxUses && maxUses === null) ||
    !expiryParsed.ok
  ) {
    return {
      ok: false,
      state: {
        status: "error",
        message: "Please enter valid coupon values.",
      },
    };
  }

  return {
    ok: true,
    data: {
      code: parsed.data.code,
      discount_type: parsed.data.discountType,
      discount_value: discountValue,
      min_order_paise: minOrderPaise,
      max_uses: maxUses,
      expires_at: expiryParsed.iso,
      is_active: parsed.data.isActive,
    },
  };
}

/**
 * Creates a new discount coupon with uppercase unique code validation.
 */
export async function createCouponAction(
  _prevState: AdminCouponActionState,
  formData: FormData
): Promise<AdminCouponActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required to create coupons.",
    };
  }

  const built = buildCouponPayload(formData);
  if (!built.ok) {
    return built.state;
  }

  const supabase = createAdminClient();

  const { data: duplicate, error: dupError } = await supabase
    .from("coupons")
    .select("id")
    .eq("code", built.data.code)
    .maybeSingle();

  if (dupError) {
    console.error("[admin-coupons] Uniqueness check failed:", {
      code: dupError.code,
      message: dupError.message,
    });
    return {
      status: "error",
      message: "Unable to verify coupon code right now. Please try again.",
    };
  }

  if (duplicate) {
    return {
      status: "error",
      message: "Please choose a different coupon code.",
      fieldErrors: {
        code: `Code "${built.data.code}" already exists.`,
      },
    };
  }

  const { error: insertError } = await supabase.from("coupons").insert({
    ...built.data,
    used_count: 0,
  });

  if (insertError) {
    console.error("[admin-coupons] Create failed:", {
      code: insertError.code,
      message: insertError.message,
    });
    if (insertError.code === "23505") {
      return {
        status: "error",
        message: "Please choose a different coupon code.",
        fieldErrors: {
          code: `Code "${built.data.code}" already exists.`,
        },
      };
    }
    return {
      status: "error",
      message: "Unable to save this coupon right now. Please try again.",
    };
  }

  revalidatePath("/admin/coupons");
  redirect("/admin/coupons?saved=created");
}

/**
 * Updates an existing coupon while keeping used_count strictly read-only.
 */
export async function updateCouponAction(
  couponId: string,
  _prevState: AdminCouponActionState,
  formData: FormData
): Promise<AdminCouponActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required to update coupons.",
    };
  }

  if (!isValidUuid(couponId)) {
    return {
      status: "error",
      message: "Invalid coupon identifier.",
    };
  }

  const built = buildCouponPayload(formData);
  if (!built.ok) {
    return built.state;
  }

  const cleanId = couponId.trim();
  const supabase = createAdminClient();

  const { data: existing, error: lookupError } = await supabase
    .from("coupons")
    .select("id")
    .eq("id", cleanId)
    .maybeSingle();

  if (lookupError) {
    console.error("[admin-coupons] Lookup before update failed:", {
      code: lookupError.code,
      message: lookupError.message,
    });
    return {
      status: "error",
      message: "Unable to load this coupon right now. Please try again.",
    };
  }

  if (!existing) {
    return {
      status: "error",
      message: "This coupon no longer exists.",
    };
  }

  const { data: duplicate, error: dupError } = await supabase
    .from("coupons")
    .select("id")
    .eq("code", built.data.code)
    .neq("id", cleanId)
    .maybeSingle();

  if (dupError) {
    console.error("[admin-coupons] Uniqueness check failed:", {
      code: dupError.code,
      message: dupError.message,
    });
    return {
      status: "error",
      message: "Unable to verify coupon code right now. Please try again.",
    };
  }

  if (duplicate) {
    return {
      status: "error",
      message: "Please choose a different coupon code.",
      fieldErrors: {
        code: `Code "${built.data.code}" is already used by another coupon.`,
      },
    };
  }

  const { error: updateError } = await supabase
    .from("coupons")
    .update(built.data)
    .eq("id", cleanId);

  if (updateError) {
    console.error("[admin-coupons] Update failed:", {
      code: updateError.code,
      message: updateError.message,
    });
    return {
      status: "error",
      message: "Unable to update this coupon right now. Please try again.",
    };
  }

  revalidatePath("/admin/coupons");
  revalidatePath(`/admin/coupons/${cleanId}/edit`);
  redirect("/admin/coupons?saved=updated");
}

/**
 * Deactivates a coupon instead of deleting it when redemptions or order links exist.
 */
export async function deactivateCouponAction(
  couponId: string
): Promise<AdminSimpleActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required.",
    };
  }

  if (!isValidUuid(couponId)) {
    return {
      status: "error",
      message: "Invalid coupon identifier.",
    };
  }

  const cleanId = couponId.trim();
  const supabase = createAdminClient();

  const { data: updatedRows, error } = await supabase
    .from("coupons")
    .update({ is_active: false })
    .eq("id", cleanId)
    .select("id");

  if (error) {
    console.error("[admin-coupons] Deactivate failed:", {
      code: error.code,
      message: error.message,
    });
    return {
      status: "error",
      message: "Unable to deactivate this coupon right now.",
    };
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      status: "error",
      message: "Coupon not found.",
    };
  }

  revalidatePath("/admin/coupons");
  revalidatePath(`/admin/coupons/${cleanId}/edit`);

  return {
    status: "success",
    message: "Coupon deactivated.",
  };
}

/**
 * Deletes an unused coupon; automatically deactivates instead if used_count > 0 or linked to orders.
 */
export async function deleteCouponAction(
  couponId: string
): Promise<AdminSimpleActionState> {
  const admin = await verifyAdminUser();
  if (!admin) {
    return {
      status: "error",
      message: "Administrator access is required.",
    };
  }

  if (!isValidUuid(couponId)) {
    return {
      status: "error",
      message: "Invalid coupon identifier.",
    };
  }

  const cleanId = couponId.trim();
  const supabase = createAdminClient();

  const [couponRes, orderCountRes] = await Promise.all([
    supabase
      .from("coupons")
      .select("id, used_count, is_active")
      .eq("id", cleanId)
      .maybeSingle(),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("coupon_id", cleanId),
  ]);

  if (couponRes.error || orderCountRes.error) {
    const err = couponRes.error ?? orderCountRes.error;
    console.error("[admin-coupons] Delete check failed:", {
      code: err?.code,
      message: err?.message,
    });
    return {
      status: "error",
      message: "Unable to remove this coupon right now.",
    };
  }

  if (!couponRes.data) {
    return {
      status: "error",
      message: "Coupon not found.",
    };
  }

  const hasUsage =
    (couponRes.data.used_count ?? 0) > 0 || (orderCountRes.count ?? 0) > 0;

  if (hasUsage) {
    const { error: deactivateError } = await supabase
      .from("coupons")
      .update({ is_active: false })
      .eq("id", cleanId);

    if (deactivateError) {
      console.error("[admin-coupons] Fallback deactivate failed:", {
        code: deactivateError.code,
        message: deactivateError.message,
      });
      return {
        status: "error",
        message: "Used coupons cannot be deleted and could not be deactivated.",
      };
    }

    revalidatePath("/admin/coupons");
    revalidatePath(`/admin/coupons/${cleanId}/edit`);
    return {
      status: "success",
      message:
        "Used coupons cannot be deleted. It has been deactivated instead.",
    };
  }

  const { error: deleteError } = await supabase
    .from("coupons")
    .delete()
    .eq("id", cleanId);

  if (deleteError) {
    console.error("[admin-coupons] Delete failed:", {
      code: deleteError.code,
      message: deleteError.message,
    });
    return {
      status: "error",
      message: "Unable to delete this coupon right now.",
    };
  }

  revalidatePath("/admin/coupons");
  return {
    status: "success",
    message: "Unused coupon deleted.",
  };
}
