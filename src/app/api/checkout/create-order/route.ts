import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/auth";
import {
  computeCartSummary,
  validateCartRequestBody,
} from "@/lib/cart-server";
import { checkoutFormSchema } from "@/lib/checkout-validation";
import { paymentGateway } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CreateOrderResponse } from "@/types/checkout";

const PENDING_REUSE_WINDOW_MS = 15 * 60 * 1000;

interface PendingOrderCandidate {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_address: string;
  coupon_id: string | null;
  subtotal_paise: number;
  discount_paise: number;
  total_paise: number;
  payment_order_id: string | null;
  created_at: string;
}

function itemsMatchOrder(
  existingItems: Array<{ product_id: string | null; quantity: number }>,
  cartItems: Array<{ productId: string; quantity: number }>
): boolean {
  if (existingItems.length !== cartItems.length) {
    return false;
  }

  const mapA = new Map<string, number>();
  for (const row of existingItems) {
    if (!row.product_id) {
      return false;
    }
    mapA.set(row.product_id.toLowerCase(), row.quantity);
  }

  for (const item of cartItems) {
    if (mapA.get(item.productId.toLowerCase()) !== item.quantity) {
      return false;
    }
  }

  return true;
}

export async function POST(request: Request) {
  const user = await getVerifiedUser();
  if (!user) {
    return NextResponse.json<CreateOrderResponse>(
      { ok: false, error: "Please log in to continue checkout." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<CreateOrderResponse>(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const formParsed = checkoutFormSchema.safeParse(body);
  if (!formParsed.success) {
    const flattened = formParsed.error.flatten().fieldErrors;
    return NextResponse.json<CreateOrderResponse>(
      {
        ok: false,
        error: "Please fix the highlighted billing and shipping fields.",
        fieldErrors: {
          customerName: flattened.customerName?.[0],
          customerEmail: flattened.customerEmail?.[0],
          customerPhone: flattened.customerPhone?.[0],
          addressLine1: flattened.addressLine1?.[0],
          city: flattened.city?.[0],
          state: flattened.state?.[0],
          postalCode: flattened.postalCode?.[0],
        },
      },
      { status: 400 }
    );
  }

  const cartValidation = validateCartRequestBody(body);
  if (!cartValidation.ok) {
    return NextResponse.json<CreateOrderResponse>(
      { ok: false, error: cartValidation.message },
      { status: 400 }
    );
  }

  if (cartValidation.data.items.length === 0) {
    return NextResponse.json<CreateOrderResponse>(
      { ok: false, error: "Your cart is empty." },
      { status: 400 }
    );
  }

  try {
    const summary = await computeCartSummary(
      cartValidation.data.items,
      cartValidation.data.couponCode
    );

    if (
      summary.items.length === 0 ||
      summary.unavailableItems.length > 0 ||
      summary.items.some((item) => item.quantityClamped)
    ) {
      return NextResponse.json<CreateOrderResponse>(
        {
          ok: false,
          error:
            "One or more items in your cart are unavailable or exceed current stock. Please review your cart.",
        },
        { status: 409 }
      );
    }

    if (cartValidation.data.couponCode && summary.coupon && !summary.coupon.applied) {
      return NextResponse.json<CreateOrderResponse>(
        { ok: false, error: summary.coupon.message },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    let appliedCouponId: string | null = null;

    if (summary.coupon?.applied) {
      const { data: couponRow } = await admin
        .from("coupons")
        .select("id")
        .eq("code", summary.coupon.code)
        .maybeSingle();

      appliedCouponId = (couponRow as { id: string } | null)?.id ?? null;
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      addressLine1,
      city,
      state,
      postalCode,
    } = formParsed.data;
    const shippingAddress = `${addressLine1}, ${city}, ${state} - ${postalCode}`;

    // Reuse an existing matching pending order to prevent duplicates on double-clicks.
    const { data: pendingOrders } = await admin
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_email, customer_phone, shipping_address, coupon_id, subtotal_paise, discount_paise, total_paise, payment_order_id, created_at"
      )
      .eq("user_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(5);

    const nowMs = Date.now();
    for (const candidate of (pendingOrders ?? []) as PendingOrderCandidate[]) {
      const ageMs = nowMs - new Date(candidate.created_at).getTime();
      if (ageMs > PENDING_REUSE_WINDOW_MS) {
        continue;
      }

      const fieldsMatch =
        candidate.payment_order_id !== null &&
        candidate.subtotal_paise === summary.subtotalPaise &&
        candidate.discount_paise === summary.discountPaise &&
        candidate.total_paise === summary.totalPaise &&
        candidate.coupon_id === appliedCouponId &&
        candidate.shipping_address === shippingAddress &&
        candidate.customer_name === customerName &&
        candidate.customer_email === customerEmail &&
        candidate.customer_phone === customerPhone;

      if (!fieldsMatch) {
        continue;
      }

      const { data: existingItems } = await admin
        .from("order_items")
        .select("product_id, quantity")
        .eq("order_id", candidate.id);

      if (
        existingItems &&
        itemsMatchOrder(
          existingItems as Array<{ product_id: string | null; quantity: number }>,
          summary.items
        )
      ) {
        return NextResponse.json<CreateOrderResponse>({
          ok: true,
          orderNumber: candidate.order_number,
        });
      }
    }

    const orderNumber = `CC-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

    const { data: createdOrder, error: orderError } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        shipping_address: shippingAddress,
        coupon_id: appliedCouponId,
        subtotal_paise: summary.subtotalPaise,
        discount_paise: summary.discountPaise,
        total_paise: summary.totalPaise,
        currency: "INR",
        status: "pending",
        payment_provider: "mock",
      })
      .select("id, order_number")
      .single();

    if (orderError || !createdOrder) {
      return NextResponse.json<CreateOrderResponse>(
        { ok: false, error: "Unable to create your order right now." },
        { status: 500 }
      );
    }

    const orderId = (createdOrder as { id: string }).id;

    const itemRows = summary.items.map((item) => ({
      order_id: orderId,
      product_id: item.productId,
      product_title: item.title,
      unit_price_paise: item.unitPricePaise,
      quantity: item.quantity,
      line_total_paise: item.lineTotalPaise,
    }));

    const { error: itemsError } = await admin
      .from("order_items")
      .insert(itemRows);

    if (itemsError) {
      await admin
        .from("orders")
        .update({ status: "cancelled" })
        .eq("id", orderId);
      return NextResponse.json<CreateOrderResponse>(
        { ok: false, error: "Unable to save order items right now." },
        { status: 500 }
      );
    }

    try {
      const payment = await paymentGateway.createPayment({
        orderId,
        orderNumber,
        amountPaise: summary.totalPaise,
        currency: "INR",
        userId: user.id,
      });

      const { error: updateError } = await admin
        .from("orders")
        .update({
          payment_provider: payment.provider,
          payment_order_id: payment.paymentOrderId,
        })
        .eq("id", orderId);

      if (updateError) {
        await admin
          .from("orders")
          .update({ status: "cancelled" })
          .eq("id", orderId);
        return NextResponse.json<CreateOrderResponse>(
          {
            ok: false,
            error: "Payment is temporarily unavailable. Please try again.",
          },
          { status: 500 }
        );
      }
    } catch {
      await admin
        .from("orders")
        .update({ status: "cancelled" })
        .eq("id", orderId);
      return NextResponse.json<CreateOrderResponse>(
        {
          ok: false,
          error: "Payment is temporarily unavailable. Please try again.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json<CreateOrderResponse>({
      ok: true,
      orderNumber,
    });
  } catch {
    return NextResponse.json<CreateOrderResponse>(
      { ok: false, error: "Unable to start checkout right now." },
      { status: 500 }
    );
  }
}
