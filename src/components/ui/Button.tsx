import type { ButtonHTMLAttributes, ComponentProps } from "react";
import Link from "next/link";

export type ButtonVariant = "solid" | "outline";
export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  solid: "bg-brand text-white border border-brand hover:bg-ink hover:border-ink",
  outline:
    "bg-transparent text-ink border border-ink hover:bg-brand hover:text-white hover:border-brand",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-2.5 text-base",
  lg: "px-8 py-3 text-lg",
};

/**
 * Shared Tailwind class builder for Button and LinkButton variants.
 */
export function getButtonClasses({
  variant = "solid",
  size = "md",
  fullWidth = false,
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}): string {
  const widthClass = fullWidth ? "w-full" : "";
  return `inline-flex items-center justify-center font-heading font-medium uppercase tracking-wider transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variantClasses[variant]} ${sizeClasses[size]} ${widthClass} ${className}`.trim();
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

/**
 * Reusable action button supporting solid and outline variants.
 */
export function Button({
  variant = "solid",
  size = "md",
  fullWidth = false,
  type = "button",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  );
}

export interface LinkButtonProps
  extends Omit<ComponentProps<typeof Link>, "className"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

/**
 * Navigation link styled identically to Button.
 */
export function LinkButton({
  variant = "solid",
  size = "md",
  fullWidth = false,
  className = "",
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link
      className={getButtonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </Link>
  );
}
