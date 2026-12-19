import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/auth";
import { confirmPaymentSchema } from "@/lib/checkout-validation";
import { paymentGateway } from "@/lib/payments";
import { calculateShippingPaise } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ConfirmPaymentResponse } from "@/types/checkout";
import type { OrderRow } from "@/types/database";

type ConfirmOrderRow = Pick<
  OrderRow,
  | "id"
  | "order_number"
  | "user_id"
  | "status"
  | "subtotal_paise"
  | "discount_paise"
  | "total_paise"
  | "payment_order_id"
>;

interface ConfirmRpcResult {
  ok: boolean;
  already_paid?: boolean;
  error_code?: string;
  order_number?: string;
}

export async function POST(request: Request) {
  const user = await getVerifiedUser();
  if (!user) {
    return NextResponse.json<ConfirmPaymentResponse>(
      { ok: false, paid: false, error: "Please log in to confirm payment." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ConfirmPaymentResponse>(
      { ok: false, paid: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = confirmPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json<ConfirmPaymentResponse>(
      { ok: false, paid: false, error: "Invalid payment confirmation data." },
      { status: 400 }
    );
  }

  const { orderNumber, outcome, token } = parsed.data;

  try {
    const admin = createAdminClient();
    const { data: orderData, error: orderError } = await admin
      .from("orders")
      .select(
        "id, order_number, user_id, status, subtotal_paise, discount_paise, total_paise, payment_order_id"
      )
      .eq("order_number", orderNumber)
      .maybeSingle();

    const order = orderData as ConfirmOrderRow | null;
    if (orderError || !order || order.user_id !== user.id) {
      return NextResponse.json<ConfirmPaymentResponse>(
        { ok: false, paid: false, error: "Order not found." },
        { status: 404 }
      );
    }

    if (order.status === "paid") {
      return NextResponse.json<ConfirmPaymentResponse>({
        ok: true,
        paid: true,
        alreadyPaid: true,
        orderNumber: order.order_number,
      });
    }

    if (order.status !== "pending" || !order.payment_order_id) {
      return NextResponse.json<ConfirmPaymentResponse>(
        {
          ok: false,
          paid: false,
          error:
            "This order is no longer pending. Please start a fresh payment attempt from checkout.",
        },
        { status: 409 }
      );
    }

    // Verify order amount integrity on the server before confirming.
    const expectedShipping = calculateShippingPaise(order.subtotal_paise);
    const expectedTotal =
      Math.max(0, order.subtotal_paise - order.discount_paise) +
      expectedShipping;
    if (
      order.total_paise <= 0 ||
      order.discount_paise > order.subtotal_paise ||
      order.total_paise !== expectedTotal
    ) {
      return NextResponse.json<ConfirmPaymentResponse>(
        { ok: false, paid: false, error: "Order total verification failed." },
        { status: 409 }
      );
    }

    const verification = await paymentGateway.confirmPayment({
      orderId: order.id,
      orderNumber: order.order_number,
      paymentOrderId: order.payment_order_id,
      amountPaise: order.total_paise,
      userId: user.id,
      token,
    });

    if (!verification.verified || !verification.paymentId) {
      return NextResponse.json<ConfirmPaymentResponse>(
        {
          ok: false,
          paid: false,
          error:
            verification.errorMessage ??
            "Payment signature verification failed.",
        },
        { status: 403 }
      );
    }

    if (outcome === "fail") {
      await admin
        .from("orders")
        .update({ status: "cancelled" })
        .eq("id", order.id)
        .eq("status", "pending");

      return NextResponse.json<ConfirmPaymentResponse>({
        ok: true,
        paid: false,
        cancelled: true,
        orderNumber: order.order_number,
        message:
          "Payment could not be completed. Your order was cancelled and your cart was kept so you can try again.",
      });
    }

    const { data: rpcRaw, error: rpcError } = await admin.rpc(
      "confirm_order_payment",
      {
        p_order_id: order.id,
        p_payment_order_id: order.payment_order_id,
        p_payment_id: verification.paymentId,
      }
    );

    if (rpcError || !rpcRaw) {
      return NextResponse.json<ConfirmPaymentResponse>(
        {
          ok: false,
          paid: false,
          error: "Unable to complete payment confirmation right now.",
        },
        { status: 500 }
      );
    }

    const rpcResult = rpcRaw as ConfirmRpcResult;

    if (rpcResult.ok) {
      const { error: clearCartError } = await admin
        .from("cart_items")
        .delete()
        .eq("user_id", user.id);

      if (clearCartError) {
        console.error("[checkout-confirm] Saved cart cleanup warning.");
      }

      return NextResponse.json<ConfirmPaymentResponse>({
        ok: true,
        paid: true,
        alreadyPaid: Boolean(rpcResult.already_paid),
        orderNumber: rpcResult.order_number ?? order.order_number,
      });
    }

    if (
      rpcResult.error_code === "insufficient_stock" ||
      rpcResult.error_code === "product_unavailable"
    ) {
      return NextResponse.json<ConfirmPaymentResponse>(
        {
          ok: false,
          paid: false,
          error:
            "One or more paintings in your order are no longer in stock. Your order was cancelled, no payment was taken, and your cart was kept.",
        },
        { status: 409 }
      );
    }

    if (rpcResult.error_code === "coupon_unavailable") {
      return NextResponse.json<ConfirmPaymentResponse>(
        {
          ok: false,
          paid: false,
          error:
            "Your coupon is no longer valid. Your order was cancelled, no payment was taken, and your cart was kept.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json<ConfirmPaymentResponse>(
      {
        ok: false,
        paid: false,
        error: "Unable to confirm this order. Your cart was kept.",
      },
      { status: 409 }
    );
  } catch {
    return NextResponse.json<ConfirmPaymentResponse>(
      { ok: false, paid: false, error: "Unable to confirm payment right now." },
      { status: 500 }
    );
  }
}
