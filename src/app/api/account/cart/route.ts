import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  MAX_DB_CART_QUANTITY,
  MAX_DB_LIST_ITEMS,
  cartMutationSchema,
} from "@/lib/user-lists-validation";
import type { CartStoredItem } from "@/types/cart";

interface CartMutationResponse {
  ok: boolean;
  items?: CartStoredItem[];
  error?: string;
}

async function fetchUserCartItems(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<CartStoredItem[] | null> {
  const { data, error } = await supabase
    .from("cart_items")
    .select("product_id, quantity")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error || !data) {
    return null;
  }

  return data.map((row) => ({
    productId: row.product_id as string,
    quantity: row.quantity as number,
  }));
}

export async function GET() {
  const user = await getVerifiedUser();
  if (!user) {
    return NextResponse.json<CartMutationResponse>(
      { ok: false, error: "Please log in to view your saved cart." },
      { status: 401 }
    );
  }

  try {
    const supabase = await createClient();
    const items = await fetchUserCartItems(supabase, user.id);
    if (!items) {
      return NextResponse.json<CartMutationResponse>(
        { ok: false, error: "Unable to load your saved cart." },
        { status: 500 }
      );
    }

    return NextResponse.json<CartMutationResponse>(
      { ok: true, items },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json<CartMutationResponse>(
      { ok: false, error: "Unable to load your saved cart." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getVerifiedUser();
  if (!user) {
    return NextResponse.json<CartMutationResponse>(
      { ok: false, error: "Please log in to save your cart." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<CartMutationResponse>(
      { ok: false, error: "Invalid cart request." },
      { status: 400 }
    );
  }

  const parsed = cartMutationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json<CartMutationResponse>(
      { ok: false, error: "Invalid cart item or quantity." },
      { status: 400 }
    );
  }

  try {
    const supabase = await createClient();
    const payload = parsed.data;

    if (payload.action === "clear") {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id);

      if (error) {
        return NextResponse.json<CartMutationResponse>(
          { ok: false, error: "Could not clear your saved cart." },
          { status: 500 }
        );
      }

      return NextResponse.json<CartMutationResponse>({ ok: true, items: [] });
    }

    if (payload.action === "remove") {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", payload.productId.toLowerCase());

      if (error) {
        return NextResponse.json<CartMutationResponse>(
          { ok: false, error: "Could not update your saved cart." },
          { status: 500 }
        );
      }

      const items = await fetchUserCartItems(supabase, user.id);
      if (!items) {
        return NextResponse.json<CartMutationResponse>(
          { ok: false, error: "Could not refresh your saved cart." },
          { status: 500 }
        );
      }
      return NextResponse.json<CartMutationResponse>({ ok: true, items });
    }

    if (payload.action === "add" || payload.action === "set") {
      const productId = payload.productId.toLowerCase();
      const [productRes, existingRes] = await Promise.all([
        supabase
          .from("products")
          .select("id, is_active, stock")
          .eq("id", productId)
          .maybeSingle(),
        supabase
          .from("cart_items")
          .select("quantity")
          .eq("user_id", user.id)
          .eq("product_id", productId)
          .maybeSingle(),
      ]);

      if (productRes.error || existingRes.error) {
        return NextResponse.json<CartMutationResponse>(
          { ok: false, error: "Could not save your cart changes." },
          { status: 500 }
        );
      }

      const product = productRes.data;
      if (!product || !product.is_active || (product.stock as number) <= 0) {
        return NextResponse.json<CartMutationResponse>(
          { ok: false, error: "This painting is no longer available." },
          { status: 409 }
        );
      }

      const cap = Math.min(product.stock as number, MAX_DB_CART_QUANTITY);
      const currentQty = (existingRes.data?.quantity as number | undefined) ?? 0;

      if (currentQty === 0) {
        const { count, error: countError } = await supabase
          .from("cart_items")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id);

        if (countError) {
          return NextResponse.json<CartMutationResponse>(
            { ok: false, error: "Could not save your cart changes." },
            { status: 500 }
          );
        }
        if ((count ?? 0) >= MAX_DB_LIST_ITEMS) {
          return NextResponse.json<CartMutationResponse>(
            { ok: false, error: "Your cart has reached the item limit." },
            { status: 400 }
          );
        }
      }

      const nextQty =
        payload.action === "add"
          ? Math.max(1, Math.min(cap, currentQty + 1))
          : Math.max(1, Math.min(cap, payload.quantity));

      const { error: upsertError } = await supabase.from("cart_items").upsert(
        {
          user_id: user.id,
          product_id: productId,
          quantity: nextQty,
        },
        { onConflict: "user_id,product_id" }
      );

      if (upsertError) {
        return NextResponse.json<CartMutationResponse>(
          { ok: false, error: "Could not save your cart changes." },
          { status: 500 }
        );
      }

      const items = await fetchUserCartItems(supabase, user.id);
      if (!items) {
        return NextResponse.json<CartMutationResponse>(
          { ok: false, error: "Could not refresh your saved cart." },
          { status: 500 }
        );
      }
      return NextResponse.json<CartMutationResponse>({ ok: true, items });
    }

    // action === "merge" or "sync"
    const incomingMap = new Map<string, number>();
    for (const entry of payload.items) {
      const id = entry.productId.toLowerCase();
      incomingMap.set(id, (incomingMap.get(id) ?? 0) + entry.quantity);
    }

    const incomingIds = Array.from(incomingMap.keys());
    const [existingRes, productsRes] = await Promise.all([
      supabase
        .from("cart_items")
        .select("product_id, quantity")
        .eq("user_id", user.id),
      incomingIds.length > 0
        ? supabase
            .from("products")
            .select("id, is_active, stock")
            .in("id", incomingIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (existingRes.error || productsRes.error) {
      return NextResponse.json<CartMutationResponse>(
        { ok: false, error: "Could not save your cart changes." },
        { status: 500 }
      );
    }

    const existingMap = new Map<string, number>();
    for (const row of existingRes.data ?? []) {
      existingMap.set(
        (row.product_id as string).toLowerCase(),
        row.quantity as number
      );
    }

    const productStockMap = new Map<string, number>();
    for (const product of productsRes.data ?? []) {
      if (product.is_active && (product.stock as number) > 0) {
        productStockMap.set(
          (product.id as string).toLowerCase(),
          product.stock as number
        );
      }
    }

    if (payload.action === "sync") {
      // Replace DB cart state with validated UI state (on retry after a save failure).
      const syncRows: Array<{
        user_id: string;
        product_id: string;
        quantity: number;
      }> = [];

      for (const [productId, requestedQty] of incomingMap.entries()) {
        const stock = productStockMap.get(productId);
        if (!stock) {
          continue;
        }
        const cap = Math.min(stock, MAX_DB_CART_QUANTITY);
        syncRows.push({
          user_id: user.id,
          product_id: productId,
          quantity: Math.max(1, Math.min(cap, requestedQty)),
        });
      }

      if (syncRows.length > 0) {
        const { error: upsertError } = await supabase
          .from("cart_items")
          .upsert(syncRows, { onConflict: "user_id,product_id" });
        if (upsertError) {
          return NextResponse.json<CartMutationResponse>(
            { ok: false, error: "Could not save your cart changes." },
            { status: 500 }
          );
        }
      }

      const staleIds = Array.from(existingMap.keys()).filter(
        (id) => !incomingMap.has(id)
      );
      if (staleIds.length > 0) {
        await supabase
          .from("cart_items")
          .delete()
          .eq("user_id", user.id)
          .in("product_id", staleIds);
      }
    } else {
      // Merge: ignore inactive/deleted items, never reduce existing saved quantity, and upsert in one operation.
      const upsertRows: Array<{
        user_id: string;
        product_id: string;
        quantity: number;
      }> = [];
      let totalLineCount = existingMap.size;

      for (const [productId, guestQty] of incomingMap.entries()) {
        const stock = productStockMap.get(productId);
        if (!stock) {
          continue;
        }

        const cap = Math.min(stock, MAX_DB_CART_QUANTITY);
        const existingQty = existingMap.get(productId);

        if (existingQty !== undefined) {
          const targetQty =
            existingQty >= cap
              ? existingQty
              : Math.min(cap, existingQty + guestQty);

          if (targetQty > existingQty) {
            upsertRows.push({
              user_id: user.id,
              product_id: productId,
              quantity: targetQty,
            });
          }
        } else if (totalLineCount < MAX_DB_LIST_ITEMS) {
          totalLineCount += 1;
          upsertRows.push({
            user_id: user.id,
            product_id: productId,
            quantity: Math.max(1, Math.min(cap, guestQty)),
          });
        }
      }

      if (upsertRows.length > 0) {
        const { error: upsertError } = await supabase
          .from("cart_items")
          .upsert(upsertRows, { onConflict: "user_id,product_id" });

        if (upsertError) {
          return NextResponse.json<CartMutationResponse>(
            { ok: false, error: "Could not merge your guest cart." },
            { status: 500 }
          );
        }
      }
    }

    const items = await fetchUserCartItems(supabase, user.id);
    if (!items) {
      return NextResponse.json<CartMutationResponse>(
        { ok: false, error: "Could not load your saved cart." },
        { status: 500 }
      );
    }

    return NextResponse.json<CartMutationResponse>({ ok: true, items });
  } catch {
    return NextResponse.json<CartMutationResponse>(
      { ok: false, error: "Could not save your cart changes." },
      { status: 500 }
    );
  }
}
