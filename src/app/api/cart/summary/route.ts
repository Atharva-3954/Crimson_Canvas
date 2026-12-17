import { NextResponse } from "next/server";
import {
  computeCartSummary,
  validateCartRequestBody,
} from "@/lib/cart-server";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validation = validateCartRequestBody(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.message }, { status: 400 });
  }

  try {
    const summary = await computeCartSummary(
      validation.data.items,
      validation.data.couponCode
    );
    return NextResponse.json(summary, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to calculate cart totals right now." },
      { status: 500 }
    );
  }
}
