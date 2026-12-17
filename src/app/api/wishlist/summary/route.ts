import { NextResponse } from "next/server";
import {
  computeWishlistSummary,
  validateWishlistRequestBody,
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

  const validation = validateWishlistRequestBody(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.message }, { status: 400 });
  }

  try {
    const summary = await computeWishlistSummary(validation.data.productIds);
    return NextResponse.json(summary, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load saved wishlist items right now." },
      { status: 500 }
    );
  }
}
