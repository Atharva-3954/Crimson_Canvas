import { NextResponse } from "next/server";
import { getVerifiedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  MAX_DB_LIST_ITEMS,
  wishlistMutationSchema,
} from "@/lib/user-lists-validation";

interface WishlistMutationResponse {
  ok: boolean;
  productIds?: string[];
  error?: string;
}

async function fetchUserWishlistIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<string[] | null> {
  const { data, error } = await supabase
    .from("wishlist_items")
    .select("product_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error || !data) {
    return null;
  }

  return data.map((row) => row.product_id as string);
}

export async function GET() {
  const user = await getVerifiedUser();
  if (!user) {
    return NextResponse.json<WishlistMutationResponse>(
      { ok: false, error: "Please log in to view your saved wishlist." },
      { status: 401 }
    );
  }

  try {
    const supabase = await createClient();
    const productIds = await fetchUserWishlistIds(supabase, user.id);
    if (!productIds) {
      return NextResponse.json<WishlistMutationResponse>(
        { ok: false, error: "Unable to load your saved wishlist." },
        { status: 500 }
      );
    }

    return NextResponse.json<WishlistMutationResponse>(
      { ok: true, productIds },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json<WishlistMutationResponse>(
      { ok: false, error: "Unable to load your saved wishlist." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getVerifiedUser();
  if (!user) {
    return NextResponse.json<WishlistMutationResponse>(
      { ok: false, error: "Please log in to save your wishlist." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<WishlistMutationResponse>(
      { ok: false, error: "Invalid wishlist request." },
      { status: 400 }
    );
  }

  const parsed = wishlistMutationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json<WishlistMutationResponse>(
      { ok: false, error: "Invalid wishlist item." },
      { status: 400 }
    );
  }

  try {
    const supabase = await createClient();
    const payload = parsed.data;

    if (payload.action === "remove") {
      const { error } = await supabase
        .from("wishlist_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", payload.productId.toLowerCase());

      if (error) {
        return NextResponse.json<WishlistMutationResponse>(
          { ok: false, error: "Could not update your saved wishlist." },
          { status: 500 }
        );
      }

      const productIds = await fetchUserWishlistIds(supabase, user.id);
      if (!productIds) {
        return NextResponse.json<WishlistMutationResponse>(
          { ok: false, error: "Could not refresh your saved wishlist." },
          { status: 500 }
        );
      }
      return NextResponse.json<WishlistMutationResponse>({
        ok: true,
        productIds,
      });
    }

    if (payload.action === "toggle") {
      const productId = payload.productId.toLowerCase();
      const { data: existing, error: lookupError } = await supabase
        .from("wishlist_items")
        .select("id")
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .maybeSingle();

      if (lookupError) {
        return NextResponse.json<WishlistMutationResponse>(
          { ok: false, error: "Could not update your saved wishlist." },
          { status: 500 }
        );
      }

      if (existing) {
        const { error: deleteError } = await supabase
          .from("wishlist_items")
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", productId);

        if (deleteError) {
          return NextResponse.json<WishlistMutationResponse>(
            { ok: false, error: "Could not update your saved wishlist." },
            { status: 500 }
          );
        }
      } else {
        const [productRes, countRes] = await Promise.all([
          supabase
            .from("products")
            .select("id, is_active")
            .eq("id", productId)
            .maybeSingle(),
          supabase
            .from("wishlist_items")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id),
        ]);

        if (productRes.error || countRes.error) {
          return NextResponse.json<WishlistMutationResponse>(
            { ok: false, error: "Could not save to your wishlist." },
            { status: 500 }
          );
        }

        if (!productRes.data || !productRes.data.is_active) {
          return NextResponse.json<WishlistMutationResponse>(
            { ok: false, error: "This painting is no longer available." },
            { status: 409 }
          );
        }

        if ((countRes.count ?? 0) >= MAX_DB_LIST_ITEMS) {
          return NextResponse.json<WishlistMutationResponse>(
            { ok: false, error: "Your wishlist has reached the item limit." },
            { status: 400 }
          );
        }

        const { error: upsertError } = await supabase
          .from("wishlist_items")
          .upsert(
            {
              user_id: user.id,
              product_id: productId,
            },
            { onConflict: "user_id,product_id", ignoreDuplicates: true }
          );

        if (upsertError) {
          return NextResponse.json<WishlistMutationResponse>(
            { ok: false, error: "Could not save to your wishlist." },
            { status: 500 }
          );
        }
      }

      const productIds = await fetchUserWishlistIds(supabase, user.id);
      if (!productIds) {
        return NextResponse.json<WishlistMutationResponse>(
          { ok: false, error: "Could not refresh your saved wishlist." },
          { status: 500 }
        );
      }
      return NextResponse.json<WishlistMutationResponse>({
        ok: true,
        productIds,
      });
    }

    // action === "merge" or "sync"
    const uniqueIncoming = Array.from(
      new Set(payload.productIds.map((id) => id.toLowerCase()))
    );

    const [existingRes, activeProductsRes] = await Promise.all([
      supabase
        .from("wishlist_items")
        .select("product_id")
        .eq("user_id", user.id),
      uniqueIncoming.length > 0
        ? supabase
            .from("products")
            .select("id")
            .eq("is_active", true)
            .in("id", uniqueIncoming)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (existingRes.error || activeProductsRes.error) {
      return NextResponse.json<WishlistMutationResponse>(
        { ok: false, error: "Could not save your wishlist changes." },
        { status: 500 }
      );
    }

    const existingSet = new Set(
      (existingRes.data ?? []).map((row) =>
        (row.product_id as string).toLowerCase()
      )
    );
    const activeSet = new Set(
      (activeProductsRes.data ?? []).map((row) =>
        (row.id as string).toLowerCase()
      )
    );

    if (payload.action === "sync") {
      const insertRows = uniqueIncoming
        .filter((id) => activeSet.has(id) && !existingSet.has(id))
        .slice(0, MAX_DB_LIST_ITEMS)
        .map((id) => ({ user_id: user.id, product_id: id }));

      if (insertRows.length > 0) {
        const { error: upsertError } = await supabase
          .from("wishlist_items")
          .upsert(insertRows, {
            onConflict: "user_id,product_id",
            ignoreDuplicates: true,
          });
        if (upsertError) {
          return NextResponse.json<WishlistMutationResponse>(
            { ok: false, error: "Could not save your wishlist changes." },
            { status: 500 }
          );
        }
      }

      const incomingSet = new Set(uniqueIncoming);
      const staleIds = Array.from(existingSet).filter(
        (id) => !incomingSet.has(id)
      );
      if (staleIds.length > 0) {
        await supabase
          .from("wishlist_items")
          .delete()
          .eq("user_id", user.id)
          .in("product_id", staleIds);
      }
    } else {
      const remainingCapacity = Math.max(0, MAX_DB_LIST_ITEMS - existingSet.size);
      const upsertRows = uniqueIncoming
        .filter((id) => activeSet.has(id) && !existingSet.has(id))
        .slice(0, remainingCapacity)
        .map((id) => ({ user_id: user.id, product_id: id }));

      if (upsertRows.length > 0) {
        const { error: upsertError } = await supabase
          .from("wishlist_items")
          .upsert(upsertRows, {
            onConflict: "user_id,product_id",
            ignoreDuplicates: true,
          });
        if (upsertError) {
          return NextResponse.json<WishlistMutationResponse>(
            { ok: false, error: "Could not merge your guest wishlist." },
            { status: 500 }
          );
        }
      }
    }

    const productIds = await fetchUserWishlistIds(supabase, user.id);
    if (!productIds) {
      return NextResponse.json<WishlistMutationResponse>(
        { ok: false, error: "Could not load your saved wishlist." },
        { status: 500 }
      );
    }

    return NextResponse.json<WishlistMutationResponse>({
      ok: true,
      productIds,
    });
  } catch {
    return NextResponse.json<WishlistMutationResponse>(
      { ok: false, error: "Could not save your wishlist changes." },
      { status: 500 }
    );
  }
}
