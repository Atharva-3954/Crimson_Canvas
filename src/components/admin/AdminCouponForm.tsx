"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { AlertCircle, Lock } from "lucide-react";
import { Button, getButtonClasses } from "@/components/ui/Button";
import {
  formatIsoToDatetimeLocalInput,
  formatPaiseToInputString,
} from "@/lib/admin-validation";
import type { AdminCouponActionState } from "@/types/admin";
import type { CouponDiscountType, CouponRow } from "@/types/database";

interface AdminCouponFormProps {
  mode: "create" | "edit";
  initialCoupon?: CouponRow;
  action: (
    prevState: AdminCouponActionState,
    formData: FormData
  ) => Promise<AdminCouponActionState>;
}

const INITIAL_COUPON_STATE: AdminCouponActionState = {
  status: "idle",
};

/**
 * Create/edit coupon form enforcing uppercase codes, percent/₹ validation, and read-only used_count.
 */
export function AdminCouponForm({
  mode,
  initialCoupon,
  action,
}: AdminCouponFormProps) {
  const [state, formAction, isPending] = useActionState(
    action,
    INITIAL_COUPON_STATE
  );

  const [codeValue, setCodeValue] = useState(initialCoupon?.code ?? "");
  const [discountType, setDiscountType] = useState<CouponDiscountType>(
    initialCoupon?.discount_type ?? "percent"
  );
  const [discountValue, setDiscountValue] = useState(() => {
    if (!initialCoupon) {
      return "";
    }
    return initialCoupon.discount_type === "percent"
      ? String(initialCoupon.discount_value)
      : formatPaiseToInputString(initialCoupon.discount_value);
  });
  const [minOrderInr, setMinOrderInr] = useState(
    initialCoupon ? formatPaiseToInputString(initialCoupon.min_order_paise) : "0"
  );
  const [maxUses, setMaxUses] = useState(
    initialCoupon?.max_uses ? String(initialCoupon.max_uses) : ""
  );
  const [expiresAt, setExpiresAt] = useState(
    formatIsoToDatetimeLocalInput(initialCoupon?.expires_at ?? null)
  );
  const [isActive, setIsActive] = useState(
    initialCoupon ? initialCoupon.is_active : true
  );

  return (
    <form action={formAction} noValidate className="space-y-6">
      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 border-l-4 border-brand bg-paper p-4 text-sm text-ink"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p className="font-medium">{state.message}</p>
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Code */}
        <div>
          <label
            htmlFor="coupon-code"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Coupon Code <span className="text-brand">*</span>
          </label>
          <input
            id="coupon-code"
            name="code"
            type="text"
            required
            maxLength={32}
            value={codeValue}
            onChange={(event) => setCodeValue(event.target.value.toUpperCase())}
            aria-invalid={Boolean(state.fieldErrors?.code)}
            aria-describedby={
              state.fieldErrors?.code ? "coupon-code-error" : "coupon-code-hint"
            }
            placeholder="e.g. ART10"
            className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 font-heading text-sm font-bold uppercase tracking-wider text-ink placeholder:font-normal placeholder:tracking-normal placeholder:text-ink/40 focus:border-brand focus:outline-none"
          />
          <p id="coupon-code-hint" className="mt-1 text-xs text-ink/60">
            Stored in uppercase (3–32 letters, numbers, hyphens, or
            underscores).
          </p>
          {state.fieldErrors?.code ? (
            <p
              id="coupon-code-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {state.fieldErrors.code}
            </p>
          ) : null}
        </div>

        {/* Read-only used_count on edit */}
        {mode === "edit" && initialCoupon ? (
          <div>
            <label
              htmlFor="coupon-used-count"
              className="flex items-center gap-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-ink"
            >
              <span>Redemptions Used</span>
              <Lock className="h-3.5 w-3.5 text-ink/55" aria-hidden="true" />
            </label>
            <input
              id="coupon-used-count"
              type="text"
              readOnly
              value={String(initialCoupon.used_count)}
              className="mt-1.5 w-full cursor-not-allowed border border-ink/15 bg-paper px-3.5 py-2.5 text-sm text-ink/70 focus:outline-none"
            />
            <p className="mt-1 text-xs text-ink/60">
              Updated automatically by completed checkouts (read-only).
            </p>
          </div>
        ) : (
          <div className="hidden md:block" />
        )}

        {/* Discount Type */}
        <div>
          <label
            htmlFor="coupon-discount-type"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Discount Type <span className="text-brand">*</span>
          </label>
          <select
            id="coupon-discount-type"
            name="discountType"
            value={discountType}
            onChange={(event) =>
              setDiscountType(event.target.value as CouponDiscountType)
            }
            aria-invalid={Boolean(state.fieldErrors?.discountType)}
            className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
          >
            <option value="percent">Percentage (%)</option>
            <option value="fixed_paise">Fixed Amount (₹)</option>
          </select>
          {state.fieldErrors?.discountType ? (
            <p className="mt-1 text-xs font-medium text-brand">
              {state.fieldErrors.discountType}
            </p>
          ) : null}
        </div>

        {/* Discount Value */}
        <div>
          <label
            htmlFor="coupon-discount-value"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            {discountType === "percent"
              ? "Percentage Off (1–100)"
              : "Fixed Discount (₹)"}{" "}
            <span className="text-brand">*</span>
          </label>
          <input
            id="coupon-discount-value"
            name="discountValue"
            type="text"
            inputMode={discountType === "percent" ? "numeric" : "decimal"}
            required
            value={discountValue}
            onChange={(event) => setDiscountValue(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.discountValue)}
            aria-describedby={
              state.fieldErrors?.discountValue
                ? "coupon-discount-error"
                : undefined
            }
            placeholder={discountType === "percent" ? "e.g. 15" : "e.g. 500"}
            className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-brand focus:outline-none"
          />
          {state.fieldErrors?.discountValue ? (
            <p
              id="coupon-discount-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {state.fieldErrors.discountValue}
            </p>
          ) : null}
        </div>

        {/* Minimum Order */}
        <div>
          <label
            htmlFor="coupon-min-order"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Minimum Order Amount (₹)
          </label>
          <input
            id="coupon-min-order"
            name="minOrderInr"
            type="text"
            inputMode="decimal"
            value={minOrderInr}
            onChange={(event) => setMinOrderInr(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.minOrderInr)}
            aria-describedby={
              state.fieldErrors?.minOrderInr
                ? "coupon-min-order-error"
                : undefined
            }
            placeholder="0 for no minimum"
            className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-brand focus:outline-none"
          />
          {state.fieldErrors?.minOrderInr ? (
            <p
              id="coupon-min-order-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {state.fieldErrors.minOrderInr}
            </p>
          ) : null}
        </div>

        {/* Max Uses */}
        <div>
          <label
            htmlFor="coupon-max-uses"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Maximum Uses (Optional)
          </label>
          <input
            id="coupon-max-uses"
            name="maxUses"
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={maxUses}
            onChange={(event) => setMaxUses(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.maxUses)}
            aria-describedby={
              state.fieldErrors?.maxUses ? "coupon-max-uses-error" : undefined
            }
            placeholder="Leave blank for unlimited"
            className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-brand focus:outline-none"
          />
          {state.fieldErrors?.maxUses ? (
            <p
              id="coupon-max-uses-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {state.fieldErrors.maxUses}
            </p>
          ) : null}
        </div>

        {/* Expiry Date */}
        <div>
          <label
            htmlFor="coupon-expires-at"
            className="block font-heading text-xs font-semibold uppercase tracking-wider text-ink"
          >
            Expiry Date &amp; Time (Optional)
          </label>
          <input
            id="coupon-expires-at"
            name="expiresAt"
            type="datetime-local"
            value={expiresAt}
            onChange={(event) => setExpiresAt(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.expiresAt)}
            aria-describedby={
              state.fieldErrors?.expiresAt ? "coupon-expires-error" : undefined
            }
            className="mt-1.5 w-full border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
          />
          {state.fieldErrors?.expiresAt ? (
            <p
              id="coupon-expires-error"
              className="mt-1 text-xs font-medium text-brand"
            >
              {state.fieldErrors.expiresAt}
            </p>
          ) : null}
        </div>
      </div>

      {/* Active toggle */}
      <div className="flex items-start gap-3 border border-ink/10 bg-paper p-4">
        <input
          id="coupon-active"
          name="isActive"
          type="checkbox"
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-brand"
        />
        <div>
          <label
            htmlFor="coupon-active"
            className="cursor-pointer font-heading text-sm font-semibold uppercase tracking-wider text-ink"
          >
            Active Coupon
          </label>
          <p className="mt-0.5 text-xs text-ink/65">
            Only active, unexpired coupons within usage limits can be applied at
            checkout.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-ink/10 pt-5">
        <Button type="submit" disabled={isPending}>
          {isPending
            ? mode === "create"
              ? "Saving Coupon..."
              : "Saving Changes..."
            : mode === "create"
              ? "Save Coupon"
              : "Save Changes"}
        </Button>

        <Link
          href="/admin/coupons"
          className={getButtonClasses({ variant: "outline" })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
