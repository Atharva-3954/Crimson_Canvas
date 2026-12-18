-- Concurrency-safe, idempotent payment confirmation for Crimson Canvas.
-- Run this file once in the Supabase SQL Editor.

create or replace function public.confirm_order_payment(
  p_order_id uuid,
  p_payment_order_id text,
  p_payment_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_product record;
  v_coupon record;
  v_failure_code text := null;
begin
  select *
  into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'already_paid', false,
      'error_code', 'order_not_found'
    );
  end if;

  -- Idempotent: if already paid, never reduce stock or increment coupon again.
  if v_order.status = 'paid' then
    return jsonb_build_object(
      'ok', true,
      'already_paid', true,
      'order_number', v_order.order_number
    );
  end if;

  if v_order.status <> 'pending' then
    return jsonb_build_object(
      'ok', false,
      'already_paid', false,
      'error_code', 'order_not_pending',
      'order_number', v_order.order_number
    );
  end if;

  if v_order.payment_order_id is distinct from p_payment_order_id then
    return jsonb_build_object(
      'ok', false,
      'already_paid', false,
      'error_code', 'payment_order_mismatch',
      'order_number', v_order.order_number
    );
  end if;

  begin
    -- Lock products in deterministic order to avoid deadlocks under concurrent checkouts.
    for v_item in
      select oi.product_id, oi.quantity
      from public.order_items oi
      where oi.order_id = p_order_id
      order by oi.product_id nulls last
    loop
      if v_item.product_id is null then
        v_failure_code := 'product_unavailable';
        raise exception 'PRODUCT_UNAVAILABLE';
      end if;

      select id, stock, is_active
      into v_product
      from public.products
      where id = v_item.product_id
      for update;

      if not found or not v_product.is_active then
        v_failure_code := 'product_unavailable';
        raise exception 'PRODUCT_UNAVAILABLE';
      end if;

      if v_product.stock < v_item.quantity then
        v_failure_code := 'insufficient_stock';
        raise exception 'INSUFFICIENT_STOCK';
      end if;

      update public.products
      set stock = stock - v_item.quantity,
          updated_at = now()
      where id = v_item.product_id;
    end loop;

    if v_order.coupon_id is not null then
      select id, max_uses, used_count, is_active, expires_at, min_order_paise
      into v_coupon
      from public.coupons
      where id = v_order.coupon_id
      for update;

      if not found
        or not v_coupon.is_active
        or (v_coupon.expires_at is not null and v_coupon.expires_at <= now())
        or (v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses)
        or v_order.subtotal_paise < v_coupon.min_order_paise then
        v_failure_code := 'coupon_unavailable';
        raise exception 'COUPON_UNAVAILABLE';
      end if;

      update public.coupons
      set used_count = used_count + 1,
          updated_at = now()
      where id = v_order.coupon_id;
    end if;

    update public.orders
    set status = 'paid',
        payment_id = p_payment_id,
        updated_at = now()
    where id = p_order_id;

    return jsonb_build_object(
      'ok', true,
      'already_paid', false,
      'order_number', v_order.order_number
    );
  exception
    when others then
      -- Inner block rolled back all product/coupon updates; now mark order cancelled.
      update public.orders
      set status = 'cancelled',
          updated_at = now()
      where id = p_order_id
        and status = 'pending';

      return jsonb_build_object(
        'ok', false,
        'already_paid', false,
        'error_code', coalesce(v_failure_code, 'confirmation_failed'),
        'order_number', v_order.order_number
      );
  end;
end;
$$;

revoke all on function public.confirm_order_payment(uuid, text, text) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(uuid, text, text) to service_role;
